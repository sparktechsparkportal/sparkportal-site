import {signInStudent} from './school-access.js?v=220';
import {visitGuard} from './visit-guard.js?v=220';

let rules;
function prepare(){
 if(globalThis.PointsCore)return Promise.resolve();
 if(!rules)rules=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='./points.js?v=14';script.onload=()=>globalThis.PointsCore?resolve():reject(Error('Rules unavailable'));
  script.onerror=()=>reject(Error('Check connection'));
  document.head.append(script)
 }).catch(e=>{rules=null;throw e});
 return rules
}
export function mountStudent(root,{code='',demo=false,card=null,leave=()=>location.hash='classes',failed=()=>{}}={}){
 let away=false,gateOff,sceneOff,dialogOff,guard;
 function dispose(){
  if(away)return;
  away=true;
  guard?.stop();dialogOff?.();sceneOff?.();gateOff?.();
  root.replaceChildren();window.removeEventListener('pagehide',dispose);
 }
 function reset(){
  if(card){leave();return}
  dispose();
  location.reload()
 }
 window.addEventListener('pagehide',dispose);
 if(!demo)guard=visitGuard(root,reset);
 async function open(auth){
  if(away)return;
  if(!auth.studentId||auth.board?.me?.studentId!==auth.studentId){dispose();location.reload();return}
  await prepare();
  if(away)return;
  const {mountPet}=await import('./pet-session.js?v=220');
  if(away)return;
  const shared=!demo&&!auth.personal;
  const quit=()=>{if(away)return;guard?.stop();dialogOff?.();dialogOff=null;auth.logout()};
  const opened=await mountPet({...auth,logout:quit},root,{shared,active:()=>!away,dialog:fn=>dialogOff=fn});
  if(away){opened?.();return}
  sceneOff=opened;guard?.signedIn()
 }
 if(demo){
  prepare().then(async()=>{
   if(away)return;
   const [{practiceSession},{sample}]=await Promise.all([import('./practice.js?v=16'),import('./show.js?v=181')]);
   if(!away)await open({...practiceSession(sample).pupil,logout:leave})
  }).catch(()=>{if(!away)failed()})
 }else if(card)open(card).catch(()=>{if(!away)failed()});
 else gateOff=signInStudent(root,open,code);
 return dispose
}
