// Teacher data stays in this mount. The session helper restores only validated context.
import {lessonSession} from './lesson-session.js?v=220'
import {lessonJournal} from './lesson-journal.js?v=220'
import {times} from './entry.js?v=220'
import {rules,lights} from './light-rules.js?v=17'
const el=(tag,cls,...children)=>{
  const n=document.createElement(tag)
  n.className='ld-'+cls
  n.append(...children)
  return n
}
const box=(cls,...children)=>el('div',cls,...children)
const btn=(label,onclick,cls='button')=>Object.assign(el('button',cls,label),{type:'button',onclick})
const note=s=>el('p','note',s)
const select=(label,pairs,val,change)=>{
  const n=el('select','select')
  n.setAttribute('aria-label',label)
  for(const [value,text] of pairs)n.append(Object.assign(el('option','option',text),{value}))
  n.value=val
  n.onchange=()=>change(n.value)
  return n
}
const skill=(val,change)=>select('Five Lights skill',lights.map(l=>[l,l]),val,change)
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const move=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+86400000*n).toISOString().slice(0,10)
const shortDay=d=>new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'))
const labelFor=i=>i.light||rules[i.rule]?.light||'Practice'
const mark=(s,l=s)=>{const n=el('span','pill',s);n.dataset.light=l;return n}
const uid=()=>crypto.randomUUID()
const nStudents=n=>n===1?'1 student':n+' students'

