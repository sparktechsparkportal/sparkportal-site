// SPARKADE music box. Two original scores, played by the browser with no audio downloads.
// All signal paths are opt-in. No note is scheduled before a user gesture.
const library = {
  sun: {
    beat:60/95, stepCount:6,
    // Six eighth notes per measure. Low harp on the downbeat, answering bells in the upper voice.
    chords:[
      [50,57,62,66,69],[45,52,61,64,69],[47,54,62,66,71],[43,50,59,62,69],
      [40,47,59,64,67],[42,49,57,62,66],[43,50,59,62,67],[45,52,61,64,69],
      [50,57,62,66,69],[49,57,61,64,69],[47,54,62,66,71],[43,50,59,62,69],
      [40,47,59,64,67],[45,52,61,64,69],[50,57,62,66,69],[45,52,61,64,69]
    ],
    melody:[
      [74,0,78,81,0,78],[76,0,73,0,69,0],[71,74,78,0,76,74],[71,0,0,0,69,71],
      [76,0,79,78,0,76],[74,0,69,0,66,0],[67,71,74,0,76,79],[76,0,73,0,0,0],
      [74,0,78,81,0,86],[85,0,81,0,76,0],[78,81,83,0,81,78],[79,0,74,0,71,0],
      [76,0,71,74,0,76],[73,76,81,0,79,76],[78,0,74,0,0,0],[0,0,0,0,69,73]
    ]
  },
  moon: {
    beat:60/64, stepCount:8,
    chords:[
      [48,55,60,64,71],[43,50,59,62,69],[45,52,60,64,67],[41,48,57,60,67],
      [38,45,57,60,65],[40,47,55,59,64],[41,48,57,60,67],[43,50,59,62,67],
      [45,52,60,64,67],[40,47,55,59,64],[41,48,57,60,67],[48,55,60,64,71],
      [38,45,57,60,65],[43,50,59,62,69],[48,55,60,64,67],[43,50,59,62,67]
    ],
    melody:[
      [76,0,0,74,0,72,0,0],[71,0,0,0,67,0,0,0],[69,0,72,0,76,0,79,0],[0,0,0,0,0,0,0,0],
      [77,0,0,76,74,0,0,0],[71,0,0,0,0,67,0,0],[69,0,72,0,0,0,74,0],[0,0,0,0,0,0,0,0],
      [81,0,0,79,76,0,0,0],[71,0,0,0,0,74,0,0],[72,0,69,0,67,0,65,0],[64,0,0,0,0,0,0,0],
      [65,0,0,69,72,0,0,0],[74,0,71,0,0,0,67,0],[72,0,0,0,0,0,0,0],[0,0,0,0,0,0,71,74]
    ]
  }
};
const motifs = {
  turn:[74], tab:[71,78], style:[78,85], save:[74,78,81], care:[76,79,83],
  egg:[69,74,78,81], hatch:[62,69,74,78,81,86,90], award:[74,81,86], undo:[69,65],
  card:[69,76], castle:[62,69,78,81]
};
const key='sparkade-sounds-v1';
const clamp=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):fallback;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const alive=()=>document.querySelector('spark-sound')&&!document.hidden;

