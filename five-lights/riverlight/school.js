// Private, optional school activity. The production gate and lesson ledger own
// all credentials, enrollment checks, request IDs and retries. No pilot state.
import {signInTeacher} from '../school-access.js?v=220'
import {schoolLedger,today} from '../detective-ledger.js?v=220'
import {planRound} from '../detective-rounds.js?v=3'

const code='5-3CM2', date='2027-01-11', day='January 11, 2027', item='c-word-detective'
const schoolDesk='/five-lights/?v=220#open/'+code
const vault='/five-lights/detective.html?v=5&from=lesson#'+code+'/'+date
const lights=['Speak','Practice','Analyze','Read','Know']
const openDay=()=>today()===date
const card=(...kids)=>el('section','rs-paper',...kids)
const actions=(...kids)=>el('div','rs-actions',...kids)
const note=(s,kind='')=>el('p',kind,s)
const label=s=>el('p','rs-label',s)
const title=s=>el('h2','',s)
const link=(s,href)=>Object.assign(el('a','rs-link',s),{href})
const resultName=v=>({c:'Correct',p:'Pass',w:'Wrong'})[v]
function el(tag,cls,...kids){
  const n=document.createElement(tag)
  n.className=cls
  for(const k of kids)if(k!==false&&k!=null)n.append(k)
  return n
}
function btn(text,action,kind=''){
  const button=el('button','rs-btn '+kind,text)
  button.type='button'
  button.onclick=()=>{if(!button.disabled&&button.isConnected)action()}
  return button
}
const primary=(s,f)=>btn(s,f,'rs-go')
const warning=s=>Object.assign(note(s,'rs-warning'),{role:'alert'})
const heading=s=>Object.assign(el('h1','',s),{tabIndex:-1})
const choice=(text,change)=>{
  const box=Object.assign(el('input',''),{type:'checkbox',autocomplete:'off'})
  box.onchange=()=>change(box.checked)
  return el('label','rs-choice',box,text)
}

