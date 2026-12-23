// SPARKADE · Lanterns. All sound comes from recorded, same-origin MP3 files.
// Start on a real gesture, never in the separate projection window.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const alive=()=>!!document.querySelector('spark-sound')&&!document.hidden
const clips={turn:'touch',tab:'touch',style:'touch',save:'reward',care:'reward',egg:'arrival',hatch:'arrival',
 award:'reward',undo:'touch',card:'touch',castle:'arrival',timer:'arrival'}
function makePlayer(){
 const key='sparkade-mix-19'
 let old
 try{old=JSON.parse(localStorage.getItem(key)||localStorage.getItem('sparkade-sounds-v1'))}catch{}
 const level=(n,d)=>Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):d
 const prefs={music:level(old?.music,28),effects:level(old?.effects,60),muted:old?.muted===true,enabled:old?.enabled!==false,sparkles:old?.sparkles!==false}
 const cache=new Map(),active=new Set(),notify=new Set()
 let ctx,score,fx,loop,starting=false,failed='',last=-Infinity,started=false,meter,ticket=0
 const update=()=>{for(const fn of notify)fn()}
 function state(){
  return {...prefs,playing:!!loop&&ctx?.state==='running'&&alive()&&!prefs.muted&&prefs.music>0,
    loading:starting,error:failed,waiting:!started||ctx?.state!=='running'}
 }
 const want=()=>prefs.enabled&&prefs.music>0&&!prefs.muted&&alive()
 function load(id){
  if(!cache.has(id)){
   const file=new URL('./audio-19/'+id+'.mp3',import.meta.url)
   const task=fetch(file).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(bytes=>ctx.decodeAudioData(bytes))
   cache.set(id,task)
   task.catch(()=>cache.delete(id))
  }
  return cache.get(id)
 }
 function stopMusic(){
  ticket++;starting=false
  if(loop){loop.stop();loop.disconnect();loop=null}
 }
 function suspend(){
  if(ctx?.state==='running')ctx.suspend().catch(()=>{})
  for(const node of active){try{node.stop()}catch{}}
  active.clear();update()
 }
 function sync(){
  if(!ctx)return
  score.gain.setTargetAtTime(prefs.muted?0:prefs.music/100,ctx.currentTime,.025)
  fx.gain.setTargetAtTime(prefs.muted?0:prefs.effects/100,ctx.currentTime,.008)
  if(!want()){
    if(!prefs.enabled||!prefs.music||prefs.muted)stopMusic()
    update();return
  }
  if(loop||starting||!started||ctx.state!=='running'){update();return}
  const own=++ticket
  starting=true;update()
  load('lanterns').then(buffer=>{
   if(own!==ticket)return
   starting=false
   if(!want()||ctx.state!=='running'){update();return}
   const source=ctx.createBufferSource()
   source.buffer=buffer;source.loop=true;source.connect(score);source.start()
   loop=source;failed='';update()
  }).catch(()=>{if(own===ticket){starting=false;failed='Music could not load. Tap Play music to try again.';update()}})
 }
 function prime(){
  if(prefs.muted||!alive()||(!prefs.effects&&!want()))return
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    score=ctx.createGain();fx=ctx.createGain()
    score.gain.value=prefs.music/100;fx.gain.value=prefs.effects/100
    meter=ctx.createAnalyser();meter.fftSize=512
    score.connect(meter);fx.connect(meter);meter.connect(ctx.destination)
    ctx.onstatechange=()=>{if(ctx.state==='running')sync();else update()}
   }
   started=true
   if(ctx.state!=='running')ctx.resume().then(sync,()=>{failed='Playback paused. Tap Play music to resume.';update()})
   if(prefs.effects)for(const id of ['touch','reward','arrival'])load(id).catch(()=>{})
   sync()
  }catch{failed='This browser could not start audio.';update()}
 }
 function change(changes){
  Object.assign(prefs,changes)
  try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
  failed=''
  if(prefs.muted){stopMusic();suspend()}
  else {prime();sync()}
  update()
 }
 async function chime(name){
  const id=clips[name]
  if(!id||!prefs.effects||prefs.muted||!alive())return false
  if(!ctx||ctx.state!=='running')prime()
  if(!ctx)return false
  const now=performance.now()
  if(id==='touch'&&now-last<90)return false
  last=now
  try{
   const buffer=await load(id)
   if(!alive()||prefs.muted||!prefs.effects||(id==='touch'&&performance.now()-now>600))return false
   if(id!=='touch')for(const node of active)if(node.buffer===buffer)node.stop()
   const node=ctx.createBufferSource();node.buffer=buffer;node.connect(fx);active.add(node)
   node.onended=()=>{node.disconnect();active.delete(node)}
   node.start()
   return true
  }catch{failed='Sound effect unavailable. Try Test chime again.';update();return false}
 }
 function detached(){if(!alive())suspend()}
 function wake(){if(started&&alive()&&!prefs.muted)prime()}
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
 window.addEventListener('pagehide',suspend)
 window.addEventListener('pageshow',wake)
 return {state,prime,change,chime,detached,wake,listen:fn=>{notify.add(fn);return ()=>notify.delete(fn)},
  signal(data){if(!meter||ctx.state!=='running')return 0;meter.getFloatTimeDomainData(data);let peak=0;for(const v of data)peak=Math.max(peak,Math.abs(v));return Math.min(1,peak*7)}}
}
const channel=Symbol.for('sparkade.ambience.v19')
let parentPlayer
try{if(parent!==window&&parent.location.origin===location.origin)parentPlayer=parent[channel]}catch{}
const player=parentPlayer||makePlayer()
if(!parentPlayer)window[channel]=player
const symbols={
  pause:'M8 5h2v14H8zM15 5h2v14h-2z',
  music:'M8 17V6l12-3v11M8 9l12-3M8 17a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M20 14a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0',
  effect:'M11 4 6 9H3v6h3l5 5ZM15 9q3 3 0 6M18 5q7 7 0 14',
  muted:'M11 4 6 9H3v6h3l5 5ZM16 9l6 6M16 15l6-6',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon:'M18 14A9 9 0 0 1 9 4 9 9 0 1 0 20 14ZM17 2v6m-3-3h6',
  off:'M7 7h10v10H7Z',
  close:'M6 6l12 12m0-12L6 18'
};
function icon(key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',symbols[key]);
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.append(path);
  return svg
}
function refresh(){
  const state=player.state();
  document.documentElement.dataset.sparkles=state.sparkles?'on':'off';
  document.querySelectorAll('spark-sound').forEach(el=>el.refresh?.(state))
}
function playMusic(){
 const s=player.state()
 if(s.playing||s.loading)player.change({enabled:false})
 else player.change({muted:false,enabled:true,music:s.music||28})
}
function panel(openedBy){
 const d=document.createElement('dialog')
 d.className='am-panel';d.setAttribute('aria-labelledby','am-title')
 d.innerHTML=`
 <div class="am-head"><h2 id="am-title">Sound &amp; magic</h2><button type="button" aria-label="Close sound settings"></button></div>
 <div class="am-piece"><strong>Castle lanterns</strong><meter min="0" max="1" value="0" aria-label="Audio output"></meter></div>
 <div class="am-tracks"><button type="button" class="am-play"></button><button type="button" class="am-test">Test chime</button></div>
 <label for="am-music">Music<output></output><input type="range" min="0" max="100" id="am-music" data-level="music" aria-label="Music"></label>
 <label for="am-fx">Sound effects<output></output><input type="range" min="0" max="100" id="am-fx" data-level="effects" aria-label="Sound effects"></label>
 <label class="am-stars"><input type="checkbox">Magic sparkles</label>
 <p role="status"></p>
 <div class="am-actions"><button type="button"></button><button type="button">Done</button></div>`
 const $=q=>d.querySelector(q),play=$('.am-play'),test=$('.am-test'),close=$('.am-head button'),mute=$('.am-actions button'),stars=$('[type="checkbox"]')
 const levels=d.querySelectorAll('[data-level]'),note=$('[role="status"]'),meter=$('meter')
 function update(){
  const s=player.state()
  for(const input of levels){
   const val=s[input.dataset.level]
   input.value=String(val);input.previousElementSibling.textContent=val+'%'
   input.setAttribute('aria-valuetext',val+' percent')
  }
  play.setAttribute('aria-pressed',String(!!s.playing))
  play.textContent=s.loading?'Loading…':s.playing?'Pause music':'Play music'
  stars.checked=s.sparkles&&!reduced.matches;stars.disabled=reduced.matches
  mute.textContent=s.muted?'Restore sound':'Mute all'
  note.textContent=s.error||(s.muted?'All sound is muted.':s.loading?'Loading castle music…':s.playing?'Castle music is playing.':!s.effects?'Music and effects are off.':'Effects are on. Play music to hear the castle theme.')
 }
 mute.onclick=()=>player.change({muted:!player.state().muted})
 stars.onchange=()=>{player.change({sparkles:stars.checked});if(stars.checked)spray('style',stars)}
 play.onclick=playMusic
 test.onclick=()=>{player.change({muted:false,effects:player.state().effects||60});player.chime('award')}
 for(const input of levels){
  const k=input.dataset.level
  input.oninput=()=>player.change({[k]:Number(input.value),muted:false,...k==='music'?{enabled:Number(input.value)>0}:{}})
  if(k==='effects')input.onchange=()=>player.chime('award')
 }
 close.append(icon('close'));close.onclick=$('.am-actions button:last-child').onclick=()=>d.close()
 const release=player.listen(update),data=new Float32Array(512)
 const timer=setInterval(()=>meter.value=player.signal(data),100)
 d.onclose=()=>{clearInterval(timer);release();d.remove();if(openedBy.isConnected)openedBy.focus({preventScroll:true})}
 document.body.append(d);update();d.showModal()
}
class SparkSound extends HTMLElement{
 connectedCallback(){
  if(!this.controls){
   const music=document.createElement('button'),settings=document.createElement('button')
   music.type=settings.type='button'
   music.className='am-trigger am-track-action'
   settings.className='am-trigger am-options'
   settings.setAttribute('aria-haspopup','dialog')
   settings.setAttribute('aria-label','Sound & magic')
   settings.onclick=()=>{player.prime();panel(settings)}
   music.onclick=playMusic
   this.controls={music,settings};this.append(music,settings)
  }
  this.unsubscribe=player.listen(()=>this.refresh(player.state()))
  this.refresh(player.state())
  queueMicrotask(()=>{if(this.isConnected)player.wake()})
 }
 disconnectedCallback(){this.unsubscribe?.();if(!parentPlayer)queueMicrotask(player.detached)}
 refresh(s){
  if(!this.controls)return
  const {music,settings}=this.controls
  const off=s.muted||(!s.effects&&!s.playing)
  const label=s.muted?'Unmute music':s.loading?'Loading…':s.playing?'Pause music':'Play music'
  const status=[label,off,s.playing,s.sparkles,s.error].join('|')
  if(status===this.status)return
  this.status=status
  music.title=label;music.setAttribute('aria-label',label);music.setAttribute('aria-pressed',String(s.playing))
  music.dataset.sound=s.playing?'music':'effect'
  const span=document.createElement('span');span.textContent=label
  music.replaceChildren(icon(s.playing?'pause':'music'),span)
  settings.title=s.error||(s.muted?'Sound muted · Settings':'Sound, volume and effects')
  settings.dataset.sound=off?'muted':'effect';settings.replaceChildren(icon(off?'muted':'effect'))
  document.documentElement.dataset.sparkles=s.sparkles?'on':'off'
 }
}
customElements.define('spark-sound',SparkSound);refresh()
// Screen-space sparkles use only the last button position, never field contents or student data.
let lastPoint,previous='';
let lastBurst=0,lastTrigger=-Infinity;
function spray(kind,target){
  const now=performance.now();
  if(!player.state().sparkles||reduced.matches||document.hidden||now-lastBurst<85)return;
  const grand=kind==='hatch'||kind==='egg'||kind==='award';
  const rect=target?.getBoundingClientRect();
  const xy=rect?{x:rect.left+rect.width/2,y:rect.top+rect.height/2}:now-(lastPoint?.time??-Infinity)<1700?lastPoint:{x:innerWidth/2,y:innerHeight*.46};
  const holder=document.createElement('span');holder.className='am-shimmer';holder.setAttribute('aria-hidden','true');
  const count=grand?15:7;
  const colors=grand?['#fff1be','#ffcf59','#fff','#a9fcff']:['#ffdc79','#d3feff','#fff'];
  for(let i=0;i<count;i++){
    const shard=document.createElement('i');
    const angle=(i+Math.random()*.65)*Math.PI*2/count;
    const distance=(grand?60:28)*(1+Math.random());
    const style=shard.style;
    style.setProperty('--sx',Math.cos(angle)*distance+'px');
    style.setProperty('--sy',Math.sin(angle)*distance-24+'px');
    style.setProperty('--delay',Math.random()*105+'ms');
    style.setProperty('--size',(grand?9:5)+Math.random()*9+'px');
    style.left=xy.x+'px';style.top=xy.y+'px';style.background=colors[i%colors.length];
    holder.append(shard)
  }
  (Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.body).append(holder);
  lastBurst=now;setTimeout(()=>holder.remove(),980)
}
function trigger(name,target){
  if(!Object.hasOwn(clips,name)||!alive())return;
  const now=performance.now();
  if(previous===name&&now-lastTrigger<150)return;
  previous=name;lastTrigger=now;
  player.chime(name);
  if(['award','egg','hatch','care','style','save','castle'].includes(name))spray(name,target)
}
document.addEventListener('sparkade:effect',e=>trigger(e.detail));
document.addEventListener('click',e=>{
 if(!e.isTrusted||!alive())return
 const b=e.target.closest?.('button,a')
 if(!b||b.disabled||b.closest('spark-sound,.am-panel,.schoolGate,.sj-wait'))return
 const rect=b.getBoundingClientRect()
 lastPoint={x:e.detail?e.clientX:rect.left+rect.width/2,y:e.detail?e.clientY:rect.top+rect.height/2,time:performance.now()}
 player.prime()
 if(b.matches('.st-pick,.pw-levels button,.aTile'))trigger('style',b)
 else if(b.matches('.sc-person,.tb-gold')&&b.closest('.tb-heading,.sc-show'))trigger('castle',b)
 else if(b.matches('.pw-visit-pet'))trigger('care',b)
 else trigger('turn',b)
},true)
