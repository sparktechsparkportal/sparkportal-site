// Riverlight · first visit, daily itinerary and a return visit with the same companions.
import {days} from './lessons.js'
let recording,decay,interrupted=false
export function music(s,cue){
 if(!s.sound||cue==='mute'){clearInterval(decay);recording?.pause();interrupted=false;return}
 if(cue==='pause'){if(recording&&!recording.paused){recording.pause();interrupted=true}return}
 if(cue==='wake'&&!interrupted)return
 if(cue==='fade'){
  if(recording&&!recording.paused){clearInterval(decay);decay=setInterval(()=>{
   if(recording.volume<.045){clearInterval(decay);recording.pause();return}
   recording.volume-=.04
  },60)}
  interrupted=false;return
 }
 if(!recording)recording=new Audio('./riverlight.mp3')
 clearInterval(decay)
 const point={sail:0,crest:20.8,egg:29,hatch:33.7,resume:0}[cue]
 if(point!=null)recording.currentTime=point
 recording.volume=cue==='sail'?.64:.44;interrupted=false
 recording.play().catch(()=>{interrupted=true})
}
export const todayLabel=s=>s.date.endsWith('13')?'Wed 13 Jan':'Mon 11 Jan'
const btn=(k,t,c='rl-btn',more='')=>`<button class="${c}" data-trip="${k}" ${more}>${t}</button>`
const stars=()=>'<div class="rl-sparkles" aria-hidden="true">'+Array.from({length:33},(_,i)=>`<i style="left:${(i*43.38)%99}%;top:${8+(i*23.85)%89}%;--lag:${-(i%6)*.77}s;--w:${2+i%4}px"></i>`).join('')+'</div>'
const logo='<img class="rl-logo" alt="SPARKADE" src="../aurora/wordmark.webp">'
const subtitle=t=>`<div class="rl-eyebrow">${t}</div>`
const artGate=()=>[0,1].map(n=>`<div class="rl-door door${n}"><span></span><i></i></div>`).join('')
export function journey(root,api,view){
 const {hero,player,pick,state:s,houses,letters,crest,egg,icon,pet,petNames,go,present,save,chime,daily,escape:esc}=api
 const p=player(),day=daily(),wed=s.date.endsWith('13'),plan=days[+wed],ids=present()
 const next=ids.find(i=>s.players[i].stage<1),seated=ids.length
 const student=i=>s.players[i]
 let timer,step=day.step??0,q=day.q??0,alive=true
 function gate(){
  api.immersive(true)
  if(view==='flight'){
   music(s,'sail')
   const reduced=s.light||matchMedia('(prefers-reduced-motion: reduce)').matches
   timer=setTimeout(()=>go('boarding',true),reduced?900:9700)
   return `<section class="rl-cinema ${reduced?'rl-fast':''}"><div class="rl-approach"></div><div class="rl-castle"></div><div class="rl-clouds"></div><div class="rl-doors">${artGate()}</div>${stars()}<div class="rl-flightcopy">${subtitle('5-3CM2 · First flight')}<h1>The castle is calling.</h1></div><div class="rl-skip">${btn('skip','Skip intro '+icon('right'))}</div></section>`
  }
  const back=s.started||s.players.some(x=>x.stage>=0)||day.attempts.length>0||!!s.round
  return `<section class="rl-welcome">${stars()}<header>${logo}${btn('sound',icon(s.sound?'sound':'mute')+' Sound '+(s.sound?'on':'off'),'rl-btn','aria-pressed="'+s.sound+'"')}</header>
  <div class="rl-invite">${subtitle('5-3CM2 &nbsp; / &nbsp; The Five Houses')}
   <h1>${back?'Welcome back':'First flight'}<i>${back?'to Riverlight':'to Riverlight'}</i></h1>
   <p>${back?'Your seat, your house and your companion are waiting.':'Five houses are waiting. Which one will call your name?'}</p>
   <div class="rl-inviteactions">${btn(back?'resume':'enter',(back?'Continue lesson':'Enter the castle')+' '+icon('right'),'au-primary')}
   ${back?btn('enter','Replay flight','rl-btn'):`<label class="rl-count">Students <select aria-label="Students" data-count>${Array.from({length:10},(_,i)=>`<option ${s.size===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label>`}</div>
   <div class="rl-shortcuts">${btn('vault','Word Detective','au-link')}<span>·</span>${btn('trail','Lesson menu','au-link')}</div>
  </div>
  <div class="rl-greeters" aria-hidden="true">${pet({stage:1,pet:0},200,1)}${hero({avatar:1},315)}${hero({avatar:0},300)}${pet({stage:1,pet:1},175,2)}</div>
  <footer><span>Practice · Numbered seats on this device</span><a href="./school.html">School sign-in</a></footer></section>`
 }
 function boarding(){
  if(p.house)return `<div class="rl-center"><div class="rl-intake">${crest(p.house,108)}<h1>${p.name} · ${houses[p.house].name}</h1>${btn('pet',p.stage?'Visit my room':'Hatch my egg','au-primary')}${btn('trail','Back to lesson')}</div></div>`
  return `<div class="rl-center"><section class="rl-intake">${subtitle('5-3CM2 · '+p.name)}
  <h1>Choose your traveler</h1><p>Who will walk through the gates with you?</p>
  <div class="rl-portraits">${s.players.map((_,i)=>btn('look'+i,hero({avatar:i},103),'rl-portrait','aria-label="Traveler '+(i+1)+'" aria-pressed="'+(p.avatar===i)+'"')).join('')}</div>
  <div>${btn('sort',(p.step?'Continue':'Start')+' the ceremony '+icon('right'),'au-primary')}</div>${btn('trail','Lesson menu','au-link')}</section></div>`
 }
 function portrait(){
   const h=houses[p.house]
   return `<div class="rl-portraitbox">${stars()}
    <div class="rl-profile">${h?crest(p.house,47):icon('star')}<div>${subtitle(p.name)}<h2>${h?h.name:'No house yet'}</h2></div></div>
    ${btn('pet',hero(p,218)+(p.house?pet(p,139,1):egg('R',95)),'rl-pair','aria-label="Visit my companion"')}
    <div class="rl-stats">${api.skills.map(k=>`<span><b>${p.lights[k]}</b>${k}</span>`).join('')}</div>
    <div class="rl-strip">${btn('seats',icon('team')+' Seats') }${btn('home','Courtyard')}</div></div>`
 }
 function task(n,k,title,desc,done,now){
  return btn(k,`<i>${done?icon('check'):n}</i><span><strong>${title}</strong><small>${desc}</small></span>${icon('right')}`,'rl-task'+(done?' done':'')+(now?' current':''))
 }
 function trail(){
  const complete=ids.filter(i=>student(i).stage>0).length,done=day.attempts.length
  return `<div class="rl-desk"><header> <div>${subtitle('5-3CM2 &nbsp; / &nbsp; Week 2 &nbsp; / &nbsp; '+todayLabel(s)+' 2027')}<h1>${wed?'Back to Yosemite':'Camping with the President'}</h1></div>
    <div class="rl-strip">${btn('guide',icon('clock')+' Lesson plan')}${btn('teacher',icon('team')+' '+seated+' present')}</div></header>
    <div class="rl-layout">${portrait()}
    <div class="rl-track">
    ${task(1,'next',!seated?'Choose who’s here':next!=null?'House ceremony · '+student(next).name:'The Five Houses',complete+' of '+seated+' companions hatched',!!seated&&next==null,next!=null)}
    ${task(2,'vault',day.vault?'Resume Word Detective':'Word Detective',done+'/4 cases played · '+day.dojo+' class Dojo points',done>=4,next==null&&done<4)}
    ${wed?task(3,'guideTest','Test & preview','Paper test first · One Hen, pp. 9–10',day.checkpoints.includes(2),done>=4):task(3,'rally',s.round?'Resume '+api.modes.find(m=>m.id===s.round.mode).name:'Skyway Rally',(s.round?s.round.coverage.length:day.rally?15:0)+'/15 words · Vocabulary 5A · 18 min',!!day.rally,done>=4&&!day.rally)}
    ${task(4,'discuss','Wonders discussion',wed?'What did Roosevelt notice?':'Why did the fence posts matter?',day.checkpoints.includes(4),!!day.rally&&!day.checkpoints.includes(4))}
    ${task(5,'recap','Rewards & return','See turns, XP and new tricks',day.closed,day.checkpoints.includes(4)&&!day.closed)}
    </div></div>
    <footer class="rl-strip">${btn('welcome','Entrance','au-link')}${btn('switch',wed?'Monday lesson':'Wednesday lesson','au-link',s.round||day.vault?'disabled':'')}${btn('book','Save book','au-link')}<a href="./school.html">School register &amp; XP</a></footer></div>`
 }
 function guide(){
  const [time,name,cue,link]=plan.sequence[step],discuss=step===4
  return `<div class="rl-desk"><header><div>${subtitle(todayLabel(s)+' · 180 minutes')}<h1>${name}</h1></div>${btn('trail','Lesson menu')}</header>
  <div class="rl-plan"><nav>${plan.sequence.map(([t,n],i)=>btn('step'+i,`<small>${t}</small> ${n} ${day.checkpoints.includes(i)?icon('check'):''}`,'rl-index','aria-current="'+(step===i?'step':'false')+'"')).join('')}</nav>
  <section class="rl-instructions">${subtitle('Minutes '+time)}<p>${cue}</p>
  ${discuss?`<article>${subtitle(q===0?'Hook · 2 min':q===7?'Wrap-up · 3 min':'Discussion · '+q+' of 6')}<h2>${plan.prompts[q]}</h2><div class="rl-strip">${btn('prevQ','Previous','rl-btn',!q?'disabled':'')}${btn('nextQ',q===7?'Start again':'Next question','rl-btn')}</div></article>`:''}
  ${link?btn(link,({rally:'Play Skyway Rally',vault:'Open Word Detective',recap:'View rewards'})[link],'au-primary'):''}
  <footer>${btn('check',icon('check')+' '+(step===plan.sequence.length-1?'Finish lesson':'Done · Next block'))}<small>${step+1} / ${plan.sequence.length}</small></footer></section></div></div>`
 }
 function recap(){
   const history=day.rally
   return `<div class="rl-desk"><header><div>${subtitle('5-3CM2 · '+todayLabel(s)+' · Practice')}<h1>Flight journal</h1></div>${btn('trail','Lesson menu')}</header>
   <div class="rl-result">${subtitle('Class Dojo &nbsp; '+(day.dojo>0?'+':'')+day.dojo+' &nbsp; · &nbsp; '+day.attempts.length+' of 4 cases') }
    <h2>${history?'All 15 words spoken!':(s.round?s.round.coverage.length+' of 15 words spoken':wed?'Your second visit':'Your first adventure')}</h2>
    <p>Tap a traveler to try Bubble rings for Speak or Sun sparks for Know. XP carries over between visits.</p>
    <div class="rl-ledger">${s.players.slice(0,s.size).map((x,i)=>btn('see'+i,hero(x,56)+`<strong>${x.name}</strong><small>${s.present[i]?(history?.seats[i]??s.turns[i])+' rally turns':'Absent'}</small><span>${x.lights.Know} Know · ${x.lights.Speak} Speak</span>${pet(x,54)}${icon('right')}`,'rl-row')).join('')}</div>
   <div class="rl-strip">${btn('teacher','Class awards')}${btn('book','Save book')}${btn('closeDay','End visit '+icon('right'),'au-primary')}</div></div></div>`
 }
 function returning(){
  return `<div class="rl-center"><section class="rl-intake">${subtitle('5-3CM2 · '+todayLabel(s))}<h1>${p.house?'Welcome home, '+p.name:'See you at the castle'}</h1>
  <div>${p.house?crest(p.house,74):''}${hero(p,178)}${p.house?pet(p,122,1):egg('R',90)}</div>
  <p>${p.house?houses[p.house].name+' · '+(p.stage>0?esc(p.nickname||petNames[p.pet]):'Companion egg')+' · '+p.balance+' Sparkles':'Your next adventure is waiting.'}</p>
  <p>${p.lights.Speak?'Your pet remembers Bubble rings.':p.lights.Know?'Your pet remembers Sun sparks.':'Reopen this link in the same browser to return.'}</p>
  <div class="rl-strip">${!wed&&!s.round&&!day.vault?btn('switch','Return on Wednesday','au-primary'):''}${btn('resume','Reopen lesson')}${btn('book','Save book')}</div></section></div>`
 }
 function draw(){
  root.innerHTML=({welcome:gate,flight:gate,boarding,trail,guide,recap,return:returning})[view]()
 }
 function change(e){
  if(e.target.hasAttribute('data-count')&&!s.started){
   s.size=Number(e.target.value);s.present=s.players.map(x=>x.id<s.size)
   s.teams=[present()];pick(0);save()
  }
 }
 async function act(e){
  const el=e.target.closest('[data-trip]');if(!el||!root.contains(el)||el.disabled)return
  const k=el.dataset.trip
  chime(k==='closeDay'?'magic':'tap')
  if(k==='sound'){s.sound=!s.sound;music(s,s.sound?'resume':'mute');save();draw();return}
  if(k==='book'){const {book}=await import('./book.js');if(alive)book(api);return}
  if(k==='enter'){s.started=true;day.closed=false;pick(next??p.id);return go('flight')}
  if(k==='resume'){day.closed=false;return go('trail')}
  if(k==='skip')return go('boarding',true)
  if(k==='next'){if(!seated)return go('teacher'); if(next==null)return go('pet');pick(next);return go(player().house?'hatch':'boarding')}
  if(k==='seats')return document.querySelector('[data-top=seats]').click()
  if(k==='switch'){
   if(s.round||day.vault)return api.toast('Finish or close your active game first.')
   s.date=wed?'2027-01-11':'2027-01-13';s.deck=0;s.mode='rally'
   s.coverage=daily().rally?.words.slice()||[];s.turns=daily().rally?.seats.slice()||s.players.map(()=>0)
   daily().closed=false;return go('trail',true)
  }
  if(k==='rally'){s.started=true;if(!seated)return go('teacher');if(!s.round){s.mode='rally';s.deck=0;s.arcLaunch=true}return go('activities')}
  if(k==='vault'){if(!seated)return go('teacher');s.started=true;return go('vault')}
  if(k==='closeDay'){day.closed=true;save();return go('return',true)}
  if(k==='discuss'||k==='guideTest'){day.step=k==='discuss'?4:1;return go('guide')}
  if(k==='check'){
   if(!day.checkpoints.includes(step))day.checkpoints.push(step)
   if(step===plan.sequence.length-1){save();return go('recap')}
   step++
  }else if(k==='prevQ'||k==='nextQ')q=(q+(k==='prevQ'?7:1))%8
  else if(k.startsWith('step')){step=+k.slice(4)}
  else if(k.startsWith('see')){pick(+k.slice(3));return go('pet')}
  else if(k.startsWith('look')){p.avatar=+k.slice(4);save();api.pick(p.id);return draw()}
  else return go(k)
  day.step=step;day.q=q;save();draw()
 }
 root.addEventListener('click',act);root.addEventListener('change',change);draw()
 return ()=>{alive=false;clearTimeout(timer);root.removeEventListener('click',act);root.removeEventListener('change',change)}
}
