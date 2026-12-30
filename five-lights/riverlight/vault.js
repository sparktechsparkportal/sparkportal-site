import {light,lanterns} from './spells.js'
// No microphones or classroom recordings. A teacher confirms each word as heard.
export const cases=[
 ['compass','north,needle,map,direction,lost','explorer','I travel to places few people have seen. What kind of person am I?','Find the path to the castle.','The path appears between the trees.'],
 ['kettle','boil,handle,steam,pour,tea','whistle','When the water is ready, I make a high sound. What is that sound?','Wake the sleeping kitchen.','The kitchen fills with warm golden mist.'],
 ['shadow','light,shape,follow,dark,ground','sunset','As the sun goes down, I stretch across the road. What time of day is it?','Find the visitor with no footsteps.','A hidden door appears on the wall.'],
 ['ladder','climb,steps,paint,roof,tall','rung','I am one crosspiece under your foot. What am I called?','Reach the lantern above the gate.','The lantern lights the whole courtyard.'],
 ['thermometer','fever,degrees,glass,sick,heat','temperature','I am the number that shows how warm or cold something is. What am I?','Check on a shivering dragon.','The dragon curls up by the fire.'],
 ['pocket','jeans,coins,keys,hand,carry','wallet','I fold up and hold money and cards. What am I?','Search for the missing silver key.','The key turns in a very old lock.'],
 ['echo','sound,cave,reply,voice,hill','mountain','My peak can be covered in snow. A shout may come back from my rocky sides. What am I?','Call across the sleeping valley.','A voice calls back from the other side.'],
 ['anchor','boat,heavy,stop,chain,sea','harbor','Ships come here for shelter from a storm. What place am I?','Keep the last ship from drifting away.','The crew can step safely onto the pier.']
].map(([word,list,bonus,hint,story,finish])=>({word,list:list.split(','),bonus,hint,story,finish}))
const penalties=['Acting or pointing','Spelling or letter hint','Secret word or early clue','Incomplete sentence','Grammar mistake']
export const net=r=>r.base*(r.extra?2:1)-r.fouls.length
const tag=t=>`<div class="rl-eyebrow">${t}</div>`
const b=(id,text,cls='rl-btn',attrs='')=>`<button type="button" data-v="${id}" class="${cls}" ${attrs}>${text}</button>`
const gold=(id,text)=>b(id,text,'au-primary')
const clock=t=>String(Math.floor(Math.ceil(t/1000)/60)).padStart(2,'0')+':'+String(Math.ceil(t/1000)%60).padStart(2,'0')
export function mount(root,api){
 const {state:s,icon,hero,crest,save,chime,escape:esc,go,present}=api,day=api.daily()
 api.immersive(true)
 const wed=api.eventScope?api.eventMemory.ship:s.date.endsWith('13'),cards=cases.slice(wed?4:0,wed?8:4)
 const prior=wed?(api.eventScope?api.eventMemory.towerCases:s.daily['2027-01-11']):null
 let game=day.vault,overlay=game&&game.phase!=='score'?'paused':'',current=day.caseIndex||0,detective=present()[(day.attempts.length+(prior?.attempts.length||0))%present().length],deadline=0
 // A previous build allowed unordered taps and a shortcut to the score.
 // Carry over only consecutively confirmed words from an unfinished case.
 if(game&&game.rules!==2){
  const spoken=[]
  while(spoken.length<5&&game.heard.includes(spoken.length))spoken.push(spoken.length)
  Object.assign(game,{rules:2,heard:spoken,base:0,extra:false,phase:spoken.length===5?'invite':'clues'})
  overlay='paused'
 }
 // Reopen a paused case only with a detective who is here today.
 if(api.eventScope&&game){
  if(present().includes(game.detective))game.ids=present()
  else {delete day.vault;game=null;overlay='';api.toast('Choose a new detective to restart this case.')}
 }
 let last=performance.now(),touched=last,disposed=false
 const previous=day.lastDetective??prior?.lastDetective
 if(previous!=null)detective=present().find(i=>i>previous)??present()[0]
 const active=()=>game?.ids??present()
 const seat=id=>id===-1?'Teacher':api.eventScope?'Seat '+(id+1):esc(s.players[id].name)
 const det=()=>seat(game?.detective??detective)
 const speaker=()=>{
  const group=active().filter(i=>i!==game.detective)
  return group.length?group[(game.heard.length+day.attempts.length)%group.length]:-1
 }
 const item=()=>cards[game?.index??current]
 const bonus=()=>day.custom?.[item().word]||item().bonus
 const clue=()=>day.cue?.[item().word]||item().hint
 const timer=()=>game?.phase==='bonus'?game.bonusMs:game?.ms
 const point=n=>n>0?'+'+n:String(n)
 function header(){
  const timed=game&&!['invite','score'].includes(game.phase)
  return `<header class="v-head">${overlay||game?.phase==='score'?'':game?b('pause',icon('pause')+' Pause'):b('exit',icon('left')+(api.arcade?' Arcade':api.lesson?' Lesson':api.eventScope?' Class':' Lesson'))}
   <div><strong>Word Detective</strong> ${timed?'<time>'+clock(timer())+'</time>':''}</div>
   <div>${overlay?'':b('rulebook',icon('book')+' Rules')}<span class="v-score">${day.dojo+(game?.phase==='score'?net(game):0)} game XP</span></div></header>`
 }
 const frame=(body,cls='')=>`<div class="v-wrap ${cls}">${header()}<div class="v-body">${body}</div></div>`
 function lobby(){
  const names=active()
  if(!names.length)return frame(`<section class="v-simple"><h1>Who’s here?</h1>${gold('class','Mark attendance')}</section>`)
  const complete=day.attempts.length===4
  const lights='<div class="v-stars" aria-label="'+day.solved.length+' of 4 lanterns lit">'+cards.map((_,i)=>'<i class="'+(day.solved.includes(i)?'lit':'')+'"></i>').join('')+'</div>'
  const credits=api.eventScope?`<a href="${new URL('./photos/credits.html',import.meta.url).href}" target="_blank" rel="noopener noreferrer">Photo credits</a>`:'<a href="./photos/credits.html">Photo credits</a>'
  return frame(`<section class="v-intro"><div class="v-art">${api.pet({stage:1,pet:wed?1:0},179,2)}${api.letters.map((key,j)=>`<i style="--n:${j}">${crest(key,56)}</i>`).join('')}</div>
   <div class="v-brief">${lights}${tag((wed?'The lost ship':'The lantern tower')+' · '+day.attempts.length+' / 4 cases')}
   <h1>${complete?day.solved.length===4?'The gates are open!':'The expedition is over':'Word Detective'}</h1>
   <p>${complete?'Your class earned '+day.dojo+' game XP. Which clue helped you most?':'Detective, turn away and listen for five clues. Say each answer in a full sentence. Then try the bonus word for double XP.'}</p>
   ${complete?'':`<div class="v-picks">${cards.map((_,i)=>b('case'+i,day.attempts.includes(i)?icon('check'):'Case '+(i+1),'v-choice','aria-pressed="'+(current===i)+'" '+(day.attempts.includes(i)?'disabled':''))).join('')}</div>
   <label>Detective <select aria-label="Detective" data-detective>${names.map(i=>'<option value="'+i+'" '+(i===detective?'selected':'')+'>'+seat(i)+'</option>').join('')}</select></label>`}
   <div class="rl-strip">${complete?gold('exit',api.arcade?'Back to arcade':api.lesson?'Back to lesson':api.eventScope?'Back to class':'Continue lesson'):gold('open','Start case '+icon('right'))}
   ${complete?b('replay','Play again'):b('class',api.arcade?'Seats':api.eventScope?'Attendance':'Seats')}</div>
   <p class="v-game-note">Five words in one sentence · 5 XP &nbsp; / &nbsp; All six · 10 XP<br>Game XP stays in Word Detective.</p><div class="v-fine">${b('edit','Edit bonuses','au-link')} ${credits} · ${api.eventScope?b('set','Switch to '+(wed?'The lantern tower':'The lost ship'),'au-link'):b('exit','Lesson menu','au-link')}</div>
   </div></section>`)
 }
 function rules(){
  return `<section class="v-simple v-rules">${tag('Word Detective')}<h1>How to play</h1>
   <ol><li>The detective faces away. Take turns describing the highlighted word in a full sentence. No acting, spelling or saying the word.</li>
   <li>The detective answers out loud. “The first forbidden word is …” Continue in order through the fifth word. The teacher confirms each answer.</li>
   <li>Try the 20-second bonus or skip it. The detective says “The bonus word is …”</li>
   <li>The detective turns around and makes one complete sentence using all five words for <b>5 XP</b> or all six for <b>10 XP</b>. The picture is the topic. It doesn’t count as a word.</li></ol>
   <small>Only the teacher confirms speech. Pause to record a penalty or skip a case. In a solo game, the teacher gives clues. Game XP stays here. School XP and Sparkles are unchanged.</small>
   ${gold('dismiss','Got it')}</section>`
 }
 function modals(){
  if(overlay==='rulebook')return rules()
  if(overlay==='edit')return `<section class="v-simple v-edit">${tag('Teacher · Keep this screen private')}<h1>Bonus words</h1><p>Change the word and its spoken hint together.${api.eventScope?' Changes last until you leave Word Detective.':''}</p>
  ${cards.map((c,i)=>`<label>${c.word}<input autocomplete="off" aria-label="Bonus ${i+1}" data-word="${i}" maxlength="32" value="${esc(day.custom?.[c.word]||c.bonus)}"><textarea autocomplete="off" aria-label="Hint ${i+1}" data-hint="${i}" maxlength="180">${esc(day.cue?.[c.word]||c.hint)}</textarea></label>`).join('')}
  <div class="rl-strip">${gold('update','Save changes')}${b('dismiss','Cancel')}</div></section>`
  if(overlay==='replay')return `<section class="v-simple"><h1>Play the four cases again?</h1><p>${api.eventScope?'This resets game XP for these four cases.':'This resets game XP for today’s four cases.'}</p>${gold('again','Restart cases')}${b('dismiss','Cancel')}</section>`
  if(overlay==='foul')return `<section class="v-simple">${tag('Grammar Police')}<h1>What did you catch?</h1><p>Subtract 1 game XP. Repeat the whole sentence correctly.</p>${penalties.map((v,i)=>b('mistake'+i,v+' · −1')).join('')}${b('dismiss','Cancel','au-link')}</section>`
  if(overlay==='stop')return `<section class="v-simple"><h1>Close this case?</h1><p>Only the current attempt and its points will be discarded.</p>${gold('discard','Discard attempt')}${b('resume','Keep playing')}</section>`
  if(overlay==='pass')return `<section class="v-simple"><h1>Skip this case?</h1><p>No sentence XP. Any recorded penalties still count.</p>${gold('skip','Skip this case')}${b('pause','Go back')}</section>`
  return `<section class="v-simple">${tag((api.eventScope?'Word Detective':det())+' · '+game.heard.length+' / 5 seals')}<h1>${timer()<=0?'Time’s up':'Time stands still'}</h1><p>${game.phase==='bonus'?'The bonus timer is paused.':game.phase==='sentence'?'The detective can face the screen for the final sentence.':'Keep the detective facing away until it’s time to make the sentence.'}</p>
  ${gold('resume',timer()<=0?'Add time & resume':'Resume case')}
  ${game.phase==='bonus'?b('miss','Skip bonus · Use five'):''}
  <div class="rl-strip">${b('foul','Record penalty · −1 XP')}${game.fouls.length?b('undoFoul','Undo penalty ('+game.fouls.length+')'):''}${b('pass','Skip case')}</div>
  ${b('exit',api.eventScope?'Leave for now':'Save & leave')}${b('stop','Close case','au-link')}</section>`
 }
 function play(){
  const c=item(),g=game,n=g.heard.length,phase=g.phase,full=n===5
  const words=g.extra?[...c.list,bonus()]:c.list
  const photo=new URL('./photos/'+c.word+'.webp',import.meta.url).href
  const image=`<div class="v-image" style="--glow:${n*4}px"><img src="${photo}" style="object-position:${c.word==='shadow'?'72%':'50%'} center" alt="${c.word==='echo'?'A cave where voices carry':c.word}"><span>${c.word}</span></div>`
  const seals=`<div class="v-orbit" aria-label="${n} of 5 seals lit">${api.letters.map((k,i)=>`<i class="${i<n?'v-lit'+(i===n-1?' recent':''):''}">${crest(k,42)}</i>`).join('')}</div>`
  const ordinal=['first','second','third','fourth','fifth']
  const tiles=`<ol class="v-words" aria-label="Words for this case">${c.list.map((w,i)=>
   `<li class="v-word ${i<n?'said':i===n?'current':''}"><span>${i<n?icon('check'):i+1}</span>${w}</li>`).join('')}
   ${phase==='sentence'&&!g.extra?'':`<li class="v-word v-sixth ${g.extra?'said':full?'current':''}"><span>${g.extra?icon('check'):'★'}</span>${full?esc(bonus()):'Bonus · 2×'}</li>`}</ol>`
  if(phase==='score')return `<section class="v-simple v-won">${tag('Case '+(g.index+1)+' · '+det())}
   <div class="v-photo">${image}${api.pet(s.players[g.detective].stage>0?s.players[g.detective]:{stage:1,pet:wed?1:0},115,2)}</div><h1>${g.base?c.finish:'Save the mystery for next time.'}</h1>
   <p>${g.base?(g.extra?'All six in one sentence · 5 × 2':'All five in one sentence · 5'):'Case skipped · 0'}${g.fouls.length?' · Penalties −'+g.fouls.length:''}</p>
   <strong class="v-total">${point(net(g))} game XP</strong>
   <p>“The clue that helped me most was … because …”</p>
   <div class="rl-strip">${gold('bank',day.attempts.length===3?'Finish all four cases':'Next detective')}${b('back','Go back')}</div></section>`
  let content
  if(phase==='clues')content=`<h1>Give a clue for <em>${c.list[n]}</em>.</h1>
    <p>${seat(speaker())}, describe it without saying it.</p>${tiles}
    <div class="v-line">${tag(det()+' says')}<blockquote>“The ${ordinal[n]} forbidden word is <b>${c.list[n]}</b>.”</blockquote></div>
    <div class="rl-strip">${gold('heard'+n,(n===4?'Confirm line & unlock bonus':'Confirm full line')+' '+icon('right'))}${n?b('undo','Undo last word','au-link'):''}</div>`
  if(phase==='invite')content=`<h1>Bonus word · <em>${esc(bonus())}</em></h1>
   <p>Make one sentence with five words for 5 XP, or try all six for 10 XP.</p>${tiles}
   <div class="rl-strip">${gold('beginBonus','Try bonus · 20s')}${b('miss','Skip bonus · Use five')}</div>
   ${b('undo','Undo fifth word','au-link')}`
  if(phase==='bonus')content=`<h1>Help ${det()} say <em>${esc(bonus())}</em>.</h1>
   <p>${seat(speaker())}, read this clue aloud.</p><blockquote>“${esc(clue())}”</blockquote>
   <div class="v-line">${tag(det()+' says')}<blockquote>“The bonus word is <b>${esc(bonus())}</b>.”</blockquote></div>
   <div class="rl-strip">${gold('extra','Confirm bonus line '+icon('right'))}${b('miss','Skip bonus · Use five')}</div>`
  if(phase==='sentence')content=`<h1>One sentence. All ${g.extra?'six':'five'} words.</h1>
    <p>${det()}, turn around. Use every word below in one complete sentence.</p>${tiles}
    <p class="v-check">Teacher, check the grammar and all ${words.length} words. If one is missing, have the detective start again.</p>
    <div class="rl-strip">${gold('sentence','Confirm all '+words.length+' · '+point((g.extra?10:5)-g.fouls.length)+' XP')}${b('back','Change bonus choice','au-link')}</div>`
  return `<section class="v-case ${full?'v-open':''}"><div class="v-left">${tag('Case '+(g.index+1)+' · '+(phase==='sentence'?'Face the screen':'Clue givers only'))}${image}${seals}
   <p class="v-story">${c.story}</p></div>
   <div class="v-right"><div class="v-badges">${tag('Detective · '+det())}<b>${phase==='clues'?n+' / 5 spoken':phase==='sentence'?(g.extra?'Bonus · 2× XP':'5 XP'):phase==='bonus'?'Bonus · 2× XP':'5 / 5 spoken'}</b></div>
   ${content}</div></section>`
 }
 function draw(){
  if(disposed)return
  root.innerHTML=overlay?frame(modals()):game?frame(play()):lobby()
  last=performance.now();window.scrollTo(0,0)
 }
 function win(base){
  game.base=base;game.returnPhase=game.phase;game.phase='score'
 }
 function pause(){if(game&&!overlay&&game.phase!=='score'){overlay='paused';save();draw()}}
 function tick(){
  const now=performance.now(),dt=now-last;last=now
  if(!game||overlay||disposed||['score','invite'].includes(game.phase))return
  const field=game.phase==='bonus'?'bonusMs':'ms'
  game[field]=Math.max(0,game[field]-dt)
  const el=root.querySelector('time')
  if(el)el.textContent=clock(timer())
  if(timer()<=0){pause();return}
  if(now-touched>1800){save();touched=now}
 }
 function event(e){
  const el=e.target.closest('[data-v]');if(!el||el.disabled||!root.contains(el)||root.inert)return
  const k=el.dataset.v,now=performance.now()
  if(now<deadline||document.hidden)return
  deadline=now+110
  const phase=game?.phase,source=el.getBoundingClientRect()
  let sound='tap'
  if(k==='exit'){save();go('trail');return}
  if(k==='class'){go('teacher');return}
  if(k==='set'&&api.eventScope&&!game){api.eventMemory.ship=!wed;save();go('vault');return}
  if(k==='rulebook'||k==='edit'||k==='foul'||k==='stop'||k==='replay'||k==='pass')overlay=k
  else if(k==='pause')overlay='paused'
  else if(k==='dismiss')overlay=overlay==='foul'||(game&&timer()<=0&&game.phase!=='score')?'paused':''
  else if(k==='resume'){
   if(timer()<=0){if(phase==='bonus')game.bonusMs=20000;else game.ms=60000}overlay=''
  }else if(k==='again'){
   day.attempts=[];day.solved=[];day.dojo=0;day.caseIndex=current=0;overlay=''
  }else if(k==='update'){
   const custom={},cue={}
   for(const [i,card] of cards.entries()){
    const v=root.querySelector('[data-word="'+i+'"]').value.trim(),h=root.querySelector('[data-hint="'+i+'"]').value.trim()
    if(!v||!h||[card.word,...card.list].map(w=>w.toLowerCase()).includes(v.toLowerCase()))return api.toast('Give each case a different bonus word and a hint.')
    custom[card.word]=v;cue[card.word]=h
   }
   day.custom=custom;day.cue=cue;overlay=''
  }else if(k.startsWith('case')){current=+k.slice(4);day.caseIndex=current}
  else if(k==='open'&&!game&&active().includes(detective)&&!day.attempts.includes(current)){
   day.vault=game={rules:2,ids:present(),index:current,detective,heard:[],fouls:[],ms:130000,bonusMs:20000,phase:'clues',base:0,extra:false}
   sound='magic'
  }else if(k==='discard'){delete day.vault;game=null;overlay=''}
  else if(!game)return
  else if(k.startsWith('heard')&&phase==='clues'){
   const i=+k.slice(5)
   if(i!==game.heard.length||i>=5)return
   game.heard.push(i);sound='good'
   if(game.heard.length===5){game.phase='invite';sound='magic'}
  }else if(k==='undo'&&['clues','invite'].includes(phase)&&game.heard.length){
   game.heard.pop();game.phase='clues';sound='undo'
  }else if(k.startsWith('mistake')&&overlay==='foul'){
   game.fouls.push(+k.slice(7));sound='undo';overlay='paused'
  }else if(k==='undoFoul'&&overlay==='paused')game.fouls.pop()
  else if(k==='skip'&&overlay==='pass'){overlay='';win(0)}
  else if(k==='sentence'&&phase==='sentence'&&game.heard.length===5){win(5);sound='magic'}
  else if(k==='beginBonus'&&phase==='invite'){game.phase='bonus';game.bonusMs=20000;sound='egg'}
  else if((k==='miss'&&['invite','bonus'].includes(phase)||k==='extra'&&phase==='bonus')&&game.heard.length===5){
   game.extra=k==='extra';game.phase='sentence';overlay=''
   game.ms=Math.max(45000,game.ms);sound=game.extra?'magic':'tap'
  }else if(k==='back'&&(phase==='score'||phase==='sentence')){
   game.phase=phase==='score'?game.returnPhase:'invite'
   game.base=0
   if(game.phase==='invite')game.extra=false
   if(timer()<=0)overlay='paused'
  }else if(k==='bank'&&phase==='score'){
   day.lastDetective=game.detective;day.dojo+=net(game);day.attempts.push(game.index);if(game.base)day.solved.push(game.index)
   const order=active(),pos=order.indexOf(game.detective)
   detective=order[(pos+1)%order.length]
   if(!present().includes(detective))detective=present()[0]
   current=day.caseIndex=Math.max(0,cards.findIndex((_,i)=>!day.attempts.includes(i)))
   delete day.vault;game=null;sound='magic'
  }else return
  save();chime(sound);draw()
  if(k.startsWith('heard'))light(source,root.querySelector('.recent'),game.heard.length===5)
  if(k==='sentence'&&game?.phase==='score'&&game.base>0){lanterns();api.music(s,'hatch')}
  if(k==='bank'||phase==='score'&&k==='back')api.music(s,'fade')
 }
 const change=e=>{if(e.target.hasAttribute('data-detective'))detective=+e.target.value}
 const key=e=>{if(e.altKey||e.ctrlKey||e.repeat||e.metaKey||!game)return
  if(e.code==='Space'||e.key==='Escape'){e.preventDefault();if(overlay==='paused')root.querySelector('[data-v="resume"]')?.click();else pause()}
 }
 const visibility=()=>{if(document.hidden)pause()}
 root.addEventListener('change',change);root.addEventListener('click',event);document.addEventListener('visibilitychange',visibility);document.addEventListener('keydown',key)
 const interval=setInterval(tick,120)
 draw()
 return ()=>{disposed=true;clearInterval(interval);root.removeEventListener('click',event);root.removeEventListener('change',change);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility)}
}