export function mount(root,api){
  api.immersive(true)
  let alive=true,busy=false,privateView=false,stopGate,signOut,ledger,state,totals,planner
  let task=null,approved=null,base=0,timer,hideTimer,stamp=0
  let present=new Set()
  const who=id=>state.people.find(p=>p.id===id)?.name||'Student'
  const completed=()=>state.records.filter(t=>t.definition==='c'&&t.sentence==='c').length
  const pairInfo=()=>state.records.length+' saved pairs  ·  '+completed()*15+' class points'
  const selected=()=>state.people.filter(p=>present.has(p.id))
  const leave=()=>{if(!busy){cleanup();api.go('trail')}}
  const stop=()=>{
    stamp++;stopGate?.();stopGate=signOut=ledger=state=totals=planner=task=approved=null
    privateView=false;present.clear();clearTimeout(timer);clearTimeout(hideTimer)
  }
  function cleanup(){
    if(!alive)return
    alive=false;stop();root.replaceChildren();api.immersive(false)
    window.removeEventListener('pagehide',pagehide)
    window.removeEventListener('beforeunload',guard)
    document.removeEventListener('visibilitychange',visibility)
    for(const e of ['pointerdown','keydown'])document.removeEventListener(e,activity)
  }
  function pagehide(e){cleanup();if(e.persisted)window.addEventListener('pageshow',()=>location.reload(),{once:true})}
  function guard(e){if(approved){e.preventDefault();e.returnValue=''}}
  function lock(){
    if(!alive||!privateView||busy)return
    const message=task&&ledger?.pending?'Check the school record for an interrupted pair before starting again.':'Verify access again to see the register.'
    stop();intro(message)
  }
  function activity(){
    clearTimeout(timer)
    if(privateView)timer=setTimeout(lock,5*60*1000)
  }
  function visibility(){
    root.classList.toggle('rs-hidden',document.hidden&&privateView)
    clearTimeout(hideTimer)
    if(document.hidden&&privateView)hideTimer=setTimeout(lock,60000)
  }
  window.addEventListener('pagehide',pagehide)
  window.addEventListener('beforeunload',guard)
  document.addEventListener('visibilitychange',visibility)
  for(const e of ['pointerdown','keydown'])document.addEventListener(e,activity)
  function show(name,...parts){
    if(!alive)return
    const h=heading(name)
    const top=el('header','rs-top',busy?null:btn('‹  Riverlight',leave,'rs-back'),
      el('span','','Private teacher view'),!busy&&signOut?btn('Sign out',()=>{const close=signOut;root.replaceChildren();close();cleanup()},'rs-back'):null)
    const stage=el('div','rs-shell',top,el('div','rs-mast',label(code+'   /   '+day+'   /   Seoul'),h),...parts)
    root.replaceChildren(stage)
    visibility();activity();window.scrollTo(0,0);h.focus({preventScroll:true})
  }
  function waiting(s){
    busy=true
    show(s,card(Object.assign(note(approved?'Keep this tab open until both roles are verified.':'Checking access with SPARK Portal.'),{role:'status'})))
  }
  function intro(msg){
    const canOpen=!api.student&&window.top===window
    show('School XP check',
      card(label('School lesson · Word Detective'),title('Check your class in private'),
       note('Turn off screen sharing before opening the register. Only the verified class owner can see names, attendance and school XP.'),
       note('This is the portal’s separate definition and sentence activity. Photo cases, Dojo points and Rally XP stay in practice.'),
       !openDay()&&note('Read-only preview. This lesson accepts XP here only on '+day+' in Seoul.','rs-quiet'),
       msg&&warning(msg),
       canOpen?actions(primary('Verify teacher access',connect),link('Open My Classes',schoolDesk)):warning('Open your teacher page in a separate browser tab.')))
  }
  function unavailable(){
    if(!alive)return
    busy=false
    stop()
    show('Lesson unavailable',card(title('Check the school register'),
      note('The portal could not confirm the class, active students, scheduled cards and XP together. Check your account, the date and the class list.'),
      note('This screen cannot issue school credit.'),
      actions(primary('Check again',connect),link('My Classes',schoolDesk),btn('Return to practice',leave))))
  }
  function connect(){
    if(!alive||busy||privateView||api.student||window.top!==window)return
    const seq=++stamp
    const current=()=>alive&&seq===stamp
    const area=el('div','rs-gate')
    show('Teacher access',area)
    try{
      stopGate=signInTeacher(area,async auth=>{
        if(!current())return
        privateView=true;signOut=auth.logout;waiting('Checking the register…')
        const run=async(method,payload)=>{
          const read=method==='portalPointsData'||method==='portalPointsLesson'
          if(!current()||!privateView)throw Error()
          if(!read){
            if(!approved||!openDay()||payload.date!==date||payload.classId!==ledger.classId||
              payload.itemId!==item||payload.revision!==state.revision)throw Error()
            const {k,s}=approved
            const permitted=method==='portalPointsLessonXP'&&payload.light==='Know'&&payload.studentIds?.length===1&&payload.studentIds[0]===k||
              method==='portalPointsLessonTurn'&&payload.light===null&&(
                payload.studentId===k&&payload.result==='incomplete'||
                payload.studentId===s&&payload.result===({c:'correct',w:'wrong',p:'incomplete'})[approved.sentence])
            if(!permitted)throw Error()
          }
          const result=await auth.run(method,payload)
          if(!current())throw Error()
          if(method==='portalPointsLesson')totals=result?.totals
          return result
        }
        try{
          const book=await schoolLedger(run,code,date)
          if(!current())return
          ledger=book;state=book.current();busy=false;base=0;present.clear()
          attendance()
        }catch{if(current())unavailable()}
      },code,undefined,false,false,undefined,true)
      // The existing gate also serves pages one directory higher.
      const logo=area.querySelector('.schoolGate img')
      if(logo)logo.src='/five-lights/assets/wordmark.webp'
      area.addEventListener('click',e=>{
        if(e.target.closest('.schoolGate .back')){e.preventDefault();e.stopPropagation();leave()}
      },true)
    }catch{unavailable()}
  }
  function records(){
    const table=el('table','')
    const head=el('tr','',...['Student','Clues','Sentences','Know XP','Speak XP'].map(x=>el('th','',x)))
    const body=el('tbody','')
    for(const p of state.people){
      const score=state.scores?.[p.id]||{}
      const count=r=>state.records.filter(v=>v[r].pupil===p.id).length
      const row=el('tr','',el('th','',p.name),...[count('k'),count('s'),score.Know||0,score.Speak||0].map(x=>el('td','',String(x))))
      body.append(row)
    }
    table.append(el('thead','',head),body)
    const all=el('details','rs-totals',el('summary','','All Five Lights · school totals'))
    for(const p of state.people){
      const values=lights.map(x=>x+' '+(Number.isFinite(totals?.[p.id]?.[x])?totals[p.id][x]:'–'))
      all.append(el('p','',el('strong','',p.name),el('span','',values.join(' · '))))
    }
    return card(label('Word Detective  /  school record'),title(pairInfo()),el('div','rs-scroll',table),all,
      actions(btn('Refresh record',refresh),link('Open full lesson',vault)))
  }
  async function refresh(){
    if(!alive||busy)return
    waiting('Refreshing school XP…')
    try{
      const next=await ledger.refresh()
      if(!alive)return
      state=next;busy=false;task=null;base=0;present.clear();attendance()
    }catch{unavailable()}
  }
  function recovery(){
    show('Review the school record',card(
      warning('A pair is incomplete, or the roster changed. Earlier XP may already be saved. Check the original receipts before another turn.'),
      actions(link('Review Word Detective',vault),btn('Check again',refresh))))
  }
  function attendance(){
    if(state.partial||state.requiresNewRound)return recovery()
    const notice=!openDay()
      ?note('Read-only preview. Paired XP is available here on '+day+' in Seoul.','rs-quiet')
      :note('Use one scoring device. Check each student who is here. The class gets 15 points for every correct pair.')
    let stage
    if(openDay()&&state.people.length>=2){
      const count=note('','rs-quiet'),start=primary('Start paired turns',()=>{
        if(present.size<2||present.size>10||!openDay())return attendance()
        nextPair()
      })
      function check(){
        count.textContent=present.size+' present · Choose 2 to 10 students'
        start.disabled=present.size<2||present.size>10
      }
      const rows=el('div','rs-list',...state.people.map(p=>{
        const line=choice(p.name,yes=>{if(yes)present.add(p.id);else present.delete(p.id);check()})
        line.firstChild.checked=present.has(p.id)
        return line
      }))
      check();stage=el('div','rs-stack',rows,actions(start,count))
    }else if(openDay())stage=note('Two distinct students are required. You can still play solo in practice.')
    show('Class register',card(label('Verified school lesson'),title(state.people.length+' enrolled · '+state.deck.length+' cards'),notice,stage),records())
  }
  function nextPair(){
    if(!openDay())return attendance()
    if(state.partial||state.requiresNewRound)return recovery()
    try{planner=planRound(selected(),state.records,base)}catch{return recovery()}
    if(planner.complete){
      return show('Round complete',card(label('Saved in the school record'),title(pairInfo()),
        note('Each skill is capped at +1 per student for the whole activity. Another round keeps that limit.'),
        actions(btn('Back to attendance',attendance),primary('Play another round',()=>{base=state.records.length;nextPair()}))),records())
    }
    if(!planner.k||!planner.s||planner.k===planner.s)return attendance()
    const {k,s,listener}=planner
    const n=state.records.length
    const prompt=state.deck[n%state.deck.length]
    task={n,k,s}
    const roles=()=>label('Pair '+(n-base+1)+' of '+planner.target+'   /   '+pairInfo())
    const cancel=()=>{task=null;attendance()}
    const sentence=()=>show('Use the word',card(roles(),title(prompt.word),
      note(who(s)+', make a new sentence using this word.'),
      note('If needed, allow one retry, then offer a sentence starter. A complete correction earns full credit.'),
      actions(primary('Mark both roles',mark),btn('Back to attendance',cancel))))
    const guess=()=>show('Listen and explain',card(roles(),title(who(s)+' · detective'),
      note('“I think the word is ___ because ___.”'),
      listener&&note(who(listener)+', repeat a detail you heard. The listener earns no automatic XP.'),
      actions(primary('Reveal the word',sentence),btn('Back to attendance',cancel))))
    show('Give a clue',card(roles(),title(who(k)+' · clue giver'),
      note('Show only the clue giver. Define the word in a full sentence without saying it or these five words.'),
      el('div','rs-secret',title(prompt.word),note(prompt.words.join('  ·  '))),
      actions(primary('Hide the word',guess),btn('Back to attendance',cancel))))
  }
  function mark(){
    if(!openDay())return attendance()
    const {k,s}=task
    const review=primary('Review pair',confirm)
    review.disabled=true
    function select(title,field,values){
      const row=el('fieldset','rs-select',el('legend','',title))
      for(const [value,text] of values){
        const b=btn(text,()=>{
          task[field]=value
          row.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
          review.disabled=!(task.definition&&task.sentence)
        })
        b.setAttribute('aria-pressed',String(task[field]===value));row.append(b)
      }
      return row
    }
    const clues=select(who(k)+' · definition','definition',[['c','Correct · Know'],['p','Pass']])
    const speech=select(who(s)+' · sentence','sentence',[['c','Correct · Speak'],['p','Pass'],['w','Wrong · −1 Speak']])
    review.disabled=!(task.definition&&task.sentence)
    show('Mark the pair',card(clues,speech,note('A pass is neutral. A wrong sentence can cost one Speak XP. Sparkles stay unchanged.','rs-quiet'),
      actions(review,btn('Cancel',()=>{task=null;attendance()}))))
  }
  function confirm(){
    if(!openDay()||!task.definition||!task.sentence)return attendance()
    const t=task
    show('Confirm school XP',card(label('Word Detective · '+code),title(state.deck[t.n%state.deck.length].word),
      note(who(t.k)+' · definition · '+resultName(t.definition)+(t.definition==='c'?' · Know credit':'')),
      note(who(t.s)+' · sentence · '+resultName(t.sentence)+(t.sentence==='c'?' · Speak credit':t.sentence==='w'?' · −1 Speak':'')),
      note('This records both turns on the school account. Each skill is capped at +1 for this activity.','rs-quiet'),
      actions(btn('Change marks',mark),primary('Save pair to school',save))))
  }
  async function save(){
    if(!alive||busy||!task||approved)return
    if(!openDay()||!present.has(task.k)||!present.has(task.s)||task.k===task.s)return recovery()
    approved=task
    waiting('Verifying both receipts…')
    try{
      const result=await ledger.save(approved,present)
      if(!alive)return
      const last=result.records[task.n]
      if(!last||last.k.pupil!==task.k||last.s.pupil!==task.s||last.definition!==task.definition||last.sentence!==task.sentence)throw Error()
      state=result
      const t=task
      busy=false;approved=task=null
      show('Pair saved',card(label('Confirmed by SPARK Portal'),title(pairInfo()),
        note(who(t.k)+' · Know '+(state.scores[t.k]?.Know||0)+' this activity'),
        note(who(t.s)+' · Speak '+(state.scores[t.s]?.Speak||0)+' this activity'),
        actions(primary('Continue',nextPair),btn('Back to attendance',attendance))))
    }catch{
      if(!alive)return
      busy=false;approved=null
      show('Save not confirmed',card(
        warning('Part of this turn may already be recorded. Check the school record before moving on.'),
        ledger?.pending&&openDay()&&note('Retry checks the same two receipts. It only sends missing marks.'),
        actions(ledger?.pending&&openDay()&&primary('Retry the same pair',save),link('Review in Word Detective',vault),btn('Close private view',leave))))
    }
  }
  intro()
  return cleanup
}
