// A portable numbered-seat rehearsal. Read only public practice fields, rebuild
// every nested object and never transfer school data, credentials or free text.
import {days} from './lessons.js'
const format='SPARKADE/Riverlight/5-3CM2/1'
const dates=['2027-01-11','2027-01-13']
const maxSize=1024*1024
const title='SPARKADE-5-3CM2-'
const names=['Moonpetal','Emberwing','Frostbell','Starwhisker','Honeyglow','Featherfin','Mossdrop','Sunberry','Skybloom','Pebblepuff']
const teams=['Class','Blaze','Amber','Sapphire','Jade','Ruby','Opal','Pearl','Cobalt','Topaz','Silver','Gold',...Array.from({length:10},(_,i)=>'Seat '+(i+1))]
const rooms=['moon','vine','stars']
const styles={head:['plain','bow','flower','crown','wizard'],collar:['plain','bell','scarf','charm','cape'],frames:['plain','glasses','shades'],color:['#c23e55','#187694','#dc902c','#7743bb','#3c8964'],personality:['playful','curious','calm','sleepy']}
const checks=['Spoke in a full sentence','Completed the homework','Explained the evidence','Read with expression','Recalled a definition']
const reasons=['Major achievement','Contest winner','Project excellence','Essay of the month']
function requireValue(ok){if(!ok)throw Error('Invalid Riverlight practice book')}
function one(v,allowed){requireValue(allowed.includes(v));return v}
function int(v,max=1000000,min=0){requireValue(Number.isSafeInteger(v)&&v>=min&&v<=max);return v}
function flag(v){requireValue(typeof v==='boolean');return v}
function time(v){return int(v,8640000000000000)}
function fields(obj,keys){
  requireValue(obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.getPrototypeOf(obj)===Object.prototype)
  const found=Object.keys(obj)
  requireValue(found.every(k=>keys.includes(k)))
  return found
}
function list(a,max,convert,min=0){
  requireValue(Array.isArray(a)&&a.length>=min&&a.length<=max)
  return a.map((v,i)=>convert(v,i))
}
function unique(a,max,convert,min=0){
  const r=list(a,max,convert,min);requireValue(new Set(r).size===r.length);return r
}
function indices(a,max,min=0){return unique(a,max,v=>int(v,max-1),min)}
const seatTurns=a=>list(a,10,v=>int(v),10)
const idle=s=>!s.round&&!Object.values(s.daily).some(d=>d?.vault)
function roster(raw,api){
  const size=int(raw.size,10,1)
  const present=list(raw.present,10,(v,i)=>{requireValue(i<size||v===false);return flag(v)},10)
  const groups=list(raw.teams,10,t=>indices(t,size,1))
  const ids=groups.flat()
  requireValue(ids.length===new Set(ids).size&&present.every((here,i)=>here===ids.includes(i)))
  return {size,present,teams:groups,deck:int(raw.deck,api.decks.length-1),mode:one(raw.mode,api.modes.map(m=>m.id)),
    coverage:indices(raw.coverage,15),turns:seatTurns(raw.turns)}
}
function journal(api){
  // Exact phrases emitted by practice. No user-authored text in a save file.
  const text=new Set([
    'Flew through the Sun Gate using all five companion tricks.','Built the lantern bridge with a full sentence.',
    'A complete sentence restored your Speak point.','We tried on a new look at the Royal Atelier.',
    'I spent 4 Sparkles on moon lantern.','I spent 6 Sparkles on rose garland.','I spent 8 Sparkles on star canopy.'
  ])
  for(const key of api.letters){
    const h=api.houses[key],pet=api.petNames[h.pet]
    text.add('Joined '+h.name+' and received a '+pet+' egg.')
    text.add('My '+pet+' hatched. I received 10 Sparkles.')
    text.add('Met a '+pet+' in the Floating Gardens.')
    text.add('+1 '+h.skill+' XP · Speaking Activities')
    for(const n of names)text.add('My '+pet+' is called '+n+'.')
    text.add('My '+pet+' is called '+pet+'.')
    for(const f of ['Ice bridge','Fire wheel','Wild garden'])text.add('My '+pet+' learned '+f+'.')
  }
  for(const t of ['Bubble rings','Petal storm','Star chart','Flying pages','Sun sparks'])text.add('I chose '+t+' as my signature trick.')
  for(const s of ['The missing lantern','The quiet bell','The second moon','A very small guide'])text.add('Retold “'+s+'” in the library.')
  for(const n of names.concat(api.petNames))for(const v of [
    'pounces on your hand and rolls over.','tosses the berry into the air and catches it!','blows bubbles in the bowl.',
    'sniffs your fingers and leans in closer.','counts the seeds in the berry.','finds a tiny rainbow in the water.',
    'rests a warm chin on your hand.','saves half of the berry for you.','watches the ripples dance away.',
    'yawns and curls up next to you.','finishes the berry with one eye closed.','takes a sip and settles down again.'
  ])text.add(n+' '+v)
  return m=>{
    fields(m,['text','at'])
    requireValue(typeof m.text==='string'&&m.text.length<=130&&(text.has(m.text)||
      /^My companion reached stage [1-5]\.$/.test(m.text)||
      /^Flew the Skyway in [1-9][0-9]{0,4} turns\. We used all 15 words from Camping with the President\.$/.test(m.text)))
    return {text:m.text,at:time(m.at)}
  }
}
function player(raw,p,api,memory){
  fields(raw,['id','name','house','avatar','pet','stage','balance','peak','lights','memories','style','care','notes','discoveries','room','step','answers','pickHouse','nickname','form','trick','arrival','reads','readCount','story','crossed','sunFlight'])
  requireValue(raw.id===p.id&&raw.name===p.name)
  p.house=one(raw.house,[null,...api.letters]);p.pet=int(raw.pet,4);p.avatar=int(raw.avatar,9)
  p.stage=int(raw.stage,5,-1);p.peak=int(raw.peak);p.balance=int(raw.balance,p.peak)
  requireValue(p.house?p.stage>=0&&api.houses[p.house].pet===p.pet:p.stage===-1)
  fields(raw.lights,api.skills)
  for(const skill of api.skills)p.lights[skill]=int(raw.lights[skill])
  p.memories=list(raw.memories,100,memory)
  for(const k of fields(raw.style,Object.keys(styles)))p.style[k]=one(raw.style[k],styles[k])
  for(const k of fields(raw.care,['pat','water','snack']))p.care[k]=time(raw.care[k])
  fields(raw.notes,[])
  p.discoveries=indices(raw.discoveries,5)
  if('room' in raw){
    fields(raw.room,['owned','equipped'])
    const owned=unique(raw.room.owned,3,v=>one(v,rooms))
    p.room={owned,equipped:unique(raw.room.equipped,3,v=>one(v,owned))}
  }
  if('step' in raw||'answers' in raw||'pickHouse' in raw){
    requireValue(!p.house)
    p.step=int(raw.step,5)
    p.answers=list(raw.answers,5,v=>one(v,api.letters),p.step)
    p.pickHouse=one(raw.pickHouse,[null,...api.letters])
  }
  if('nickname' in raw)p.nickname=one(raw.nickname,['',...names])
  if('form' in raw)p.form=one(raw.form,['Frost','Ember','Bloom'])
  if('trick' in raw)p.trick=one(raw.trick,api.skills)
  if('arrival' in raw)p.arrival=time(raw.arrival)
  if('reads' in raw||'readCount' in raw){
    p.reads=indices(raw.reads,4)
    requireValue(p.reads.length===raw.readCount)
    p.readCount=p.reads.length
  }
  if('story' in raw)p.story=int(raw.story,3)
  if('crossed' in raw)p.crossed=flag(raw.crossed)
  if('sunFlight' in raw)p.sunFlight=flag(raw.sunFlight)
}
function teacher(raw,api){
  const out={}
  fields(raw,['skill','tab','records','individual','serial','snapshots'])
  if('skill' in raw)out.skill=int(raw.skill,4)
  if('tab' in raw)out.tab=int(raw.tab,3)
  if('individual' in raw)out.individual=flag(raw.individual)
  if('serial' in raw)out.serial=int(raw.serial)
  if('snapshots' in raw){
    out.snapshots={}
    for(const d of fields(raw.snapshots,dates)){
      fields(raw.snapshots[d],['size','present','teams','deck','mode','turns','coverage'])
      out.snapshots[d]=roster(raw.snapshots[d],api)
    }
  }
  const active=new Set()
  if('records' in raw)out.records=list(raw.records,5000,(v,i)=>{
    fields(v,['key','id','kind','amount','reason','day','undone'])
    const key=int(v.key,out.serial,1),id=int(v.id,9),day=one(v.day,dates)
    requireValue(key===out.serial-i)
    const kind=one(v.kind,['deduction','sparkle',...api.skills])
    const reason=one(v.reason,kind==='deduction'?['Private correction']:kind==='sparkle'?reasons:[checks[api.skills.indexOf(kind)]])
    const amount=kind==='deduction'?-1:1
    requireValue(v.amount===amount)
    const record={key,id,day,kind,amount,reason}
    if('undone' in v)record.undone=flag(v.undone)
    if(!record.undone&&kind!=='deduction'){
      const tag=day+id+kind;requireValue(!active.has(tag));active.add(tag)
    }
    return record
  })
  requireValue((out.records?.length??0)===(out.serial??0))
  return out
}
function lesson(raw,date,exporting){
  const known=['dojo','attempts','solved','caseIndex','checkpoints','closed','step','q','rally','lastDetective']
  if(exporting)known.push('custom','cue','vault')
  fields(raw,known)
  const count=days[dates.indexOf(date)].sequence.length
  const l={dojo:int(raw.dojo,10000,-10000),caseIndex:int(raw.caseIndex,3),
    attempts:indices(raw.attempts,4),solved:indices(raw.solved,4),checkpoints:indices(raw.checkpoints,count)}
  requireValue(l.solved.every(i=>l.attempts.includes(i))&&l.dojo<=6*l.solved.length)
  if('closed' in raw)l.closed=flag(raw.closed)
  if('step' in raw)l.step=int(raw.step,count-1)
  if('q' in raw)l.q=int(raw.q,7)
  if('lastDetective' in raw)l.lastDetective=int(raw.lastDetective,9)
  if('rally' in raw){
    const r=raw.rally
    fields(r,['seats','scores','words','at'])
    l.rally={at:time(r.at),seats:seatTurns(r.seats),words:indices(r.words,15,15),scores:list(r.scores,10,pair=>{
      requireValue(Array.isArray(pair)&&pair.length===2)
      const n=pair[1];requireValue(typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100000)
      return [one(pair[0],teams),n]
    },1)}
  }
  return l
}
function reconstruct(raw,api,exporting){
  const s=api.fresh()
  const allowed=['version','classCode','date','size','present','teams','selected','mode','deck','turns','coverage','sound','time','season','light','started','daily','players','teacher','receipts']
  if(exporting)allowed.push('serial','arcLaunch','view','round')
  fields(raw,allowed)
  requireValue(raw.classCode===s.classCode&&raw.version===s.version)
  Object.assign(s,roster(raw,api))
  s.selected=int(raw.selected,s.size-1);s.date=one(raw.date,dates)
  s.sound=flag(raw.sound);s.light=flag(raw.light)
  s.time=one(raw.time,['auto','morning','day','sunset','night'])
  s.season=one(raw.season,['auto','spring','summer','autumn','winter'])
  if('started' in raw)s.started=flag(raw.started)
  const event=journal(api)
  list(raw.players,10,(v,i)=>player(v,s.players[i],api,event),10)
  s.teacher=teacher(raw.teacher,api)
  for(const d of fields(raw.daily,dates))s.daily[d]=lesson(raw.daily[d],d,exporting)
  const keys=[]
  for(const d of dates)for(let i=0;i<10;i++)for(const skill of api.skills)keys.push([s.classCode,d,'vocabulary',i,skill].join('|'))
  for(const key of fields(raw.receipts,keys)){
    const row=raw.receipts[key]
    fields(row,['earned','repair','used'])
    const earned=flag(row.earned),repair=flag(row.repair),used=flag(row.used)
    requireValue(!repair||used)
    requireValue(!used||key.endsWith('|Speak'))
    s.receipts[key]={earned,repair,used}
  }
  // The two ledgers underlie the displayed totals. Reject a truncated
  // receipt list instead of importing another chance to award the same XP.
  const active=(s.teacher.records||[]).filter(r=>!r.undone)
  for(const p of s.players){
    const changes=active.filter(r=>r.id===p.id)
    for(const skill of api.skills){
      let tally=changes.filter(r=>r.kind===skill).length
      for(const d of dates){
        const row=s.receipts[[s.classCode,d,'vocabulary',p.id,skill].join('|')]
        if(row)tally+=Number(row.earned)-Number(row.repair)
      }
      requireValue(p.lights[skill]===tally)
    }
    const rewards=changes.filter(r=>r.kind==='sparkle'||r.kind==='deduction').reduce((a,r)=>a+r.amount,0)
    const spent=(p.room?.owned||[]).reduce((sum,id)=>sum+[4,6,8][rooms.indexOf(id)],0)
    requireValue(p.balance===(p.stage>0?10:0)+rewards-spent)
  }
  s.view='trail'
  return s
}
export function pack(api){
  requireValue(!api.student&&idle(api.state))
  const state=reconstruct(api.state,api,true)
  delete state.serial;delete state.view;delete state.round
  const json=JSON.stringify({format,saved:Date.now(),state})
  requireValue(new Blob([json]).size<=maxSize)
  return json
}
export function unpack(api,json){
  requireValue(!api.student&&typeof json==='string'&&new Blob([json]).size<=maxSize)
  const file=JSON.parse(json)
  fields(file,['format','saved','state'])
  requireValue(file.format===format)
  time(file.saved)
  return reconstruct(file.state,api,false)
}