import {practiceLessons} from './lesson-demo.js?v=18'
import {lessonFeatures} from './lesson-features.js?v=220'
import {lessonStage} from './lesson-stage.js?v=182'
import {openSpeakRoom} from './speak-room.js?v=19'
export function lessonDesk({cls,pupils,present,demo,request,live,onWallet,lock=()=>{},simulate,prepareStage=()=>{},picture,panel=()=>{},effect=()=>{},onDate=()=>{},onChange=()=>{},chooseResult}){
  const root=el('section','desk'),head=box('head'),content=box('content'),msg=box('message')
  root.setAttribute('aria-label','Lesson points')
  msg.setAttribute('role','status')
  root.append(head,msg,content)
  const {classId}=cls,send=demo?(simulate||practiceLessons(pupils,request)):request
  const session=lessonSession(cls,demo)
  const journal=lessonJournal({get:()=>data,pupils,save})
  root.entries=journal.entries
  root.date=()=>date
  let date=session.date(),data=null,open=true,tab='homework',editing=false,itemId='',chosenLight='',mass=false
  let selected=new Set(),seq=0,saving=false,undoIds=[],failed=false,speech=false,extra='',room=null,disposed=false
  const stage=lessonStage()
  const read=()=>({data,date,today:today(),extra})
  function remember(){
    if(!data||disposed)return
    session.set(date,{tab,itemId,speech,extra,chosenLight})
  }
  function resumeCheck(r){
      const saved=session.get(date)
      const target=r.lesson.items.find(i=>i.id===saved.itemId&&i.kind===saved.tab)
      if(target){
        tab=target.kind;itemId=target.id
        chosenLight=lights.includes(saved.chosenLight)?saved.chosenLight:labelFor(target)
        speech=typeof saved.speech==='boolean'?saved.speech:tab==='class'||chosenLight==='Speak'
        extra=lights.includes(saved.extra)&&saved.extra!=='Speak'?saved.extra:''
        say();draw()
      }else{
        if(!r.lesson.items.some(i=>i.kind===tab))tab=r.lesson.items[0]?.kind||'homework'
        choose(r.lesson.items.find(i=>i.kind===tab))
      }
  }
  root.returnToLesson=()=>{
    if(blocked())return
    open=true
    if(editing){root.scrollIntoView({block:'start'});return}
    if(data&&(tab==='awards'||tab==='progress'))resumeCheck(data)
    else draw()
    root.scrollIntoView({block:'start'})
  }
  root.reloadLesson=()=>load(date)
  root.roster=()=>{if(!blocked()){open=false; draw(); root.scrollIntoView({block:'start'})}}
  root.quick=()=>{
    const item=find()
    if(!item||item.id==='c-word-detective'||blocked()||editing||room||date>today()||data.lesson.status!=='scheduled')return
    const snapshot=data
    const check=()=>!blocked()&&find()===item&&snapshot===data
    const list=pupils().filter(present)
    const turns=data.stats?.[itemId]?.turns||[]
    const count=s=>turns.filter(t=>t.studentId===s.studentId).length
    const min=Math.min(...list.map(count))
    return {title:item.label,light:speech?'Speak'+(extra?' + '+extra:''):chosenLight,people:list.map(s=>{
      const done=speech?count(s)>min:!eligible().includes(s)
      const run=()=>{
        if(!check()||!present(s)||done)return
        if(!speech)return award([s.studentId])
        return save('LessonTurn',{requestId:uid(),itemId,studentId:s.studentId,result:'correct',light:extra||null})
      }
      return {name:s.name,done,run}
    })}
  }
  const features=lessonFeatures({el,box,btn,note,select,mark,lights,live,read,pupils,present,save,draw,say:(...args)=>say(...args),stage,demo,launch,extra:v=>{extra=v;remember()},picture,effect,chooseResult})
  function apply(r){
    data=r
    for(const s of pupils()){
      s.lights=r.totals[s.studentId]||{}
      s.lightPeaks=r.peaks?.[s.studentId]||s.lights
    }
  }
  function leaveRoom(){stage(null);room=null}
  root.dispose=()=>{disposed=true;seq++;room?.close?.();room?.remove?.();leaveRoom()}
  root.jump=(dest,id)=>{
    if(blocked())return
    open=true
    if(!data){draw();say('Wait for the lesson to load.');return}
    if(dest==='activities'){
      changeTab('class')
      if(data.lesson.status==='scheduled'&&date<=today()){
        if(!find()&&data.lesson.items.length)changeTab('homework')
        if(find())return launch()
        say('Add a class activity to start a speaking round.')
      }
      root.scrollIntoView?.({block:'start'})
      return
    }
    if(dest==='awards'||dest==='progress')changeTab(dest)
    else {
      if(!find())changeTab(data.lesson.items.find(s=>s.kind==='class')?.kind||'homework')
      if(dest==='room'&&find()&&date<=today())return launch()
      if(!find()||date>today()){say('Select the lesson date and add an activity to start.',true);draw()}
      else {speech=dest==='speak'||chosenLight==='Speak';editing=mass=false;selected.clear();say();draw()}
    }
    root.scrollIntoView?.({block:'start'})
    if(id)root.querySelectorAll('.ld-turn').forEach(n=>{if(n.dataset.sid===id)n.scrollIntoView?.({block:'center'})})
  }
  function launch(){
    const item=find(),list=pupils().filter(present)
    if(!blocked()&&!room&&item?.id==='c-word-detective')return session.detective(date,list.length)
    if(room||blocked()||!item||date>today()||data.lesson.status!=='scheduled')return
    if(!list.length)return say('Mark at least one student present.',true)
    prepareStage()
    const day=date
    let key=item.id
    const stats=()=>data.stats?.[key]||{turns:[],scores:{}}
    let retry
    async function commit(method,fields){
      if(blocked()||key!==itemId||day!==date||!room?.open)throw Error('Refresh this lesson.')
      const keyText=JSON.stringify([method,fields])
      if(retry?.key!==keyText)retry={key:keyText,requestId:uid()}
      const r=await save(method,{...fields,requestId:retry.requestId},null,true)
      if(!r)throw Error('Save not confirmed. Try again.')
      retry=null
      return stats()
    }
    room=openSpeakRoom({
      demo,activity:{...item,light:labelFor(item)},pupils:list.map(({studentId,name})=>({studentId,name})),
      stats:stats(),library:structuredClone(data.library||[]),display:stage,close:leaveRoom,
      destinations:data.lesson.items.filter(i=>i.id!=='c-word-detective').map(i=>[i.id,(i.kind==='class'?'Class':'Homework')+' · '+i.label]),
      changeDestination:id=>{
        const next=data.lesson.items.find(i=>i.id===id)
        if(blocked()||day!==date||!next||!room?.open)return
        tab=next.kind
        choose(next)
        key=next.id
        return {activity:{...next,light:labelFor(next)},stats:stats()}
      },
      save:f=>commit('LessonTurn',{...f,itemId:key}),undo:id=>commit('LessonTurnUndo',{ids:[id]}),
      saveLibrary:library=>commit('LessonLibrary',{library,libraryRevision:data.libraryRevision||'0'})
    })
  }
  const awarded=()=>data.awards.filter(a=>a.itemId===itemId)
  const find=()=>data?.lesson.items.find(i=>i.id===itemId)
  const eligible=()=>pupils().filter(s=>present(s)&&!awarded().some(a=>a.studentId===s.studentId))
  const say=(t='',error=false)=>{msg.textContent=t;msg.dataset.error=error?'yes':'no'}
  const blocked=()=>disposed||saving||!live()
  function reset(){editing=mass=false;selected.clear();undoIds=[];chosenLight='';itemId=''}
  function choose(i){
    if(blocked())return
    reset();itemId=i?.id||'';chosenLight=i?labelFor(i):'';speech=chosenLight==='Speak'||tab==='class';extra='';say();draw()
  }
  function changeTab(value){
    if(blocked())return
    tab=value;open=true
    choose(data?.lesson.items.find(i=>i.kind===tab))
  }
  async function load(d){
    if(blocked()||!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d)))return
    const token=++seq
    date=d;data=null;failed=false;reset();onDate(date);draw();say('Loading this lesson…')
    try{
      const r=await send('Lesson',{classId,date:d})
      if(!live()||seq!==token)return
      validate(r);apply(r)
      onDate(date)
      resumeCheck(r)
    }catch{
      if(seq===token&&live()){failed=true;draw();say('The lesson could not load. The regular class controls are still available.',true)}
    }
  }
  function validate(r){
    if(!r?.ok||r.classId!==classId||r.date!==date||!Array.isArray(r.lesson?.items)||!Array.isArray(r.awards)||!r.totals)throw Error()
  }
  function refresh(){if(!saving){if(!room)stage(null);selected.clear();draw()}}
  root.refreshLesson=refresh
  root.showLights=()=>changeTab('progress')
  function changeDate(d){if(!blocked()){open=true;load(d)}}
  function draw(){
    const withRoster=open&&!failed&&(!data||tab==='progress'||tab==='awards'||editing||
      (data.lesson.status==='scheduled'&&date<=today()&&!!find()))
    if(data&&(find()||!data.lesson.items.length))remember()
    panel(withRoster)
    onChange(date)
    const lastList=content.querySelector?.(".ld-list")
    const scrollTop=lastList?.scrollTop||0,scrollLeft=lastList?.scrollLeft||0
    const cal=Object.assign(el('input','date'),{type:'date',value:date,min:'2000-01-01',max:'2099-12-31'})
    cal.setAttribute('aria-label','Lesson date in Seoul')
    cal.onchange=()=>changeDate(cal.value)
    const days=demo?[]:times(cls.code)
    const step=n=>{
      let d=move(date,n)
      if(days.length)for(let i=0;i<6&&!days.includes((new Date(d+'T00:00:00Z').getUTCDay()+6)%7);i++)d=move(d,n)
      return d
    }
    const dates=box('dates',btn('‹',()=>changeDate(step(-1)),'prev'),cal,btn('›',()=>changeDate(step(1)),'next'))
    for(const [direction,button,n] of [['Previous',dates.firstElementChild,-1],['Next',dates.lastElementChild,1]]){
      const label=direction+(days.length?' class day':' day')+' · '+shortDay(step(n))
      button.setAttribute('aria-label',label);button.title=label
    }
    const title=btn(date===today()?'Today’s lesson':'Lesson points',()=>{open=!open;draw()},'title')
    title.setAttribute('aria-expanded',String(open))
    head.replaceChildren(box('heading',title,el('span','subtitle',shortDay(date)+(demo?' · Practice':' · Seoul'))),dates,
      ...(date!==today()?[btn('Today',()=>changeDate(today()))]:[]),
      btn(open?'Private roster':'Resume lesson',()=>{open=!open;draw()},'fold'))
    content.replaceChildren()
    content.hidden=!open
    if(!open){
      if(data){const count=data.lesson.items.length;title.textContent+=(count?' · '+count+' checks':'')}return
    }
    if(!data){if(failed)content.append(btn('Retry lesson',()=>load(date)));return}
    const {lesson,awards}=data,items=lesson.items
    const locked=['closed','review'].includes(lesson.status)
    const nav=box('nav')
    for(const [id,label] of [['homework','Homework'],['class','Activities']]){
      const n=items.filter(i=>i.kind===id).length
      const t=btn(label+(id==='progress'||id==='awards'?'':' · '+n),()=>changeTab(id),'tab')
      t.setAttribute('aria-pressed',String(tab===id));nav.append(t)
    }
    if(demo||(!locked&&items.some(i=>i.id==='c-word-detective'))){
      const start=btn('Word Detective',()=>{if(!blocked()&&!editing){remember();session.detective(date,pupils().filter(present).length)}},'vault')
      start.setAttribute('aria-label','Word Detective');start.disabled=!!editing
      nav.append(start)
    }
    content.append(nav)
    if(lesson.note)content.append(note(lesson.note))
    if(tab==='progress')return features.progress(content)
    if(tab==='awards')return features.distinctions(content)
    if(locked){content.append(note(lesson.status==='review'?'Schedule conflict. Awards are paused for this date.':'No class on this date. Choose another day.'));return}
    if(date>today())content.append(note('Preview only. You can edit this plan now and award XP on the lesson date.'))
    if(editing){editor();return}
    const left=box('list'),right=box('right')
    for(const item of items.filter(i=>i.kind===tab)){
      const n=awards.filter(a=>a.itemId===item.id).length,turns=data.stats?.[item.id]?.turns.length||0
      const b=btn(box('line',el('span','itemname',item.label),box('itemfoot',mark(labelFor(item)),el('span','count',turns?turns+' spoken':n+' checked'))),()=>choose(item),'item')
      b.setAttribute('aria-pressed',String(itemId===item.id))
      left.append(b)
    }
    const add=()=>{editing='add';say();draw()}
    if(!left.children.length){
      content.append(box('empty',note(items.length?'No checks in this section.':'No published plan for this class and date. Add a check or choose another day.'),btn(tab==='homework'?'+ Add homework':'+ Add class activity',add,'main')))
      return
    }
    left.append(btn(tab==='homework'?'+ Add homework':'+ Add class activity',add,'link'))
    const selection=select('Current activity',items.filter(i=>i.kind===tab).map(i=>[i.id,i.label]),itemId,id=>choose(items.find(i=>i.id===id)))
    content.append(box('choose-item',selection,btn('+ Add',add,'link')))
    content.append(box('split',left,right))
    left.scrollTop=scrollTop;left.scrollLeft=scrollLeft
    const item=find()
    if(!item)return
    if(item.id==='c-word-detective'){
      right.append(el('h3','current','Word Detective'),note('Open the vault to run the game, check both speaking roles or undo a pair. The word list stays private.'),
        btn(date>today()?'Preview the vault':'Open the vault',()=>session.detective(date,pupils().filter(present).length),'main'))
      return
    }
    const detail=item.detail||rules[item.rule]?.evidence||'Confirm the student work before awarding.'
    const instructions=el('details','evidence',el('summary','more-detail','Instructions'),note(detail))
    instructions.append(btn('Edit check',()=>{editing='edit';say();draw()},'link'))
    right.append(box('row',el('h3','current',item.label),instructions))
    if(date>today()){right.append(mark(labelFor(item)));return}
    const switchTo=value=>{speech=value;mass=false;selected.clear();say();draw()}
    const modes=box('modes',select('Scoring mode',[['check','Check work'],['speak','Speaking turns']],speech?'speak':'check',mode=>{
      if(mode==='check'&&chosenLight==='Speak')chosenLight=labelFor(item)==='Speak'?'Practice':labelFor(item)
      switchTo(mode==='speak')
    }))
    modes.append(btn('Team activity',launch,'main'))
    const strip=box('strip',modes)
    right.append(strip)
    if(speech)return features.speaking(right,item,strip)
    
    const leftToCheck=eligible(),done=awarded()
    const actions=box('row',mark('+1 XP',chosenLight),skill(chosenLight,v=>{chosenLight=v;speech=v==='Speak';draw()}))
    const buttons=box('actions')
    const group=btn(mass?'Cancel selection':'Choose several',()=>{mass=!mass;selected.clear();say();draw()})
    const everyone=btn('All present',()=>{mass=true;selected=new Set(eligible().map(s=>s.studentId));say();draw()})
    group.disabled=everyone.disabled=!leftToCheck.length
    buttons.append(group,everyone)
    strip.append(actions,buttons)
    if(mass)right.append(note('Uncheck anyone whose work is missing, late or still needs review. No penalty is applied.'))
    const people=box('people')
    people.classList.add('ld-roster')
    people.dataset.count=String(pupils().length)
    for(const s of pupils()){
      const id=s.studentId,a=done.find(a=>a.studentId===id),away=!present(s),picked=selected.has(id)
      const desc=a?'✓ '+a.light+' +1':away?'Absent':mass?(picked?'Selected':'Select'):'+1 XP'
      const tile=btn(box('who',el('strong','name',s.name),el('span','amount',desc)),()=>{
        if(!present(s)||a)return
        if(!mass)return award([id])
        if(selected.has(id))selected.delete(id);else selected.add(id)
        draw()
      },'pupil')
      tile.prepend(picture(s))
      tile.setAttribute('aria-label',s.name+' · '+desc)
      tile.disabled=!!a||away;tile.dataset.state=a?'done':away?'away':picked?'picked':'ready'
      if(mass&&!a&&!away)tile.setAttribute('aria-pressed',String(picked))
      const line=box('person',tile)
      line.classList.add('ld-card')
      line.dataset.state=tile.dataset.state
      if(a){
        const u=btn('Undo',()=>undo([a.id]),'undo')
        u.setAttribute('aria-label','Undo XP for '+s.name)
        line.append(u)
      }
      people.append(line)
    }
    right.append(people)
    if(mass){
      const give=btn('Give +1 XP to '+nStudents(selected.size),()=>award([...selected]),'main')
      give.disabled=!selected.size;right.append(give)
    }
    if(undoIds.length>1)right.append(btn('Undo last group',()=>undo(undoIds),'link'))
    right.append(note(done.length+' checked · '+leftToCheck.length+' remaining here. '+(mass?'':'Tap a name to give 1 XP.')))
  }
  function award(ids){
    const can=eligible().map(s=>s.studentId)
    if(blocked()||!ids.length||ids.some(id=>!can.includes(id))||date>today())return
    save('LessonXP',{requestId:uid(),studentIds:ids,itemId,light:chosenLight})
  }
  function undo(ids){save('LessonUndo',{ids})}

  // The courtyard shares this lesson's selected check, attendance, lock and server revision.
  const attempts=new Map()
  const failure=(message,retry=false)=>({ok:false,message,retry})
  const score=(r,a)=>Number(r.stats?.[a.itemId]?.scores?.[a.studentId]?.[a.light]??0)
  const rows=(r,a)=>a.light==='Speak'?r.stats?.[a.itemId]?.turns||[]:r.awards
  root.courtActivity=studentId=>{
    const item=find(),light=chosenLight,day=today(),busy=blocked()||room||editing
    const student=!busy&&pupils().find(s=>s.studentId===studentId)
    const title=item?[light==='Speak'?'Full sentence':'',item.label,date!==day?shortDay(date):''].filter(Boolean).join(' · '):''
    const a={classId,studentId,date,day,itemId,light,title,revision:data?.lesson.revision,session:seq,disabled:null}
    if(item?.id==='c-word-detective')a.disabled='Award this pair in Word Detective.'
    else if(busy)a.disabled='Finish the current lesson action first.'
    else if(!student||!present(student))a.disabled='Choose a student who is present.'
    else if(!data)a.disabled=failed?'Refresh the lesson to give XP.':'Loading the lesson…'
    else if(data.lesson.status!=='scheduled'||date>day)a.disabled='Choose a scheduled lesson for today or an earlier day.'
    else if(!item?.id||typeof item.label!=='string'||!item.label.trim()||!lights.includes(light)||a.revision==null||a.revision==='')a.disabled='Choose a lesson activity first.'
    else if(score(data,a)>=1||awarded().some(x=>x.studentId===studentId))a.disabled='Already checked for this activity.'
    else if(light==='Speak'){
      const turns=rows(data,a),count=id=>turns.filter(t=>t.studentId===id).length
      const done=count(studentId)
      if(pupils().some(s=>present(s)&&count(s.studentId)<done))a.disabled='Let everyone finish this speaking round first.'
    }
    return a
  }
  root.courtAward=async(studentId,requestId,activity)=>{
    const a=root.courtActivity(studentId)
    if(a.disabled)return failure(a.disabled)
    if(!activity||Object.keys(a).some(k=>activity[k]!==a[k]))return failure('The activity changed. Choose it again.')
    const key=JSON.stringify([a.session,a.date,a.revision,studentId,itemId,a.light])
    if(typeof requestId!=='string'||!requestId.trim()||attempts.has(requestId)&&attempts.get(requestId)!==key)
      return failure('Choose the student again to start a new check.')
    if(!attempts.has(requestId)&&[...attempts.values()].includes(key))return failure('Retry the original check or refresh the lesson.')
    const speak=a.light==='Speak',before=data,priorScore=score(data,a)
    const fields=speak?{requestId,itemId,studentId,result:'correct',light:null}:{requestId,itemId,studentIds:[studentId],light:a.light}
    attempts.set(requestId,key)
    const r=await save(speak?'LessonTurn':'LessonXP',fields,null,'court')
    if(!r?.retry)attempts.set(requestId,null)
    if(!r?.ok)return r||failure('Reopen this lesson to check the result.')
    const entries=rows(r,a).filter(x=>x.id&&x.studentId===studentId&&(!x.requestId||x.requestId===requestId)&&
      (speak?x.result==='correct'&&(!x.itemId||x.itemId===a.itemId):x.itemId===a.itemId&&x.light===a.light)&&
      !rows(before,a).some(old=>old.id===x.id))
    if(entries.length!==1||score(r,a)!==priorScore+1)return failure('No new XP confirmed. Check the lesson before trying again.')
    const entry=entries[0]
    effect('award')
    const undo=async()=>{
      if(blocked()||room||!data||date!==a.date||seq!==a.session||data.lesson.revision!==a.revision||
        !rows(data,a).some(x=>x.id===entry.id&&x.studentId===studentId))
        return failure('Open the original lesson to check this award.')
      const result=await save(speak?'LessonTurnUndo':'LessonUndo',{ids:[entry.id]},null,'court')
      if(!result?.ok)return result||failure('Reopen this lesson to check the result.')
      if(rows(result,a).some(x=>x.id===entry.id)||score(result,a)!==priorScore)return failure('Undo was not confirmed. Check the lesson.')
      effect('undo')
      return {ok:true}
    }
    return {ok:true,label:'1 '+a.light+' XP',undo}
  }

  function editor(){
    const item=editing==='edit'?find():null
    const f=el('form','editor'),label=Object.assign(el('input','input'),{type:'text',required:true,maxLength:160,value:item?.label||'',placeholder:'e.g. Vocabulary · pages 8–9'})
    const ruleKeys=Object.keys(rules),initial=item?.rule||ruleKeys[0]
    const l=skill(item?labelFor(item):rules[initial].light,()=>{})
    const rule=select('Activity type',ruleKeys.map(k=>[k,rules[k].name]),initial,v=>{l.value=rules[v].light;if(!label.value.trim())label.placeholder=rules[v].name})
    if(item)rule.disabled=true
    const detail=Object.assign(el('input','input'),{type:'text',maxLength:500,value:item?.detail||'',placeholder:'Optional evidence or page instructions'})
    const field=(t,n)=>el('label','field',t,n)
    const submit=btn('Save check',null,'main');submit.type='submit'
    f.append(field('Activity type',rule),field('Default Light',l),field('Name on the class board',label),field('What to check',detail),
      box('row',submit,btn('Cancel',()=>{editing=false;draw()})))
    if(item)f.append(note('Renaming keeps earned XP. Add another check for a different goal.'))
    if(item&&!awarded().length&&!data.protectedIds?.includes(item.id)){
      const remove=btn('Remove from this lesson',()=>{remove.textContent='Confirm removal';remove.onclick=()=>save('LessonEdit',{items:data.lesson.items.filter(i=>i.id!==item.id)})},'link')
      f.append(remove)
    }
    f.onsubmit=e=>{
      e.preventDefault()
      if(!label.value.trim())return say('Enter the activity name.',true)
      const next={id:item?.id||'custom-'+uid(),label:label.value.trim(),rule:rule.value,light:l.value,kind:tab,detail:detail.value.trim()}
      const list=data.lesson.items
      if(list.some(i=>i.id!==next.id&&i.kind===tab&&i.label.toLowerCase()===next.label.toLowerCase()))return say('This lesson already has a check with that name.',true)
      save('LessonEdit',{items:item?list.map(i=>i.id===next.id?next:i):[...list,next]},next.id)
    }
    content.append(f)
  }
  async function save(method,fields,nextId,inside=false){
    if(blocked())return
    const previous=data,payload={...fields,classId,date,revision:previous.lesson.revision}
    let received=false
    saving=true;lock(true);root.inert=true;root.setAttribute('aria-busy','true')
    say(method==='LessonXP'?'Saving XP…':'Saving…')
    try{
      const r=await send(method,payload)
      received=true
      if(disposed||!live())return
      validate(r);journal.confirm(r,previous,method,fields);apply(r)
      editing=false;mass=false;selected.clear();undoIds=[]
      // Courtyard feedback waits for the new entry and score to agree.
      if(inside==='court'){say();draw();return r}
      if(method==='LessonTurn'||method==='LessonTurnUndo'){
        const t=r.stats?.[itemId]
        const v=t?.scores[fields.studentId]?.Speak||0
        if(method==='LessonTurnUndo')effect('undo')
        else if(fields.result==='correct'&&lights.some(l=>(t?.scores[fields.studentId]?.[l]||0)>(previous.stats?.[itemId]?.scores?.[fields.studentId]?.[l]||0)))effect('award')
        say(method==='LessonTurn'?'Turn saved · '+(pupils().find(s=>s.studentId===fields.studentId)?.name||'Student')+' · Speak '+(v>0?'+':'')+v+' this activity.':'Turn undone. XP updated.')
      }else if(method==='LessonLibrary')say('Activity library saved.')
      else if(method==='LessonNominate')say('Nominated for review. No Sparkles awarded.')
      else if(method==='LessonReview'){
        if(r.wallet&&r.wallet.saved!==false){
         const n=previous.nominations.find(x=>x.id===fields.id)
         const s=pupils().find(x=>x.studentId===n?.studentId)
         const message='Approved · '+(s?.name||'Student')+' earned 1 Sparkle.'
         say(message);onWallet(r.wallet,message,{studentId:n.studentId,delta:1,label:'Special achievement'},r.wallet.batchId)
        }else say(r.wallet?'This award was already undone.':'Review saved.')
      }else if(method==='LessonEdit'){
        itemId=nextId||r.lesson.items.find(i=>i.kind===tab)?.id||''
        chosenLight=find()?labelFor(find()):'';speech=chosenLight==='Speak'||tab==='class';extra=''
        say('Saved for '+shortDay(date)+'. Earlier XP is unchanged.')
      }else if(method==='LessonXP'){
        const entries=awarded().filter(a=>fields.studentIds.includes(a.studentId)&&!previous.awards.some(b=>b.id===a.id))
        undoIds=entries.filter(a=>!a.requestId||a.requestId===fields.requestId).map(a=>a.id)
        if(undoIds.length)effect('award')
        say(undoIds.length?'Saved · '+nStudents(undoIds.length)+' earned +1 '+fields.light+' XP.':'Already checked. No duplicate XP was given.')
      }else {if(method==='LessonUndo')effect('undo');say('XP updated. Sparkles are unchanged.')}
      draw();return r
    }catch(error){
      if(disposed||!live())return
      if(inside==='court'){
        const retry=!received&&!error?.declined
        const reason=retry?'Save not confirmed. Retry the same change.':'Refresh the lesson to check the result.'
        say(reason,true)
        return failure(reason,retry)
      }
      if(inside){say('Refresh this lesson if your changes do not appear.',true);return}
      say('Save not confirmed. Retry the same change or refresh to check the latest lesson.',true)
      msg.append(btn('Retry save',()=>save(method,fields,nextId)),btn('Reload lesson',()=>load(date)))
    }finally{
      root.inert=false;root.removeAttribute('aria-busy');saving=false;lock(false)
    }
  }
  root.ready=load(date)
  return root
}
