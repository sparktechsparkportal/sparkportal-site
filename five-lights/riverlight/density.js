// The same responsive canvas may move from a phone to a projector, or from
// a hidden dialog into view. Track only opted-in artwork, never access cards.
const drawings=new WeakMap()
let observer,pending=false
function refresh(){
 if(pending)return
 pending=true
 requestAnimationFrame(()=>{
  pending=false
  document.querySelectorAll('canvas').forEach(canvas=>drawings.get(canvas)?.())
 })
}
function screenChange(){
 const screen=matchMedia('(resolution: '+window.devicePixelRatio+'dppx)')
 screen.addEventListener('change',screenChange,{once:true})
 refresh()
}
function start(){
 observer=new ResizeObserver(entries=>{
  for(const {target} of entries)drawings.get(target)?.()
 })
 screenChange()
 window.visualViewport?.addEventListener('resize',refresh)
}

// Keep the CSS box independent of its backing store. Limit working memory
// on zoomed displays, with a larger allowance for the full-screen finale.
export function fitArtwork(canvas,paint,maxPixels=2100000){
 if(!observer)start()
 let previous=''
 function fit(){
  if(!canvas.isConnected)return
  if(!canvas.clientWidth||!canvas.clientHeight)return
  const css=getComputedStyle(canvas)
  const w=parseFloat(css.width),h=parseFloat(css.height)
  if(!w||!h)return
  const scale=Math.min(Math.max(1,(window.devicePixelRatio||1)*(window.visualViewport?.scale||1)),
   Math.sqrt(maxPixels/(w*h)),4096/Math.max(w,h))
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
  const key=[w,h,width,height].join(',')
  if(previous===key)return
  previous=key
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  paint()
 }
 drawings.set(canvas,fit)
 observer.observe(canvas)
 fit()
 return ()=>{
  if(drawings.get(canvas)!==fit)return
  observer.unobserve(canvas)
  drawings.delete(canvas)
 }
}

// The shared painter treats zero layout arguments as an instruction to use
// the supplied native pixels without applying devicePixelRatio a second time.
export const stillFrame=actor=>actor.frame(0,0,0)
