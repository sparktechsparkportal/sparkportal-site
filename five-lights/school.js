import {teacherCourt} from './court-rewards.js?v=211';
import {mountStudent} from './student-visit.js?v=210';
import {signInTeacher} from './school-access.js?v=211';
import {mountBoard} from './teacher-board.js?v=211';
import {openStudio} from './studio.js?v=181';
import {showCastle,lookFor,sample} from './show.js?v=211';
import {decorateCastle} from './castle-life.js?v=5';
import {renderPortrait} from './avatar.js?v=18';
import {drawPetPortrait} from './cast.js?v=18';

import {displayLink} from './display-link.js?v=181';
import {openPlay} from './play-launch.js?v=19';
import {practiceSession} from './practice.js?v=16';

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
function portrait(s){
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

export function mountSchool(root,mode,selected=''){
 const projector=displayLink();
 let away=false,gateOff,sceneOff,dialogOff;
 const clearScene=()=>{dialogOff?.();dialogOff=null;sceneOff?.();sceneOff=null};
 function dispose(){
  if(away)return;
  away=true;projector.close();clearScene();gateOff?.();root.replaceChildren();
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
 function teacher({run:request,logout,remember,demo=false,portalClass='',eggTarget}){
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
    portrait,editLook,previewPupil});
  }
  function editLook(s,classId,reload,pet=false){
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
   const {mountPet}=await import('./pet-session.js?v=181');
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
  const initial=['cards','eggs'].includes(mode)?mode:selected||portalClass||['courtyard','teacher','practice'].includes(mode)?'castle':mode;
  return back(demo?'sample':undefined,initial,eggTarget?.code||selected||portalClass);
 }
 function staffCastle(cls,leave,signOut,controls){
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
 if(['practice','pets','preview'].includes(mode))teacher(practiceSession(sample).teacher);
 else if(mode==='practice-student'||mode==='student')gateOff=mountStudent(root,{demo:mode==='practice-student',failed:()=>{root.innerHTML='<div class="school-loading">Practice could not load. <a href="./">Try again</a></div>'}});
 else gateOff=signInTeacher(root,teacher,selected,staffCastle,mode==='cards',mode==='eggs');
 return dispose
}
