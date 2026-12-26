import {lessonSession} from './lesson-session.js?v=220'
import {practiceLessons} from './lesson-demo.js?v=18';
import {lessonDesk} from './lesson-desk.js?v=220';
import {lessonTools} from './lesson-tools.js?v=16';
import {drawPetPortrait} from './cast.js?v=18';
import {kidCell} from './avatar.js?v=18';
import {lookFor} from './show.js?v=211';
const effect=detail=>document.dispatchEvent(new CustomEvent('sparkade:effect',{detail}));
import {dashboard,syncShortcuts,classCode,homeClass,rememberClass} from './entry.js?v=220';
import {openPupilCards} from './pupil-cards.js?v=210';
import {openShare} from './share.js?v=14';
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
  const {studentId,name,creature,active,points,peak,balance,island,look,previewLook,avatarV2,wear,pet,petGear,companion,market,mood,care,order}=s
  const gear=market&&{dress:market.dress,dorm:market.dorm,owned:market.owned}
  return {studentId,name,creature,active,points,peak,balance,island,look,previewLook,avatarV2,wear,pet,petGear,companion,market:gear,mood,care,order}
}

export async function mountBoard(root,{run,logout,openCastle,initial='classes',initialClassId,initialCode,initialPupilId,initialEggClassId,portrait,editLook,previewPupil,demo=false,onDisplay,onPlay}){
  const main=box('main'),dialog=node('dialog','modal'),notice=box('notice')
  const logo=Object.assign(node('img','logo'),{src:'assets/wordmark.webp',alt:'SPARKADE'})
  const {pointEditor,editClass,roster}=lessonTools({node,box,btn,row,text,input,field,modal,form,work,status,request,fetchData,refresh,load,active,signed,close,board,demo,read:()=>({data,cls})})
  function leave(){
    if(!demo)lessonSession.clear()
    resetLesson()
    onDisplay?.(null,false)
    logout()
  }
  const top=box('top',logo,document.createElement('spark-sound'),...(demo
    ? [node('strong','practice','Practice · resets when you leave'),btn('Exit practice',leave)]
    : [btn('My classes',myClasses),btn('Sign out',leave,'quiet')]))
  const shell=box('shell',top,notice,main,dialog)
  root.replaceChildren(shell)
  notice.setAttribute('role','status')
  let data,cls,busy=false,multi=false,lessonId,selectedCard
  const cards=new Map()
  // Reuse the same two canvases across lesson switches, selections and scores.
  // Draw decoded sheets in small batches so a larger class won't stall input.
  const portraits=new WeakMap(),pendingArt=new Set()
  let pictureTimer
  function drawPictures(){
    pictureTimer=null
    const until=performance.now()+6
    let painted=0
    for(const item of pendingArt){
      const {child,look}=item
      if(!child.isConnected||!child.getContext||Date.now()>item.until){pendingArt.delete(item);continue}
      const {tile,pin,feet}=kidCell(look)
      if(!tile)continue
      const g=child.getContext('2d')
      g.drawImage(tile,141-pin,369-feet)
      pendingArt.delete(item);item.done=true
      if(++painted>=3||performance.now()>=until)break
    }
    if(pendingArt.size)pictureTimer=setTimeout(drawPictures,painted?16:100)
  }
  function lessonPicture(s){
    const look=lookFor(safeStudent(s)),pet=s.companion
    const key=JSON.stringify([look,pet?.species,pet?.stage,s.petGear])
    let entry=portraits.get(s)
    if(entry?.key!==key){
      const child=node('canvas','child'),image=box('art',child)
      image.setAttribute('aria-hidden','true')
      child.width=282;child.height=394
      if(pet){
        const partner=node('canvas','partner')
        partner.width=partner.height=180
        drawPetPortrait(partner,pet.species,pet.stage,s.petGear)
        image.append(partner)
      }
      entry={key,image,child,look,done:false}
      portraits.set(s,entry)
    }
    if(!entry.done&&entry.child.getContext){
      entry.until=Date.now()+20000
      pendingArt.add(entry)
      if(pictureTimer==null)pictureTimer=requestAnimationFrame(drawPictures)
    }
    return entry.image
  }
  let feedback,undoButton,dateStamp,attendanceButton,loadedAt=0,academic=null,academicOwner=null
  const picked=new Set(), absent=new Set(), called=new Set(), history=[]
  const present=s=>active(s)&&!absent.has(s.studentId)
  const here=()=>cls.students.filter(present)
  const simulate=demo?practiceLessons(()=>pupils(),request):null
  let screenState='off',screenButton,privateCleanup,sharing=false
  function reflectScreen(state){
    screenState=state
    if(!screenButton)return
    screenButton.textContent=state==='paused'?'Resume':state==='live'?'Pause':'Project'
    screenButton.title=state==='paused'?'Resume projector':state==='live'?'Pause projector':'Open the classroom display in a separate window'
    screenButton.classList.toggle('tb-sharing',state==='live')
    screenButton.classList.toggle('tb-resume',state==='paused')
  }
  if(onDisplay?.watch)onDisplay.watch(reflectScreen)
  let clock=0,deadline=0,tick,clockButton
  function resetLesson(){
    academic?.dispose?.()
    academic=academicOwner=null
    clearInterval(tick)
    screenButton=null;sharing=false;reflectScreen("off")
    clock=deadline=0
    history.length=0
    absent.clear()
    called.clear()
    picked.clear()
    cards.clear()
    pendingArt.clear()
    feedback=clockButton=undoButton=dateStamp=attendanceButton=null
    selectedCard=null
    lessonId=null
  }
  const pupils=()=>cls.students.filter(active)
  function status(msg='',error=false){
    const out=dialog.open?dialog.querySelector('.tb-notice'):notice
    out.textContent=msg
    out.classList.toggle('tb-error',error)
  }
  function close(){
    privateCleanup?.();privateCleanup=null
    dialog.onkeydown=null
    dialog.close()
    dialog.replaceChildren()
  }
  let dismiss=close
  dialog.oncancel=e=>{e.preventDefault();if(!busy)dismiss()}
  function modal(title,...parts){
    const note=box('notice')
    dismiss=close
    dialog.classList.remove('tb-wide')
    note.setAttribute('role','status')
    privateCleanup?.();privateCleanup=null
    dialog.onkeydown=null
    dialog.setAttribute('aria-label',title)
    dialog.replaceChildren(row(node('h2','',title),btn('Close',()=>dismiss(),'quiet')),...parts,note)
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
    let result
    try{result=await run('portalPoints'+method,payload)}
    catch(error){
      if(error?.outcomeUnknown===false||['owner','session','signin','busy','paused','setup','unavailable'].includes(error?.code))
        throw Object.assign(Error(),{declined:true})
      throw error
    }
    if(result?.ok===false||result?.ready===false){
      const hints={off:'This item is no longer available.',owned:'This student already owns this item.',sparkles:'The student needs more Sparkles for this item.'}
      throw Object.assign(Error(),{declined:true,hint:method==='Grant'?hints[result.reason]:undefined})
    }
    if(!root.contains(shell)||!result)throw Error()
    return result
  }
  async function work(task,msg='Saving…'){
    if(busy||!root.contains(shell))return
    busy=true
    shell.setAttribute('aria-busy','true')
    top.inert=main.inert=true
    const locked=[...dialog.querySelectorAll('button,input,textarea,select')].filter(e=>!e.disabled)
    for(const el of locked)el.disabled=true
    status(msg)
    try{ await task() }
    catch(e){if(root.contains(shell))status(e?.hint||'Could not confirm the change. Refresh the class before trying again.',true)}
    finally{
      busy=false
      shell.removeAttribute('aria-busy')
      top.inert=main.inert=false
      for(const el of locked)el.disabled=false
    }
  }
  async function fetchData(id){
    const d=await request('Data',id?{classId:id}:{})
    if(id&&d.cls?.classId!==id)throw Error()
    return d
  }
  function myClasses(){
    if(busy)return
    if(!data?.classes)return load()
    onDisplay?.(null,false)
    close()
    resetLesson()
    cls=data.cls=null
    multi=false
    shell.scrollTop=0
    shell.classList.add('tb-list')
    status()
    classes()
  }
  // A dashboard read can include its first full class. Reuse that single
  // response briefly. Explicit Refresh and changes always read the server.
  function recentClass(id){
    return id&&!cls&&data?.cls?.classId===id&&Date.now()-loadedAt<30000
  }
  // The API returns the active class list and one complete class together.
  // Request the likely room on that first read, then select from the live list.
  function preferredRoom(code,mode){
    if(demo||!['castle','cards','eggs'].includes(mode))return
    const valid=id=>typeof id==='string'&&/^c[abcdefghijkmnpqrstuvwxyz0-9]{10}$/.test(id)
    if(mode==='eggs'&&code&&valid(initialEggClassId))return initialEggClassId
    try{
      const last=sessionStorage.getItem('sparkade-last-room')
      const hint=JSON.parse(sessionStorage.getItem('sparkade-room-hint-v1'))
      if(last&&hint?.code===last&&(!code||code===last)&&valid(hint.classId))return hint.classId
    }catch{}
    if(code&&globalThis.location?.hash==='#courtyard')try{
      const id=JSON.parse(localStorage.getItem('cp-points-prefs-v1'))?.classId
      if(valid(id))return id
    }catch{}
  }
  function rememberRoom(room){
    const code=classCode(room.code),classId=room.classId
    rememberClass(code)
    if(code&&/^c[abcdefghijkmnpqrstuvwxyz0-9]{10}$/.test(classId))try{
      sessionStorage.setItem('sparkade-room-hint-v1',JSON.stringify({classId,code}))
    }catch{}
  }
  function load(id,mode,success='',code=''){
    return work(()=>refresh(id,mode,success,code),'Opening your classes…')
  }
  async function refresh(id,mode,success='',code=''){
    close()
    if(!id||id!==lessonId){
      if(lessonId)onDisplay?.(null,false)
      resetLesson()
    }
    status('Opening your classes…')
    try{
      const reuse=!success&&!code&&recentClass(id)
      const preferred=!id&&preferredRoom(code,mode)
      let response
      if(reuse)response=data
      else if(preferred){
        try{response=await fetchData(preferred)}
        catch(error){
          if(error?.declined||!root.contains(shell))throw error
          // A removed or renamed room must not strand a returning teacher.
          response=await fetchData()
        }
      }else response=await fetchData(id)
      if(!reuse)loadedAt=Date.now()
      if(!id&&!code&&['castle','cards','eggs'].includes(mode)&&response.classes?.length)code=classCode(homeClass(response.classes)?.code)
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
      if(!demo)syncShortcuts(data.classes)
      else if(!id||!data.cls)throw Error()
    }
    catch{
      onDisplay?.(null,false)
      main.replaceChildren(btn('Try again',()=>load(id,mode,success,code),'gold'),demo?btn('Exit practice',leave):btn('All classes',()=>load()))
      status(success?'Saved. Reopen the class to see the update.':'Could not load your classes. Check your connection and sign-in.',true)
      return
    }
    status(success)
    lessonId=id
    cls=id?data.cls:null
    picked.clear()
    multi=false
    shell.scrollTop=0
    shell.classList.toggle('tb-list',!cls)
    if(cls){
      const current=cls
      await lessonSession(cls,demo).prepare(pupils())
      if(current!==cls||!root.contains(shell))return
      board()
    }
    else {onDisplay?.(null,false);classes(mode)}
    if(cls&&['castle','cards','eggs'].includes(mode)){
      await showClassCastle(undefined,mode==='eggs')
      if(mode==='cards')queueMicrotask(()=>{if(root.contains(shell)&&cls)pupilCards()})
      return
    }
    if(!demo&&(mode==='add-class'||(!data.classes.length&&mode==='add-students')))addClass()
    else if(cls&&mode==='add-students')addStudents()
    else if(cls&&mode==='activities'&&academic){
      const desk=academic
      desk.ready.then(()=>{if(academic===desk&&root.contains(desk))desk.jump('activities')})
    }
    else if(cls&&mode==='pets')browse('pets')
    else if(cls&&mode==='preview')browse('preview')
    else if(cls&&mode==='roster')roster()
  }
  function publicClass(c,focus){
    const {classId,code,name,goal}=c
    const students=c.students.filter(active).map(safeStudent)
    const names=globalThis.PointsCore?.shortNames?.(students.map(s=>s.name))
    const seen=new Map()
    students.forEach((s,i)=>{
      s.name=names?.[i]||s.name.split(' ')[0]
      const key=s.name.toLowerCase(),n=(seen.get(key)||0)+1
      seen.set(key,n)
      if(n>1)s.name+=' '+n
    })
    return {classId,code,name,goal,demo,students:classId===lessonId?students.filter(present):students,...focus?{focus}:{}}
  }
  function display(open=false,focus){
    if(!onDisplay||(!open&&(sharing||screenState==='paused'||screenState==='off')))return
    try{
      const sent=onDisplay(publicClass(cls,focus),open)
      if(open){
        if(sent===false){
          reflectScreen('off')
          status('Allow pop-ups and try Project again. Keep this teacher window private.',true)
        }else{
          reflectScreen('live')
          status('Use an extended display. Move only the castle window to the projector.')
        }
      }
      return sent
    }
    catch{status('Could not update the student display. Try Project again.',true);return false}
  }
  function toggleDisplay(){
    if(screenState!=='live')return display(true)
    const sent=onDisplay({paused:true},false)
    reflectScreen(sent?'paused':'off')
    status(sent?'Display paused. Students cannot see class updates.':'Display closed.')
  }
  const passwordState=()=>Object.hasOwn(cls,'password')?!!cls.password:null
  const missingPins=()=>pupils().filter(s=>!/^\d{4}$/.test(String(s.pin??'')))
  function pupilCards(onClose){
    if(!cls||!root.contains(shell)||dialog.open)return
    const owner=cls,{classId,code}=owner
    const students=owner.students.filter(active).map(s=>({studentId:s.studentId,name:s.name}))
    const allowed=new Set(students.map(s=>s.studentId))
    const manage=async(action,studentId)=>{
      if(demo||cls!==owner||lessonId!==classId||!root.contains(shell)||
         (studentId!==undefined&&!allowed.has(studentId)))throw Error()
      const result=await request('PupilCards',{action,classId,...studentId?{studentId}:{}})
      if(cls!==owner||lessonId!==classId||!root.contains(shell))throw Error()
      return result
    }
    return openPupilCards({code,students,manage,demo,onClose})
  }
  function share(){
    const {code,classId}=cls,wasPaused=screenState==='paused'
    const current=()=>root.contains(shell)&&classId===lessonId
    const onProject=show=>{
      if(!current())return false
      if(show){
        try{sharing=onDisplay({qr:true,code,demo},true)===true}
        catch{sharing=false}
        return sharing
      }
      if(!sharing)return true
      sharing=false
      if(wasPaused||screenState==='paused')return onDisplay({paused:true},false)
      return display(false)
    }
    openShare({code,demo,hasPassword:passwordState(),count:pupils().length,
      onSetup:demo?undefined:()=>{if(current())pupils().length?access():addStudents()},
      onProject:onDisplay?onProject:undefined})
  }
  // Only a mounted teacher class can supply this action. The student
  // preview, QR poster and separate projector never get a points handler.
  function courtControls(view){
    const owner=cls,{classId}=owner,desk=academic
    const current=()=>owner===cls&&classId===lessonId&&desk===academic&&root.contains(shell)
    const ready=()=>current()&&!busy&&!dialog.open
    const available=()=>data.behaviours?.filter(b=>active(b)&&Number(b.points)===1&&b.behaviourId&&b.label)||[]
    const reasons=available().map(b=>({key:b.behaviourId,label:b.label}))
    const pending=new Map()
    const failure=(message,retry=false)=>({ok:false,message,retry})
    const check=()=>failure('Refresh the class to check the latest Sparkles.')
    function sync(r,message,focus){
      update(r,message,focus)
      view.goal=owner.goal
      for(const s of view.students){
        const source=owner.students.find(p=>p.studentId===s.studentId)
        if(source)Object.assign(s,safeStudent(source),{name:s.name})
      }
    }
    // Use the existing wallet endpoints, class lock and lesson log. No local arithmetic writes.
    async function wallet(method,payload,studentId,apply){
      let outcome=check()
      await work(async()=>{
        let r
        try{r=await request(method,payload)}
        catch(error){
          if(current()&&!error?.declined)outcome=failure('Change not confirmed. Retry the same request.',true)
          return
        }
        const total=r.totals?.[studentId]
        if(!current()||r.ok!==true||(r.classId!=null&&r.classId!==classId)||!Number.isFinite(total?.points))return
        outcome=apply(r,total.points)
      })
      if(current()&&!outcome.ok)status(outcome.message,true)
      return outcome
    }
    async function give(studentId,requestId,choice){
      if(!ready())return failure('Reopen the class before giving points.')
      const s=here().find(p=>p.studentId===studentId)
      if(!s||!view.students.some(p=>p.studentId===studentId))return failure('Choose a student who is present.')
      if(choice?.kind==='xp'&&desk)return desk.courtAward(studentId,requestId,choice.activity)
      const reason=available().find(b=>b.behaviourId===choice?.key)
      if(choice?.kind!=='sparkle'||!reason||!reasons.some(r=>r.key===reason.behaviourId&&r.label===reason.label))
        return failure('Choose an available +1 Sparkle reason.')
      if(typeof requestId!=='string'||!requestId.trim())return failure('Choose this student again.')
      const batchId='a'+requestId,behaviourId=reason.behaviourId,prior=pending.get(studentId)
      if(history.some(e=>e.batchId===batchId))return check()
      if(prior&&(prior.batchId!==batchId||prior.behaviourId!==behaviourId))return check()
      if(!prior&&[...pending.values()].some(p=>p.batchId===batchId))return check()
      // A later response for a different pupil can also refresh this pupil's total.
      const before=prior?.before??s.points
      const award={batchId,studentIds:[studentId],behaviourId}
      const result=await wallet('Award',{classId,awards:[award]},studentId,(r,points)=>{
        const saved=Array.isArray(r.saved)&&r.saved.includes(batchId)
        const repeated=prior&&Array.isArray(r.skipped)&&r.skipped.includes(batchId)
        if((r.saved!=null||r.skipped!=null)&&!saved&&!repeated)return check()
        if(points!==before+1)return check()
        const message=s.name+' · +1 Sparkle',focus={studentId,delta:1,label:reason.label}
        record(batchId,message,[s],focus)
        const entry=history[0]
        sync(r,message,focus)
        effect('award')
        const undo=async()=>{
          if(!ready()||entry.state||!history.includes(entry))return check()
          return wallet('Undo',{classId,batchId},studentId,(reply,next)=>{
            const confirmed=reply.found===true&&next===s.points-1
            entry.state=confirmed?'Undone':'Check total'
            sync(reply,confirmed?'Award undone.':'Check the latest Sparkle total.')
            if(!confirmed)return check()
            effect('undo')
            return {ok:true}
          })
        }
        return {ok:true,label:'1 Sparkle',undo}
      })
      if(result.retry)pending.set(studentId,{batchId,behaviourId,before})
      else pending.delete(studentId)
      return result
    }
    function pets(id,focus){
      if(!current()||dialog.open)return
      // Keep the class display's short names. Only the verified register can
      // supply the child and balance for a permanent choice.
      const seat=s=>view.students.find(p=>p.studentId===s.studentId)
      const court={
        members:()=>current()?here().filter(seat):[],
        valid:s=>court.members().includes(s),
        name:s=>seat(s).name,
        changed:s=>{
          seat(s).companion=s.companion
          focus?.(s.studentId)
        }
      }
      const student=court.members().find(s=>s.studentId===id)
      if(student)pet(student,court)
      else if(court.members().length)browse('pets',court)
    }
    return {reasons,pupilCards,pets,activity:id=>current()?desk?.courtActivity(id):undefined,award:give,
      classes:myClasses,logout:leave,lesson:()=>{if(ready())desk?.jump('room')}}
  }
  async function showClassCastle(focus,openEggs=false){
    try{
      status()
      if(!demo)rememberRoom(cls)
      const view=publicClass(cls,focus)
      const controls=courtControls(view)
      if(openEggs){
        controls.openEggs=true
        if(initialEggClassId===cls.classId&&view.students.some(s=>s.studentId===initialPupilId))
          controls.eggPupilId=initialPupilId
      }
      await openCastle(view,controls)
    }catch{status('Could not open the castle. Try refreshing your classes.',true)}
  }
  function castle(id,focus){
    if(id!==cls?.classId)return load(id,'castle')
    return work(()=>showClassCastle(focus),'Opening the castle…')
  }
  function classes(mode){
    const adding=mode==='add-students',list=data.classes
    const tools={
      logout:leave,addClass,adding,onPlay:()=>{
        const options=list.map(c=>btn(c.code,()=>load(c.classId,'activities'),'primary'))
        if(!options.length)options.push(btn('Add a class',addClass,'primary'))
        modal('Word activities',text('Choose a class, then select the homework or activity for speaking XP.'),
          box('form',...options),...(onPlay?[btn('Standalone activity · no XP',()=>{close();onPlay()},'quiet')]:[]))
      },
      refresh:()=>load(),
      lessons:c=>load(c.classId,'lessons'),
      open:c=>load(c.classId,adding?'add-students':'castle'),
      castle:c=>castle(c.classId),pets:c=>load(c.classId,'pets'),preview:c=>load(c.classId,'preview'),roster:c=>load(c.classId,'roster'),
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
    form('Add students',[text(cls.code+' · '+count(pupils().length)+' already enrolled.'+(demo?'':' Existing students keep their points and PINs.')),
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
  function password(){return input({type:'password',minLength:6,maxLength:24,placeholder:'6 to 24 characters',autocomplete:'new-password',spellcheck:false})}
  function access(){
    const pass=password()
    pass.required=true
    const blank=Object.assign(node('option','','Choose a student'),{value:''})
    const needs=new Set(missingPins())
    const choose=node('select','field',blank,...pupils().map(s=>Object.assign(node('option','',s.name+(needs.has(s)?' · check PIN':'')),{value:s.studentId})))
    choose.setAttribute('aria-label','Student for private PIN')
    const pin=box('pin')
    let timeout
    function hide(){
      clearTimeout(timeout)
      pin.textContent=''
      reveal.textContent='Show PIN'
    }
    const reveal=btn('Show PIN',()=>{
      if(pin.textContent)return hide()
      const student=pupils().find(s=>s.studentId===choose.value)
      if(!student)return status('Choose a student first.',true)
      if(needs.has(student))return status('No four-digit PIN was returned. Close this panel and refresh the roster before sharing.',true)
      status()
      pin.textContent=String(student.pin)
      reveal.textContent='Hide PIN'
      timeout=setTimeout(hide,10000)
    })
    choose.onchange=()=>{hide();status()}
    const fields=[text('Stop mirroring your screen. Give each student their own PIN in private. It hides after 10 seconds.')]
    if(pupils().length)fields.push(row(choose,reveal,pin))
    fields.push(field(cls.password?'Change class password':'Set class password',pass),text('Students who already signed in keep their access.'))
    form('Private access',fields,'Save password',()=>{
      hide()
      if(pass.value.trim().length<6)return status('Use 6 to 24 characters.',true)
      work(async()=>{
        const {classId,code,name}=cls
        await request('SaveClass',{classId,code,name,password:pass.value.trim()})
        await refresh(classId,null,'Class password saved.')
      })
    })
    if(pupils().length)choose.focus()
    const onHidden=()=>{if(document.hidden)hide()}
    const flush=()=>{hide();pass.value=''}
    const teardown=()=>{privateCleanup?.();privateCleanup=null}
    window.addEventListener('blur',hide)
    window.addEventListener('pagehide',teardown)
    window.addEventListener('hashchange',teardown)
    document.addEventListener('visibilitychange',onHidden)
    privateCleanup=()=>{
      flush()
      window.removeEventListener('blur',hide)
      window.removeEventListener('pagehide',teardown)
      window.removeEventListener('hashchange',teardown)
      document.removeEventListener('visibilitychange',onHidden)
    }
  }
  function record(batchId,summary,students,focus){
    const time=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
    history.unshift({classId:cls.classId,batchId,summary,time,at:Date.now(),focus,names:students.map(s=>s.name)})
  }
  function changes(){
    const wallet=history.map(entry=>({
      detail:'Sparkles · this visit'+(entry.names.length>1?' · '+entry.names.join(', '):''),
      at:entry.at,summary:entry.summary,state:entry.state,run:entry.state?null:()=>undo(entry)
    }))
    return [...wallet,...academic?.entries?.()||[]].sort((a,b)=>b.at-a.at)
  }
  function activity(){
    const list=changes().map(entry=>{
      const time=entry.at?new Date(entry.at).toLocaleTimeString('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'})+' · ':''
      const body=box('details',node('strong','',entry.summary),text(time+entry.detail))
      const action=entry.run?btn('Undo',()=>{close();entry.run()}):text(entry.state||'Undo the later turn first')
      return box('entry',body,action)
    })
    modal('Lesson log',text('XP for '+academic.date()+' and Sparkles from this visit. Earlier lesson records appear below recent changes.'),
      ...(list.length?list:[text('No changes yet.')]))
  }
  function updateUndo(){
    if(!undoButton)return
    const last=changes()[0]
    const canUndo=last?.at&&last.run
    undoButton.title=canUndo?'Undo '+last.summary:'Review changes'
    undoButton.setAttribute('aria-label',canUndo?'Undo '+last.summary:'Undo · review changes')
    undoButton.dataset.ready=canUndo?'yes':'no'
    undoButton.onclick=canUndo?last.run:activity
  }
  function chooseResult(student,item,extra,submit){
    const choice=(title,details,value,style)=>{
      const b=btn(box('result-text',node('strong','',title),node('small','',details)),()=>{close();submit(value)},style)
      b.setAttribute('aria-label',title+' · '+student.name)
      return b
    }
    modal(student.name+' · Score turn',text(item.label+' · Speak'+(extra?' + '+extra:'')),
      box('decide',choice('Correct +1','Full sentence','correct','plus'),
          choice('Incomplete 0','No penalty','incomplete','btn'),choice('Wrong −1','Speak only','wrong','minus')),
      text('Offer a retry and a sentence starter first. Each skill can earn up to 1 XP per activity.'))
  }
  function quickAward(){
    const q=academic?.quick()
    const choices=q?.people.map(s=>{
      const b=btn(row(node('strong','',s.name),node('span','tip',s.done?'✓ Done':'+1')),()=>{close();s.run()},'btn')
      b.disabled=s.done
      b.setAttribute('aria-label',s.name+' · '+(s.done?'Done':'Give +1 XP'))
      return b
    })||[]
    modal('Award XP',text(!q?'Choose an active lesson check to give XP.':choices.length?q.title+' · '+q.light+' · Mark correct':'Mark a student present first.'),
      box('instant',...choices),row(btn('Open lesson',()=>{close();academic.returnToLesson()}),btn('Nominate for a Sparkle',()=>{close();academic.jump('awards')},'gold')))
  }
  function restoreAttendance(day){
    const session=lessonSession(cls,demo)
    const saved=session.restore(day,pupils())
    const banner=main.querySelector('.tb-attention')
    if(banner)banner.textContent=session.warning(day)||''
    absent.clear()
    for(const id of saved){absent.add(id);picked.delete(id)}
    if(attendanceButton){
      attendanceButton.lastElementChild.textContent=here().length+'/'+pupils().length
      const picker=main.querySelector('.tb-pick')
      if(picker)picker.disabled=!here().length
    }
    display()
  }
  function attendance(){
    const next=new Set(absent)
    const students=pupils()
    const total=text('')
    const recount=()=>{total.textContent=students.filter(s=>!next.has(s.studentId)).length+' of '+students.length+' present'}
    recount()
    const list=box('choices',...students.map(s=>{
      const check=input({type:'checkbox',checked:!next.has(s.studentId)})
      check.onchange=()=>{
        if(check.checked)next.delete(s.studentId)
        else next.add(s.studentId)
        recount()
      }
      return node('label','check',check,s.name)
    }))
    modal('Who’s here?',text(lessonSession(cls,demo).warning(academic.date())||''),text('Uncheck absent students. Only those present can be picked, projected or awarded. Attendance follows this class and date on this tab.'),
      list,row(total,btn('Apply',()=>{
        absent.clear()
        for(const id of next){absent.add(id);picked.delete(id)}
        lessonSession(cls,demo).save(academic.date(),pupils(),absent)
        close()
        board(total.textContent)
      },'primary')))
  }
  function pick(){
    const all=here()
    if(!all.length)return
    let pool=all.filter(s=>!called.has(s.studentId))
    if(!pool.length){called.clear();pool=all}
    const student=pool[Math.floor(Math.random()*pool.length)]
    called.add(student.studentId)
    selectedCard=student.studentId
    const left=pool.length-1
    for(const [id,card] of cards)card.classList.toggle('tb-called',id===selectedCard)
    status(student.name+'’s turn')
    award([student],left?'Picked at random · '+left+' left in this round':'Everyone has had a turn. The next pick starts a new round.')
  }
  function clockText(){
    if(deadline)clock=Math.max(0,deadline-Date.now())
    const seconds=Math.ceil(clock/1000)
    return seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Time’s up'
  }
  function drawClock(){
    if(!root.contains(shell)){clearInterval(tick);return}
    const label=clockText()
    if(clockButton)clockButton.textContent=clock||deadline?'Timer · '+label:'Timer'
    const live=dialog.querySelector('.tb-clock')
    if(live)live.textContent=label
    if(deadline&&!clock){
      effect('timer')
      clearInterval(tick)
      deadline=0
      clockButton?.classList.add('tb-done')
      if(live)timer(true)
      else if(!busy&&!notice.classList.contains('tb-error'))notice.textContent='Time’s up'
    }
  }
  function timer(done=false){
    function start(ms){
      if(notice.textContent==='Time’s up')notice.textContent=''
      clearInterval(tick)
      clock=ms
      deadline=Date.now()+ms
      clockButton.classList.remove('tb-done')
      close()
      drawClock()
      tick=setInterval(drawClock,300)
    }
    const options=row(...[30,60,120,180,300].map(n=>btn(n<60?n+' sec':n/60+' min',()=>start(n*1000))))
    const controls=row(btn(deadline?'Pause':'Resume',()=>{
      if(!deadline)return start(clock)
      clock=Math.max(0,deadline-Date.now())
      deadline=0
      clearInterval(tick)
      drawClock()
      timer(!clock)
    },'primary'),btn('Reset',()=>{
      clearInterval(tick)
      clock=deadline=0
      clockButton.classList.remove('tb-done')
      drawClock()
      timer()
    }))
    modal('Lesson timer',...(clock||done?[node('strong','clock',clockText())]:[]),...(clock?[controls]:[]),text('Start a countdown'),options)
  }
  function milestone(s){
    const {EGG_MARK,MARKS,COMPANIONS}=globalThis.PointsCore.SPARKADE
    const pet=s.companion
    if(!pet)return s.balance>=EGG_MARK?'Choose an egg':(EGG_MARK-s.balance)+' ✦ to an egg'
    if(pet.state==='egg')return 'Ready to hatch'
    const kind=COMPANIONS.find(k=>k.id===pet.species)
    const next=MARKS[pet.stage]
    if(!next)return kind?.stages?.[pet.stage-1]||'Stage '+pet.stage
    return pet.growsTonight||s.balance>=next?'Grows tonight':(next-s.balance)+' ✦ to stage '+(+pet.stage+1)
  }
  function setPanel(expanded){
    main.dataset.panel=expanded?'lesson':'students'
    const grid=main.querySelector('.tb-students')
    if(grid){
      grid.hidden=expanded
      if(!expanded){
        for(const s of pupils()){
          const card=cards.get(s.studentId)
          if(card&&!card.querySelector('.tb-art'))card.prepend(portrait(safeStudent(s)))
        }
      }
    }
    main.querySelectorAll('.tb-duplicate').forEach(control=>{control.hidden=expanded})
    if(feedback)feedback.hidden=expanded&&!history.some(entry=>!entry.state)
  }
  function refreshFeedback(){
    updateUndo()
    const last=history.find(entry=>!entry.state)
    feedback.hidden=main.dataset.panel==='lesson'&&!last
    feedback.replaceChildren(text(last?last.summary:'Choose a student to review their pet, XP or private Sparkle options.'))
    if(last&&!multi){
      const undoBtn=btn('Undo',()=>undo(last),'quiet')
      undoBtn.setAttribute('aria-label','Undo '+last.summary)
      feedback.append(undoBtn)
      if(last.focus?.studentId&&!absent.has(last.focus.studentId))feedback.append(btn('Show in castle',()=>castle(cls.classId,last.focus),'quiet'))
    }
  }
  function paintScore(card,s){
    card.querySelector('.tb-points').textContent=s.balance+' ✦'
    card.querySelector('.tb-step').textContent=card.disabled?'Absent':milestone(s)
    card.title=s.name+' · '+s.points+' points · '+s.balance+' Sparkles available'
    card.setAttribute('aria-label',s.name+' · '+s.points+' points · '+(card.disabled?'Absent':'Student options'))
  }
  function board(message,focus){
    cards.clear()
    if(message!==undefined)status(message)
    const {classId,code}=cls,students=pupils()
    const session=lessonSession(cls,demo)
    if(!academic||academicOwner!==cls)restoreAttendance(session.date())
    display(false,focus)
    const total=here().length
    const header=box('heading')
    const title=node('h1','',code)
    dateStamp=node('small','sub')
    title.append(dateStamp)
    const actions=box('settings',btn('Add students',addStudents),btn('Edit students',()=>roster()),btn('Edit class',editClass),btn('Refresh class',()=>load(classId)))
    if(!demo)actions.append(btn('Private access',access))
    const attention=box('attention')
    attention.setAttribute('role','status')
    main.replaceChildren(header,attention)
    header.append(title)
    if(!students.length){
      main.append(box('empty',node('h2','','Your first students'),text('Add a display name or restore a student from the archive.'),actions))
      return
    }
    attendanceButton=btn('Attendance',attendance)
    attendanceButton.append(node('span','quantity',total+'/'+students.length))
    undoButton=btn('Undo',activity)
    screenButton=btn('Project',toggleDisplay)
    reflectScreen(screenState)
    const nav=box('controls',attendanceButton,
      btn('Lesson',()=>academic.returnToLesson()),
      btn('Award',quickAward,'gold'),...(onDisplay?[screenButton]:[]),undoButton)
    nav.setAttribute('role','group')
    nav.setAttribute('aria-label','Classroom controls')
    header.append(nav,btn('Tools',toolbox,'quiet'))
    const onChange=date=>{
      dateStamp.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'}).format(new Date(date+'T00:00:00Z'))+' · Private'
      updateUndo()
    }
    const command=(label,run,style='btn')=>btn(label,()=>{close();run()},style)
    function join(){
      const code=session.classCode(),info=session.joinInfo()
      const qr=session.joinQR()
      modal('Join activity',box('join',node('strong','join-code',code),...(qr?[qr]:[]),node('p','join-text',info)))
    }
    function toolbox(){
      modal('Class tools · '+code,
        node('h3','','In class'),
        box('settings',command('Speaking room',()=>academic.jump('room')),
          command('Join activity',join),
          command('Five Lights',()=>academic.jump('progress')),command('Nominations',()=>academic.jump('awards')),
          command('Lesson log',activity),command('Refresh lesson',()=>academic.reloadLesson())),
        node('h3','','Student access'),
        box('settings',command('Class sign-in QR',share),command('Private pet cards',()=>pupilCards()),command('Preview a student',()=>browse('preview')),command('Private roster',()=>academic.roster())),
        text('Project only the separate display window. Keep personal cards and balances private.'),
        node('h3','','Settings'),actions,
        row(command('Back to portal',()=>session.portal(academic.date()),'quiet')))
    }
    if(!academic||academicOwner!==cls){
      academic?.dispose?.()
      const owner=academicOwner=cls
      academic=lessonDesk({cls:owner,pupils,present,demo,request,simulate,onDate:restoreAttendance,onChange,chooseResult,prepareStage:()=>{if(screenState==='live')toggleDisplay()},
        picture:lessonPicture,panel:setPanel,effect,
        live:()=>cls===owner&&lessonId===classId&&root.contains(shell),
        lock:saving=>{busy=saving;main.inert=top.inert=saving},

        onWallet:(result,description,focus,batchId)=>{
          if(focus){
            const recipient=pupils().find(s=>s.studentId===focus.studentId)
            if(recipient)record(batchId,description,[recipient],focus)
            effect('award')
          }
          update(result,description,focus)
        }})
    }else academic.refreshLesson()
    main.append(academic)
    attention.textContent=session.warning(academic.date())||''
    onChange(academic.date())
    if(!demo){
      const missing=missingPins().length,flags=[]
      if(passwordState()!==true)flags.push(passwordState()===false?'Set a class password':'Check the class password')
      if(missing)flags.push('Check '+missing+' student PIN'+(missing===1?'':'s'))
      if(flags.length)main.append(box('readiness',text('Before students scan · '+flags.join(' · ')),btn('Check access',access)))
    }
    const picker=btn('Pick someone',pick)
    picker.disabled=!total
    clockButton=btn('Timer',timer)
    clockButton.onclick=()=>timer()
    drawClock()
    picker.classList.add('tb-pick')
    const tools=box('toolbar',
      box('frequent',btn('Open castle',()=>castle(classId),'gold'),btn('Pets & eggs',()=>browse('pets'))),
      box('lesson',picker,clockButton))
    feedback=box('feedback')
    refreshFeedback()
    const grid=box('students',...students.map(s=>{
      const card=btn('',()=>award([s]),'student')
      if(absent.has(s.studentId))card.disabled=true
      if(selectedCard===s.studentId&&!card.disabled)card.classList.add('tb-called')
      const wishes=(cls.wishes||[]).filter(w=>w.studentId===s.studentId).length
      card.append(node('strong','',s.name),node('span','points'),node('span','step'))
      cards.set(s.studentId,card)
      paintScore(card,s)
      if(wishes&&!card.disabled)card.append(node('span','wish',wishes+(wishes===1?' wish':' wishes')))
      const tile=box('member',card)
      const action=!s.companion?'Give egg':s.companion.state==='egg'?'Hatch egg':'Style pet'
      const petBtn=btn(action,()=>s.companion?.state==='pet'?style(s,true):pet(s),'memberpet')
      petBtn.setAttribute('aria-label',action+' for '+s.name)
      const avatarBtn=btn('Avatar',()=>style(s,false),'memberlook')
      avatarBtn.setAttribute('aria-label','Edit avatar for '+s.name)
      const speak=btn('Speak',()=>academic.jump('speak',s.studentId),'plus')
      const manage=btn('Options',()=>award([s]),'quiet')
      speak.disabled=manage.disabled=card.disabled
      speak.setAttribute('aria-label','Speaking turns for '+s.name)
      manage.setAttribute('aria-label','Manage '+s.name)
      tile.append(box('adjust',speak,manage),box('quick',petBtn,avatarBtn))
      tile.dataset.pet=s.companion?.state||'none'
      if(card.disabled)tile.classList.add('tb-away')
      return tile
    }))
    grid.dataset.count=String(students.length)
    main.append(box('layout',box('rail',tools),box('stage',feedback,grid)))
    setPanel(main.dataset.panel==='lesson')
  }
  function style(s,petMode=false){
    if(!editLook)return
    close()
    work(async()=>{await editLook(personal(s),cls.classId,(msg,look)=>{
      if(!root.contains(shell))return
      effect('style')
      if(!look)return load(cls.classId,null,msg||'Look updated.')
      Object.assign(s,look)
      const card=cards.get(s.studentId)
      card?.querySelector('.tb-art')?.remove()
      if(card&&main.dataset.panel==='students')card.prepend(portrait(safeStudent(s)))
      academic?.refreshLesson()
      display()
      status(msg||'Look updated.')
    },petMode)
    status()
    },'Opening the studio…')
  }
  function preview(s){
    if(!previewPupil)return
    close()
    if(screenState==='live')toggleDisplay()
    work(()=>previewPupil(personal(s),cls.code),'Opening student view…').then(()=>{if(notice.textContent==='Opening student view…')status()})
  }
  function browse(mode,court){
    const members=court?court.members():pupils()
    if(!members.length)return court?close():addStudents()
    const isPet=mode==='pets'
    const group=box('directory')
    const rank=s=>s.companion?.state==='egg'?1:s.companion?3:s.balance>=PointsCore.SPARKADE.EGG_MARK?0:2
    if(isPet)members.sort((a,b)=>rank(a)-rank(b))
    for(const s of members){
      const name=court?court.name(s):s.name
      const tag=!isPet?'Preview':!s.companion?(rank(s)===0?'Give egg':'See pets'):s.companion.state==='egg'?'Hatch egg':court?'View pet':'Manage pet'
      const copy=box('mini',node('strong','',name),node('small','',milestone(s)),node('span','tag',tag))
      const choice=btn(row(portrait({...safeStudent(s),name}),copy),()=>isPet?pet(s,court):preview(s),'browse')
      choice.setAttribute('aria-label',tag+' for '+name+' · '+milestone(s))
      group.append(choice)
    }
    modal(isPet?'Pets & eggs':'Student view',text(isPet?'Choose a student. The first egg unlocks at '+PointsCore.SPARKADE.EGG_MARK+' available Sparkles. They keep all their Sparkles.':'Choose a student to preview their castle. Practice changes stay in this preview.'),group)
    dialog.classList.add('tb-wide')
  }
  function update(r,message,focus,keepOpen=false){
    if(r.goal)cls.goal=r.goal
    let rebuild=multi
    for(const s of cls.students){
      const t=r.totals?.[s.studentId]
      if(t){
        const spent=s.spent??(Number.isFinite(s.balance)?s.points-s.balance:0)
        const points=s.points,balance=s.balance,pet=s.companion
        Object.assign(s,t,{balance:t.balance??(t.points-spent)})
        const current=s.companion,card=cards.get(s.studentId)
        if(pet?.species!==current?.species||pet?.stage!==current?.stage||pet?.state!==current?.state)rebuild=true
        if(card&&!rebuild&&(points!==s.points||balance!==s.balance||pet?.growsTonight!==current?.growsTonight))paintScore(card,s)
      }
    }
    multi=false
    picked.clear()
    if(!keepOpen)close()
    if(rebuild)board(message,focus)
    else{
      refreshFeedback()
      status(message)
      display(false,focus)
    }
    if(keepOpen){
      notice.classList.remove('tb-error')
      notice.textContent=message
    }
  }
  function personal(s){
    const lights=Object.fromEntries(Object.entries(s.lights||{}).map(([l,v])=>[l,Math.max(0,v)]))
    return {...safeStudent(s),lights,lightPeaks:s.lightPeaks||lights}
  }
  function award(students,prompt=''){
    const s=students[0]
    if(!s||!present(s))return
    const go=target=>{close();academic.jump(target,s.studentId)}
    modal(s.name,text(prompt||s.balance+' Sparkles · Private teacher controls'),
      row(btn('Speaking turns',()=>go('speak'),'primary'),btn('Five Lights',()=>go('progress')),btn('Nominate',()=>go('awards'),'gold')),
      row(btn(s.companion?'Pet & wishes':'Give egg',()=>pet(s)),btn('Avatar',()=>style(s)),btn('Student view',()=>preview(s)),
        btn('Edit name',()=>roster(s.studentId)),btn('Show in castle',()=>{close();castle(cls.classId,{studentId:s.studentId})})),
      text('Wrong answers only affect Speak XP. A separate Sparkle deduction requires your review.'),
      btn('Private deduction',()=>deduct(s),'minus'))
  }
  function deduct(s){
    const choices=data.behaviours.filter(b=>active(b)&&Number(b.points)===-1)
    const select=node('select','field')
    select.append(Object.assign(node('option','','Choose a private reason'),{value:''}))
    for(const b of choices)select.append(Object.assign(node('option','',b.label),{value:b.behaviourId}))
    const batchId='a'+crypto.randomUUID(),classId=cls.classId
    const review=()=>{
      const reason=choices.find(b=>b.behaviourId===select.value)
      if(!reason)return status('Choose a reason first.',true)
      const send=()=>work(async()=>{
        if(!present(s)||cls.classId!==classId||s.balance<1)throw Error()
        let r
        try{r=await request('Award',{classId,awards:[{batchId,studentIds:[s.studentId],behaviourId:reason.behaviourId}]})}
        catch{return modal('Check deduction',text('Could not confirm the change. Retry the same request to prevent a duplicate.'),btn('Retry deduction',send),btn('Refresh',()=>load(classId)))}
        const message=s.name+' · −1 Sparkle'
        record(batchId,message,[s],null)
        update(r,message,null)
      },'Saving private deduction…')
      modal('Confirm private deduction',text(s.name+' · '+reason.label),text('Sparkles '+s.balance+' → '+(s.balance-1)+'. Earned levels stay unlocked.'),
        row(btn('Cancel',close),btn('Take 1 Sparkle',send,'minus')))
    }
    if(s.balance<1)return modal('Private deduction',text('No spendable Sparkles.'))
    if(screenState==='live')toggleDisplay()
    modal('Private deduction',text('Only a separate classroom rule violation can cost a Sparkle. Review a single student at a time.'),
      select,row(btn('Edit reasons',()=>pointEditor(true)),btn('Review',review,'minus')))
  }
  function undo(entry){
    const {classId,batchId}=entry
    work(async()=>{
      const r=await request('Undo',{classId,batchId})
      entry.state=r.found?'Undone':'Not found'
      if(r.found)effect('undo')

      if(batchId.startsWith('g'))await refresh(classId,null,r.found?'Wish restored.':'Refresh complete. Check the wish list.')
      else update(r,r.found?'Award undone.':'Award was not found. Totals refreshed.')
    },'Undoing…')
  }
  function pet(s,court){
    if(court&&!court.valid(s))return close()
    const {classId}=cls,{studentId,companion:c,balance}=s
    const {COMPANIONS,EGG_MARK}=globalThis.PointsCore.SPARKADE
    const kind=COMPANIONS.find(k=>k.id===c?.species)
    const name=court?court.name(s):s.name
    const parts=[text(balance+' Sparkle'+(balance===1?'':'s')+' available'+(c?.state==='pet'?' · '+milestone(s):''))]
    const illustration=(k,level=1)=>{
      const canvas=node('canvas','petart');canvas.width=canvas.height=220
      canvas.setAttribute('aria-hidden','true');drawPetPortrait(canvas,k.id,level,s.petGear)
      return canvas
    }
    function save(k,hatch){
      return work(async()=>{
        const valid=()=>cls?.classId===classId&&s.companion===c&&(court?court.valid(s):pupils().includes(s))
        if(!valid()||(!hatch&&!(s.balance>=EGG_MARK)))throw Error()
        const result=await request(hatch?'Hatch':'GiveEgg',{classId,studentId,species:k.id})
        const next=result.companion,hatched=next?.state==='pet'&&Number.isInteger(next.stage)&&next.stage>=1
        const egg=next?.state==='egg'&&next.stage===0
        if(!valid()||result.ok!==true||(result.classId!=null&&result.classId!==classId)||
          ((!demo||result.studentId!=null)&&result.studentId!==studentId)||next?.species!==k.id||
          !(hatch?hatched:egg||(hatched&&result.unchanged===true)))throw Error()
        s.companion=next
        close()
        board(name+' · '+k.name+(hatched?' hatched!':' egg received.'))
        court?.changed(s)
        effect(hatched?'hatch':'egg')
        if(!court||!hatched)pet(s,court)
      },hatch?'Hatching…':'Giving egg…')
    }
    function choose(k){
      modal('Give '+name+' an egg?',illustration(k),text(k.name+' will be '+name+'’s permanent pet. This egg is free.'),
        btn('Give egg',()=>save(k,false),'gold'),btn('Choose another pet',()=>pet(s,court),'quiet'))
    }
    if(kind){
      parts.push(illustration(kind,c.stage??1))
      if(c.state==='egg')parts.push(text(name+'’s '+kind.name+' egg is ready. Hatch it now or come back later.'),btn('Hatch egg',()=>save(kind,true),'gold'))
      else{
        parts.push(text(kind.name+' · Stage '+c.stage))
        if(!court)parts.push(row(btn('Style pet',()=>style(s,true),'gold'),btn('Student view',()=>preview(s))))
      }
    }else{
      const ready=balance>=EGG_MARK,needed=EGG_MARK-balance
      parts.push(text(ready?'Choose a pet together. The egg is free and the choice is permanent.':name+' needs '+needed+' more Sparkle'+(needed===1?'':'s')+' to unlock a free egg at '+EGG_MARK+'.'),
        box('petgallery',...COMPANIONS.map(k=>{
          const art=illustration(k),name=node('span','',k.name)
          if(!ready)return box('stone',art,name)
          const pick=btn('',()=>choose(k),'stone');pick.append(art,name);return pick
        })))
      if(!court&&!ready&&present(s))parts.push(btn('Nominations',()=>{close();academic.jump('awards')},'primary'))
    }
    if(court){
      const title=c?.state==='egg'?'Hatch egg':c?'View pet':balance>=EGG_MARK?'Give egg':'Pets & eggs'
      parts.push(row(btn(c?.state==='egg'?'Hatch later':'Back to courtyard',close),btn('All pets & eggs',()=>browse('pets',court),'quiet')))
      modal(name+' · '+title,...parts)
      if(!c)dialog.classList.add('tb-wide')
      return
    }
    const wishes=(cls.wishes||[]).filter(w=>w.studentId===studentId)
    parts.push(node('h3','','Wishes'),...(wishes.length?[]:[text('No wishes waiting.')]))
    for(const w of wishes){
      const item=data.market?.find(it=>it.id===w.itemId)
      if(!item)continue
      if(balance<w.price){parts.push(text(item.name+' · '+(w.price-balance)+' more Sparkle'+(w.price-balance===1?'':'s')+' needed'));continue}
      parts.push(btn(item.name+' · '+w.price+' ✦',()=>{
        const grantId='g'+crypto.randomUUID()
        modal('Grant wish',text('Spend '+w.price+' of '+s.name+'’s Sparkles on '+item.name+'?'),
          btn('Grant wish',()=>work(async()=>{
            await request('Grant',{classId,studentId,itemId:w.itemId,grantId})
            record(grantId,s.name+' · '+item.name+' · −'+w.price+' ✦',[s])
            await refresh(classId,null,s.name+' received '+item.name+'.')
          }),'gold'))
      }))
    }
    parts.push(btn('All pets & eggs',()=>browse('pets'),'quiet'))
    modal(s.name+(c?' · Pet & wishes':' · Give egg'),...parts)
    dialog.classList.add('tb-wide')
  }
  await load(initialClassId,initial,'',initialCode)
}