function element(tag,cls,...parts){
  const e=document.createElement(tag);e.className=cls
  for(const p of parts)if(p!=null)e.append(p)
  return e
}
function control(label,cls,action){
  const b=element('button',cls,label)
  b.type='button'
  b.onclick=()=>{if(b.isConnected&&!b.disabled)action()}
  return b
}
const note=t=>element('p','',t)
const group=(...parts)=>element('div','rb-group',...parts)
const summary=s=>s.date.slice(-2)+' Jan 2027  ·  '+s.present.filter(Boolean).length+' of '+s.size+' present  ·  '+s.players.filter(p=>p.stage>0).length+' hatched'
function assets(){
  if(!document.getElementById('rb-style')){
    const sheet=element('link','')
    sheet.id='rb-style';sheet.rel='stylesheet';sheet.href=new URL('./book.css',import.meta.url).href
    document.head.append(sheet)
  }
}
export function book(api){
  if(api.student)return
  const d=document.getElementById('choice')
  if(d.open)return
  assets()
  const close=()=>d.close()
  let token=0
  const screen=(name,...parts)=>{
    token++
    const title=element('h2','',name);title.id='rb-title'
    const head=element('div','au-dialog-head',title,control('Close','rb-small',close))
    d.replaceChildren(element('div','au-dialog rb-book',head,...parts))
    d.setAttribute('aria-labelledby','rb-title')
    if(!d.open)d.showModal()
    d.scrollTop=0
    head.lastChild.focus({preventScroll:true})
  }
  d.addEventListener('close',()=>{token++},{once:true})
  const back=()=>control('Back','rb-btn',menu)
  const busy=()=>!idle(api.state)
  function failure(msg){
    screen('Practice unchanged',Object.assign(note(msg),{role:'alert'}),back())
  }
  function write(next,reset,original){
    if(busy()||api.state.serial!==original)return failure('Progress changed while this was open. Reopen the book to check your latest visit.')
    const current=api.state,old={...current}
    // Preserve the app's live reference and serial. Only api.save can write,
    // including its existing concurrent-tab checks. On failure roll back in place.
    const assign=value=>{
      for(const k of Object.keys(current))delete current[k]
      Object.assign(current,value)
    }
    next.serial=original
    assign(next)
    let ok=false
    try{ok=api.save()===true}catch{}
    if(!ok){
      assign(old)
      if(d.open)failure('This browser could not save the change. Keep your download and check storage or other open tabs.')
      return
    }
    close()
    if(!next.sound)api.music?.(current,'mute')
    if(reset)api.resetMission?.()
    api.go('trail',true)
    api.toast(reset?'Fresh practice ready.':'Practice book restored.')
  }
  function confirm(next,reset){
    if(busy())return menu()
    const original=api.state.serial
    const yes=element('input','');yes.type='checkbox';yes.autocomplete='off'
    const save=control(reset?'Reset this practice':'Replace practice book',reset?'rb-btn rb-danger':'rb-btn rb-primary',()=>{if(yes.checked)write(next,reset,original)})
    save.disabled=true;yes.onchange=()=>{save.disabled=!yes.checked}
    screen(reset?'Start over?':'Restore this book?',
      label('Current practice',api.state),
      reset?note('All numbered seats, pets, the January mystery, lesson history and rewards for this rehearsal will be reset.'):label('Incoming book',next),
      note('This replaces rehearsal progress on this device. Save a copy first if you want to keep it. Your school and student accounts are separate.'),
      element('label','rb-check',yes,'I understand this replaces my current practice.'),
      group(save,control('Cancel','rb-btn',menu)))
  }
  function label(name,s){
    return element('div','rb-info',element('strong','',name),element('span','',summary(s)))
  }
  function download(){
    if(busy())return menu()
    try{
      const data=pack(api),url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
      const a=element('a','')
      a.download=title+api.state.date+'-'+Date.now()+'.json';a.href=url
      d.append(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(url),60000)
      screen('Save a copy',note('Look for a SPARKADE-5-3CM2 JSON file in Downloads. Keep a copy before clearing this browser.'),
        note('To continue elsewhere, open Riverlight on the other device, choose Save book, then Restore a book.'),group(back(),control('Done','rb-btn rb-primary',close)))
    }catch{failure('This book could not be exported. Finish any open rounds and check your practice progress.')}
  }
  async function restore(file){
    if(!file)return
    if(file.size>maxSize||file.size<1)return failure('Choose a Riverlight JSON file smaller than 1 MB.')
    const read=token
    try{
      const raw=await file.text()
      if(d.open&&read===token)confirm(unpack(api,raw),false)
    }catch{if(d.open&&read===token)failure('This file does not match a 5-3CM2 Riverlight practice book. Select a complete, unedited download.')}
  }
  function menu(){
    if(busy()){
      screen('Round in progress',note('Finish or close the current game before downloading, restoring or resetting a book.'),control('Got it','rb-btn rb-primary',close))
      return
    }
    const file=element('input','')
    file.type='file';file.accept='.json,application/json';file.hidden=true
    file.onchange=()=>{if(file.isConnected)restore(file.files?.[0])}
    screen('Save book',label('5-3CM2 · Practice',api.state),
      note('Take the numbered seats, journals, points and completed lessons to another device. The export excludes school records, custom clues, House Cup scores and the January mystery.'),
      group(control('Download a copy','rb-btn rb-primary',download),control('Restore a book','rb-btn',()=>file.click()),file),
      control('Reset practice…','rb-reset',()=>confirm(api.fresh(),true)))
  }
  menu()
}
