import {mountStudent} from './student-visit.js?v=11';
import {signInTeacher} from './school-access.js?v=11';
import {mountBoard} from './teacher-board.js?v=11';
import {openStudio} from './studio.js?v=11';
import {showCastle,lookFor,sample} from './show.js?v=10';
import {decorateCastle} from './castle-life.js?v=5';
import {renderPortrait} from './avatar.js';
import {drawPetPortrait} from './cast.js?v=10';

import {displayLink} from './display-link.js?v=11';
import {openPlay} from './play-launch.js?v=10';
import {practiceSession} from './practice.js?v=10';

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
 const projector=displayLink();
 let away=false,gateOff,sceneOff,dialogOff;
 const clearScene=()=>{dialogOff?.();dialogOff=null;sceneOff?.();sceneOff=null};
 function dispose(){
  if(away)return;
  away=true;projector.close();clearScene();gateOff?.();root.replaceChildren();
  window.removeEventListener('pagehide',dispose)
 }
 window.addEventListener('pagehide',dispose);
 function teacher({run,logout,demo=false}){
  function back(initialClassId,initial='classes',initialCode){
   if(away)return;
   clearScene();
   return mountBoard(root,{run,logout,openCastle,demo,onPlay:openPlay,onDisplay:projector.update,initial,initialClassId,initialCode,portrait,editLook});
  }
  function editLook(s,classId,reload){
   if(away)return;
   dialogOff=openStudio(s,{teacher:true,practice:demo,apply:async avatarV2=>{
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
  return back(demo?'sample':undefined,demo?'classes':mode,selected);
 }
 if(mode==='practice')teacher(practiceSession(sample).teacher);
 else if(mode==='practice-student'||mode==='student')gateOff=mountStudent(root,{demo:mode==='practice-student',failed:()=>{root.innerHTML='<div class="school-loading">Practice could not load. <a href="./">Try again</a></div>'}});
 else gateOff=signInTeacher(root,teacher,selected);
 return dispose
}
