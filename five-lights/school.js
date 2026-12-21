import {signInTeacher,signInStudent} from './school-access.js?v=9';
import {mountBoard} from './teacher-board.js?v=8';
import {mountPupil} from './pupil-world.js?v=6';
import {openMarket} from './school-market.js?v=6';
import {openStudio} from './studio.js?v=6';
import {showCastle,stage,lookFor} from './show.js?v=6';
import {decorateCastle} from './castle-life.js?v=5';
import {renderPortrait} from './avatar.js';
import {drawPetPortrait} from './cast.js?v=5';

function portrait(s){
 const frame=document.createElement('div'),el=document.createElement('canvas');
 frame.className='tb-art';frame.setAttribute('aria-hidden','true');
 el.width=212;el.height=160;frame.append(el);
 queueMicrotask(()=>renderPortrait(el,lookFor(s),'avatar'));
 if(s.companion){
  const pet=document.createElement('canvas');pet.width=pet.height=156;
  drawPetPortrait(pet,s.companion.species,s.companion.stage);frame.append(pet)
 }
 return frame
}

export function mountSchool(root,mode,selected=''){
 let away=false,gateOff,sceneOff,dialogOff;
 const clearScene=()=>{dialogOff?.();dialogOff=null;sceneOff?.();sceneOff=null};
 function dispose(){
  if(away)return;
  away=true;clearScene();gateOff?.();root.replaceChildren();
  window.removeEventListener('pagehide',dispose)
 }
 window.addEventListener('pagehide',dispose);
 function teacher({run,logout}){
  function back(initialClassId,initial='classes',initialCode){
   if(away)return;
   clearScene();
   return mountBoard(root,{run,logout,openCastle,initial,initialClassId,initialCode,portrait,editLook});
  }
  function editLook(s,classId,reload){
   if(away)return;
   dialogOff=openStudio(s,{teacher:true,apply:async avatarV2=>{
    const r=await run('portalPointsSaveAvatar',{studentId:s.studentId,classId,avatarV2});
    if(!r?.ok||r.studentId!==s.studentId)throw Error();
   },close:ok=>{dialogOff=null;if(ok&&!away)reload()}})
  }
  function openCastle(cls){
   if(away)return;
   clearScene();
   const board=root.querySelector('.tb-shell'),screen=document.createElement('div');
   screen.className='school-screen';root.append(screen);
   const leave=()=>{clearScene();if(board)board.hidden=false};
   const stop=showCastle(screen,cls,leave,{decorateCastle,add:()=>back(cls.classId,'add-students')});
   if(board)board.hidden=true;
   sceneOff=()=>{stop();screen.remove()};
  }
  return back(undefined,mode,selected);
 }
 function pupil(auth){
  if(away)return;
  // Try-ons only live for this signed-in visit. Never copy a school roster into demo storage.
  let current=auth.board,avatarV2,petGear;
  const withLook=s=>({...s,avatarV2:avatarV2||s.avatarV2,petGear});
  const refresh=async()=>current=await auth.refresh();
  function studio(pet){
   return (s,done)=>{
    if(away||s.studentId!==auth.studentId)return;
    dialogOff=openStudio(withLook(s),{pet,apply:value=>{if(pet)petGear=value;else avatarV2=value},close:()=>{
     dialogOff=null;if(!away)done(current)
    }})
   }
  }
  function dressedStage(canvas,s,opts){
   const actor=stage(canvas,withLook(s),opts);
   return {...actor,update:(next,options)=>actor.update(withLook(next),options)}
  }
  function market(board,run,fetch,done){
   dialogOff=openMarket(board,run,fetch,updated=>{
    dialogOff=null;if(away)return;if(updated)current=updated;done(updated)
   })
  }
  sceneOff=mountPupil(root,{...auth,refresh,stage:dressedStage,petStudio:studio(true),wardrobe:studio(false),market,decorateCastle})
 }
 gateOff=mode==='student'?signInStudent(root,pupil):signInTeacher(root,teacher,selected);
 return dispose
}
