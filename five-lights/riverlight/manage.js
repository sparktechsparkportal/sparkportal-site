// The signed-in owner supplies run. Restricted staff and student sessions have no such capability.
import {letters,houses,crest} from './art.js'
import {fitArtwork} from './density.js?v=1'
import {drawPetPortrait} from '../cast.js?v=18'
import {classCode,classList,activeClass,labels as seatLabels} from './roster.js'

function el(tag,style,...children){
 const n=document.createElement(tag)
 n.className=style
 n.append(...children)
 return n
}
const hint=text=>el('p','room-hint',text)
const button=(label,action,style='mg-secondary')=>Object.assign(el('button',style,label),{type:'button',onclick:action})
const field=(label,input)=>el('label','mg-field',label,input)
const input=(value,maxLength)=>Object.assign(el('input',''),{value,maxLength,spellcheck:false,autocomplete:'off'})
const hasID=s=>typeof s==='string'&&!!s.trim()
const invalid=/[<>\x00-\x1f]/
const enabled=s=>s.active!==false&&!s.archived
const minimal=s=>({studentId:s.studentId,name:s.name,creature:s.creature,active:enabled(s)})
const names=s=>s.trim().replace(/\s+/g,' ')
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const register=list=>Array.isArray(list)&&list.every(s=>hasID(s?.studentId)&&hasID(s.name))&&
 new Set(list.map(s=>s.studentId)).size===list.length
const stale='These details changed. Close this window and refresh the class before editing.'

