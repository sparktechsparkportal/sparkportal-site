import {course,plan,useBooks,words,novels,vocabulary,reading,meeting,dateLabel,seoulDay} from './lesson-plan.js'
import {icon} from './art.js'
import {verifyLessonBytes} from './portal-launch.js'

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(id,label,style='',disabled=false)=>`<button type="button" class="${style}" data-lesson="${id}" ${disabled?'disabled':''}>${label}</button>`
const option=(value,label,active,off=false)=>`<option value="${esc(value)}" ${active?'selected':''} ${off?'disabled':''}>${esc(label)}</option>`
const select=(name,label,options)=>`<label>${label}<select data-pick="${name}">${options}</select></label>`
const digits=n=>String(n).padStart(2,'0')
const clock=seconds=>digits(Math.floor(seconds/60))+':'+digits(seconds%60)
const safeInt=(v,size)=>Number.isInteger(v)&&v>=0&&v<size?v:0
const pick=(key,otherwise)=>{try{return JSON.parse(sessionStorage.getItem(key))??otherwise}catch{return otherwise}}
const keep=(key,value)=>{try{if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,JSON.stringify(value))}catch{}}
const scheduleLabel=key=>key.replace(/^4-(\d)([OR])-(.+)$/,(_,level,type,days)=>type+'4'+level+' · '+days)
const phases=['Lesson plan','Games']
// The schedule is supplied by a teacher. Cache only within the current signed-in
// visit so switching rooms needs no second import. Never persist the file.
const sessions=new WeakMap()
// Use a single open meeting in the selected schedule. Never infer a class
// from its date, or substitute the nearest lesson on a school holiday.
function linkedMeeting(course,code,{date,schedule='',view='lesson'}){
 if(!['lesson','games'].includes(view)||typeof code!=='string'||typeof schedule!=='string'||typeof date!=='string')return
 const route=schedule||code
 if(!Object.hasOwn(course,route))return
 if(route!==code){
  const room=/^4-([1-4])S([MTW])\d+$/.exec(code)
  const alias=/^4-([1-4])[OR]-(MW|MF|TTH|WF)$/.exec(route)
  const days={M:['MW','MF'],T:['TTH'],W:['WF']}
  if(!room||!alias||room[1]!==alias[1]||!days[room[2]].includes(alias[2]))return
 }
 let selected
 for(const [week,w] of course[route].weeks.entries()){
  for(const [day,d] of w.dates.entries()){
   if(d!==date)continue
   if(selected||!w.days[day])return
   selected={route,week,day,view}
  }
 }
 return selected
}
const cover=(title,note,actions,style='')=>`<section class="lp-cover${style}"><h1>${title}</h1><p>${note}</p><div>${actions}</div></section>`
const classExit=['Stop sharing your screen.','Return to class only when the projector is off.',button('cancel','Stay here')+button('leave','Sharing off · Return to class','lp-primary')]
const portalExit=['Stop sharing your screen.','Return to the Portal only when the projector is off.',button('cancel','Stay here')+button('leave','Sharing off · Return to Portal','lp-primary')]
export function openLessons(root,options){
 const {session,rehearsal,portal,lessonData}=options
 if(!portal&&(rehearsal||sessions.has(session))){
  useBooks(rehearsal?undefined:sessions.get(session))
  return player(root,options)
 }
 if(!session)throw Error('Sign in to teach')
 let stop,dead=false,readingFile=false
 const launch=data=>{
  const selected=portal&&linkedMeeting(data.course,options.code,portal)
  if(portal&&!selected){
   dead=true
   root.replaceChildren()
   options.onMismatch()
   return
  }
  if(!portal&&data)sessions.set(session,data)
  useBooks(data)
  stop=player(root,data?options:{...options,mode:'activities',quick:true},selected)
 }
 const ready=()=>!dead&&!stop&&!document.hidden&&!document.documentElement.classList.contains('room-hidden')
 function picker(){
  document.body.dataset.page='lesson'
  root.innerHTML=`<section class="lp-desk"><header><div>${icon('book')} SPARKADE <span>Teacher</span></div>${button('exit',portal?'Return to Portal':'Return to class')}</header>
   <div class="lp-empty lp-file"><small>January – February 2027</small><h1>Open your lesson file</h1>
   <p>${portal?'Stop sharing before choosing <b>SPARKADE_Winter_2027.json</b>. Your lesson will open on the date selected in the Portal.':'Choose <b>SPARKADE_Winter_2027.json</b> once for this visit. Then pick a week and day. Switch classes without reopening the file.'}</p>
   <label>${button('open','Choose lesson file','lp-primary')}<input type="file" accept=".json,application/json" hidden></label>
   <p role="status">Your file stays in this tab. Reloading clears it.</p>
   ${portal?'':'<a href="riverlight/lesson.html">Rehearse with sample material</a>'+button('quick','Open games without a file')}</div></section>`
  const input=root.querySelector('input'),info=root.querySelector('[role=status]')
  input.onchange=async()=>{
   const file=input.files[0]
   if(!file||dead||readingFile)return
   readingFile=true
   try{
    if(file.size>500000)throw Error()
    const data=await verifyLessonBytes(await file.arrayBuffer())
    if(dead||stop||document.hidden||!input.isConnected)return
    launch(data)
   }catch{info.textContent='Choose the original January–February lesson file. This file was not opened.'}
   finally{input.value='';readingFile=false}
  }
  root.querySelector('[data-lesson=open]').onclick=e=>{e.preventDefault();if(ready()&&!readingFile)input.click()}
  root.querySelector('[data-lesson=exit]').onclick=()=>{
   if(!ready())return
   root.innerHTML=cover(...(portal?portalExit:classExit))
   root.querySelector('[data-lesson=cancel]').onclick=()=>{if(ready())picker()}
   root.querySelector('[data-lesson=leave]').onclick=()=>{if(ready())options.onLeave()}
  }
  if(!portal)root.querySelector('[data-lesson=quick]').onclick=()=>{if(ready()&&!readingFile)launch()}
 }
 if(portal&&lessonData?.course&&lessonData.words&&lessonData.novels&&lessonData.chunks&&lessonData.discuss)launch(lessonData)
 else picker()
 return ()=>{dead=true;stop?.()}
}
function player(root,options,linked){
 const choices=linked?[]:[
  ...Object.entries(words).flatMap(([b,us])=>us.map((_,u)=>vocabulary(b,u+1))),
  ...Object.entries(novels).flatMap(([b,gs])=>gs.map((_,i)=>reading(b,i)))
 ]
 const routes=Object.keys(course)
 const valid=code=>routes.includes(code)
 const {rehearsal,scope,code,players}=options
 let present=options.present.slice()
 const canPlay=()=>present.length>0&&players.length<=10
 const match=linked?linked.route:!options.quick&&routes.find(k=>k===code||scheduleLabel(k).replace(' · ','-')===code)||''
 // Only a local navigation bookmark. Scope is the existing opaque roster digest.
 const prefix=linked?null:'riverlight.lesson.1.'+(rehearsal?'demo':options.quick?'sample.'+scope:scope)+'.'+routes.indexOf(match)+'.'+seoulDay()
 const saved=linked||rehearsal&&options.demoDay!=null&&performance.getEntriesByType('navigation')[0]?.type!=='reload'?{}:pick(prefix,{})
 let route=valid(routes[saved.route])?routes[saved.route]:match
 const first=linked?[linked.week,linked.day]:rehearsal?[1,options.demoDay??1]:meeting(route)
 let week=safeInt(saved.week??first[0],route?course[route].weeks.length:8),day=safeInt(saved.day??first[1],2)
 let tab=Number(linked?linked.view==='games':options.mode==='activities'),manual=-1,unit,progress,view='plan',oldView,stopGame
 let dead=false,launching=false,error='',paused=true,until=0,remaining=0,slide=0,materials=new Map(),checks=new Map(),shown=0
 const step=()=>unit.list[progress.i]
 const frame=()=>step().frames[progress.f]
 const key=()=>prefix+'.'+routes.indexOf(route)+'.'+week+'.'+day
 const track=()=>{if(!linked)keep(key(),{id:step().id,f:progress.f,r:progress.r,lock:!!step().guard,seconds:Math.ceil(secondsLeft())})}
 function read(){
  if(!linked&&route&&!course[route].weeks[week].days[day])day=1-day
  unit=route?plan(route,week,day):null
  progress=null;error='';paused=true
  if(linked)return
  keep(prefix,{route:routes.indexOf(route),week,day})
  if(!unit)return
  const state=pick(key(),{}),i=unit.list.findIndex(b=>b.id===state.id)
  if(i<0)return
  const b=unit.list[i],f=safeInt(state.f,b.frames.length)
  progress={i,f,r:safeInt(state.r,(b.frames[f].answers?.length||0)+1)}
  remaining=Math.min(frame().clock||b.minutes*60,Math.max(0,Number(state.seconds)||0))
  if(b.guard&&state.lock)view='stage'
 }
 function release(){
  for(const urls of materials.values())for(const url of urls)URL.revokeObjectURL(url)
  materials.clear();checks.clear()
 }
 function choose(){
  if(linked)return `<div class="lp-sub"><strong>Week ${week+1} · ${label()}</strong>${button('attendance',icon('team')+' '+present.length+' here','lp-att')}</div>`
  const row=route&&course[route].weeks[week]
  const schedules=option('','Choose a schedule',!route)+routes.map(c=>option(c,scheduleLabel(c),c===route)).join('')
  const weeks=route&&course[route].weeks.map((w,i)=>option(i,'Week '+(i+1)+' · '+dateLabel(w.dates[0]).split(', ')[1]+'–'+Number(w.dates[1].slice(-2)),i===week)).join('')
  return `<div class="lp-picks">${select('route',rehearsal?'Class schedule':'Schedule',schedules)}
   ${row?select('week','January – February 2027',weeks)+select('day','Meeting',row.dates.map((d,i)=>option(i,'Day '+(i+1)+' · '+dateLabel(d).replace(',','')+(row.days[i]?'':' · No class'),i===day,!row.days[i])).join('')):''}
   ${rehearsal?select('size','Rehearsal seats',players.map((_,i)=>option(i+1,i+1,present.length===i+1)).join('')):button('attendance',icon('team')+' '+present.length+' here','lp-att')}
  </div>`
 }
 const label=()=>unit?dateLabel(unit.date)+' · Day '+(day+1):'Choose a schedule'
 const study=()=>`<div class="lp-summary">
   <div><small>Review · ${unit.v.book}</small><strong>${esc(unit.v.title)}</strong><span>${unit.v.words.length} words · pp. ${course[route].weeks[week].pages}</span></div>
   <div><small>Wonders</small><strong>${esc(course[route].weeks[week].story)}</strong><span>20 min · 8 questions</span></div>
   <div><small>Novel</small><strong>${esc(unit.n?.title||'No novel this week')}</strong><span>${esc(unit.n?.name.split(' · ').slice(1).join(' · ')||'Begins in February')}</span></div>
  </div>`
 function agenda(){
  if(!unit)return `<div class="lp-empty"><h2>Which schedule fits?</h2><p>Choose a Grade 4 or 5 schedule above for this class, or pick a book for a speaking game. This choice stays in this tab today.</p>${button('tab1','Choose a book','lp-primary')}</div>`
  return `<div class="lp-heading"><div><small>${label()} · 180 min</small><h1>${progress?'Pick up at '+esc(step().title):'Teach the day'}</h1></div>
   <div>${progress?button('reset','Start over'):''}${button('start',(progress?'Resume':'Start lesson')+' '+icon('play'),'lp-primary')}</div></div>
   ${study()}
   <div class="lp-outline"><div class="lp-sub"><h2>Teaching order</h2><span>Open any section</span></div>
   ${unit.list.map((b,i)=>`<button type="button" class="lp-row ${b.rest?'lp-rest':''}" data-lesson="jump${i}" ${progress?.i===i?'aria-current="step"':''}>
    <span>${digits(i+1)}</span><b>${esc(b.title)}${b.optional?' · Optional':''}</b><span>${esc(b.book|| (b.rest?'Books marked':'Speaking & handouts'))}</span><strong>${b.minutes} min</strong>${icon('right')}</button>`).join('')}</div>
    <details class="lp-prep"><summary>Prepare books, slides &amp; answer checks</summary>
     <p>Have your books, current homework sheet, printed checks, tests and song ready. The prompts use original practice. Use your approved materials for exact examples, comics and corrections.</p>
     <p>Attach classroom-safe PNG, JPEG or WebP pages in teaching order. They stay in memory for this meeting and clear when you switch or reload. Keep private keys and student information off screen.</p>
     ${unit.list.filter(b=>!b.guard&&!b.rest&&b.id!=='points').map(b=>`<label>${b.title} ${materials.has(b.id)?' · '+materials.get(b.id).length+' ready':''}<input type="file" multiple accept="image/jpeg,image/png,image/webp" data-file="${b.id}"></label>`).join('')}
     <h2>One answer at a time</h2>
     <p>Before sharing your screen, add classroom-safe corrections from your worksheet. Put each answer on its own line. Use “Show check” during that section. Entries clear with the local pages.</p>
     ${unit.list.filter(b=>['ede','vwork','vcheck','drill','grammar','workbook','novel','cloze'].includes(b.id)).map(b=>`<div class="lp-checkpad"><label>${b.title} <textarea aria-label="${b.title} answers" rows="2" maxlength="4500" autocomplete="off" spellcheck="false" data-check="${b.id}" placeholder="One line per answer"></textarea></label>
     ${button('attach-'+b.id,'Set check')}<span role="status">${checks.has(b.id)?checks.get(b.id).length+' ready':''}</span></div>`).join('')}
    </details>`
 }
 function games(){
  const other=manual>=0||!unit
  return `<div class="lp-heading"><div><small>Speaking games · ${unit?label():'Choose a book'}</small><h1>What are we reviewing?</h1></div></div>
   ${unit&&!other?study():''}
   <section class="lp-games">
    ${linked?'':select('deck','Review set',(unit?option(-1,'Follow this week',manual<0):option(-1,'Select a book or chapter',manual<0))+choices.map((d,i)=>option(i,d.name,i===manual)).join(''))}
    ${!canPlay()?'<p>Mark attendance for a class of one to ten to play.</p>':''}
    <div>${(other?choices[manual]?.kind==='words':unit)?button('words','Vocabulary games','lp-primary',!canPlay())+button('cup','House Cup','',!canPlay()):''}
    ${(other?choices[manual]?.kind==='novel':unit.n)?button('novel','Novel games','lp-primary',!canPlay()):''}
    ${button('vault','Word Detective · Photos','',!canPlay())}
    ${!rehearsal?button('mission','January mystery','',!canPlay()):''}</div>
    <p>${linked?'Skyway Rally and the other speaking games use this week’s review.':'Choose a review set for Skyway Rally and the other speaking games.'} Word Detective uses its own photo cases. Game points stay in the game.</p>
   </section>`
 }
 function planner(){
  return `<section class="lp-desk">
    <header><div>${icon('book')} SPARKADE <span>${rehearsal?'Sample lesson':options.quick?'Sample games':'Teacher'}</span></div>
    ${rehearsal?'<a href="riverlight/classes.html?lesson=1">My classes '+icon('right')+'</a>':button('exit',linked?'Return to Portal':'Exit lesson')}</header>
    <nav>${(options.quick?[]:phases).map((t,i)=>button('tab'+i,t,tab===i?'lp-active':'')).join('')}</nav>
    ${options.quick?'<p>Sample materials · Exit to load your school file.</p>':choose()}${tab?games():agenda()}
   </section>`
 }
 function face(f,r){
  if(f.stretch)return `<div class="lp-stretch">${['When','Who','What','Where','Why'].map(k=>'<span>'+k+'</span>').join('')}</div>`
  if(f.home&&r){
   const [name,work]=f.home[r-1]
   return `<small>Task ${r} of ${f.home.length}</small><h1>${esc(name)}</h1><p class="lp-work">${esc(work)}</p>`
  }
  if(f.rows)return `<ol class="lp-lines">${f.rows.map((row,i)=>'<li>'+esc(row).replace('____',i<r?'<mark>'+esc(f.answers[i])+'</mark>':'______')+'</li>').join('')}</ol><p>${esc(f.hint)}</p>`
  const extra=f.answers?.slice(0,r).map(a=>'<p class="lp-answer">'+esc(a)+'</p>').join('')||''
  return `${f.label?'<small>'+esc(f.label)+'</small>':''}<h1 class="${f.q.length>58?'lp-long':''}">${esc(f.q)}</h1>
   ${f.materials?'<p class="lp-nextbook">'+esc(f.materials)+'</p>':''}${extra}
   ${f.hint?'<p>'+esc(f.hint)+'</p>':''}`
 }
 function secondsLeft(){return paused?remaining:Math.max(0,(until-performance.now())/1000)}
 function tick(){
  const timer=root.querySelector('[data-time]')
  if(!timer||view!=='stage')return
  timer.textContent=clock(Math.ceil(secondsLeft()))
  timer.classList.toggle('lp-ended',!secondsLeft())
 }
 function pause(){
  remaining=secondsLeft()
  paused=true
 }
 function resume(){
  if(!remaining)remaining=frame().clock||step().minutes*60
  until=performance.now()+remaining*1000
  paused=false
 }
 function stage(){
  const {i,f,r}=progress,b=step(),s=frame(),reveals=s.answers?.length||0
  const atEnd=f===b.frames.length-1&&r>=reveals
  const next=unit.list[i+1]
  const action=r<reveals?(s.home?'Show task '+(r+1):b.id==='preview'?(r?'Show example':'Show meaning'):'Reveal '+(r+1)):atEnd?(next?'Next · '+next.title:'Finish lesson'):'Next'
  const game=s.game&&canPlay()?button(s.game,s.game==='vault'?'Play four cases':'Play a review game','lp-play'):''
  const full=document.fullscreenElement?'Window':'Full screen'
  return `<section class="lp-stage ${b.rest||s.materials||b.guard||['opening','points','song'].includes(b.id)?'lp-dark':''}">
    <header><div><small>${digits(i+1)} / ${unit.list.length} · ${esc(b.title)}</small>${b.book?'<b>'+esc(b.book)+'</b>':''}</div>
    <div>${button('timer','<time data-time></time> '+(paused?'Resume':'Pause'))}${button('blank','Blank')}${document.fullscreenEnabled?button('full',full,'lp-wide'):''}</div></header>
    <article>${face(s,r)}${game}${checks.has(b.id)&&!s.materials?button('check','Show check','lp-pages'):''}${materials.has(b.id)&&!s.materials?button('slides','Show pages','lp-pages'):''}</article>
    <footer>${b.guard?'<strong>Independent work</strong>'+button('collect',b.guard,'lp-primary'):`
     <div>${button('plan','Plan')}${button('back','Back','',!i&&!f&&!r)}${!atEnd&&next?button('skip','Skip section','lp-quiet'):''}</div>
     <div>${b.frames.length>1?'<span>'+ (f+1)+' / '+b.frames.length+'</span>':''}${button('next',action+' '+icon('right'),'lp-primary')}</div>`}</footer>
    </section>`
 }
 function render(){
  if(dead||view==='game')return
  document.body.dataset.page='lesson'
  const panels={
   exit:linked?portalExit:classExit,
   attendance:['Stop sharing your screen.',linked?'Check attendance privately. Your lesson will stay open.':'Check attendance privately, then reopen Teach lesson.',button('cancel','Stay here')+button('roster','Sharing off · Attendance','lp-primary')],
   reset:['Restart this lesson?','Your place in this lesson will be cleared.',button('cancel','Cancel')+button('restart','Start over','lp-primary')],
   blank:['','',button('show','Show lesson')],
   done:['Lesson complete','',button('plan','Lesson plan','lp-primary')],
   collect:['Is everyone finished?','Check all work is in before showing the next activity.',button('cancel','Back to test')+button('confirm','Continue','lp-primary')]
  }
  let html
  if(view==='stage')html=stage()
  else if(view==='plan')html=planner()
  else if(view==='check'){
   const answers=checks.get(step().id)
   const start=Math.max(shown-3,0)
   html=`<section class="lp-stage"><header><div><small>${step().title} · Self-check</small><b>${esc(step().book)}</b></div>${shown<answers.length?button('show','Return to lesson'):''}</header>
    <article>${shown?`<ol class="lp-lines" start="${start+1}">${answers.slice(start,shown).map(v=>'<li>'+esc(v)+'</li>').join('')}</ol>`:'<h1>Read your answer aloud.</h1>'}<p>Explain your choice in a complete sentence.</p></article>
    <footer>${button('undoCheck','Back','',!shown)}${shown===answers.length?button('show','Finish check','lp-primary'):button('one','Reveal '+(shown+1)+' of '+answers.length,'lp-primary')}</footer></section>`
  }
  else if(view==='slides'){
   const urls=materials.get(step().id)
   html=`<div class="lp-view"><img alt="Classroom page ${slide+1}" src="${esc(urls[slide])}"><footer>${button('prevPage','Back','',!slide)} ${slide+1} / ${urls.length} ${button('nextPage','Next','',slide===urls.length-1)} ${button('show','Close pages')}</footer></div>`
  }else{
   const [title,note,actions]=panels[view]
   html=cover(title,note,actions,view==='blank'?' lp-black':'')
  }
  root.innerHTML=html+(error?'<p role="alert" class="lp-error">'+esc(error)+'</p>':'')
  tick()
  window.scrollTo(0,0)
 }
 function enter(i,f=0,r=0){
  if(i>=unit.list.length){if(!linked)keep(key(),null);progress=null;view='done';render();return}
  const reset=!progress||progress.i!==i||frame().clock&&progress.f!==f
  progress={i,f,r};view='stage'
  if(reset||frame().clock)remaining=frame().clock||step().minutes*60
  else pause()
  resume();track();render()
 }
 function advance(back=false){
  const {i,f,r}=progress,b=step(),s=frame()
  if(b.guard)return
  if(back){
   if(r)return enter(i,f,r-1)
   if(!f&&!i)return
   const j=f?i:i-1,k=f?f-1:unit.list[j].frames.length-1
   return enter(j,k,unit.list[j].frames[k].answers?.length||0)
  }
  if(r<(s.answers?.length||0))return enter(i,f,r+1)
  if(f+1<b.frames.length)return enter(i,f+1)
  enter(i+1)
 }
 async function launch(action){
  if(launching||!canPlay())return
  const origin=view
  const deck=origin==='plan'&&manual>=0?choices[manual]:action==='novel'?unit?.n:unit?.v
  if(!deck&&['novel','words','cup'].includes(action))return
  launching=true
  if(origin==='stage'){pause();track()}
  function leave(roll=false){
   stopGame=null
   if(dead)return
   view=roll&&!rehearsal?'attendance':origin
   if(view==='stage')resume()
   render()
  }
  try{
   const {openEvent}=await import('./events.js?rooms=5')
   if(dead||document.hidden)return
   const mode=['words','novel'].includes(action)?'activities':action
   const slot=[route,week,mode==='vault'?'pair':day,action,mode==='vault'?'':deck?.name].join('|')
   view='game'
   stopGame=openEvent(root,{mode,code,players,present,scope,sound:options.sound,portrait:options.portrait,lesson:{deck,day,slot},
    onLeave:()=>leave(),onAttendance:()=>leave(true)})
  }catch{
   error='This game could not open. Your lesson is still here.'
   leave()
  }finally{launching=false}
 }
 function act(id){
  if(dead||launching||document.hidden||view==='game'||document.documentElement.classList.contains('room-hidden'))return
  error=''
  if(view==='stage'&&step().guard&&!['collect','blank','timer','full'].includes(id))return
  if(id==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});return}
  if(id.startsWith('attach-')&&view==='plan'){
   const target=id.slice(7),input=root.querySelector('[data-check="'+target+'"]')
   const items=input.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
   const status=input.closest('.lp-checkpad').querySelector('[role=status]')
   if(!items.length){status.textContent='Add an answer first.';return}
   if(items.some(v=>v.length>160)){status.textContent='Limit each line to 160 characters.';return}
   checks.set(target,items);input.value=''
   status.textContent=items.length+' ready'
   return
  }
  if(id==='leave'&&view==='exit')return options.onLeave()
  if(id==='roster'&&view==='attendance'){
   if(!linked)return options.onAttendance()
   let used=false
   return options.onAttendance(indices=>{
    if(dead||used||view!=='attendance')return
    used=true
    if(!Array.isArray(indices)||new Set(indices).size!==indices.length||
       indices.some(i=>!Number.isInteger(i)||i<0||i>=players.length))return options.onMismatch()
    present=indices.slice()
    view='plan'
    render()
   })
  }
  if(id==='confirm')return enter(progress.i+1)
  if(id==='start'&&progress){resume();view='stage';track()}
  else if(id==='start'||id==='restart'){progress=null;return enter(0)}
  else if(/^jump\d+$/.test(id))return enter(+id.slice(4))
  else if(id==='next'||id==='back')return advance(id==='back')
  else if(id==='skip')return enter(progress.i+1)
  else if(id==='timer'){if(paused)resume();else pause();track()}
  else if(id==='show'){view='stage';if(oldView==='running')resume()}
  else if(['check','slides','blank'].includes(id)){oldView=paused?'paused':'running';pause();track();view=id;slide=0;shown=0}
  else if(id==='one'||id==='undoCheck')shown=Math.max(0,Math.min(checks.get(step().id).length,shown+(id==='one'?1:-1)))
  else if(id==='nextPage'||id==='prevPage')slide=Math.max(0,Math.min(materials.get(step().id).length-1,slide+(id==='prevPage'?-1:1)))
  else if(id==='plan'){if(progress){pause();track()}tab=0;view='plan'}
  else if(id==='cancel')view=view==='collect'?'stage':'plan'
  else if(id==='collect'||id==='exit'||id==='reset'||id==='attendance')view=id
  else if(id==='tab0'||id==='tab1'){tab=+id.slice(3);manual=-1}
  else if(['words','novel','vault','mission','cup'].includes(id))return launch(id)
  else return
  render()
 }
 function click(e){
  const el=e.target.closest('[data-lesson]')
  if(el&&!el.disabled)act(el.dataset.lesson)
 }
 function change(e){
  if(view!=='plan'||launching)return
  const {pick:k,file}=e.target.dataset,val=e.target.value
  if(file){
   const urls=Array.from(e.target.files).filter(f=>/^image\/(jpeg|png|webp)$/.test(f.type)).map(f=>URL.createObjectURL(f))
   if(!urls.length)return
   for(const url of materials.get(file)||[])URL.revokeObjectURL(url)
   materials.set(file,urls)
   render()
   const prep=root.querySelector('details');prep.open=true;prep.scrollIntoView()
   return
  }
  if(linked)return
  if(k==='size')present=players.slice(0,Number(val)).map((_,i)=>i)
  else if(k==='deck')manual=Number(val)
  else if(['route','week','day'].includes(k)){
   if(k==='route')route=valid(val)?val:''
   if(k==='week')week=+val
   if(k==='day')day=+val
   manual=-1;release();read()
  }else return
  render()
 }
 function keys(e){
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target.closest?.('select,input,textarea,button:focus-visible'))return
  const k=e.key
  const action=view==='stage'?({' ':'next',ArrowRight:'next',PageDown:'next',ArrowLeft:'back',PageUp:'back',b:'blank',p:'timer',f:'full'})[k]:
   view==='check'?({Escape:'show',ArrowRight:'one',ArrowLeft:'undoCheck'})[k]:
   view==='slides'?({Escape:'show',ArrowRight:'nextPage',ArrowLeft:'prevPage'})[k]:view==='blank'&&k==='b'?'show':''
  if(typeof action==='string'&&action){e.preventDefault();act(action)}
 }
 function hide(){
  if(document.hidden&&view==='stage'){pause();track();render()}
 }
 function fullscreen(){if(view==='stage')render()}
 root.addEventListener('click',click);root.addEventListener('change',change)
 document.addEventListener('keydown',keys)
 document.addEventListener('fullscreenchange',fullscreen)
 document.addEventListener('visibilitychange',hide)
 const pulse=setInterval(tick,500)
 read();render()
 return ()=>{
  dead=true;stopGame?.();release();useBooks();clearInterval(pulse)
  root.removeEventListener('click',click);root.removeEventListener('change',change)
  document.removeEventListener('keydown',keys);document.removeEventListener('fullscreenchange',fullscreen)
  document.removeEventListener('visibilitychange',hide)
 }
}
