// Bring up the school gate first. Adventure and sample data load on their own routes.
import {teacherLanding} from './school-access.js?v=220';
import {mountSchool} from './school.js?v=220';

const app=document.getElementById('app'),ui=document.getElementById('ui');
const schoolRoutes=new Set(['courtyard','teacher','cards','eggs','student','add-class','add-students','practice','pets','preview','practice-student','classroom']);
let leave,visit=0;
function selectedClass(hash){
 if(hash.startsWith('open/'))try{
  const code=decodeURIComponent(hash.slice(5)).trim().replace(/\s+/g,' ').toUpperCase();
  if(/^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code))return code;
 }catch{}
 return '';
}
async function route(){
 const id=++visit;
 leave?.();leave=null;
 const hash=teacherLanding(location.hash.slice(1));
 if(hash==='arcade'){location.replace('./riverlight/arcade.html');return}
 if(hash==='castle'){location.replace('./castle.html?v=19');return}
 const selected=selectedClass(hash);
 try{
  if(selected||schoolRoutes.has(hash)){
   app.dataset.page='school';
   ui.scrollTop=0;
   document.title='SPARKADE · '+(hash==='student'?'Student sign-in':['practice','pets','preview','classroom'].includes(hash)?'Practice class':hash==='practice-student'?'Student practice':'My classes');
   ui.innerHTML='<div class="school-loading" role="status">Opening SPARKADE…</div>';
   leave=mountSchool(ui,selected?'classes':hash,selected);
   if(hash==='teacher'){
    const card=ui.querySelector('.schoolGate article')
    if(card)card.insertAdjacentHTML('beforeend','<p><a href="./riverlight/arcade.html">Arcade</a> · <a href="./riverlight/arcade.html?play=detective">Word Detective</a></p>')
   }
  }else{
   const {mountGame}=await import('./game.js?v=220');
   if(id===visit)leave=mountGame(hash);
  }
 }catch{
  if(id!==visit)return;
  ui.innerHTML='<div class="school-loading" role="alert">Could not open SPARKADE. <button type="button">Try again</button></div>';
  ui.querySelector('button').onclick=()=>location.reload();
 }
}
window.addEventListener('hashchange',route);
route();
