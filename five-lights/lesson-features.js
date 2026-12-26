import {lookFor} from './show.js?v=181'
// Optional additional evidence for the same speaking turn.
export function lessonFeatures(ui){
 const {el,box,btn,note,select,mark,lights,live,read,pupils,present,save,draw,say,stage,demo,picture,effect}=ui
 const levels=[1,5,10,25,50]
 const level=n=>levels.filter(x=>n>=x).length
 const options=(label,fn,on)=>{const b=btn(label,fn,'mode');b.setAttribute('aria-pressed',String(on));return b}
 const name=id=>pupils().find(s=>s.studentId===id)?.name
 function progress(content){
  const {data}=read()
  const grid=box('progress')
  function showGroup(honoree=null,milestone=''){
   const group=pupils().filter(present)
   const focus=honoree?group.findIndex(s=>s.studentId===honoree.studentId):-1
   if(!group.length||honoree&&focus<0)return say('Check who is present first.',true)
   // Only the normalized artwork crosses into the projection. No names on the group view.
   const scene={celebrate:true,looks:group.map(lookFor),focus,
    title:honoree?milestone:'Five Lights',prompt:honoree?'Well done, '+honoree.name.trim().split(/\s+/)[0]+'!':'Our class'}
   if(!stage(scene,true))say('Allow the classroom window to show the portrait.',true)
   else {effect('castle');say('The portrait is open. Move only the new window to your class screen.')}
  }
  const groupButton=btn('Class portrait',()=>showGroup(),'main')
  groupButton.disabled=!pupils().some(present)
  const header=box('row',el('h3','current','Five Lights · class progress'),groupButton,btn('End celebration',()=>stage(null),'link'))
  for(const s of pupils()){
   const id=s.studentId,t=data.totals[id]||{},peak=data.peaks?.[id]||t
   const total=Object.values(data.stats||{}).reduce((n,g)=>n+g.turns.filter(a=>a.studentId===id).length,0)
   const earned=lights.map(l=>level(peak[l]||0))
   const all=Math.min(...earned)
   const best=lights[earned.indexOf(Math.max(...earned))]
   const title=all?'Five Lights · Level '+all:best+' · Level '+Math.max(...earned)
   const b=btn('Celebrate',()=>showGroup(s,title),'celebrate')
   b.disabled=!earned.some(Boolean)||!present(s)
   grid.append(box('progressrow',box('student',el('strong','name',s.name),el('span','today',total+' turn'+(total===1?'':'s')+' this lesson')),
    ...lights.map((l,i)=>box('meter',mark(l+' '+(t[l]||0),l),el('small','today','Level '+earned[i]))),b))
  }
  content.append(header,note('Class portrait shows the students marked present in their class outfits. Celebrate adds a first name and milestone. XP stays private. Levels unlock at 1, 5, 10, 25 and 50 XP.'),grid)
 }
 function distinctions(content){
  const {data,date,today}=read()
  const pending=(data.nominations||[]).filter(n=>n.status==='pending')
  const closed=(data.nominations||[]).filter(n=>n.status!=='pending')
  const f=el('form','nominate')
  const student=select('Student',[['','Choose a student'],...pupils().filter(present).map(s=>[s.studentId,s.name])],'',()=>{})
  const category=select('Achievement',[['Contest','Contest prize'],['Project','Outstanding project'],['Essay','Essay of the Month'],['Other','Other distinction']],'Contest',()=>{})
  const title=Object.assign(el('input','input'),{required:true,maxLength:80,placeholder:'Achievement and date or event'})
  title.setAttribute('aria-label','Achievement details')
  student.required=true
  const submit=btn('Nominate',null,'main');submit.type='submit'
  f.append(student,category,title,submit)
  f.onsubmit=e=>{
   e.preventDefault()
   if(!student.value||!title.value.trim())return say('Choose a student and describe the achievement.',true)
   save('LessonNominate',{studentId:student.value,category:category.value,title:title.value.trim(),requestId:crypto.randomUUID()})
  }
  content.append(el('h3','current','Sparkle nominations'),note('Reserve Sparkles for exceptional achievements. Nomination gives no currency. Review the evidence before approving a single Sparkle.'))
  if(date<=today&&!['closed','review'].includes(data.lesson.status))content.append(f)
  content.append(el('h3','current','Awaiting review · '+pending.length))
  if(!pending.length)content.append(note('No nominations waiting.'))
  for(const n of [...pending,...closed.slice(0,20)]){
   const s=name(n.studentId)
   const line=box('nom',box('student',el('strong','name',(s||'Inactive student')+' · '+n.category),el('span','desc',n.title+' · '+n.date)))
   if(n.status==='pending'&&s){
    const decide=decision=>{
     const yes=decision==='approve'
     const confirm=btn(yes?'Confirm 1 Sparkle':'Confirm decline',()=>save('LessonReview',{id:n.id,decision}),'sparkconfirm')
     line.replaceChildren(note((yes?'Add one spendable Sparkle for ':'Decline the nomination for ')+s+'?'),btn('Cancel',draw),confirm)
    }
    line.append(btn('Decline',()=>decide('decline'),'link'),btn('Review',()=>decide('approve'),'main'))
   }else line.append(mark(n.status))
   content.append(line)
  }
 }
 function speaking(right,item,strip){
  const {data,extra}=read(),g=data.stats?.[item.id]||{turns:[],scores:{}}
  const here=pupils().filter(present),counts=here.map(s=>g.turns.filter(t=>t.studentId===s.studentId).length)
  const min=counts.length?Math.min(...counts):0
  const plus=select('Additional skill',[['','Speak only'],...lights.filter(l=>l!=='Speak').map(l=>[l,'Speak + '+l])],extra,v=>ui.extra(v))
  strip.append(box('row',mark('Round '+(min+1),'Speak'),plus),
    note('Full sentence +1 · Incomplete 0 · Wrong −1. Limit of 1 XP per skill for this activity.'))
  if(!here.length)return right.append(note('Mark a student present first.'))
  const grid=box('turns')
  grid.classList.add('ld-roster')
  grid.dataset.count=String(here.length)
  for(const [i,s] of here.entries()){
   const id=s.studentId,score=g.scores[id]?.Speak||0
   const done=counts[i]>min
   const status=counts[i]+(counts[i]===1?' turn':' turns')+' · Speak '+(score>0?'+':'')+score
   const row=btn('',()=>{
     if(!live()||!present(s)||done)return
     ui.chooseResult(s,item,plus.value,result=>{
       if(!live()||!present(s)||read().data!==data)return
       save('LessonTurn',{requestId:crypto.randomUUID(),itemId:item.id,studentId:id,result,light:result==='correct'?plus.value||null:null})
     })
   },'turn')
   row.classList.add('ld-card')
   row.dataset.sid=id
   row.disabled=done
   row.setAttribute('aria-label',(done?'Turn complete for ':'Score turn for ')+s.name+' · '+status)
   if(done)row.dataset.done='yes'
   row.replaceChildren(picture(s),box('student',el('strong','name',s.name),el('span','today',status)),el('span','score-label',done?'✓ Done':'Score turn'))
   grid.append(row)
  }
  right.append(grid)
  const last=g.turns.at(-1)
  if(last)right.append(box('row',note('Last turn · '+(name(last.studentId)||'Student')+' · '+last.result),btn('Undo turn',()=>save('LessonTurnUndo',{ids:[last.id]}),'link')))
 }
 return {progress,distinctions,speaking,options}
}