function makePlayer(){
  let stored;
  try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  // Music selection belongs to this visit. Only volume, quiet and sparkle preferences persist.
  const prefs={track:'off',music:clamp(stored?.music,32),effects:clamp(stored?.effects,38),muted:stored?.muted===true,sparkles:stored?.sparkles!==false};
  let context,master,effects,score,timer,next=0,step=0,playing='',lastEffect=-Infinity,unavailable=false;
  const waves={};
  function volume(node,level){
    node.gain.cancelScheduledValues(context.currentTime);
    node.gain.setTargetAtTime(level,context.currentTime,.022)
  }
  function bus(out,level){
    const v=context.createGain();v.gain.value=level;v.connect(out);return v
  }
  function open(){
    if(!alive())return false;
    if(unavailable)return false;
    if(!context){
      try{
        context=new (window.AudioContext||window.webkitAudioContext)();
        master=bus(context.destination,.75);
        effects=bus(master,prefs.effects/100);
        // Distinct envelopes and harmonic mixes for fingerpicked harp, bowed strings and celesta.
        for(const [name,profile] of Object.entries({harp:[0,1,.24,.09,.015],pad:[0,1,.10,.04],glass:[0,1,.31,.038,.045,0,.023]})){
          waves[name]=context.createPeriodicWave(new Float32Array(profile.length),Float32Array.from(profile))
        }
      }catch{unavailable=true;return false}
    }
    if(context.state!=='running')context.resume().catch(()=>{unavailable=true});
    return !unavailable
  }
  function note(target,midi,at,duration,level,voice='glass',pan=0){
    const osc=context.createOscillator(),env=context.createGain();
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.value=440*2**((midi-69)/12);
    const attack=voice==='pad'?.35:voice==='harp'?.022:.009;
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(level,at+attack);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    env.gain.linearRampToValueAtTime(0,at+duration+.03);
    osc.connect(env);
    if(pan&&context.createStereoPanner){
      const p=context.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(target)
    }else env.connect(target);
    osc.start(at);osc.stop(at+duration+.05)
  }
  function schedule(){
    if(!playing||document.hidden||context.state!=='running')return;
    const {beat,stepCount,chords,melody}=library[playing],night=playing==='moon';
    const now=context.currentTime;
    if(next<now-.1)next=now+.04; // Never dump missed notes after a sleeping tab.
    while(next<now+.42){
      const i=step%stepCount,bar=Math.floor(step/stepCount)%chords.length;
      const chord=chords[bar],lead=melody[bar][i],cycle=Math.floor(step/(stepCount*chords.length));
      const at=Math.max(next,now+.004);
      if(i===0){
        note(score,chord[0],at,beat*3.3,.137,'harp',-.13);
        if(night||bar%2===0){
          note(score,chord[1],at,beat*4.6,.051,'pad',-.29);
          note(score,chord[3],at,beat*4.2,.034,'pad',.28)
        }
      }
      const pick=(night?[1,2,3,4,0,3,2,4]:[0,1,2,3,4,3])[i];
      if(pick)note(score,chord[pick],at+.008,beat*(night?2.8:1.8),i%2?.058:.072,'harp',i%2?.27:-.26);
      if(lead)note(score,lead,at,beat*(night?3.7:2.2),i===0?.111:.083,'glass',.09);
      if(cycle%2&&!lead&&i===stepCount-1)note(score,chord[4]+12,at,beat*2,.03,'glass',-.28);
      step++;next+=beat/2
    }
  }
  function stop(){
    if(!playing)return;
    clearInterval(timer);timer=0;playing='';
    const old=score;
    volume(old,0);
    setTimeout(()=>old.disconnect(),230)
  }
  function sync(){
    if(!context||unavailable)return;
    volume(master,prefs.muted?0:.75);
    volume(effects,prefs.effects/100);
    const wanted=prefs.muted||!prefs.music?'off':prefs.track;
    if(wanted!==playing){
      stop();
      if(wanted!=='off'){
        playing=wanted;score=bus(master,0);step=0;next=context.currentTime+.05;
        timer=setInterval(schedule,115);schedule()
      }
    }
    if(playing)volume(score,prefs.music/100)
  }
  function change(updates){
    Object.assign(prefs,updates);
    const {music,effects,muted,sparkles}=prefs;
    try{localStorage.setItem(key,JSON.stringify({music,effects,muted,sparkles}))}catch{}
    if(!muted&&(prefs.track!=='off'||effects))open();
    sync();refresh()
  }
  function chime(name){
    if(!Object.hasOwn(motifs,name)||!context||unavailable||prefs.muted||!prefs.effects||!alive())return;
    const now=context.currentTime;
    if(now-lastEffect<.068)return;
    lastEffect=now;
    const major=['award','hatch','egg','castle'].includes(name);
    motifs[name].forEach((key,i)=>note(effects,key,now+.004+i*(major?.091:.053),major?.91:.43,major?.16:.105,name==='undo'||name==='turn'?'harp':'glass',i%2?.1:-.1))
  }
  function suspend(){
    if(!context)return;
    clearInterval(timer);timer=0;
    if(context.state!=='closed')context.suspend().catch(()=>{})
  }
  function wake(){
    if(context&&alive()&&!prefs.muted){
      open();
      if(playing&&!timer){timer=setInterval(schedule,115);schedule()}
    }
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake());
  window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',wake);
  return {
    state:()=>({...prefs,unavailable}),chime,change,
    prime(){if(!prefs.muted&&(prefs.effects||prefs.track!=='off'))open()},
    detached(){if(!document.querySelector('spark-sound')){stop();prefs.track='off';suspend()}}
  }
}

// A same-origin embedded activity uses the teacher's mixer. Opening one cannot stack a second track.
const channel=Symbol.for('sparkade.ambience.v1');
let parentPlayer;
try{if(parent!==window&&parent.location.origin===location.origin)parentPlayer=parent[channel]}catch{}
const player=parentPlayer||makePlayer();
if(!parentPlayer)window[channel]=player;

