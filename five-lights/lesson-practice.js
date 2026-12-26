// Keep the synthetic teacher lesson mounted while the practice game runs.
export function rehearse(count){
 const d=document.createElement('dialog'),frame=document.createElement('iframe')
 d.style.cssText='width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#102547'
 d.setAttribute('aria-label','Word Detective practice')
 frame.src='./detective.html?v=5&from=practice&players='+Math.max(1,Math.min(60,count||6))
 frame.style.cssText='display:block;width:100%;height:100%;border:0'
 frame.title='Word Detective practice';frame.allowFullscreen=true
 function leave(){window.removeEventListener('message',close);window.removeEventListener('hashchange',leave);d.close();d.remove()}
 function close(e){if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data==='vault:back')leave()}
 window.addEventListener('message',close);window.addEventListener('hashchange',leave)
 d.oncancel=e=>{e.preventDefault();leave()}
 d.append(frame);document.body.append(d);d.showModal()
}
