// Same-origin teacher portal handoff. The receiver still authenticates the
// teacher and checks the live register before requesting any lesson file.
const edition='7a4d020e0f5aef9bcfe7057197ee167ccbec81ef15217e2582ee94b3b5bca36d'
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const validSize=b=>b instanceof ArrayBuffer&&b.byteLength>0&&b.byteLength<=500000
const expired=()=>Error('Open SPARKADE again from the teacher portal.')

export async function verifyLessonBytes(bytes){
 if(!validSize(bytes))throw Error('Invalid lesson file')
 const copy=bytes.slice(0)
 if(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',copy)))!==edition)throw Error('Wrong lesson edition')
 return JSON.parse(new TextDecoder().decode(copy))
}

function selection({classId,code,date,schedule='',view='lesson'}){
 const matches=(s,re)=>typeof s==='string'&&re.test(s)
 if(!matches(classId,/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/)||
    !matches(code,/^[a-zA-Z0-9][a-zA-Z0-9 -]{0,15}$/)||
    !matches(date,/^\d{4}-\d{2}-\d{2}$/)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date||
    !matches(schedule,/^[A-Za-z0-9 -]{0,32}$/)||!['lesson','games'].includes(view))throw expired()
 return {classId,code:code.trim().toUpperCase(),date,schedule,view}
}

function connect(id,signal,initial=5000){
 const channel=new BroadcastChannel('sparkade.launch.'+id)
 const end=Date.now()+120000
 let until=Date.now()+initial,timer,pending,closed=false
 const cancel=()=>close(true)
 function close(notify=false){
  if(closed)return
  closed=true
  clearTimeout(timer)
  removeEventListener('pagehide',cancel)
  signal?.removeEventListener('abort',cancel)
  if(notify)channel.postMessage({type:'cancel'})
  channel.close()
  pending?.reject(expired())
  pending=null
 }
 function check(){
  if(closed||Date.now()>=until||signal?.aborted){cancel();throw expired()}
 }
 function wait(type){
  check()
  if(pending)throw expired()
  return new Promise((resolve,reject)=>{pending={type,resolve,reject}})
 }
 channel.onmessage=({data})=>{
  if(Date.now()>=until||data?.type==='cancel')return close()
  if(!pending||pending.type!==data?.type)return
  clearTimeout(timer)
  until=end
  timer=setTimeout(cancel,until-Date.now())
  pending.resolve(data)
  pending=null
 }
 timer=setTimeout(cancel,initial)
 addEventListener('pagehide',cancel,{once:true})
 signal?.addEventListener('abort',cancel,{once:true})
 return {wait,cancel,close,send:data=>{check();channel.postMessage(data)}}
}

async function lessonFile(getLessonFile){
 if(!getLessonFile)return null
 let timer
 try{
  const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000)})
  const value=await Promise.race([timeout,getLessonFile()])
  if(!validSize(value))return null
  const bytes=value.slice(0)
  await verifyLessonBytes(bytes)
  return bytes
 }catch{return null}
 finally{clearTimeout(timer)}
}

// Portal integration on the same origin, directly from a teacher's click:
//   const cancel = openSparkade({classId, code, date, schedule, view, getLessonFile, signal})
// date is the Seoul meeting day (YYYY-MM-DD). Omit schedule for an exact
// class code. Otherwise supply the assigned Grade 4 timetable key. view is
// 'lesson' (default) or 'games'. Optional getLessonFile() returns a Promise
// of the original approved winter file as an ArrayBuffer, never a URL.
// Abort the signal or call cancel() on class change or sign-out during launch.
// No opener, roster, credentials or grades are transferred. A blocked popup
// needs a new click. Keep the existing Portal page and its current position.
export function openSparkade(options){
 const {getLessonFile,signal}=options
 const room=selection(options)
 const target=new URL('./classes.html?lesson=1&portal=1',import.meta.url)
 if(window.self!==window.top||target.origin!==location.origin||signal?.aborted)throw expired()
 const id=hex(crypto.getRandomValues(new Uint8Array(24)))
 const link=connect(id,signal,20000)
 target.hash='sparkade='+id
 async function handoff(){
  await link.wait('ready')
  link.send({type:'selection',...room})
  await link.wait('finish')
  link.send({type:'lesson',bytes:await lessonFile(getLessonFile)})
  link.close()
 }
 handoff().catch(link.cancel)
 try{window.open(target.href,'_blank','noopener,noreferrer')}
 catch(e){link.cancel();throw e}
 return link.cancel
}

export async function receivePortalLaunch(){
 const {search,hash,pathname}=location
 if(new URLSearchParams(search).get('portal')!=='1')return null
 history.replaceState(null,'',pathname+search)
 const match=/^#sparkade=([a-f0-9]{48})$/.exec(hash)
 if(!match||window.self!==window.top)throw expired()
 const link=connect(match[1])
 try{
  link.send({type:'ready'})
  const room=selection(await link.wait('selection'))
  let requested=false
  async function finish(){
   if(requested)throw expired()
   requested=true
   try{
    link.send({type:'finish'})
    const {bytes}=await link.wait('lesson')
    return validSize(bytes)?bytes:null
   }finally{link.close()}
  }
  return {...room,finish,close:link.cancel}
 }catch(e){link.cancel();throw e}
}
