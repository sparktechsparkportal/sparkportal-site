export function openPlay(){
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
 let timer,ready=false;
 function load(){
  clearTimeout(timer);
  note.textContent='Opening word activities…';
  retry.hidden=true;close.focus();
  frame.src='./play.html?v=12';
  timer=setTimeout(()=>{
   note.textContent='Still waiting for word activities. Check your connection or try again.';
   retry.hidden=false
  },7500)
 }
 function receive(event){
  if(event.source!==frame.contentWindow||event.origin!==location.origin)return;
  if(event.data?.type==='sparkade:close-play')leave();
  if(event.data?.type==='sparkade:activities-ready'&&!ready){
   ready=true;clearTimeout(timer);wait.remove();frame.inert=false;frame.focus()
  }
 }
 function leave(){
  clearTimeout(timer);
  window.removeEventListener('message',receive);
  window.removeEventListener('hashchange',leave);
  window.removeEventListener('pagehide',leave);
  d.close();d.remove()
 }
 d.oncancel=e=>{e.preventDefault();if(!ready)leave()};
 window.addEventListener('message',receive);window.addEventListener('hashchange',leave);window.addEventListener('pagehide',leave);
 frame.inert=true;d.append(wait,frame);document.body.append(d);d.showModal();load()
}
