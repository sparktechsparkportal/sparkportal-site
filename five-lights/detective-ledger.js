// Word Detective uses ordinary lesson receipts, never the Sparkles wallet.
// A pair has two independent receipts. Display a completed card only after a
// separate server read confirms both. Retry is always an explicit teacher action.
export const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const itemId='c-word-detective'
const check=(test,msg='The lesson changed. Reload and review the XP record.')=>{
  if(!test)throw new Error(msg)
}
export function cards(text){
  const lines=String(text||'').normalize('NFC').split(/\r\n?|\n/).filter(line=>line.trim())
  check(lines.length&&lines.length<=36,'Choose a set with 1 to 36 cards.')
  return lines.map(line=>{
    const parts=line.split(/[|\t]/).map(s=>s.trim()),word=parts[0]
    check(parts.length===2&&word&&word.length<=40&&parts[1].length<=190,'Check the word and five clues on each card.')
    const words=parts[1].split(',').map(s=>s.trim()), unique=new Set(words.map(s=>s.toLowerCase()))
    check(words.length===5&&words.every(w=>w&&w.length<=28)&&unique.size===5&&!unique.has(word.toLowerCase()),
      'Use five different clues and leave out the target word.')
    return {word,words}
  })
}
// Same-origin tabs share a lock. Never queue an old click against a later
// round. A different browser/device still needs an atomic server operation.
async function exclusive(name,job){
  const locks=globalThis.navigator?.locks
  check(typeof locks?.request==='function','Scoring requires a browser with Web Locks. Open this lesson in a secure browser tab.')
  return locks.request(name,{mode:'exclusive',ifAvailable:true},lock=>{
    check(lock,'Another tab is scoring this lesson. Wait for it to finish and refresh the record.')
    return job()
  })
}
const signature=people=>JSON.stringify(people.map(p=>[p.id,p.name]).sort(([a],[b])=>a.localeCompare(b)))
function roster(data,code,id){
  check(data?.ready===true&&data.ok===true&&Array.isArray(data.classes),'Cannot verify the class list. Check your teacher access.')
  const match=data.classes.filter(c=>c.code===code)
  check(match.length===1&&match[0].classId,'This class needs a single active entry in My classes. Check its register before opening the lesson.')
  if(!id)return match[0].classId
  const c=data.cls
  check(match[0].classId===id&&c?.classId===id&&c.code===code&&Array.isArray(c.students))
  const people=c.students.filter(p=>p.active===true).map(p=>({id:p.studentId,name:p.name}))
  check(people.length>0&&people.length===match[0].students&&new Set(people.map(p=>p.id)).size===people.length&&
    people.every(p=>typeof p.id==='string'&&p.id.trim()&&typeof p.name==='string'&&p.name.trim()),
    'The register is empty or inconsistent. Review the active students in My classes.')
  return people
}
// A change detector, not authorization. Names, seating order and attendance
// are deliberately excluded. Each new opener still verifies the active IDs
// against the lesson service before scoring.
async function enrollment(base,people){
  const data=JSON.stringify([base.classId,base.date,people.map(p=>p.id).sort()])
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
  return Array.from(new Uint8Array(digest,0,8),b=>b.toString(16).padStart(2,'0')).join('')
}
function decode(raw,base,people,tag,selected){
  check(raw?.ok===true&&raw.date===base.date&&raw.classId===base.classId&&raw.lesson?.revision&&
    raw.lesson.status==='scheduled'&&Array.isArray(raw.lesson.items),'No scheduled lesson was confirmed for this class and date.')
  const matches=raw.lesson.items.filter(i=>i.id===itemId)
  check(matches.length===1&&matches[0].kind==='class'&&matches[0].rule==='VOC.RECALL','Word Detective is missing from this lesson. Check the activity and date.')
  const deck=cards(matches[0].detail), ids=new Set(people.map(p=>p.id))
  check(raw.totals&&Object.keys(raw.totals).length===ids.size&&Object.keys(raw.totals).every(id=>ids.has(id))&&
    raw.stats&&Array.isArray(raw.awards),'The XP register and class list do not agree.')
  const group=raw.stats[itemId]||{turns:[],scores:{}}
  const rows=new Map()
  function accept(a,kind){
    const m=/^(wd_(?:(\d{13}[a-f0-9]{16})_)?(0|[1-9]\d{0,5})_([cp])([cwp])_[a-f0-9]{32})_([ks])$/.exec(a.requestId||'')
    check(m&&a.id&&ids.has(a.studentId),'Other credits already exist on this activity. Review them in My classes.')
    const [,key,round='legacy',n,k,s,role]=m
    if(!rows.has(key))rows.set(key,{key,round,n:Number(n),definition:k,sentence:s})
    const row=rows.get(key)
    check(!row[role])
    if(role==='k')check(kind==='xp'?(k==='c'&&a.light==='Know'):a.result==='incomplete')
    else check(kind==='turn'&&!a.light&&a.result===({c:'correct',w:'wrong',p:'incomplete'})[s])
    row[role]={kind,id:a.id,pupil:a.studentId}
  }
  for(const a of raw.awards)if(a.itemId===itemId)accept(a,'xp')
  for(const a of group.turns)accept(a,'turn')
  // v18 returns receipts only for active students. Never invent a missing
  // partner, their score, or a team award. Keep every visible receipt on the
  // same item, so a new round cannot lift the per-activity XP caps.
  const all=[...rows.values()].sort((a,b)=>a.round.localeCompare(b.round)||a.n-b.n)
  const seen=new Set()
  for(const row of all){
    const id=row.round+':'+row.n
    check(!seen.has(id)&&(!row.k||!row.s||row.k.pupil!==row.s.pupil),
      'Conflicting card receipts. Review this activity in My classes before continuing.')
    seen.add(id)
  }
  const newest=all.filter(r=>r.round!=='legacy').at(-1)?.round||(all.length?'legacy':'')
  const round=selected?.round||newest
  const older=all.filter(r=>r.round!==round)
  if(selected)check(selected.earlier===JSON.stringify(older),'Another round changed. Reopen this lesson.')
  const active=all.filter(r=>r.round===round)
  const paired=r=>r.k&&r.s
  const records=active.filter(paired)
  const partial=active.find(r=>!paired(r))||null
  const requiresNewRound=!!round&&(!round.endsWith(tag)||active.some((r,i)=>
    r.n!==i||(!paired(r)&&i!==active.length-1)))
  return {people,deck,records,partial,scores:group.scores,revision:raw.lesson.revision,
    round,requiresNewRound,canStartNewRound:requiresNewRound||!!partial,
    historyCount:older.reduce((n,r)=>n+Number(!!r.k)+Number(!!r.s),0),
    receipts:JSON.stringify(all),earlier:JSON.stringify(older)}
}
export async function schoolLedger(run,code,date){
  const call=async(method,data)=>{
    try{return await run('portalPoints'+method,data)}
    catch{throw Error('Could not confirm the school record. Check your connection and try again.')}
  }
  const classId=roster(await call('Data',{}),code)
  const base={classId,date}
  let selected=null,tag=null
  const load=async()=>{
    const [data,r]=await Promise.all([call('Data',{classId}),call('Lesson',base)])
    const people=roster(data,code,classId)
    if(!tag)tag=await enrollment(base,people)
    return decode(r,base,people,tag,selected)
  }
  let state=await load()
  const members=signature(state.people), revision=state.revision
  const guard=next=>{
    check(signature(next.people)===members&&next.revision===revision,'The roster or lesson changed. Reload and check attendance again.')
    return next
  }
  async function reload(){
    state=guard(await load())
    return state
  }
  const lockName=JSON.stringify(['sparkade-word-detective',classId,date,itemId])
  let working=false
  async function single(job){
    check(!working,'A lesson check is already in progress.')
    working=true
    try{return await job()}finally{working=false}
  }
  const refresh=()=>single(reload)
  const writable=()=>check(date<=today(),'XP is locked until the lesson date in Seoul.')
  function verifyAttendance(turn,present){
    check(turn.k!==turn.s&&[turn.k,turn.s].every(id=>state.people.some(p=>p.id===id)&&present.has(id)),
      'Choose two different students who are present.')
  }
  const history=()=>JSON.stringify([state.round,state.records])
  let pending=null,undoing=null
  function selectRound(){
    const last=Number(state.round?.slice(0,13))||0
    const next=Math.max(last+1,Date.now())
    check(Number.isSafeInteger(next)&&String(next).length===13)
    selected={round:String(next)+tag,earlier:state.receipts}
    state={...state,round:selected.round,earlier:selected.earlier,records:[],partial:null,
      historyCount:JSON.parse(selected.earlier).reduce((n,r)=>n+Number(!!r.k)+Number(!!r.s),0),
      requiresNewRound:false,canStartNewRound:false}
    return state
  }
  async function newRoundLocked(){
    writable()
    check(!undoing&&state.canStartNewRound)
    const before=state.receipts
    await reload()
    check(before===state.receipts&&state.canStartNewRound,'The activity changed. Review its receipts again.')
    pending=null
    // No XP or roster writes. The first new receipt makes the new round
    // visible after a restart. The previous round remains read-only.
    return selectRound()
  }
  async function saveLocked(t,present){
    writable()
    check(!undoing&&!state.requiresNewRound)
    verifyAttendance(t,present)
    if(!pending){
      check(!state.partial&&t.n===state.records.length&&['c','p'].includes(t.definition)&&['c','p','w'].includes(t.sentence))
      const before=history()
      await reload()
      check(before===history()&&!state.partial&&!state.requiresNewRound,'Another tab changed this round. Review the updated record.')
      verifyAttendance(t,present)
      if(!state.round)selectRound()
      check(t.n<1000000)
      const key=['wd',state.round,t.n,t.definition+t.sentence,crypto.randomUUID().replaceAll('-','')].join('_')
      pending={key,before:history(),turn:JSON.stringify(t),know:t.definition==='c'&&state.scores[t.k]?.Know!==1}
    }else{
      check(pending.turn===JSON.stringify(t))
      await reload()
    }
    const {key,before,know}=pending
    for(const role of ['k','s']){
      writable()
      verifyAttendance(t,present)
      const done=state.records[t.n]
      if(done){
        check(done.key===key&&done.k.pupil===t.k&&done.s.pupil===t.s)
        break
      }
      check(history()===before&&(!state.partial||state.partial.key===key))
      if(state.partial?.[role]){check(state.partial[role].pupil===t[role]);continue}
      const args={...base,revision,itemId,requestId:key+'_'+role}
      const award=role==='k'&&know
      const fields=award?{studentIds:[t.k],light:'Know'}:
        {studentId:t[role],light:null,result:role==='k'?'incomplete':({c:'correct',p:'incomplete',w:'wrong'})[t.sentence]}
      const response=await call(award?'LessonXP':'LessonTurn',{...args,...fields})
      state=guard(decode(response,base,state.people,tag,selected))
      const receipt=state.records[t.n]||state.partial
      check(receipt?.key===key&&receipt[role]?.pupil===t[role])
    }
    await reload()
    const row=state.records[t.n]
    check(row?.key===key&&row.k.pupil===t.k&&row.s.pupil===t.s&&!state.partial&&state.records.length===t.n+1)
    pending=null
    return state
  }
  async function undoLocked(){
    writable()
    check(!state.requiresNewRound,'An earlier pair is missing. Preserve the XP and start a new round.')
    let row=undoing||state.partial||state.records.at(-1)
    await reload()
    check(!state.requiresNewRound)
    const latest=state.partial||state.records.at(-1)
    if(pending){
      // Only an interrupted pair may be cancelled. Never roll back the
      // preceding card if a failed save did not reach the service.
      check(latest?.key===pending.key,'No matching receipt was found. Reopen this lesson to check the last card.')
      row=latest
      pending=null
    }else if(!undoing){
      check(row&&JSON.stringify(row)===JSON.stringify(latest),'The last card changed. Review the updated record before undoing.')
    }
    check(row)
    if(!selected)selected={round:state.round,earlier:state.earlier}
    undoing=row
    for(const role of ['s','k']){
      writable()
      const current=state.partial||state.records.at(-1)
      if(!current||current.n<row.n)break
      check(current.key===row.key)
      const part=current[role]
      if(!part)continue
      check(part.id===row[role]?.id)
      state=guard(decode(await call(part.kind==='xp'?'LessonUndo':'LessonTurnUndo',{...base,ids:[part.id]}),base,state.people,tag,selected))
    }
    await reload()
    check(!state.partial&&state.records.length===row.n)
    undoing=null
    return state
  }
  function save({n,k,s,definition,sentence},present){
    const turn={n,k,s,definition,sentence}
    return single(()=>exclusive(lockName,()=>saveLocked(turn,present)))
  }
  const undo=()=>single(()=>exclusive(lockName,undoLocked))
  const newRound=()=>single(()=>exclusive(lockName,newRoundLocked))
  return {classId,current:()=>state,refresh,save,undo,newRound,get pending(){return !!pending},get undoing(){return !!undoing}}
}
