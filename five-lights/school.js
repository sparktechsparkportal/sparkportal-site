import {activeClass} from './lesson-session.js?v=220'
import {signInTeacher} from './school-access.js?v=220';

// The sign-in gate does not depend on the game's artwork, studio or lesson
// tools. Start the relevant downloads while the school checks the session.
async function loadView(owner){
 const modules=await Promise.all([
  import('./court-rewards.js?v=211'),import('./show.js?v=211'),import('./castle-life.js?v=5'),
  ...(owner?[import('./teacher-board.js?v=220'),import('./display-link.js?v=181'),
    import('./play-launch.js?v=220'),import('./avatar.js?v=18'),import('./cast.js?v=18')]:[])
 ]);
 return Object.assign({},...modules)
}

// Start loading the artwork together. Split expensive first-time portrait
// colouring across frames so the class controls can respond immediately.
const portraits=[];
function queuePortrait(draw){
 portraits.push(draw);
 if(portraits.length===1)requestAnimationFrame(paintPortraits);
}
function paintPortraits(){
 const until=performance.now()+6;
 do{portraits.shift()()}while(portraits.length&&performance.now()<until);
 if(portraits.length)requestAnimationFrame(paintPortraits);
}
function portrait(s,{renderPortrait,lookFor,drawPetPortrait}){
 const frame=document.createElement('div'),el=document.createElement('canvas');
 frame.className='tb-art';frame.setAttribute('aria-hidden','true');
 el.width=212;el.height=160;frame.append(el);
 renderPortrait(el,lookFor(s),'avatar',queuePortrait);
 if(s.companion){
  const pet=document.createElement('canvas');pet.width=pet.height=156;
  drawPetPortrait(pet,s.companion.species,s.companion.stage,s.petGear);frame.append(pet)
 }
 return frame
}

