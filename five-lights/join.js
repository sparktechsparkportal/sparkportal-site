import {parseScan,scanFragment} from './join-link.js?v=11';
import {mountStudent} from './student-visit.js?v=181';
const root=document.getElementById('ui');
let off,version=0;
function route(){
 const seq=++version;
 off?.();off=null;
 const selected=parseScan(location.hash);
 const canonical=location.pathname+scanFragment(selected);
 if(location.pathname+location.search+location.hash!==canonical)history.replaceState(null,'',canonical);
 if(selected.invalid){
  root.innerHTML='<section class="sj-wait"><h1>Check your class</h1><p>This code is incomplete. Scan again or enter your class code.</p><a href="./join.html">Enter my class</a></section>';
  return
 }
 if(selected.demo){
  root.innerHTML='<section class="sj-wait"><h1>Practice</h1><p>Meeting Rowan’s dragon…</p><a href="#practice" hidden>Try again</a></section>';
  const waiting=root.firstChild;
  const failed=()=>{
   if(seq!==version||!waiting.isConnected)return;
   waiting.querySelector('p').textContent='Check your connection.';
   const retry=waiting.querySelector('a');retry.hidden=false;retry.onclick=e=>{e.preventDefault();location.reload()}
  };
  setTimeout(failed,10000);
  off=mountStudent(root,{demo:true,leave:()=>location.replace('./join.html'),failed});
 }else off=mountStudent(root,{code:selected.code});
}
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{version++;off?.();off=null;root.replaceChildren()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
route();
