// The practice account is shared by the two views in this tab only.
import {practiceSession} from '../practice.js?v=16';
import {sample,showCastle,stage,lookFor} from '../show.js?v=211';
import {normalizeLook,renderPortrait} from '../avatar.js?v=18';
import {drawPetPortrait} from '../cast.js?v=18';
import {mountPupil} from '../pupil-world.js?v=220';
import {decorateCastle} from '../castle-life.js?v=5';
import {openStudio} from '../studio.js?v=220';
const root=document.getElementById('ui');
const host=parent===window?null:parent;
const mode=new URLSearchParams(location.search).get('mode');
const go=where=>host?host.postMessage({type:'sky:nav',where},location.origin):location.replace('./');
const exit=()=>go('home');
const input=host?.skyTrial||{pair:[1,0],lights:{Speak:11,Practice:5,Analyze:2,Read:8,Know:4},changes:{}};
const [character,kind]=input.pair,key='sample-1',castLook=normalizeLook({base:character%2?'girl':'boy',hair:Math.floor(character/2),outfit:[0,0,1,2,3,4][character]});
const session=host?.skySession?await host.skySession(sample):practiceSession(sample);
const decorate=student=>{
 const patch=input.changes[student.studentId]||{};
 if(student.studentId!==key)return {...student,...patch};
 const pet=PointsCore.SPARKADE.COMPANIONS[kind];
 const companion={...student.companion,species:pet.id,name:pet.name,stageName:pet.stages[0]};
 return {...student,previewLook:castLook,companion,...patch,lights:{...input.lights}};
};
const run=async(method,p)=>{
 let r=await session.teacher.run(method,p).catch(e=>{console.error('Practice session',e.message);throw e});
 if(r.cls)r.cls.students=r.cls.students.map(decorate);
 if(method==='portalPointsAward'||method==='portalPointsUndo')host?.postMessage({type:'sky:pulse'},location.origin);
 return r
};
function saveStyle(s,pet,value){
 const change=input.changes[s.studentId]??={};change[pet?'petGear':'previewLook']=value;
 if(s.studentId===key)host?.postMessage({type:'sky:look'},location.origin);
}
const view=async()=>{const b=await session.pupil.refresh();return {...b,me:decorate(b.me)}};
const show=(s,cb,pet=false,teacher=false)=>openStudio(s,{pet,teacher,demo:false,practice:true,shared:true,apply:async value=>saveStyle(s,pet,value),close:cb});
async function pupil(){
 const b=await view();
 const dress=pet=>(s,done)=>show(s,async(ok,msg)=>{done(await view(),msg)},pet);
 const signature={read:()=>input.signature||'',choose:n=>input.signature=n,remembered:()=>false};
 mountPupil(root,{...session.pupil,board:b,stage,decorateCastle,logout:exit,refresh:view,shared:true,wardrobe:dress(false),petStudio:dress(true),signature});
 const tabs=root.querySelectorAll('.pw-tab');
 if(mode==='lights')tabs[2]?.click();
 if(mode==='care')tabs[1]?.click();
 if(mode==='wardrobe')show(b.me,async()=>{go('home')});
 if(mode==='petwear')show(b.me,async()=>{go('home')},true);
}
async function teacher(){
 const [{mountBoard},{teacherCourt}]=await Promise.all([import('../teacher-board.js?v=220'),import('../court-rewards.js?v=211')]);
 function portrait(s){
  const frame=document.createElement('div'),el=document.createElement('canvas');
  frame.className='tb-art';frame.setAttribute('aria-hidden','true');el.width=212;el.height=160;frame.append(el);
  renderPortrait(el,lookFor(s),'avatar');
  if(s.companion){let pet=document.createElement('canvas');pet.width=pet.height=156;drawPetPortrait(pet,s.companion.species,s.companion.stage,s.petGear);frame.append(pet)}
  return frame
 }
 function editLook(s,id,reload,pet=false){
  return show(s,(saved,msg)=>{if(saved)reload(msg,input.changes[s.studentId])},pet,true)
 }
 async function previewPupil(me,code){
  let board=root.querySelector('.tb-shell'),screen=document.createElement('div');screen.className='school-screen';root.append(screen);
  const snapshot={ok:true,me:decorate(me),className:code,market:{on:false}};
  const close=()=>{stop?.();screen.remove();board.hidden=false};
  const stop=mountPupil(screen,{demo:true,preview:true,shared:true,studentId:me.studentId,stage,decorateCastle,board:snapshot,logout:close,refresh:async()=>snapshot});board.hidden=true
 }
 function openCastle(cls,controls){
  let board=root.querySelector('.tb-shell'),screen=document.createElement('div');screen.className='school-screen';root.append(screen);
  const leave=()=>{stop?.();screen.remove();board.classList.remove('tb-behind')};
  const stop=teacherCourt(screen,cls,showCastle,{leave,decorateCastle,add:()=>{leave();back('add-students')}},
    {...controls,demo:true,classes:()=>{leave();controls.classes()}});
  board.classList.add('tb-behind')
 }
 const back=initial=>mountBoard(root,{run,logout:exit,openCastle,initial,initialClassId:'sample',demo:true,onPlay:()=>go('activities'),portrait,editLook,previewPupil});
 await back(mode==='lessons'?'lessons':'castle')
}
function sync(){
 const castle=root.querySelector('.sc-show'),bg=root.querySelector('.pw-backdrop');
 const layout=castle?'lineup':bg?bg.dataset.scene==='room'?'room':'pair':'desk';
 const dark=!!castle?.classList.contains('sc-night')||bg?.dataset.scene==='night';
 if(document.body.dataset.sky!==layout||document.body.dataset.dusk!==String(dark)){
  document.body.dataset.sky=layout;document.body.dataset.dusk=String(dark);
  host?.postMessage({type:'sky:scene',layout,dark},location.origin)
 }
}
new MutationObserver(sync).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-scene','class']});
document.addEventListener('sparkade:effect',e=>host?.postMessage({type:'sky:pulse',effect:e.detail},location.origin));
try{await (['teacher','lessons'].includes(mode)?teacher():pupil());sync();host?.postMessage({type:'sky:loaded'},location.origin)}
catch(e){console.error(e);root.innerHTML='<p class="school-loading">This practice room could not open. <button>Return to the courtyard</button></p>';root.querySelector('button').onclick=exit}