const symbols={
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
function panel(openedBy){
  const d=document.createElement('dialog');
  d.className='am-panel';d.setAttribute('aria-labelledby','am-title');
  d.innerHTML=`
    <div class="am-head"><h2 id="am-title">Sound &amp; magic</h2><button type="button" aria-label="Close sound settings"></button></div>
    <h3>Castle music <span lang="ko">배경 음악</span></h3>
    <div class="am-tracks" role="group" aria-label="Castle music">
      <button type="button" data-track="off">Off</button>
      <button type="button" data-track="sun">Sunlit waltz</button>
      <button type="button" data-track="moon">Moon garden</button>
    </div>
    <label for="am-music">Music <span lang="ko">음악</span><output></output><input type="range" min="0" max="100" id="am-music" data-level="music" aria-label="Music · 음악"></label>
    <label for="am-fx">Sound effects <span lang="ko">효과음</span><output></output><input type="range" min="0" max="100" id="am-fx" data-level="effects" aria-label="Sound effects · 효과음"></label>
    <label class="am-stars"><input type="checkbox">Magic sparkles <span lang="ko">반짝임</span></label>
    <p role="status"></p>
    <div class="am-actions"><button type="button"></button><button type="button">Done</button></div>`;
  const close=d.querySelector('.am-head button'),mute=d.querySelector('.am-actions button');
  const stars=d.querySelector('[type="checkbox"]');
  const levels=d.querySelectorAll('[data-level]'),tracks=d.querySelectorAll('[data-track]');
  const note=d.querySelector('[role="status"]');
  function update(changes){
    if(changes)player.change(changes);
    const s=player.state();refresh();
    for(const button of tracks)button.setAttribute('aria-pressed',String(button.dataset.track===s.track));
    for(const input of levels){
      input.value=String(s[input.dataset.level]);
      input.previousElementSibling.textContent=input.value+'%';
      input.setAttribute('aria-valuetext',input.value+' percent')
    }
    stars.checked=s.sparkles&&!reduced.matches;stars.disabled=reduced.matches;
    mute.textContent=s.muted?'Restore sound':'Mute all';
    note.textContent=s.unavailable?'Audio is unavailable in this browser.':s.muted?'All sound is muted.':reduced.matches?'Reduced motion is on.':s.track==='off'?'Choose a tune to start the music.':'Music plays for this visit.'
  }
  for(const b of tracks){
    const track=b.dataset.track;
    b.prepend(icon(track));b.onclick=()=>update(track==='off'?{track}:{track,muted:false,music:player.state().music||32})
  }
  for(const input of levels){
    const k=input.dataset.level;
    input.oninput=()=>update({[k]:Number(input.value),muted:false});
    if(k==='effects')input.onchange=()=>player.chime('style')
  }
  mute.onclick=()=>update({muted:!player.state().muted});
  stars.onchange=()=>{update({sparkles:stars.checked});if(stars.checked)spray('style',stars)};
  close.append(icon('close'));close.onclick=d.querySelector('.am-actions button:last-child').onclick=()=>d.close();
  d.onclose=()=>{d.remove();if(openedBy.isConnected)openedBy.focus({preventScroll:true})};
  document.body.append(d);update();d.showModal()
}
class SparkSound extends HTMLElement{
  connectedCallback(){
    if(!this.button){
      const b=document.createElement('button');
      b.type='button';b.className='am-trigger';b.setAttribute('aria-haspopup','dialog');
      b.onclick=()=>panel(b);this.button=b;this.append(b)
    }
    this.refresh(player.state())
  }
  disconnectedCallback(){if(!parentPlayer)queueMicrotask(player.detached)}
  refresh(s){
    if(!this.button)return;
    const muted=s.muted||(!s.effects&&(!s.music||s.track==='off'));
    const mode=muted?'muted':s.track==='off'||!s.music?'effect':'music';
    const label='Sound & magic · 소리 설정'+(muted?' · Muted':'');
    this.button.setAttribute('aria-label',label);this.button.title=label;
    this.button.dataset.sound=mode;
    const name=document.createElement('span');name.textContent='Sound';
    this.button.replaceChildren(icon(mode),name)
  }
}
customElements.define('spark-sound',SparkSound);refresh();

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
  if(!Object.hasOwn(motifs,name)||!alive())return;
  const now=performance.now();
  if(previous===name&&now-lastTrigger<150)return;
  previous=name;lastTrigger=now;
  player.chime(name);
  if(['award','egg','hatch','care','style','save','castle'].includes(name))spray(name,target)
}
document.addEventListener('sparkade:effect',e=>trigger(e.detail));
document.addEventListener('click',e=>{
  if(!e.isTrusted||!alive())return;
  const b=e.target.closest?.('button,a');
  if(!b||b.disabled||b.closest('spark-sound,.am-panel,.schoolGate,.sj-wait'))return;
  const rect=b.getBoundingClientRect();
  lastPoint={x:e.detail?e.clientX:rect.left+rect.width/2,y:e.detail?e.clientY:rect.top+rect.height/2,time:performance.now()};
  player.prime();
  if(b.matches('.st-pick,.pw-levels button,.aTile'))trigger('style',b);
  else if(b.matches('.pw-tab,.pw-talk,.st-tab,.sc-time,.cd-activities,.pw-wallet,.cd-open,.cd-castle'))trigger('tab',b);
  else if(b.matches('.sc-person'))trigger('castle',b);
  else if(b.matches('.pw-visit-pet'))trigger('care',b);
  else if(b.matches('.tile,.pick'))trigger('card',b);
  else if(b.matches('.pw-prev,.pw-next,.sc-prev,.sc-next,.cd-filter'))trigger('turn',b)
},true);