export function mountSchool(root,mode,selected='',load=loadView){
 let projector,court,desk
 function prepare(owner){
  if(!court&&!desk&&globalThis.Image&&!globalThis.navigator?.connection?.saveData){
   const image=new Image();image.fetchPriority='low';image.src='assets/hero.webp'
  }
  const task=owner?(desk??=load(true)):(court??=load(false))
  task.catch(()=>{}) // a failed preload is reported when this view is opened
  return task
 }
 function unavailable(){
  if(away)return
  dispose()
  root.innerHTML='<div class="school-loading" role="alert">Could not open SPARKADE. <button type="button">Try again</button></div>'
  root.querySelector('button').onclick=()=>location.reload()
 }
 let away=false,gateOff,sceneOff,dialogOff;
 const clearScene=()=>{dialogOff?.();dialogOff=null;sceneOff?.();sceneOff=null};
 function dispose(){
  if(away)return;
  away=true;projector?.close();clearScene();gateOff?.();root.replaceChildren();
  window.removeEventListener('pagehide',pageHide)
 }
 function pageHide(event){
  // Disposing the school also detaches the gate's history listener. Arrange
  // a fresh access check here before clearing the classroom for Back/Forward.
  if(event.persisted){
   document.documentElement.style.visibility='hidden';
   window.addEventListener('pageshow',()=>location.reload(),{once:true});
  }
  dispose()
 }
 window.addEventListener('pagehide',pageHide);
 async function teacher({run:request,logout,remember,demo=false,portalClass='',eggTarget}){
  const view=await prepare(true)
  if(away)return
  const {mountBoard,displayLink,openPlay,teacherCourt,showCastle,decorateCastle}=view
  projector=displayLink()
  // Dress-up choices outside the school avatar schema stay inside this teacher visit.
  const wardrobe=new Map();
  const slot=(classId,id)=>JSON.stringify([classId,id]);
  async function run(method,payload){
   const result=await request(method,payload);
   if(method!=='portalPointsData'||!Array.isArray(result?.cls?.students)||!wardrobe.size)return result;
   const cls=result.cls;
   return {...result,cls:{...cls,students:cls.students.map(s=>({...s,...wardrobe.get(slot(cls.classId,s.studentId))}))}}
  }
  function back(initialClassId,initial='classes',initialCode){
   if(away)return;
   clearScene();
   return mountBoard(root,{run,logout,openCastle,demo,onPlay:openPlay,onDisplay:projector.update,initial,initialClassId,initialCode,
    initialPupilId:initial==='eggs'?eggTarget?.studentId:undefined,initialEggClassId:initial==='eggs'?eggTarget?.classId:undefined,
    portrait:s=>portrait(s,view),editLook,previewPupil});
  }
  async function editLook(s,classId,reload,pet=false){
   const {openStudio}=await import('./studio.js?v=220')
   if(away||pet&&!s.companion?.stage)return;
   const key=slot(classId,s.studentId);
   let savedAvatar;
   dialogOff=openStudio(s,{teacher:true,practice:demo,pet,apply:async (look,{schoolAvatar}={})=>{
    if(schoolAvatar&&!pet&&!demo){
     const r=await run('portalPointsSaveAvatar',{studentId:s.studentId,classId,avatarV2:schoolAvatar});
     if(!r?.ok||r.studentId!==s.studentId)throw Error();
     savedAvatar=schoolAvatar;
    }
    if(!away)wardrobe.set(key,{...wardrobe.get(key),[pet?'petGear':'previewLook']:look});
   },close:(ok,msg)=>{dialogOff=null;if(ok&&!away)reload(msg,{...wardrobe.get(key),...(savedAvatar?{avatarV2:savedAvatar}:{})})}})
  }
  async function previewPupil(s,code){
   const {mountPet}=await import('./pet-session.js?v=220');
   if(away)return;
   clearScene();
   const board=root.querySelector('.tb-shell'),screen=document.createElement('div')
   screen.className='school-screen';root.append(screen)
   const leave=()=>{clearScene();if(board)board.hidden=false};
   const me=structuredClone(s);me.island??=PointsCore.islandFor(0);
   const snapshot={ok:true,me,className:code,market:{on:false}}
   let stop
   try{
    stop=await mountPet({demo:true,preview:true,studentId:me.studentId,board:snapshot,refresh:async()=>snapshot,logout:leave},screen,
      {shared:true,active:()=>!away&&screen.isConnected,dialog:fn=>{dialogOff=fn}})
   }catch(e){screen.remove();throw e}
   if(away||!screen.isConnected){stop?.();return}
   if(board)board.hidden=true;
   sceneOff=()=>{stop?.();screen.remove()}
  }
  function openCastle(cls,controls){
   if(away)return;
   clearScene();
   const board=root.querySelector('.tb-shell'),screen=document.createElement('div');
   screen.className='school-screen';root.append(screen);
   const leave=()=>{clearScene();board?.classList.remove('tb-behind')};
   const stop=teacherCourt(screen,cls,showCastle,{leave,decorateCastle,add:()=>back(cls.classId,'add-students')},
    {...controls,demo,remember,classes:()=>{leave();controls.classes()}});
   board?.classList.add('tb-behind');
   sceneOff=()=>{stop();screen.remove()};
  }
  const initial=['cards','eggs'].includes(mode)?mode:
    mode==='classroom'||(selected&&selected===activeClass())?'lessons':
    selected||portalClass||['courtyard','teacher','practice'].includes(mode)?'castle':mode;
  return back(demo?'sample':undefined,initial,eggTarget?.code||selected||portalClass);
 }
 function staffCastle({teacherCourt,showCastle,decorateCastle},cls,leave,signOut,controls){
  if(away)return;
  const screen=document.createElement('div');
  screen.className='school-screen';root.append(screen);
  let stop;
  try{
   if(controls)stop=teacherCourt(screen,cls,showCastle,{leave,decorateCastle},{...controls,classes:leave,logout:signOut});
   else {
    stop=showCastle(screen,cls,leave,{decorateCastle});
    screen.querySelector('.sc-return').textContent='My classes';
    const exit=document.createElement('button');
    exit.type='button';exit.className='sc-btn';exit.textContent='Sign out';
    exit.onclick=signOut;
    screen.querySelector('.sc-tools').append(exit);
   }
   if(!cls.students.length)screen.querySelector('.sc-empty p').textContent='There are no students in this class yet.';
   return ()=>{stop();screen.remove()};
  }catch(error){stop?.();screen.remove();throw error}
 }
 // Keep the gate in charge of session expiry even while code is in flight.
 function openStaff(...args){
  let cancelled=false,close
  prepare(false).then(view=>{
   if(!away&&!cancelled)close=staffCastle(view,...args)
  }).catch(()=>{if(!cancelled)unavailable()})
  return ()=>{cancelled=true;close?.()}
 }
 if(['practice','pets','preview','classroom'].includes(mode)){
  Promise.all([prepare(true),import('./practice.js?v=16')]).then(([view,{practiceSession}])=>{
   if(!away)return teacher(practiceSession(view.sample).teacher)
  }).catch(unavailable)
 }else if(mode==='practice-student'||mode==='student'){
  import('./student-visit.js?v=220').then(({mountStudent})=>{
   if(!away)gateOff=mountStudent(root,{demo:mode==='practice-student',failed:unavailable})
  }).catch(unavailable)
 }else gateOff=signInTeacher(root,auth=>teacher(auth).catch(unavailable),selected,openStaff,mode==='cards',mode==='eggs',prepare)
 return dispose
}
