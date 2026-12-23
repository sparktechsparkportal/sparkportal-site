// Only the signed-in teacher board imports this module. Never persist class data in the browser.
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

// A rehearsal has an isolated in-memory XP register. No real roster or network write is used.
function rehearsal(pupils,request){
  const lessons=new Map(),credits=[],bonuses=new Set()
  const run=async (method,p)=>{
    const {classId,date}=p
    if(!lessons.has(date))lessons.set(date,{status:'scheduled',revision:'practice',items:[
      {id:'practice-a',kind:'homework',label:'Vocabulary workbook · pages 8–9',rule:'VOC.PAGES'},
      {id:'practice-b',kind:'homework',label:'Read aloud · Chapter 2',rule:'NOV.READ'},
      {id:'practice-c',kind:'class',label:'Explain a context clue',rule:'VOC.CLUE'},
      {id:'practice-d',kind:'class',label:'Retell a chapter',rule:'NOV.TALK'},
      {id:'practice-e',kind:'class',label:'Recall the new words',rule:'VOC.RECALL'}]})
    let lesson=lessons.get(date)
    if(method==='LessonEdit'){lesson={...lesson,items:p.items,revision:uid()};lessons.set(date,lesson)}
    if(method==='LessonXP')for(const studentId of p.studentIds){
      if(!credits.some(a=>a.date===date&&a.studentId===studentId&&a.itemId===p.itemId&&!a.undone))
        credits.push({date,id:uid(),itemId:p.itemId,studentId,light:p.light})
    }
    if(method==='LessonUndo')for(const a of credits)if(p.ids.includes(a.id))a.undone=true
    if(method==='LessonSparkle'){
      if(bonuses.has(p.studentId))return {ok:true,saved:false,already:true}
      const r=await request('Award',{classId,awards:[{batchId:p.batchId,studentIds:[p.studentId],behaviourId:p.behaviourId}]})
      bonuses.add(p.studentId)
      return {...r,saved:true}
    }
    const totals=Object.fromEntries(pupils().map(s=>[s.studentId,Object.fromEntries(lights.map(l=>[l,0]))]))
    for(const a of credits)if(!a.undone&&totals[a.studentId])totals[a.studentId][a.light]++
    return {ok:true,lesson,totals,classId,date,awards:credits.filter(a=>!a.undone&&a.date===date)}
  }
  run.forget=id=>bonuses.delete(id)
  return run
}
export function lessonDesk({cls,pupils,present,demo,behaviours,request,live,onWallet,onEditPoints,lock=()=>{}}){
  const root=el('section','desk'),head=box('head'),content=box('content'),msg=box('message')
  root.setAttribute('aria-label','Lesson points')
  msg.setAttribute('role','status')
  root.append(head,msg,content)
  const {classId}=cls,send=demo?rehearsal(pupils,request):request
  let date=today(),data=null,open=true,tab='homework',editing=false,itemId='',chosenLight='',mass=false
  let selected=new Set(),seq=0,saving=false,undoIds=[],star=null,failed=false
  const awarded=()=>data.awards.filter(a=>a.itemId===itemId)
  const find=()=>data?.lesson.items.find(i=>i.id===itemId)
  const eligible=()=>pupils().filter(s=>present(s)&&!awarded().some(a=>a.studentId===s.studentId))
  const say=(t='',error=false)=>{msg.textContent=t;msg.dataset.error=error?'yes':'no'}
  const blocked=()=>saving||!live()
  function reset(){editing=mass=false;selected.clear();star=null;undoIds=[];chosenLight='';itemId=''}
  function choose(i){
    if(blocked())return
    reset();itemId=i?.id||'';chosenLight=i?labelFor(i):'';say();draw()
  }
  function changeTab(value){
    if(blocked())return
    tab=value;open=true
    choose(data?.lesson.items.find(i=>i.kind===tab))
  }
  async function load(d){
    if(blocked()||!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d)))return
    const token=++seq
    date=d;data=null;failed=false;reset();draw();say('Loading this lesson…')
    try{
      const r=await send('Lesson',{classId,date:d})
      if(!live()||seq!==token)return
      validate(r);data=r
      if(tab!=='progress'&&!r.lesson.items.some(i=>i.kind===tab))tab=r.lesson.items[0]?.kind||'homework'
      choose(r.lesson.items.find(i=>i.kind===tab))
    }catch{
      if(seq===token&&live()){failed=true;draw();say('The lesson could not load. The regular class controls are still available.',true)}
    }
  }
  function validate(r){
    if(!r?.ok||r.classId!==classId||r.date!==date||!Array.isArray(r.lesson?.items)||!Array.isArray(r.awards)||!r.totals)throw Error()
  }
  function refresh(){if(!saving){selected.clear();draw()}}
  root.refreshLesson=refresh
  root.lessonUndoStar=id=>{if(demo)send.forget?.(id)}
  function changeDate(d){if(!blocked()){open=true;load(d)}}
  function draw(){
    const lastList=content.querySelector?.(".ld-list")
    const scrollTop=lastList?.scrollTop||0,scrollLeft=lastList?.scrollLeft||0
    const cal=Object.assign(el('input','date'),{type:'date',value:date,min:'2000-01-01',max:'2099-12-31'})
    cal.setAttribute('aria-label','Lesson date in Seoul')
    cal.onchange=()=>changeDate(cal.value)
    const dates=box('dates',btn('‹',()=>changeDate(move(date,-1)),'prev'),cal,btn('›',()=>changeDate(move(date,1)),'next'))
    dates.firstElementChild.setAttribute('aria-label','Previous day')
    dates.lastElementChild.setAttribute('aria-label','Next day')
    const title=btn(date===today()?'Today’s lesson':'Lesson points',()=>{open=!open;draw()},'title')
    title.setAttribute('aria-expanded',String(open))
    head.replaceChildren(box('heading',title,el('span','subtitle',shortDay(date)+(demo?' · Practice':' · Seoul'))),dates,
      ...(date!==today()?[btn('Today',()=>changeDate(today()))]:[]),
      btn(open?'Student board':'Show lesson',()=>{open=!open;draw()},'fold'))
    content.replaceChildren()
    content.hidden=!open
    if(!open){
      if(data){const count=data.lesson.items.length;title.textContent+=(count?' · '+count+' checks':'')}return
    }
    if(!data){if(failed)content.append(btn('Retry lesson',()=>load(date)));return}
    const {lesson,awards}=data,items=lesson.items
    const locked=['closed','review'].includes(lesson.status)
    const nav=box('nav')
    for(const [id,label] of [['homework','Homework'],['class','Class activities'],['progress','Five Lights']]){
      const n=items.filter(i=>i.kind===id).length
      const t=btn(label+(id==='progress'?'':' · '+n),()=>changeTab(id),'tab')
      t.setAttribute('aria-pressed',String(tab===id));nav.append(t)
    }
    nav.append(btn('Refresh',()=>load(date),'link'))
    content.append(nav)
    if(lesson.note)content.append(note(lesson.note))
    if(tab==='progress'){
      const grid=box('progress')
      for(const s of pupils()){
        const t=data.totals[s.studentId]||{}
        const count=awards.filter(a=>a.studentId===s.studentId).length
        grid.append(box('progressrow',el('strong','name',s.name),...lights.map(l=>mark(l+' '+(t[l]||0),l)),el('span','today','+'+count+' this lesson')))
      }
      content.append(note('Class totals across lessons. A verified check earns 1 XP. Sparkles are awarded separately.'),grid)
      return
    }
    if(locked){content.append(note(lesson.status==='review'?'Schedule conflict. Awards are paused for this date.':'No class on this date. Choose another day.'));return}
    if(date>today())content.append(note('Preview only. You can edit this plan now and award XP on the lesson date.'))
    if(editing){editor();return}
    const left=box('list'),right=box('right')
    for(const item of items.filter(i=>i.kind===tab)){
      const n=awards.filter(a=>a.itemId===item.id).length
      const b=btn(box('line',el('span','itemname',item.label),box('itemfoot',mark(labelFor(item)),el('span','count',n+' checked'))),()=>choose(item),'item')
      b.setAttribute('aria-pressed',String(itemId===item.id))
      left.append(b)
    }
    const add=()=>{editing='add';star=null;say();draw()}
    if(!left.children.length){
      content.append(box('empty',note(items.length?'No checks in this section.':'No published plan for this class and date. Add a check or choose another day.'),btn(tab==='homework'?'+ Add homework':'+ Add class activity',add,'main')))
      return
    }
    left.append(btn(tab==='homework'?'+ Add homework':'+ Add class activity',add,'link'))
    content.append(box('split',left,right))
    left.scrollTop=scrollTop;left.scrollLeft=scrollLeft
    const item=find()
    if(!item)return
    const detail=item.detail||rules[item.rule]?.evidence||'Confirm the student work before awarding.'
    right.append(box('row',el('h3','current',item.label),btn('Edit',()=>{editing='edit';say();draw()},'link')),note(detail))
    if(date>today()){right.append(mark(labelFor(item)));return}
    if(star){bonusForm(right,item);return}
    const leftToCheck=eligible(),done=awarded()
    const actions=box('row',mark('+1 XP',chosenLight),skill(chosenLight,v=>{chosenLight=v;draw()}))
    const buttons=box('actions')
    const group=btn(mass?'Cancel selection':'Choose several',()=>{mass=!mass;selected.clear();say();draw()})
    const everyone=btn('All present',()=>{mass=true;selected=new Set(eligible().map(s=>s.studentId));say();draw()})
    group.disabled=everyone.disabled=!leftToCheck.length
    buttons.append(group,everyone)
    right.append(actions,buttons)
    if(mass)right.append(note('Uncheck anyone whose work is missing, late or still needs review. No penalty is applied.'))
    const people=box('people')
    for(const s of pupils()){
      const id=s.studentId,a=done.find(a=>a.studentId===id),away=!present(s),picked=selected.has(id)
      const desc=a?'✓ '+a.light+' +1':away?'Absent':mass?(picked?'Selected':'Select'):'+1 XP'
      const tile=btn(box('who',el('strong','name',s.name),el('span','amount',desc)),()=>{
        if(!present(s)||a)return
        if(!mass)return award([id])
        if(selected.has(id))selected.delete(id);else selected.add(id)
        draw()
      },'pupil')
      tile.disabled=!!a||away;tile.dataset.state=a?'done':away?'away':picked?'picked':'ready'
      if(mass&&!a&&!away)tile.setAttribute('aria-pressed',String(picked))
      const line=box('person',tile)
      if(a){
        const u=btn('Undo',()=>undo([a.id]),'undo')
        u.setAttribute('aria-label','Undo XP for '+s.name)
        line.append(u)
        if(date===today()&&!away){
          const give=btn('✦ Sparkle',()=>{star=s;say();draw()},'spark')
          give.setAttribute('aria-label','Review Sparkle for '+s.name);line.append(give)
        }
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
  function bonusForm(right,item){
    const s=star,reasons=behaviours().filter(b=>b.active!==false&&Number(b.points)===1)
    right.append(el('h3','current','One Sparkle for '+s.name+'?'),note('This adds 1 spendable Sparkle for exceptional work. The lesson bonus is available only if no positive points have been given today.'))
    const back=btn('Back',()=>{star=null;say();draw()})
    if(!reasons.length){right.append(note('Create a +1 reason in Edit points first.'),box('row',back,btn('Edit points',onEditPoints)));return}
    const list=select('Reason for the Sparkle',[['','Choose a +1 reason'],...reasons.map(r=>[r.behaviourId,r.label])],'',()=>{})
    const go=btn('Give 1 Sparkle',()=>{
      if(!list.value)return say('Choose the reason first.',true)
      if(!present(s)||date!==today())return say('Refresh the lesson and check attendance.',true)
      save('LessonSparkle',{batchId:'ls'+uid(),studentId:s.studentId,behaviourId:list.value,itemId:item.id})
    },'sparkconfirm')
    right.append(list,box('row',back,go))
  }
  async function save(method,fields,nextId){
    if(blocked())return
    const previous=data,payload={...fields,classId,date,revision:previous.lesson.revision}
    saving=true;lock(true);root.inert=true;root.setAttribute('aria-busy','true')
    say(method==='LessonXP'?'Saving XP…':'Saving…')
    try{
      const r=await send(method,payload)
      if(!live())return
      if(method==='LessonSparkle'){
        if(demo&&r?.already&&!r.saved){star=null;draw();say('Already awarded today. No extra Sparkle was added.');return}
        if(!r?.ok||!Number.isFinite(r.totals?.[fields.studentId]?.points))throw Error()
        const focus=r.saved?{studentId:star.studentId,delta:1,label:behaviours().find(a=>a.behaviourId===fields.behaviourId)?.label||'Excellent work'}:null
        const message=r.saved?star.name+' earned 1 Sparkle.':'Already awarded today. No extra Sparkle was added.'
        star=null;draw();say(message)
        onWallet(r,message,focus,fields.batchId);return
      }
      validate(r)
      data=r;editing=false;mass=false;selected.clear();undoIds=[]
      if(method==='LessonEdit'){
        itemId=nextId||r.lesson.items.find(i=>i.kind===tab)?.id||''
        chosenLight=find()?labelFor(find()):''
        say('Saved for '+shortDay(date)+'. Earlier XP is unchanged.')
      }else if(method==='LessonXP'){
        const entries=awarded().filter(a=>fields.studentIds.includes(a.studentId)&&!previous.awards.some(b=>b.id===a.id))
        undoIds=entries.filter(a=>!a.requestId||a.requestId===fields.requestId).map(a=>a.id)
        say(undoIds.length?'Saved · '+nStudents(undoIds.length)+' earned +1 '+fields.light+' XP.':'Already checked. No duplicate XP was given.')
      }else say('XP updated. Sparkles are unchanged.')
      draw()
    }catch{
      if(!live())return
      say('Save not confirmed. Retry the same change or refresh to check the latest lesson.',true)
      msg.append(btn('Retry save',()=>save(method,fields,nextId)),btn('Reload lesson',()=>load(date)))
    }finally{
      root.inert=false;root.removeAttribute('aria-busy');saving=false;lock(false)
    }
  }
  load(date)
  return root
}
