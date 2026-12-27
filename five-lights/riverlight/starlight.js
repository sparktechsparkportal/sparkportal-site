// Decorative light paths only. The student and companion portraits stay anchored.
import {currentMission} from './mission.js'
const colors=['#ff9b65','#79ccff','#d795ff','#72ffdc','#eff989']
const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function mount(root,api,view){
 api.immersive(true)
 const preview=view==='finale-preview'
 const {state,icon,pet}=api
 const roster=preview?[0,1,2,3,4]:currentMission(api).roster
 const party=roster.map(i=>preview?{pet:i,stage:1}:state.players[i])
 const low=state.light||matchMedia('(prefers-reduced-motion: reduce)').matches
 let on=false,done=false,frame=0,epoch=0,points=[],w=0,h=0,size=0,hiddenAt
 root.innerHTML=`<section class="weave">
  <div class="weave-light"></div>
  <canvas class="weave-sky" aria-hidden="true"></canvas>
  <header><button class="rl-btn" data-end="leave">${icon('left')} Class</button><strong>${preview?'Teacher preview':'The Clock Room'}</strong>
    <button class="rl-btn" data-end="sound" aria-label="Sound" aria-pressed="${state.sound}">${icon(state.sound?'sound':'mute')}</button></header>
  <div class="weave-tale"><h1>One wish together</h1><p>“May every voice in our class be heard.”</p></div>
  <div class="weave-party" style="--count:${party.length}"></div>
  <footer><button class="au-primary" data-end="wish">${icon('sparkle')} We whispered our wish</button></footer>
  <div role="status" aria-live="polite"></div>
 </section>`
 const scene=root.querySelector('.weave'),sky=scene.querySelector('canvas'),g=sky.getContext('2d')
 const btn=k=>scene.querySelector('[data-end="'+k+'"]')
 const story=scene.querySelector('.weave-tale'),foot=scene.querySelector('footer')
 function arrange(pose){
  scene.querySelector('.weave-party').innerHTML=party.map(p=>pet(p.stage>0?p:{...p,stage:1},196,pose)).join('')
 }
 function fit(){
  const box=scene.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio||1,1920/Math.max(1,box.width))
  w=box.width;h=box.height;size=Math.min(w,h)
  sky.width=w*scale;sky.height=h*scale;g.setTransform(scale,0,0,scale,0,0)
  points=Array.from(scene.querySelectorAll('.weave-party canvas'),(node,i)=>{
   const r=node.getBoundingClientRect()
   return {x:r.x-box.x+r.width*.48,y:r.y-box.y+r.height*.43,c:colors[party[i].pet]}
  })
  if(!on||done||low)paint(done?8:-1)
 }
 function light(x,y,r,color,alpha=1){
  if(r<.01||alpha<=0)return
  g.globalAlpha=clamp(alpha)
  const fill=g.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,color);fill.addColorStop(1,color+'00')
  g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2)
 }
 function gem(x,y,r,rotation,color,alpha=1){
  g.globalAlpha=clamp(alpha);g.beginPath()
  for(let i=0;i<16;i++){
   const a=i*tau/16+rotation,L=r*[1,.23,.64,.23][i%4]
   g.lineTo(x+L*Math.cos(a),y+L*Math.sin(a))
  }
  g.closePath();g.fillStyle=color;g.fill()
 }
 function paint(t){
  const x=w/2,y=h*.373
  g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter'
  if(t<0){
   light(x,y,size*.102,'#58a4ff',.5);gem(x,y,size*.03,0,'#b4c4ff')
   return
  }
  for(const [i,p] of points.entries()){
   const phase=t*.45-i*.34/points.length
   if(phase<0||phase>1.86)continue
   light(p.x,p.y,size*.11,p.c,smooth(phase*7)*(1-smooth(phase))*.55)
   const end=Math.min(1,phase)
   for(let k=0;k<60;k++){
    const f=end-k*.007
    if(f<0)break
    const c=smooth(f),sway=Math.sin(f*Math.PI)
    const along=x*c+p.x*(1-c)+Math.cos(f*7+i*2.4)*size*.14*sway
    const up=y*c+p.y*(1-c)-size*.2*sway
    const opacity=(1-k/60)*(1-smooth((phase-1)*1.3))
    light(along,up,size*(.006+.003*(k%2)),p.c,.8*opacity)
    if(k===0)gem(along,up,size*.027,t*.6,p.c,opacity)
    else if(k%6===0)gem(along+Math.cos(i+k)*size*.024,up+Math.sin(k)*size*.018,size*.008,0,'#fff6dc',opacity)
   }
  }
  const burst=smooth((t-2.1)/.9),rise=smooth((t-1.3)/2.4)
  const pulse=burst*(1-smooth((t-2.6)/2))
  const R=size*(.028+rise*.087+pulse*.07)
  light(x,y,R*3,'#fecb65',.4+rise*.35)
  light(x,y,R*1.45,'#ffba52',.65)
  const drift=smooth((t-2.5)/5.4)
  for(let i=0;i<130&&burst>0;i++){
   const a=i*2.39996,dist=burst*(.14+.3*((i*37)%83)/83)+drift*.035
   const u=x+Math.cos(a)*dist*size*1.35,v=y+Math.sin(a)*dist*size+drift*size*.04
   gem(u,v,(.002+(i%6)*.0019)*size,(i%4)*.23,colors[i%5],burst*(.63+.35*Math.cos(i+t*2.5)))
  }
  for(let j=0;j<3;j++){
   g.globalAlpha=burst*(.53-j*.11);g.strokeStyle='#ffebb0';g.lineWidth=1
   g.beginPath();g.ellipse(x,y,size*(.14+j*.021),size*(.14+j*.021),0,0,tau);g.stroke()
  }
  points.forEach((p,i)=>{
   const a=-tau/4+i*tau/points.length+drift*tau,R=size*.179
   const cx=x+Math.cos(a)*R,cy=y+Math.sin(a)*R
   light(cx,cy,.024*size,p.c,burst)
   gem(cx,cy,.017*size,a,p.c,burst)
  })
  gem(x,y,R*1.33,t*.13,'#ffab3e',.65)
  gem(x,y,R,0,'#fff0b1')
  gem(x,y,R*.7,t*.4,'#ffffff')
 }
 function tick(now){
  const t=(now-epoch)/1000
  paint(t)
  if(t>=3.3&&!done)finish()
  if(t<8)frame=requestAnimationFrame(tick)
 }
 function finish(){
  done=true
  scene.classList.add('awakened')
  arrange(2)
  story.innerHTML='<h1>The Winter Star is awake!</h1><p>Your companions learned Star weaving together.</p>'
  scene.querySelector('[role=status]').textContent='The Winter Star is awake!'
  foot.innerHTML=`<button class="rl-btn" data-end="wish">${icon('refresh')} Again</button><button class="au-primary" data-end="leave">Back to class</button>`
  if(!low)api.chime('magic')
 }
 function play(){
  cancelAnimationFrame(frame);done=false;on=true
  arrange(0);fit()
  scene.classList.remove('awakened');scene.classList.add('playing');story.replaceChildren()
  foot.innerHTML='<button class="rl-btn" data-end="skip">Skip</button>'
  api.music(state,'hatch')
  if(low){finish();paint(8);return}
  epoch=performance.now();frame=requestAnimationFrame(tick)
 }
 function click(e){
  const key=e.target.closest('[data-end]')?.dataset.end
  if(key==='leave')return api.go('trail')
  if(key==='wish')play()
  if(key==='skip'){cancelAnimationFrame(frame);finish();paint(8)}
  if(key==='sound'){
   state.sound=!state.sound
   if(!preview)api.save()
   btn(key).innerHTML=icon(state.sound?'sound':'mute')
   btn(key).setAttribute('aria-pressed',state.sound)
   if(!state.sound)api.music(state,'mute')
   else if(on)api.music(state,'hatch')
   else api.chime()
  }
 }
 function visibility(){
  if(document.hidden)hiddenAt=performance.now()
  else if(hiddenAt!=null){epoch+=performance.now()-hiddenAt;hiddenAt=null}
 }
 arrange(0);fit()
 const observer=new ResizeObserver(fit);observer.observe(scene)
 scene.addEventListener('click',click)
 document.addEventListener('visibilitychange',visibility)
 return ()=>{observer.disconnect();cancelAnimationFrame(frame);api.music(state,'fade');document.removeEventListener('visibilitychange',visibility)}
}
