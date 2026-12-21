import {dashboard,syncShortcuts,classCode} from './entry.js?v=8';
// Owner-only teacher desk. All state lives in this mount and the Points service.
const node=(tag,cls,...children)=>{
  const el=document.createElement(tag)
  if(cls)el.className='tb-'+cls
  el.append(...children)
  return el
}
const box=(cls,...children)=>node('div',cls,...children)
const row=(...children)=>box('row',...children)
const text=t=>node('p','note',t)
const btn=(label,fn,cls='btn')=>Object.assign(node('button',cls,label),{type:'button',onclick:fn})
const input=props=>Object.assign(node('input','field'),props)
const field=(label,control)=>node('label','label',label,control)
const count=n=>n+' student'+(n===1?'':'s')
const signed=n=>(n>0?'+':'')+n
const active=s=>s.active!==false
const safeStudent=s=>{
  const {studentId,name,creature,active,points,peak,balance,look,avatarV2,wear,pet,companion,market,mood,care,order}=s
  const gear=market&&{dress:market.dress,dorm:market.dorm,owned:market.owned}
  return {studentId,name,creature,active,points,peak,balance,look,avatarV2,wear,pet,companion,market:gear,mood,care,order}
}

export async function mountBoard(root,{run,logout,openCastle,initial='classes',initialClassId,initialCode,portrait,editLook}){
  const main=box('main'),dialog=node('dialog','modal'),notice=box('notice')
  const logo=Object.assign(node('img','logo'),{src:'assets/wordmark.webp',alt:'SPARKADE'})
  const top=box('top',logo,btn('My classes',()=>load()),btn('Sign out',logout,'quiet'))
  const shell=box('shell',top,notice,main,dialog)
  root.replaceChildren(shell)
  notice.setAttribute('role','status')
  let data,cls,busy=false,multi=false,last
  const picked=new Set()
  const pupils=()=>cls.students.filter(active)
  function status(msg='',error=false){
    const out=dialog.open?dialog.querySelector('.tb-notice'):notice
    out.textContent=msg
    out.classList.toggle('tb-error',error)
  }
  function close(){
    dialog.close()
    dialog.replaceChildren()
  }
  dialog.oncancel=e=>{e.preventDefault();if(!busy)close()}
  function modal(title,...parts){
    const note=box('notice')
    note.setAttribute('role','status')
    dialog.setAttribute('aria-label',title)
    dialog.replaceChildren(row(node('h2','',title),btn('Close',close,'quiet')),...parts,note)
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    dialog.querySelector('input,textarea')?.focus()
  }
  function form(title,fields,action,fn){
    const submit=btn(action,null,'gold')
    submit.type='submit'
    const f=node('form','form',...fields,submit)
    f.onsubmit=e=>{e.preventDefault();if(!busy)fn()}
    modal(title,f)
  }
  async function request(method,payload){
    const result=await run('portalPoints'+method,payload)
    if(result?.ok===false&&method==='Grant'){
      const hints={off:'This item is no longer available.',owned:'This student already owns this item.',sparkles:'The student needs more Sparkles for this item.'}
      throw Object.assign(Error(),{hint:hints[result.reason]})
    }
    if(!root.contains(shell)||!result||result.ok===false||result.ready===false)throw Error()
    return result
  }
  async function work(task,msg='Saving…'){
    if(busy||!root.contains(shell))return
    busy=true
    shell.setAttribute('aria-busy','true')
    top.inert=main.inert=true
    for(const el of dialog.querySelectorAll('button,input,textarea'))el.disabled=true
    status(msg)
    try{ await task() }
    catch(e){if(root.contains(shell))status(e?.hint||'Could not confirm the change. Refresh the class before trying again.',true)}
    finally{
      busy=false
      shell.removeAttribute('aria-busy')
      top.inert=main.inert=false
      for(const el of dialog.querySelectorAll('button,input,textarea'))el.disabled=false
    }
  }
  async function fetchData(id){
    const d=await request('Data',id?{classId:id}:{})
    if(id&&d.cls?.classId!==id)throw Error()
    return d
  }
  function load(id,mode,success='',code=''){
    return work(()=>refresh(id,mode,success,code),'Opening your classes…')
  }
  async function refresh(id,mode,success='',code=''){
    close()
    status('Opening your classes…')
    try{
      let response=await fetchData(id)
      if(code){
        const matches=response.classes.filter(c=>classCode(c.code)===code)
        if(matches.length===1){
          const target=matches[0].classId
          if(response.cls?.classId!==target)response=await fetchData(target)
          if(response.cls?.classId!==target||classCode(response.cls.code)!==code)throw Error()
          id=target
        }else success='Could not match '+code+'. Choose an active class below.'
      }
      data=response
      syncShortcuts(data.classes)
    }
    catch{
      main.replaceChildren(btn('Try again',()=>load(id,mode,success,code),'gold'),btn('All classes',()=>load()))
      status(success?'Saved. Reopen the class to see the update.':'Could not load your classes. Check your connection and sign-in.',true)
      return
    }
    status(success)
    if(last?.classId!==id)last=null
    cls=id?data.cls:null
    picked.clear()
    multi=false
    shell.scrollTop=0
    shell.classList.toggle('tb-list',!cls)
    if(cls)board()
    else classes(mode)
    if(mode==='add-class'||(!data.classes.length&&mode==='add-students'))addClass()
    else if(cls&&mode==='add-students')addStudents()
  }
  function castle(id,focus){
    return work(async()=>{
      try{
        const c=(await fetchData(id)).cls
        const {classId,code,name,goal,screen}=c
        status()
        const students=c.students.filter(active).map(safeStudent)
        const names=globalThis.PointsCore?.shortNames?.(students.map(s=>s.name))
        students.forEach((s,i)=>{s.name=names?.[i]||s.name.split(' ')[0]})
        const seen=new Map()
        for(const s of students){
          const key=s.name.toLowerCase(),n=(seen.get(key)||0)+1
          seen.set(key,n)
          if(n>1)s.name+=' '+n
        }
        await openCastle({classId,code,name,goal,students,focus})
      }catch{status('Could not open the castle. Try refreshing your classes.',true)}
    },'Opening the castle…')
  }
  function classes(mode){
    const adding=mode==='add-students',list=data.classes
    const tools={
      logout,addClass,adding,
      refresh:()=>load(),
      open:c=>load(c.classId,adding?'add-students':null),
      castle:c=>castle(c.classId),
      addStudents:()=>classes(adding?'classes':'add-students')
    }
    main.replaceChildren(dashboard(list,tools))
  }
  function addClass(){
    const code=input({required:true,maxLength:16,placeholder:'e.g. 1-3CM1',autocomplete:'off'})
    const pass=password()
    form('Add a class',[field('Class code',code),field('Class password (optional)',pass),
      text('Students can use this password to enter with their class code. You can set it later.')],'Create class',()=>{
      const value=code.value.trim(),password=pass.value.trim()
      if(!/^[a-z0-9][a-z0-9 -]{0,15}$/i.test(value))return status('Start with a letter or number. Use letters, numbers, spaces and hyphens only.',true)
      if(data.classes.some(c=>c.code.toLowerCase()===value.toLowerCase()))return status('This class already exists. Open it from My classes.',true)
      if(password&&password.length<6)return status('Use 6 to 24 characters for the password.',true)
      work(async()=>{
        const result=await request('SaveClass',{code:value,...password?{password}:{}})
        await refresh(result.classId,'add-students','Class created.')
      })
    })
  }
  function addStudents(){
    const names=Object.assign(node('textarea','field'),{required:true,rows:6,placeholder:'One display name per line',autocomplete:'off'})
    form('Add students',[text(cls.code+' · '+count(pupils().length)+' already enrolled. Existing students keep their points and PINs.'),
      field('New students only',names)],'Save students',()=>{
      const list=names.value.split(/\r?\n/).map(n=>n.trim().replace(/\s+/g,' ')).filter(Boolean)
      if(!list.length||list.some(n=>n.length>24||/[<>\x00-\x1f]/.test(n)))return status('Enter one name per line, up to 24 characters without angle brackets.',true)
      work(async()=>{
        const {classId}=cls
        const {students}= (await fetchData(classId)).cls
        const seen=new Set(students.map(s=>s.name.toLowerCase()))
        for(const name of list){
          if(seen.has(name.toLowerCase()))return status(name+' is already listed. Add a last initial to distinguish students.',true)
          seen.add(name.toLowerCase())
        }
        if(students.filter(active).length+list.length>60)return status('A class can have up to 60 students.',true)
        const roster=students.map(({studentId,name,creature,active})=>({studentId,name,creature,active}))
        const result=await request('SaveStudents',{classId,students:roster.concat(list.map(name=>({name,active:true})))})
        await refresh(classId,null,count(result.added??list.length)+' added.')
      })
    })
  }
  function password(){return input({type:'password',minLength:6,maxLength:24,placeholder:'6 to 24 characters',autocomplete:'new-password'})}
  function access(){
    const pass=password()
    pass.required=true
    const choose=node('select','field',...pupils().map(s=>Object.assign(node('option','',s.name),{value:s.studentId})))
    const pin=box('pin')
    choose.onchange=()=>{pin.textContent=''}
    const reveal=btn('Show PIN',()=>{
      pin.textContent=pin.textContent?'':pupils().find(s=>s.studentId===choose.value)?.pin||'No PIN'
      reveal.textContent=pin.textContent?'Hide PIN':'Show PIN'
    })
    choose.addEventListener('change',()=>{reveal.textContent='Show PIN'})
    const fields=[text('Stop screen sharing before revealing a PIN.')]
    if(pupils().length)fields.push(row(choose,reveal,pin))
    fields.push(field(cls.password?'Change class password':'Set class password',pass),text('Students who already signed in keep their access.'))
    form('Private access',fields,'Save password',()=>{
      if(pass.value.trim().length<6)return status('Use 6 to 24 characters.',true)
      work(async()=>{
        const {classId,code,name}=cls
        await request('SaveClass',{classId,code,name,password:pass.value.trim()})
        await refresh(classId,null,'Class password saved.')
      })
    })
  }
  function newGoal(){
    const name=input({required:true,maxLength:40,placeholder:'Movie day'})
    const target=input({required:true,type:'number',min:5,max:100000,value:cls.goal?.target||300})
    form('New class goal',[field('Reward',name),field('Points needed',target),
      text('The class goal starts at zero. Students keep all their points.')],'Start new goal',()=>{
      if(!name.value.trim()||/[<>]/.test(name.value))return status('Enter a reward without angle brackets.',true)
      work(async()=>{
        const result=await request('NewGoal',{classId:cls.classId,goalName:name.value.trim(),goalTarget:+target.value})
        cls.goal=result.goal
        close()
        board('New class goal started.')
      })
    })
  }
  function board(message){
    if(message!==undefined)status(message)
    const {classId,code,goal:g}=cls,students=pupils()
    const header=row(node('h1','',code),text(count(students.length)),btn('Add students',addStudents),btn('Open castle',()=>castle(classId),'gold'))
    const actions=row(btn('Private access',access,'quiet'),btn('Refresh',()=>load(classId),'quiet'))
    if(g){
      const bar=Object.assign(node('progress','progress'),{max:g.target,value:Math.max(0,g.progress)})
      bar.setAttribute('aria-label',g.name)
      main.replaceChildren(header,box('goal',node('strong','',g.name),bar,g.progress+' / '+g.target,btn('New goal',newGoal,'quiet')))
    }else main.replaceChildren(header)
    if(!students.length){main.append(box('empty','Add students to start giving points.'),actions);return}
    const group=btn('Give points ('+picked.size+')',()=>award(students.filter(s=>picked.has(s.studentId))),'gold')
    group.disabled=!picked.size
    const tools=row(text(multi?'Choose students':'Tap a student to give points'),
      btn(multi?'Cancel':'Choose several',()=>{multi=!multi;picked.clear();board()}),multi?group:btn('Whole class',()=>award(students)))
    if(last)tools.append(btn('Undo',undo,'gold'))
    if(last?.focus)tools.append(btn('Show in castle',()=>castle(classId,last.focus)))

    const grid=box('students',...students.map(s=>{
      const card=btn(portrait(safeStudent(s)),()=>{
        if(!multi)return award([s])
        if(picked.has(s.studentId))picked.delete(s.studentId)
        else picked.add(s.studentId)
        card.setAttribute('aria-pressed',picked.has(s.studentId))
        group.textContent='Give points ('+picked.size+')'
        group.disabled=!picked.size
      },'student')
      if(multi)card.setAttribute('aria-pressed',picked.has(s.studentId))
      card.append(node('strong','',s.name),node('span','points','✦ '+s.points))
      return card
    }))
    main.append(tools,grid,actions)
  }
  function update(r,message){
    if(r.goal)cls.goal=r.goal
    for(const s of cls.students){
      const t=r.totals?.[s.studentId]
      if(t)Object.assign(s,t,{balance:t.points-(s.spent||0)})
    }
    multi=false
    picked.clear()
    close()
    board(message)
    shell.scrollTop=0
  }
  function award(students){
    const who=students.length>1?count(students.length):students[0].name
    const choices=box('choices',...data.behaviours.filter(active).map(b=>btn(
      row(b.points>0?'✦':'',b.label,node('strong','',signed(b.points))),()=>{
        const {classId}=cls,batchId='a'+crypto.randomUUID()
        const entry={batchId,studentIds:students.map(s=>s.studentId),behaviourId:b.behaviourId}
        const send=()=>work(async()=>{
          try{
            const r=await request('Award',{classId,awards:[entry]})
            last={classId,batchId,focus:b.points>0&&students.length===1?{studentId:students[0].studentId,delta:b.points,label:b.label}:null}
            update(r,who+' · '+b.label+' '+signed(b.points))
          }catch{
            if(root.contains(shell))modal('Check your award',text('Could not confirm '+b.label+' for '+who+'. Retrying this award will only count it once.'),
              row(btn('Retry award',send,'gold'),btn('Refresh',()=>load(classId))))
          }
        })
        send()
      },b.points<0?'minus':'plus')))
    modal(who,choices.children.length?choices:text('No active point categories.'))
    if(students.length===1){
      const s=students[0],id=cls.classId
      const actions=row(text(s.balance+' Sparkles available'),btn('Pet & wishes',()=>pet(s)),
        btn('Show in castle',()=>{close();castle(id,{studentId:s.studentId})}))
      if(editLook)actions.append(btn('Edit avatar',async()=>{
        close()
        try{await editLook(safeStudent(s),id,()=>load(id,null,'Avatar saved.'))}
        catch{if(root.contains(shell))status('Could not open the avatar editor. Please try again.',true)}
      }))
      dialog.insertBefore(actions,dialog.lastChild)
    }
  }
  function undo(){
    const {classId,batchId}=last
    work(async()=>{
      const r=await request('Undo',{classId,batchId})
      last=null
      if(batchId.startsWith('g'))await refresh(classId,null,r.found?'Wish restored.':'Refresh complete. Check the wish list.')
      else update(r,r.found?'Award undone.':'Award was not found. Totals refreshed.')
    },'Undoing…')
  }
  function pet(s){
    const {classId}=cls,{studentId,companion:c,balance}=s
    const {COMPANIONS,EGG_MARK}=globalThis.PointsCore.SPARKADE
    const kind=COMPANIONS.find(k=>k.id===c?.species)
    const parts=[text(balance+' Sparkles available')]
    function give(k,hatch){
      const action=hatch?'Hatch egg':'Give egg'
      modal(action,text(s.name+' · '+k.name),text(hatch?'This egg will hatch now.':'This companion is permanent. The egg is free.'),
        btn(action,()=>work(async()=>{
          const result=await request(hatch?'Hatch':'GiveEgg',{classId,studentId,species:k.id})
          s.companion=result.companion
          close()
          board(s.name+' · '+k.name+(hatch?' hatched!':' egg received.'))
        }),'gold'))
    }
    if(kind)parts.push(c.state==='egg'?btn('Hatch '+kind.name,()=>give(kind,true),'gold'):text(kind.name+' · Stage '+c.stage))
    else if(balance>=EGG_MARK)parts.push(text('Choose an egg together.'),box('choices',...COMPANIONS.map(k=>btn(k.name,()=>give(k,false)))))
    else parts.push(text('Earn '+(EGG_MARK-balance)+' more Sparkles to choose an egg.'))
    const wishes=(cls.wishes||[]).filter(w=>w.studentId===studentId)
    parts.push(node('h3','','Wishes'),...(wishes.length?[]:[text('No wishes waiting.')]))
    for(const w of wishes){
      const item=data.market?.find(it=>it.id===w.itemId)
      if(!item)continue
      if(balance<w.price){parts.push(text(item.name+' · '+(w.price-balance)+' more Sparkles needed'));continue}
      parts.push(btn(item.name+' · '+w.price+' ✦',()=>{
        const grantId='g'+crypto.randomUUID()
        modal('Grant wish',text('Spend '+w.price+' of '+s.name+'’s Sparkles on '+item.name+'?'),
          btn('Grant wish',()=>work(async()=>{
            await request('Grant',{classId,studentId,itemId:w.itemId,grantId})
            last={classId,batchId:grantId}
            await refresh(classId,null,s.name+' received '+item.name+'.')
          }),'gold'))
      }))
    }
    modal(s.name+' · Pet & wishes',...parts)
  }
  await load(initialClassId,initial,'',initialCode)
}
