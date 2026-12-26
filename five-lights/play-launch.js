export function openPlay(onPoints){
 if(document.querySelector('.activity-window'))return;
 const d=document.createElement('dialog'),frame=document.createElement('iframe');
 d.className='activity-window';d.setAttribute('aria-label','Word activities');
 frame.title='Word activities';frame.allowFullscreen=true;
 const wait=document.createElement('section'),note=document.createElement('p');
 wait.className='activity-load';note.setAttribute('role','status');
 const close=document.createElement('button'),retry=document.createElement('button');
 close.textContent='Back to class';close.onclick=leave;
 retry.textContent='Try again';retry.onclick=load;
 wait.append(note,close,retry);
 // The dashboard passes a click event. Only a class board supplies the
 // teacher action. All student data and writes stay in the board.
 const canScore=typeof onPoints==='function';
 const tell=type=>frame.contentWindow.postMessage({type},location.origin);
 let timer,ready=false,pointsDialog;
 function resume(){
  if(pointsDialog?.open)return;
  pointsDialog?.removeEventListener('close',resume);
  pointsDialog=null;
  if(d.open){frame.focus();tell('sparkade:resume-activities')}
 }
 function load(){
  clearTimeout(timer);
  note.textContent='Opening word activities…';
  retry.hidden=true;close.focus();
  frame.src='./play.html?v=20';
  timer=setTimeout(()=>{
   note.textContent='Still waiting for word activities. Check your connection or try again.';
   retry.hidden=false
  },7500)
 }
 function receive(event){
  if(event.source!==frame.contentWindow||event.origin!==location.origin)return;
  if(event.data?.type==='sparkade:close-play')leave();
  if(event.data?.type==='sparkade:activities-ready'&&!ready){
   ready=true;clearTimeout(timer);wait.remove();frame.inert=false;frame.focus();
   if(canScore)tell('sparkade:points-available')
  }
  if(event.data?.type==='sparkade:open-points'&&canScore&&ready&&d.open&&!pointsDialog){
   pointsDialog=onPoints();
   if(pointsDialog?.open)pointsDialog.addEventListener('close',resume);
   else resume()
  }
 }
 function leave(){
  clearTimeout(timer);
  pointsDialog?.removeEventListener('close',resume);
  window.removeEventListener('message',receive);
  window.removeEventListener('hashchange',leave);
  window.removeEventListener('pagehide',leave);
  d.close();d.remove()
 }
 d.oncancel=e=>{e.preventDefault();if(!ready)leave()};
 window.addEventListener('message',receive);window.addEventListener('hashchange',leave);window.addEventListener('pagehide',leave);
 frame.inert=true;d.append(wait,frame);document.body.append(d);d.showModal();load()
}
