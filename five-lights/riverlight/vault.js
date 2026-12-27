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
export const net=r=>r.base+Number(!!r.extra)-r.fouls.length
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
 // Reopen a paused case only with a detective who is here today.
 if(api.eventScope&&game){
  if(present().includes(game.detective))game.ids=present()
  else {delete day.vault;game=null;overlay='';api.toast('Choose a new detective to restart this case.')}
 }
 let last=performance.now(),touched=last,disposed=false
 const previous=day.lastDetective??prior?.lastDetective
 if(previous!=null)detective=present().find(i=>i>previous)??present()[0]
 const active=()=>game?.ids??present()
 const seat=id=>id===-1?'Teacher':esc(s.players[id].name)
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
 const me=()=>game?net(game):0
 function header(){
  return `<header class="v-head">${game?b('pause',icon('pause')+' Pause'):b('exit',icon('left')+(api.eventScope?' Class':' Lesson'))}
   <div><strong>Word Detective</strong> ${game?'<time>'+clock(timer())+'</time>':'<small>'+(api.classLabel||'5-3CM2 · '+(wed?'13':'11')+' Jan')+'</small>'}</div>
   <div>${b('rulebook',icon('book')+' Rules')}<span class="v-score">${point(day.dojo+me())} Dojo</span></div></header>`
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
   <h1>${complete?day.solved.length===4?'The gates are open!':'The expedition is over':'The five seals'}</h1>
   <p>${complete?'Your class earned '+point(day.dojo)+' Dojo points. Tell your partner which clue was hardest to give.':'Detective, turn away. Listen and say all five words to light the seals. Solve the case to light a lantern.'}</p>
   ${complete?'':`<div class="v-picks">${cards.map((_,i)=>b('case'+i,day.attempts.includes(i)?icon('check'):'Case '+(i+1),'v-choice','aria-pressed="'+(current===i)+'" '+(day.attempts.includes(i)?'disabled':''))).join('')}</div>
   <label>Detective <select aria-label="Detective" data-detective>${names.map(i=>'<option value="'+i+'" '+(i===detective?'selected':'')+'>'+seat(i)+'</option>').join('')}</select></label>`}
   <div class="rl-strip">${complete?gold('exit',api.eventScope?'Back to class':'Continue lesson'):gold('open','Detective is facing away '+icon('right'))}
   ${complete?b('replay','Play again'):b('class',api.eventScope?'Attendance':'Seats')}</div>
   <div class="v-fine">${b('edit','Edit bonuses','au-link')} ${credits} · ${api.eventScope?b('set','Switch to '+(wed?'The lantern tower':'The lost ship'),'au-link'):b('exit','Lesson menu','au-link')}</div>
   </div></section>`)
 }
 function rules(){
  return `<section class="v-simple v-rules">${tag('Let’s Talk · Classroom rules')}<h1>How to break the spell</h1>
   <ol><li>The detective turns away. Give clues in full sentences. No secret word, forbidden words, gestures, spelling or letter hints.</li>
   <li>The detective must say all five words. Tap each word when you hear it. The class then gives <b>one sentence using all five.</b></li>
   <li>The detective says “I think it’s … because …” and explains the clue. Only after all five can the class give a bonus hint.</li></ol>
   <p>Grammar Police, listen for articles, verb endings and <i>is</i> or <i>are</i>. Call “Word Detective!” if you hear a mistake.</p>
   <p><b>+1</b> for the word alone or <b>+5</b> for all three steps. <b>+1</b> for the bonus. <b>−1</b> for every broken rule. The whole class shares each point.</p>
   <small>One student? The teacher gives the clues. No microphone is needed. The teacher marks what was said. ${api.eventScope?'Dojo points are for this game only.':'Practice Dojo points stay separate from XP and Sparkles.'}</small>
   ${gold('dismiss','Got it')}</section>`
 }
 function modals(){
  if(overlay==='rulebook')return rules()
  if(overlay==='edit')return `<section class="v-simple v-edit">${tag('Teacher · Keep this screen private')}<h1>Bonus words</h1><p>Change the word and its spoken hint together.${api.eventScope?' Changes last until you leave Word Detective.':''}</p>
  ${cards.map((c,i)=>`<label>${c.word}<input autocomplete="off" aria-label="Bonus ${i+1}" data-word="${i}" maxlength="32" value="${esc(day.custom?.[c.word]||c.bonus)}"><textarea autocomplete="off" aria-label="Hint ${i+1}" data-hint="${i}" maxlength="180">${esc(day.cue?.[c.word]||c.hint)}</textarea></label>`).join('')}
  <div class="rl-strip">${gold('update','Save changes')}${b('dismiss','Cancel')}</div></section>`
  if(overlay==='replay')return `<section class="v-simple"><h1>Play the four cases again?</h1><p>${api.eventScope?'This restarts the Dojo score for this set at zero.':'This restarts today’s practice Dojo score at zero. Your pets and XP stay as they are.'}</p>${gold('again','Restart cases')}${b('dismiss','Cancel')}</section>`
  if(overlay==='foul')return `<section class="v-simple">${tag('Grammar Police')}<h1>What did you catch?</h1><p>Subtract one class point. Repeat the whole sentence correctly.</p>${penalties.map((v,i)=>b('mistake'+i,v+' · −1')).join('')}${b('dismiss','Cancel','au-link')}</section>`
  if(overlay==='stop')return `<section class="v-simple"><h1>Close this case?</h1><p>Only the current attempt and its points will be discarded.</p>${gold('discard','Discard attempt')}${b('pause','Keep playing')}</section>`
  if(overlay==='shortcut')return `<section class="v-simple"><h1>Word alone?</h1><p>The detective already guessed the secret word. Award one point instead of five for this case.</p>${gold('single','Confirm word only · +1')}${b('dismiss','Go back')}</section>`
  return `<section class="v-simple">${tag((api.eventScope?'Word Detective':det())+' · '+game.heard.length+' / 5 seals')}<h1>${timer()<=0?'Time’s up':'Time stands still'}</h1><p>${game.phase==='bonus'?'The bonus timer is paused.':'Keep the detective facing away until the secret word is solved.'}</p>
  ${gold('resume',timer()<=0?'Add time & resume':'Resume case')}
  ${timer()<=0&&game.phase==='bonus'?b('miss','No bonus'):''}
  ${b('exit',api.eventScope?'Leave for now':'Save & leave')}${b('stop','Close case','au-link')}</section>`
 }
 function play(){
  const c=item(),g=game,n=g.heard.length,phase=g.phase,full=n===5
  const roster=`<div class="v-badges">${tag('Detective · '+det())}${phase==='clues'||phase==='sentence'?'<b>'+seat(speaker())+' gives the '+(phase==='clues'?'next':'final')+' clue</b>':''}</div>`
  const image=`<div class="v-image" style="--glow:${n*4}px"><img src="${api.eventScope?new URL('./photos/'+c.word+'.webp',import.meta.url).href:'./photos/'+c.word+'.webp'}" style="object-position:${c.word==='shadow'?'72%':'50%'} center" alt="${c.word==='echo'?'A cave where voices carry':c.word}"><span>${c.word}</span></div>`
  const seals=`<div class="v-orbit" aria-label="${n} of 5 seals lit">${api.letters.map((k,i)=>`<i class="${g.heard.includes(i)?'v-lit'+(g.heard.at(-1)===i?' recent':''):''}">${crest(k,42)}</i>`).join('')}</div>`
  const inks=`<div class="v-words">${c.list.map((v,i)=>b('heard'+i,`<span>${g.heard.includes(i)?icon('check'):i+1}</span>${v}`,'v-word','aria-pressed="'+g.heard.includes(i)+'" '+(phase!=='clues'?'disabled':''))).join('')}</div>`
  const controls=`<div class="v-foot">${b('foul','Rule broken −1')}${g.fouls.length?b('undoFoul','Undo penalty ('+g.fouls.length+')'):''}${phase==='clues'||phase==='sentence'?b('shortcut','Word only +1','au-link'):''}</div>`
  if(phase==='score')return `<section class="v-simple v-won">${tag('Case '+(g.index+1)+' · '+det())}
   <div class="v-photo">${image}${api.pet(s.players[g.detective].stage>0?s.players[g.detective]:{stage:1,pet:wed?1:0},115,2)}</div><h1>${g.base===5?c.finish:g.base===1?'You found the word!':'A clue for next time'}</h1>
   <p>${g.base===5?'All three steps +5':g.base===1?'Word only +1':'No correct guess'}${g.extra?' · Bonus +1':''}${g.fouls.length?' · Penalties −'+g.fouls.length:''}</p>
   <strong class="v-total">${point(net(g))} Dojo for everyone</strong>
   <p>“The clue that helped me most was … because …”</p>
   <div class="rl-strip">${gold('bank',day.attempts.length===3?'Finish the adventure':'Save & rotate detective')}${b('back','Correct score')}</div></section>`
  let content
  if(phase==='clues')content=`<h1>${c.story}</h1><p>Describe each word without saying it. Tap only the words you hear <b>${det()}</b> say.</p>
    ${inks}<div class="rl-strip"><span class="v-count">${n} / 5 spoken</span>${n?b('undo','Undo last word'):''}${b('pass','Pass case','au-link')}</div>`
  if(phase==='sentence')content=`<h1>One sentence. All five words.</h1><p>Put the words together in one final clue. Keep the secret word to yourself.</p>${inks}<div class="rl-strip">${gold('sentence','Heard all five in one sentence')}${b('undo','Undo last word')}</div>`
  if(phase==='guess')content=`<h1>What’s the secret word?</h1><p>${det()}, answer in a full sentence. Explain which clue helped.</p><blockquote>“I think it’s … because …”</blockquote>
   <div class="rl-strip">${gold('correct','All three steps +5')}${b('shortcut','Word only +1')}${b('back','Try the clue again')}${b('pass','No correct guess','au-link')}</div>`
  if(phase==='invite')content=`<h1>The bonus seal is open.</h1><p>Keep ${det()} facing away. The class has 20 seconds to help the detective say one more word.</p>
   <div class="rl-strip">${gold('beginBonus','Reveal bonus to clue givers')}${b('miss','Skip bonus')}${b('back','Go back')}</div>`
  if(phase==='bonus')content=`<h1>${esc(bonus())}</h1><p>Help ${det()} say the bonus word. Use your own hint or read this one aloud.</p><blockquote>${esc(clue())}</blockquote>
   <div class="rl-strip">${gold('extra','Heard the bonus +1')}${b('miss','No bonus')}${b('back','Go back')}</div>`
  return `<section class="v-case ${full?'v-open':''}"><div class="v-left">${tag('Case '+(g.index+1)+' · For clue givers')}${image}${seals}</div>
   <div class="v-right">${roster}${content}${controls}</div></section>`
 }
 function draw(){
  if(disposed)return
  root.innerHTML=overlay?frame(modals()):game?frame(play()):lobby()
  last=performance.now();window.scrollTo(0,0)
 }
 function win(base){
  game.base=base;game.extra=false;game.returnPhase=game.phase
  if(game.heard.length===5&&base){game.phase='invite';return}
  game.phase='score'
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
  if(now<deadline)return
  deadline=now+110
  const phase=game?.phase,source=el.getBoundingClientRect()
  let sound='tap'
  if(k==='exit'){save();go('trail');return}
  if(k==='class'){go('teacher');return}
  if(k==='set'&&api.eventScope&&!game){api.eventMemory.ship=!wed;save();go('vault');return}
  if(k==='rulebook'||k==='edit'||k==='foul'||k==='stop'||k==='replay'||k==='shortcut')overlay=k
  else if(k==='pause')overlay='paused'
  else if(k==='dismiss')overlay=game&&timer()<=0&&game.phase!=='score'?'paused':''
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
   day.vault=game={ids:present(),index:current,detective,heard:[],fouls:[],ms:130000,bonusMs:20000,phase:'clues',base:0,extra:false}
   sound='magic'
  }else if(k==='discard'){delete day.vault;game=null;overlay=''}
  else if(!game)return
  else if(k.startsWith('heard')&&phase==='clues'){
   const i=+k.slice(5)
   if(game.heard.includes(i))return
   game.heard.push(i);sound='good'
   if(game.heard.length===5){game.phase='sentence';sound='magic'}
  }else if(k==='undo'){
   game.heard.pop();game.phase='clues';sound='undo'
  }else if(k.startsWith('mistake')){
   game.fouls.push(+k.slice(7));sound='undo';overlay=''
  }else if(k==='undoFoul')game.fouls.pop()
  else if(k==='sentence'&&phase==='sentence'&&game.heard.length===5)game.phase='guess'
  else if(k==='pass')win(0)
  else if(k==='single'){overlay='';win(1)}
  else if(k==='correct'&&phase==='guess'&&game.heard.length===5){win(5);sound='magic'}
  else if(k==='beginBonus'&&phase==='invite'){game.phase='bonus';game.bonusMs=20000;sound='egg'}
  else if(k==='miss'||k==='extra'){
   game.extra=k==='extra'&&phase==='bonus';game.phase='score';overlay='';sound=game.extra?'magic':'tap'
  }else if(k==='back'){
   game.phase=game.phase==='guess'?'sentence':game.phase==='bonus'?'invite':game.returnPhase
   if(game.phase!=='invite'){game.base=0;game.extra=false}
  }else if(k==='bank'&&phase==='score'){
   day.lastDetective=game.detective;day.dojo+=net(game);day.attempts.push(current);if(game.base)day.solved.push(current)
   const order=active(),pos=order.indexOf(game.detective)
   detective=order[(pos+1)%order.length]
   if(!present().includes(detective))detective=present()[0]
   current=day.caseIndex=Math.max(0,cards.findIndex((_,i)=>!day.attempts.includes(i)))
   delete day.vault;game=null;sound='magic'
  }else return
  save();chime(sound);draw()
  if(k.startsWith('heard'))light(source,root.querySelector('.recent'),game.heard.length===5)
  if(game?.phase==='score'&&game.base>0){lanterns();api.music(s,'hatch')}
  if(k==='bank')api.music(s,'fade')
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
