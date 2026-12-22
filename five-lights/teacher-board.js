import {lessonTools} from './lesson-tools.js?v=13';
import {drawPetPortrait} from './cast.js?v=15';
const effect=detail=>document.dispatchEvent(new CustomEvent('sparkade:effect',{detail}));
import {dashboard,syncShortcuts,classCode} from './entry.js?v=15';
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

export async function mountBoard(root,{run,logout,openCastle,initial='classes',initialClassId,initialCode,portrait,editLook,previewPupil,demo=false,onDisplay,onPlay}){
  const main=box('main'),dialog=node('dialog','modal'),notice=box('notice')
  const logo=Object.assign(node('img','logo'),{src:'assets/wordmark.webp',alt:'SPARKADE'})
  const {pointEditor,editClass,roster}=lessonTools({node,box,btn,row,text,input,field,modal,form,work,status,request,fetchData,refresh,load,active,signed,close,board,demo,read:()=>({data,cls})})
  function leave(){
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
  let feedback,logButton,loadedAt=0
  const picked=new Set(), absent=new Set(), called=new Set(), history=[]
  const present=s=>active(s)&&!absent.has(s.studentId)
  const here=()=>cls.students.filter(present)
  let screenState='off',screenButton,privateCleanup,sharing=false
  function reflectScreen(state){
    screenState=state
    if(!screenButton)return
    screenButton.textContent=state==='paused'?'Resume display':state==='live'?'Pause display':'Project'
    screenButton.classList.toggle('tb-sharing',state==='live')
    screenButton.classList.toggle('tb-resume',state==='paused')
  }
  if(onDisplay?.watch)onDisplay.watch(reflectScreen)
  let clock=0,deadline=0,tick,clockButton
  function resetLesson(){
    clearInterval(tick)
    screenButton=null;sharing=false;reflectScreen("off")
    clock=deadline=0
    history.length=0
    absent.clear()
    called.clear()
    picked.clear()
    cards.clear()
    feedback=logButton=clockButton=null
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
      let response=reuse?data:await fetchData(id)
      if(!reuse)loadedAt=Date.now()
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
    if(cls)board()
    else {onDisplay?.(null,false);classes(mode)}
    if(!demo&&(mode==='add-class'||(!data.classes.length&&mode==='add-students')))addClass()
    else if(cls&&mode==='add-students')addStudents()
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
          status('Pop-up blocked. Use Open castle or Student QR on this screen, or allow pop-ups and try Project again.',true)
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
  function castle(id,focus){
    return work(async()=>{
      try{
        const c=cls?.classId===id?cls:recentClass(id)?data.cls:(await fetchData(id)).cls
        status()
        await openCastle(publicClass(c,focus))
      }catch{status('Could not open the castle. Try refreshing your classes.',true)}
    },'Opening the castle…')
  }
  function classes(mode){
    const adding=mode==='add-students',list=data.classes
    const tools={
      logout:leave,addClass,adding,onPlay,
      refresh:()=>load(),
      open:c=>load(c.classId,adding?'add-students':null),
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
    history.unshift({classId:cls.classId,batchId,summary,time,focus,names:students.map(s=>s.name)})
  }
  function activity(){
    const list=history.map(entry=>{
      const body=box('details',node('strong','',entry.summary),text(entry.time+(entry.names.length>1?' · '+entry.names.join(', '):'')))
      const action=entry.state?text(entry.state):btn('Undo',()=>undo(entry))
      return box('entry',body,action)
    })
    const recognised=new Set(history.filter(e=>!e.state&&e.focus?.delta>0&&e.focus.studentId).map(e=>e.focus.studentId))
    const members=here(),waiting=members.filter(s=>!recognised.has(s.studentId))
    const coverage=box('coverage',
      node('h3','','Individual rewards · '+(members.length-waiting.length)+' of '+members.length+' present'),
      text('This visit only. Group rewards and undone awards are excluded.'))
    if(waiting.length)coverage.append(text('No individual reward yet'),box('chips',...waiting.map(s=>btn(s.name,()=>award([s])))))
    else if(members.length)coverage.append(text('Everyone here has earned an individual reward.'))
    modal('Lesson log',coverage,text('Leaving the class clears this list. Saved rewards stay on student accounts.'),
      ...(list.length?list:[text('No awards or wishes yet.')]))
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
    modal('Who’s here?',text('Uncheck absent students. Only those present can be picked, projected or awarded. Resets when you leave this class.'),
      list,row(total,btn('Apply',()=>{
        absent.clear()
        for(const id of next){absent.add(id);picked.delete(id)}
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
  const logTitle=()=> 'Lesson log'+(history.length?' ('+history.length+')':'')
  function refreshFeedback(){
    logButton.textContent=logTitle()
    const last=history.find(entry=>!entry.state)
    feedback.replaceChildren(text(multi?'Choose students to give points together.':last?last.summary:'Choose a name for points. Choose a pet to hatch or dress it.'))
    if(last&&!multi){
      const undoBtn=btn('Undo',()=>undo(last),'quiet')
      undoBtn.setAttribute('aria-label','Undo '+last.summary)
      feedback.append(undoBtn)
      if(last.focus?.studentId&&!absent.has(last.focus.studentId))feedback.append(btn('Show in castle',()=>castle(cls.classId,last.focus),'quiet'))
    }
  }
  function paintScore(card,s){
    card.querySelector('.tb-points').textContent=s.points+' pts'+(s.balance!==s.points?' · '+s.balance+' ✦':'')
    card.querySelector('.tb-step').textContent=card.disabled?'Absent':milestone(s)
    card.title=s.name+' · '+s.points+' points · '+s.balance+' Sparkles available'
    card.setAttribute('aria-label',s.name+' · '+s.points+' points · '+(card.disabled?'Absent':'Give points'))
  }
  function board(message,focus){
    cards.clear()
    if(message!==undefined)status(message)
    display(false,focus)
    const {classId,code}=cls,students=pupils(),total=here().length
    const header=box('heading',node('h1','',code))
    const title=header.firstElementChild
    const subtitle=cls.name&&cls.name!==code?cls.name+'  ·  ':''
    title.append(node('small','sub',subtitle+count(students.length)))
    header.append(btn('Student QR',share,'qr'))
    if(onPlay)header.append(btn('Word activities',()=>{
      if(screenState==='live')toggleDisplay()
      onPlay()
    },'primary'))
    header.append(btn('Open castle',()=>castle(classId),'gold'))
    if(onDisplay){
      screenButton=btn('Project',toggleDisplay)
      reflectScreen(screenState)
      header.append(screenButton)
    }
    main.replaceChildren(header)
    const actions=box('admin',btn('Add students',addStudents),btn('Edit students',()=>roster()),btn('Edit class',editClass),btn('Refresh',()=>load(classId),'quiet'))
    if(!demo)actions.append(btn('Private access',access,'quiet'))
    if(!students.length){
      main.append(box('empty',node('h2','','Your first students'),text('Add a display name or restore a student from the archive.'),actions))
      return
    }
    if(!demo){
      const missing=missingPins().length,flags=[]
      if(passwordState()!==true)flags.push(passwordState()===false?'Set a class password':'Check the class password')
      if(missing)flags.push('Check '+missing+' student PIN'+(missing===1?'':'s'))
      if(flags.length)main.append(box('readiness',text('Before students scan · '+flags.join(' · ')),btn('Check access',access)))
    }
    const group=btn('Give points ('+picked.size+')',()=>award(here().filter(s=>picked.has(s.studentId))),'primary')
    group.disabled=!picked.size
    const everyone=btn('Whole class ('+total+')',()=>award(here()),'primary')
    const picker=btn('Pick someone',pick)
    picker.disabled=everyone.disabled=!total
    clockButton=btn('Timer',()=>timer())
    drawClock()
    logButton=btn(logTitle(),activity,'quiet')
    const quick=btn('Quick rewards',quickRewards,'primary')
    quick.disabled=!total
    const tools=box('toolbar',
      box('frequent',...(!multi?[quick]:[]),btn('Pets & eggs',()=>browse('pets'),'gold'),btn('Student view',()=>browse('preview')),btn('Edit points',()=>pointEditor())),
      box('lesson',btn(total+'/'+students.length+' present',attendance),
      ...(multi?[group]:[everyone,picker]),btn(multi?'Cancel':'Choose several',()=>{multi=!multi;picked.clear();board()}),
      clockButton,logButton))
    feedback=box('feedback')
    refreshFeedback()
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
      if(absent.has(s.studentId))card.disabled=true
      if(selectedCard===s.studentId&&!card.disabled)card.classList.add('tb-called')
      const wishes=(cls.wishes||[]).filter(w=>w.studentId===s.studentId).length
      card.append(node('strong','',s.name),node('span','points'),node('span','step'))
      cards.set(s.studentId,card)
      paintScore(card,s)
      if(wishes&&!card.disabled)card.append(node('span','wish',wishes+(wishes===1?' wish':' wishes')))
      const tile=box('member',card)
      const action=!s.companion?'Add pet':s.companion.state==='egg'?'Hatch egg':'Style pet'
      const petBtn=btn(action,()=>s.companion?.state==='pet'?style(s,true):pet(s),'memberpet')
      petBtn.setAttribute('aria-label',action+' for '+s.name)
      const avatarBtn=btn('Avatar',()=>style(s,false),'memberlook')
      avatarBtn.setAttribute('aria-label','Edit avatar for '+s.name)
      if(!multi)tile.append(box('quick',petBtn,avatarBtn))
      tile.dataset.pet=s.companion?.state||'none'
      if(card.disabled)tile.classList.add('tb-away')
      return tile
    }))
    grid.dataset.count=String(students.length)
    main.append(box('layout',box('rail',tools,actions),box('stage',feedback,grid)))
  }
  function style(s,petMode=false){
    if(!editLook)return
    close()
    try{editLook(safeStudent(s),cls.classId,(msg,look)=>{
      if(!root.contains(shell))return
      effect('style')
      if(!look)return load(cls.classId,null,msg||'Look updated.')
      Object.assign(s,look)
      cards.get(s.studentId)?.firstElementChild.replaceWith(portrait(safeStudent(s)))
      display()
      status(msg||'Look updated.')
    },petMode)}
    catch{status('Could not open the studio. Try again.',true)}
  }
  function preview(s){
    if(!previewPupil)return
    close()
    if(screenState==='live')toggleDisplay()
    work(()=>previewPupil(safeStudent(s),cls.code),'Opening student view…').then(()=>{if(notice.textContent==='Opening student view…')status()})
  }
  function browse(mode){
    if(!pupils().length)return addStudents()
    const isPet=mode==='pets'
    const group=box('directory')
    const rank=s=>s.companion?.state==='egg'?1:s.companion?3:s.balance>=PointsCore.SPARKADE.EGG_MARK?0:2
    const members=pupils()
    if(isPet)members.sort((a,b)=>rank(a)-rank(b))
    for(const s of members){
      const tag=!isPet?'Preview':!s.companion?'Add pet':s.companion.state==='egg'?'Hatch egg':'Manage pet'
      const copy=box('mini',node('strong','',s.name),node('small','',milestone(s)),node('span','tag',tag))
      const choice=btn(row(portrait(safeStudent(s)),copy),()=>isPet?pet(s):preview(s),'browse')
      choice.setAttribute('aria-label',tag+' for '+s.name)
      group.append(choice)
    }
    modal(isPet?'Pets & eggs':'Student view',text(isPet?'A first egg is free at 10 Sparkles. Give an egg, hatch it, then choose accessories together.':'Choose a student to preview their castle. Practice changes stay in this preview.'),group)
    dialog.classList.add('tb-wide')
  }
  function update(r,message,focus){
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
    close()
    if(rebuild)return board(message,focus)
    refreshFeedback()
    status(message)
    display(false,focus)
  }
  // One tap is one independently undoable award. During a round taps stay
  // on this device until the teacher confirms the total. The service accepts
  // 25 unique batches per request and deduplicates the same IDs on retry.
  function quickRewards(){
    const members=here(),reasons=data.behaviours.filter(b=>active(b)&&b.points>0)
    if(!members.length)return
    if(!reasons.length)return modal('Quick rewards',text('Add a positive reason to get started.'),btn('Edit points',()=>pointEditor(),'primary'))
    const {classId}=cls,taps=[],limit=25
    const choose=node('select','field',...reasons.map((b,i)=>Object.assign(node('option','',b.label+'  '+signed(b.points)),{value:String(i)})))
    choose.value='0'
    const reason=()=>reasons[Number(choose.value)]
    const intro=text('Tap a name for each answer. You can tap the same name again. Give Sparkles when the round ends.')
    const summary=text(''),grid=box('taps'),footer=box('round-footer')
    summary.setAttribute('role','status')
    const remove=btn('Undo tap',()=>{taps.pop();paint()})
    const give=btn('',save,'gold')
    const tiles=members.map(s=>{
      const score=node('span','tally')
      const tile=btn('',()=>{
        if(busy||taps.length>=limit)return
        taps.push(s)
        paint()
      },'tap')
      tile.append(node('strong','',s.name),score)
      grid.append(tile)
      return {s,tile,score}
    })
    const counts=()=>new Set(taps).size
    function paint(){
      const b=reason(),n=taps.length,total=n*b.points
      choose.disabled=n>0
      remove.disabled=give.disabled=!n
      give.textContent='Give '+total+' Sparkle'+(total===1?'':'s')
      for(const {s,tile,score} of tiles){
        const hits=taps.filter(t=>t===s).length
        tile.dataset.picked=hits?'yes':'no'
        tile.disabled=n>=limit
        score.textContent=hits?hits+' × '+signed(b.points)+' = '+signed(hits*b.points):'Tap for '+signed(b.points)
        tile.setAttribute('aria-label',s.name+' · '+hits+' this round · add '+b.points)
      }
      summary.textContent=n===limit?'25 taps · Save to start another round.':n?counts()+' of '+members.length+' students · '+n+' unsaved tap'+(n===1?'':'s'):'No rewards given yet.'
    }
    function save(){
      if(busy||!taps.length)return
      const b=reason(),n=taps.length,total=n*b.points
      const awards=taps.map(s=>({studentIds:[s.studentId],behaviourId:b.behaviourId,batchId:'a'+crypto.randomUUID()}))
      const focus=counts()===1?{studentId:taps[0].studentId,delta:total,label:b.label}:
        {group:n+' rewards',delta:b.points,label:b.label}
      const message=b.label+' · '+count(counts())+' · '+total+' Sparkle'+(total===1?'':'s')+' given'
      const send=()=>work(async()=>{
        let r
        try{
          r=await request('Award',{classId,awards})
          if(!taps.every(s=>Number.isFinite(r.totals?.[s.studentId]?.points)))throw Error()
        }catch{
          if(root.contains(shell))modal('Check your rewards',text('Could not confirm this round. Retrying will only count each tap once.'),
            row(btn('Retry rewards',send,'gold'),btn('Refresh',()=>load(classId))))
          return
        }
        taps.forEach((s,i)=>record(awards[i].batchId,s.name+' · '+b.label+' '+signed(b.points),[s],
          {studentId:s.studentId,delta:b.points,label:b.label}))
        update(r,message,focus)
        effect('award')
      },'Saving this round…')
      send()
    }
    function open(){
      modal('Quick rewards',field('Reward for each tap',choose),intro,grid,footer)
      dialog.classList.add('tb-wide')
      dismiss=()=>{
        if(!taps.length)return close()
        modal('Discard this round?',text('These taps have not been saved.'),
          row(btn('Keep going',open,'primary'),btn('Discard taps',close,'minus')))
        dismiss=open
      }
      paint()
    }
    footer.append(summary,remove,give)
    choose.onchange=paint
    open()
  }
  function award(students,prompt='',minus=false){
    if(!students.length)return
    const who=students.length>1?count(students.length):students[0].name
    const choices=box('choices',...data.behaviours.filter(b=>active(b)&&(b.points<0)===minus).map((b,i)=>btn(
      row(node('kbd','key',minus?'−':i<9?String(i+1):'✦'),b.label,node('strong','',signed(b.points))),()=>{
        const {classId}=cls,batchId='a'+crypto.randomUUID()
        const entry={batchId,studentIds:students.map(s=>s.studentId),behaviourId:b.behaviourId}
        const send=()=>work(async()=>{
          try{
            const r=await request('Award',{classId,awards:[entry]})
            const focus=b.points>0?{...(students.length===1?{studentId:students[0].studentId}:{group:who}),delta:b.points,label:b.label}:null
            const summary=who+' · '+b.label+' '+signed(b.points)+(students.length>1?' each':'')
            record(batchId,summary,students,focus)
            update(r,summary,focus)
            if(!minus)effect('award')
          }catch{
            if(root.contains(shell))modal('Check your award',text('Could not confirm '+b.label+' for '+who+'. Retrying this award will only count it once.'),
              row(btn('Retry award',send,'gold'),btn('Refresh',()=>load(classId))))
          }
        })
        if(minus){
          modal('Confirm deduction',text(b.label+' · '+signed(b.points)+' for '+who+(students.length>1?' each':'')),text(students.map(s=>s.name+'   '+s.points+' → '+(s.points+Number(b.points))).join('   ·   ')),
            row(btn('Cancel',()=>award(students,prompt,true)),btn('Deduct '+Math.abs(b.points)+(students.length>1?' each':''),send,'minus')))
        }else send()
      },b.points<0?'minus':'plus')))
    const help=prompt||(students.length>1?students.map(s=>s.name).join(', '):'')
    const tabs=box('switch',btn('Rewards',()=>award(students,prompt),minus?'btn':'primary'),btn('Deductions',()=>award(students,prompt,true),minus?'minus':'btn'),btn('Edit points',()=>pointEditor(minus),'quiet'))
    modal(who,...(help?[text(help)]:[]),tabs,choices.children.length?choices:text('Choose Edit points to add a reason.'))
    dialog.classList.add('tb-wide')
    dialog.onkeydown=e=>{
      if(minus||busy||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!/^[1-9]$/.test(e.key))return
      const choice=choices.children[Number(e.key)-1]
      if(choice){e.preventDefault();choice.click()}
    }
    if(students.length===1){
      const s=students[0],id=cls.classId
      const actions=box('student-actions',text(s.balance+' Sparkles available'),btn(s.companion?'Pet & wishes':'Add pet',()=>pet(s),'gold'),
        btn('Avatar',()=>style(s)),btn('Student view',()=>preview(s)),btn('Edit name',()=>roster(s.studentId)),btn('Show in castle',()=>{close();castle(id,{studentId:s.studentId})}))
      dialog.insertBefore(actions,tabs)
    }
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
  function pet(s){
    const {classId}=cls,{studentId,companion:c,balance}=s
    const {COMPANIONS,EGG_MARK}=globalThis.PointsCore.SPARKADE
    const kind=COMPANIONS.find(k=>k.id===c?.species)
    const parts=[text(s.name+' · '+balance+' Sparkles available · '+milestone(s))]
    const illustration=(k,level=1)=>{
      const canvas=node('canvas','petart');canvas.width=canvas.height=220
      canvas.setAttribute('aria-hidden','true');drawPetPortrait(canvas,k.id,level,s.petGear)
      return canvas
    }
    function give(k,hatch){
      const action=hatch?'Hatch egg':'Give egg'
      modal(action,illustration(k),text(s.name+' · '+k.name),text(hatch?'This egg will hatch now.':'This companion is permanent. The egg is free.'),
        btn(action,()=>work(async()=>{
          const result=await request(hatch?'Hatch':'GiveEgg',{classId,studentId,species:k.id})
          s.companion=result.companion
          close()
          board(s.name+' · '+k.name+(hatch?' hatched!':' egg received.'))
          effect(hatch?'hatch':'egg')
          pet(s)
        }),'gold'))
    }
    if(kind){
      parts.push(illustration(kind,c.stage||1))
      if(c.state==='egg')parts.push(text('Preview · '+kind.name),btn('Hatch '+kind.name,()=>give(kind,true),'gold'))
      else parts.push(text(kind.name+' · Stage '+c.stage),row(btn('Style pet',()=>style(s,true),'gold'),btn('Student view',()=>preview(s))))
    }else{
      const ready=balance>=EGG_MARK
      parts.push(text(ready?'Choose an egg together. The choice is permanent and costs 0 Sparkles.':'Meet the five pets. '+(EGG_MARK-balance)+' more Sparkles to unlock a free egg.'),
        box('petgallery',...COMPANIONS.map(k=>{
          const art=illustration(k),name=node('span','',k.name)
          if(!ready)return box('stone',art,name)
          const pick=btn('',()=>give(k,false),'stone');pick.append(art,name);return pick
        })))
      if(!ready&&present(s))parts.push(btn('Give points',()=>award([s]),'primary'))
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
    modal(s.name+(c?' · Pet & wishes':' · Add pet'),...parts)
    dialog.classList.add('tb-wide')
  }
  await load(initialClassId,initial,'',initialCode)
}
