// Applies only to real student visits. Nothing about the visitor is written to storage.
export function visitGuard(root,reset){
 let stopped=false,last=Date.now(),hiddenSince=null,inside=false,warning,timer;
 function privateScreen(){
  return inside||!!root.querySelector('.studentGate select,.studentGate .joinSteps li:last-child[aria-current]')||
   [...root.querySelectorAll('.studentGate input')].some(field=>!!field.value)
 }
 const taps=['pointerdown','keydown','input'];
 function stop(){
  if(stopped)return;
  stopped=true;clearInterval(timer);
  for(const event of taps)document.removeEventListener(event,interact,true);
  document.removeEventListener('visibilitychange',visible);
  window.removeEventListener('pageshow',restore);
  document.documentElement.classList.remove('sj-covered');
  warning?.remove();warning=null
 }
 function finish(){if(!stopped){stop();reset()}}
 function interact(){
  if(stopped||warning||document.hidden)return;
  if(privateScreen()&&Date.now()-last>=(inside?300000:120000)){finish();return}
  last=Date.now()
 }
 function warn(){
  if(warning||document.hidden)return;
  warning=document.createElement('dialog');warning.className='sj-time';
  warning.setAttribute('aria-label','Stay with your pet?');
  warning.innerHTML='<h2>Still here? · 더 볼까요?</h2><p>Signing out soon to keep your pet private.<br>잠시 후 자동으로 로그아웃돼요.</p><button type="button">Stay · 더 볼래요</button><button type="button">Log out · 로그아웃</button>';
  warning.oncancel=e=>e.preventDefault();
  warning.querySelector('button').onclick=()=>{
   if(Date.now()-last>=300000)return finish();
   last=Date.now();warning.close();warning.remove();warning=null
  };
  warning.lastChild.onclick=finish;document.body.append(warning);warning.showModal()
 }
 function tick(){
  if(stopped)return;
  const now=Date.now();
  if(!privateScreen()){last=now;return}
  if((hiddenSince!==null&&now-hiddenSince>=60000)||now-last>=(inside?300000:120000))return finish();
  if(inside&&now-last>=270000)warn()
 }
 function visible(){
  if(document.hidden){
   hiddenSince=Date.now();
   document.documentElement.classList.add('sj-covered')
  }else{
   tick();hiddenSince=null;
   document.documentElement.classList.remove('sj-covered')
  }
 }
 function restore(e){if(e.persisted)finish()}
 for(const event of taps)document.addEventListener(event,interact,true);
 document.addEventListener('visibilitychange',visible);
 window.addEventListener('pageshow',restore);
 timer=setInterval(tick,1500);
 if(document.hidden)visible();
 return {stop,signedIn(){inside=true;last=Date.now();tick()}}
}
