export function openPlay(){
 if(document.querySelector('.game-window'))return;
 const d=document.createElement('dialog'),frame=document.createElement('iframe');
 d.className='game-window';d.setAttribute('aria-label','Word Quest');
 frame.title='Word Quest · Class games';frame.src='./play.html?v=10';frame.allowFullscreen=true;
 d.append(frame);document.body.append(d);
 function receive(event){
  if(event.source===frame.contentWindow&&event.origin===location.origin&&event.data?.type==='sparkade:close-play')leave()
 }
 function leave(){
  window.removeEventListener('message',receive);
  window.removeEventListener('hashchange',leave);
  window.removeEventListener('pagehide',leave);
  d.close();d.remove()
 }
 d.oncancel=e=>e.preventDefault();
 window.addEventListener('message',receive);window.addEventListener('hashchange',leave);window.addEventListener('pagehide',leave);
 d.showModal();frame.focus()
}