// The school must explicitly opt in on the signed-in owner's class response.
// A generic owner session or a locally stored crest is never permission.
export function canSaveHouse(cls){
 return cls?.capabilities?.riverlightHouseV1==='portalPointsSetHouse'
}
export function manage({mode,cls,student,house,run,popup,dismiss,valid,lock,onSaved}={}){
 if(typeof run!=='function'||typeof valid!=='function'||!valid())return
 const create=mode==='create',classId=create?null:cls?.classId,code=create?'':classCode(cls?.code)
 const title=create?'':String(cls?.name??'')
 if(!create&&(!hasID(classId)||!code||!enabled(cls)))return
 const labels={create:'Create class',edit:'Edit class',students:'Students · '+code,pet:'Pet · '+code,house:'House · '+code,access:'Private access · '+code}
 if(!Object.hasOwn(labels,mode))return
 popup(labels[mode],'<section class="mg-wrap"></section>')
 const area=document.querySelector('#desk .mg-wrap'),desk=area.closest('#desk')
 const note=el('p','mg-note')
 note.setAttribute('role','status')
 let busy=false,finished=false
 const current=()=>area.isConnected&&desk.open&&valid()&&
   (create||(cls.classId===classId&&classCode(cls.code)===code&&enabled(cls)))
 function message(text,focus){
  note.textContent=text
  focus?.focus()
  note.scrollIntoView({block:'nearest'})
 }
 function show(...content){
  note.textContent=''
  area.replaceChildren(...content,note)
  desk.scrollTop=0
 }
 function review(lines,accept,method,payload,check,receipt=()=>true,art){
  if(!current()||busy||finished)return
  const original=[...area.children].filter(n=>n!==note)
  const back=original.length?button('Back',()=>show(...original)):button('Cancel',dismiss)
  const confirm=button(accept,save,'au-primary')
  show(...(art?[art]:[]),el('ul','mg-review',...lines.map(line=>el('li','',line))),confirm,back)
  back.focus({preventScroll:true})
  async function save(){
   if(!current()||busy||finished||!confirm.isConnected)return
   busy=true
   const locked=[...desk.querySelectorAll('button:enabled,input:enabled,textarea:enabled')]
   locked.forEach(e=>e.disabled=true)
   lock(true)
   let sent=false,success=false,saved=classId,expectedPet
   try{
    message('Checking the school register…')
    const data=await run('portalPointsData',create?{}:{classId})
    if(!current())return
    if(!data||data.ok===false||data.ready===false)throw Error()
    const list=classList(data.classes)
    if(!create&&(!list.some(c=>c.classId===classId&&c.code===code)||
       data.cls?.classId!==classId||classCode(data.cls.code)!==code||!enabled(data.cls))){
     finished=true
     return message(stale)
    }
    const conflict=check(data)
    if(conflict){
     finished=conflict===stale
     return message(conflict)
    }
    if(!current())return
    message('Saving…')
    sent=true
    const result=await run('portalPoints'+method,payload)
    if(!current())return
    if(result?.ok===false||result?.ready===false){
     finished=true
     if(mode==='pet'){
      const request=method==='GiveEgg'?'egg request':'hatch request'
      return message('The school declined the '+request+'. Refresh the class to check the pet record.')
     }
     return message('The school declined this change. Close and refresh before editing again.')
    }
    if(!result||typeof result!=='object'||(create?!hasID(result.classId)||list.some(c=>c.classId===result.classId):
       result.classId!=null&&result.classId!==classId)||!receipt(result)||
       (result.ok!==true&&result.classId==null&&result.added==null))throw Error()
    if(mode==='pet'){
     const {species,state,stage}=result.companion
     expectedPet={species,state,stage}
    }
    saved=result.classId??classId
    finished=success=true
   }catch{
    finished=sent
    if(current())message(sent?'Could not confirm the change. Close and refresh to check before trying again.':
       'Could not check the school register. No change sent. Try again.')
   }finally{
    busy=false
    lock(false)
    for(const e of locked)if(!finished||!area.contains(e))e.disabled=false
    if(finished&&payload.password)payload.password=undefined
   }
   if(success&&current()){
    dismiss()
    await onSaved(saved,expectedPet)
   }
  }
 }

 function classForm(){
  const key=input(code,16),name=input(title,30),pass=input('',24)
  key.placeholder='e.g. 5-3CM2'
  Object.assign(pass,{type:'password',autocomplete:'new-password',placeholder:'6 to 24 characters'})
  // An autofilled password must never silently replace an existing password.
  const access=el('details','mg-access',el('summary','',create?'Set a class password':'Set or change class password'),
   hint('Optional. Students can sign in with this password and their class code.'),
   field('New class password',pass))
  access.ontoggle=()=>{if(!access.open)pass.value=''}
  show(field('Class code',key),hint('Use up to 16 letters, numbers, spaces or hyphens. Start with a letter or number.'),
   field('Class name (optional)',name),access,button('Review changes',()=>{
    const next=classCode(key.value),label=name.value.trim(),password=access.open?pass.value.trim():''
    if(!next)return message('Check your class code. Start with a letter or number.',key)
    if(label.length>30||invalid.test(label))return message('Use up to 30 characters without angle brackets.',name)
    if(password&&(password.length<6||password.length>24))return message('Use 6 to 24 characters for the password.',pass)
    if(!create&&next===code&&label===title&&!password)return message('Change a field first.')
    const lines=[create?'Create '+next:'Edit '+code]
    if(!create&&next!==code)lines.push('Change the code to '+next+'. Send a new sign-in link and replace old QR cards.')
    if(label!==title)lines.push(label?'Class name · '+label:'Clear the class name.')
    if(password)lines.push(create?'Set the class password.':'Replace the class password. Students already signed in keep their access.')
    const payload=create?{code:next}:{classId,code:next,name:label}
    if(create&&label)payload.name=label
    if(password)payload.password=password
    review(lines,create?'Create class':'Save class','SaveClass',payload,data=>{
     if(!create&&String(data.cls.name??'')!==title)return stale
     if(data.classes.some(c=>c.classId!==classId&&classCode(c.code)===next))return 'That code is already in use. Go back and choose a different code.'
    })
   },'au-primary'))
 }

 function students(){
  if(!register(cls.students))return show(hint(stale))
  const prior=cls.students.map(minimal),rows=prior.map(s=>({...s}))
  const list=el('div','mg-list'),count=el('strong','mg-count')
  const added=Object.assign(el('textarea',''),{placeholder:'One display name per line',rows:3,autocomplete:'off',spellcheck:false})
  const additions=()=>added.value.split(/\r?\n/).map(names).filter(Boolean)
  function totals(){
   const active=rows.filter(s=>s.active).length,n=additions().length
   count.textContent=(active+n)+' active · '+(rows.length-active)+' archived'+(n?' · '+n+' new':'')
  }
  const fields=rows.map(s=>{
   const f=input(s.name,24)
   f.setAttribute('aria-label','Display name for '+s.name)
   const toggle=button('',()=>{s.active=!s.active;paint();totals()},'mg-toggle')
   const row=el('div','mg-row',f,toggle)
   function paint(){
    toggle.textContent=s.active?'Archive':'Restore'
    toggle.setAttribute('aria-label',toggle.textContent+' '+s.name)
    row.classList.toggle('mg-archived',!s.active)
   }
   paint()
   list.append(row)
   return f
  })
  totals()
  added.oninput=totals
  show(count,field('Add students',added),hint('Paste one name per line, up to 24 characters each. Use initials to tell students apart.'),
   ...(rows.length?[list,hint('Edit names above. Archiving stops class access and keeps points and pets. Restore a student here at any time.')]:[]),
   button('Review changes',()=>{
    const all=rows.map((s,i)=>({...s,name:names(fields[i].value)})).concat(additions().map(name=>({name,active:true})))
    if(all.filter(s=>s.active).length>60)return message('Keep up to 60 active students.',added)
    const seen=new Set(),changes=[]
    for(const [i,s] of all.entries()){
     const before=prior[i],label=s.name.toLowerCase(),focus=fields[i]||added
     if(!label||s.name.length>24||invalid.test(s.name))return message('Enter a name of up to 24 characters without angle brackets.',focus)
     if(seen.has(label))return message(s.name+' is listed twice. Restore an archived student or add an initial.',focus)
     seen.add(label)
     if(!before)changes.push('Add '+s.name)
     else{
      if(s.name!==before.name)changes.push('Rename '+before.name+' to '+s.name)
      if(s.active!==before.active)changes.push((s.active?'Restore ':'Archive ')+s.name)
     }
    }
    if(!changes.length)return message('No changes yet.')
    if(prior.some((s,i)=>s.active&&!all[i].active))changes.push('Archived students lose class access but keep their points and pets.')
    review([count.textContent,...changes],'Save students','SaveStudents',{classId,students:all},
     data=>register(data.cls.students)&&same(data.cls.students.map(minimal),prior)?null:stale)
   },'au-primary'))
  const selected=rows.findIndex(s=>s.studentId===student?.studentId)
  if(selected>=0)fields[selected].focus()
 }

 function access(){
  if(!register(cls.students))return show(hint(stale))
  const kids=activeClass(cls),short=seatLabels(kids)
  if(!kids.length)return show(hint('Add or restore students before sharing their sign-in details.'))
  const warning=el('strong','mg-count','Stop sharing your screen first.')
  show(warning,hint('Show each student only their own PIN in private. The PIN disappears after 10 seconds.'),
   hint('Students use the class code, class password and personal PIN at home. Set the password in Edit class.'),
   button('Screen sharing is off',open,'au-primary'))
  function open(){
   if(!current()||document.hidden)return
   const select=el('select','',new Option('Choose a student',''),...short.map((name,i)=>new Option(name+' · Seat '+(i+1),String(i))))
   select.autocomplete='off'
   const reveal=button('Show PIN',display,'au-primary')
   const panel=Object.assign(el('canvas','mg-private'),{width:480,height:132,hidden:true})
   panel.setAttribute('aria-label','Private PIN visible for 10 seconds')
   const ctx=panel.getContext('2d')
   let timeout,revision=0
   function hide(){
    ++revision
    clearTimeout(timeout)
    panel.hidden=true
    ctx.clearRect(0,0,panel.width,panel.height)
    reveal.textContent='Show PIN'
    reveal.disabled=!select.value
    note.textContent=''
   }
   const watch=new AbortController(),options={signal:watch.signal}
   const observer=new MutationObserver(()=>{if(!area.isConnected||!desk.open)discard()})
   function discard(){
    hide()
    watch.abort()
    observer.disconnect()
    area.replaceChildren()
   }
   observer.observe(desk,{childList:true,attributes:true,attributeFilter:['open']})
   desk.addEventListener('cancel',discard,options)
   for(const event of ['pagehide','hashchange'])window.addEventListener(event,discard,options)
   window.addEventListener('blur',hide,options)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)discard()},options)
   select.onchange=hide
   hide()
   show(hint('Keep screen sharing off. Show a PIN to one student at a time. It hides after 10 seconds.'),
    field('Student',select),reveal,panel)
   async function display(){
    if(!panel.hidden)return hide()
    if(!current()||document.hidden||!select.value||reveal.disabled)return
    const index=select.selectedIndex-1,student=kids[index],check=++revision
    const live=()=>check===revision&&current()&&!document.hidden&&select.selectedIndex===index+1&&panel.isConnected
    reveal.disabled=true
    message('Checking the school register…')
    try{
     // Only the current owner response may reveal a PIN. Do not copy it to
     // markup, an input value, storage or the class record held by the UI.
     const data=await run('portalPointsData',{classId})
     if(!live())return
     if(!student||!data||data.ok===false||data.ready===false||
       !classList(data.classes).some(c=>c.classId===classId&&c.code===code))throw Error()
     const rows=activeClass(data.cls,{classId,code})
     if(!register(data.cls.students)||rows.length!==kids.length||rows.some((s,i)=>
       s.studentId!==kids[i].studentId||s.name!==kids[i].name))throw Error()
     const pin=String(rows[index].pin??'')
     if(!/^\d{4}$/.test(pin))return message('No four-digit PIN was returned. Refresh the class before sharing.')
     note.textContent=''
     ctx.font='bold 88px monospace'
     ctx.fillStyle='#122344'
     ctx.textAlign='center'
     for(let i=0;i<4;i++)ctx.fillText(pin[i],84+i*104,96)
     panel.hidden=false
     reveal.textContent='Hide PIN'
     timeout=setTimeout(hide,10000)
    }catch{
     if(live())message('Could not verify this student. Close and refresh the class before sharing.')
    }finally{
     if(live())reveal.disabled=false
    }
   }
  }
 }

 function membership(){
  if(!canSaveHouse(cls)||!letters.includes(house)||!student)return show(hint(stale))
  const {studentId,name}=student,expectedHouse=student.house??null
  if(expectedHouse===house||expectedHouse!==null&&!letters.includes(expectedHouse))return show(hint(stale))
  function matches(c){
   if(!canSaveHouse(c)||!register(c.students))return false
   const row=c.students.find(s=>s.studentId===studentId)
   return row&&enabled(row)&&row.name===name&&(row.house??null)===expectedHouse
  }
  if(!matches(cls))return show(hint(stale))
  const kids=activeClass(cls),seat=kids.findIndex(s=>s.studentId===studentId)
  const badge=el('div','court-profile')
  badge.innerHTML=crest(house,80)
  const change=expectedHouse?'Replace '+houses[expectedHouse].name+' with '+houses[house].name:'Save '+houses[house].name
  review([change+' for '+seatLabels(kids)[seat]+' · Seat '+(seat+1)+'?',
    'This changes the House shown at home. Sparkles and pets stay the same.'],
    'Save House to account','SetHouse',{classId,studentId,house,expectedHouse},
    data=>data.ok===true&&matches(data.cls)?null:stale,
    result=>result.ok===true&&result.classId===classId&&result.studentId===studentId&&result.house===house,badge)
 }
 function pet(){
  const {COMPANIONS}=globalThis.PointsCore.SPARKADE
  const {studentId,name,balance,companion:c}=student||{}
  const signature=p=>p==null?null:[p.species,p.state,p.stage]
  const before=signature(c)
  function matches(list){
   if(!register(list))return false
   const s=list.find(s=>s.studentId===studentId)
   return s&&enabled(s)&&s.name===name&&same(signature(s.companion),before)&&
    s.balance===balance&&(before!==null||Number.isFinite(s.balance))
  }
  const k=COMPANIONS.find(k=>k.id===c?.species)
  const egg=c?.state==='egg'&&c.stage===0
  const hatched=p=>p?.state==='pet'&&Number.isInteger(p.stage)&&p.stage>=1&&p.stage<=5
  if(!student||!register(cls.students)||!cls.students.some(s=>s.studentId===studentId&&enabled(s)&&s.name===name&&
    same(signature(s.companion),before)&&s.balance===balance))return show(hint(stale))
  const kids=activeClass(cls),short=seatLabels(kids)[kids.findIndex(s=>s.studentId===studentId)]
  const who=el('strong','mg-count',short)
  function art(kind,stage=1){
   const canvas=Object.assign(el('canvas','mg-art'),{width:220,height:220})
   canvas.setAttribute('aria-hidden','true')
   fitArtwork(canvas,()=>drawPetPortrait(canvas,kind.id,stage,student.petGear))
   return canvas
  }
  function choose(kind){
   review([egg?'Hatch '+short+'’s '+kind.name+' egg?':'Give '+short+' a '+kind.name+' egg?',
    egg?'Their pet will appear in the courtyard.':'The choice is permanent. The egg costs no Sparkles.'],
    egg?'Hatch egg':'Give egg',egg?'Hatch':'GiveEgg',{classId,studentId,species:kind.id},
    data=>matches(data.cls.students)?null:stale,
    result=>result.ok===true&&result.studentId===studentId&&result.companion?.species===kind.id&&
     (result.balance==null||result.balance===balance)&&
     (egg?hatched(result.companion):result.companion.state==='egg'&&result.companion.stage===0||
       result.unchanged===true&&hatched(result.companion)),art(kind))
  }
  if(before){
   if(!k||(!egg&&!hatched(c)))return show(hint(stale))
   if(egg)return show(who,art(k,0),hint(k.name+' egg · Ready to hatch. You can come back later.'),
    button('Meet the pet',()=>choose(k),'au-primary'))
   return show(who,art(k,c.stage),hint(k.name+' · Stage '+c.stage+' · Already hatched'))
  }
  if(!Number.isFinite(balance))return show(hint(stale))
  const gallery=el('div','mg-gallery',...COMPANIONS.map(kind=>{
   const tile=button(kind.name,()=>choose(kind),'mg-tile')
   tile.prepend(art(kind))
   return tile
  }))
  // Only an owner can request an egg. The school still decides eligibility.
  show(who,hint('Choose a companion together. You’ll confirm the egg before asking the school to add it. No Sparkles are spent.'),gallery)
 }
 if(mode==='students')students()
 else if(mode==='access')access()
 else if(mode==='house')membership()
 else if(mode==='pet')pet()
 else classForm()
}
