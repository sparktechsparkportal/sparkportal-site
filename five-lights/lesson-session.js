import {rehearse} from './lesson-practice.js?v=220'
// Per-tab convenience only. Always authorize and read the live class before use.
// Never persist pupil identifiers, names, credentials, scores, words or answers.
import {qrMatrix} from './qr.js?v=11'
import {activityCode,missionFor} from './join-prompts.js?v=220'
const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const valid=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const prefix='spark-lesson-v1:', currentKey='spark-class-v1', noticeKey='spark-att-check-v1'
const instances=new WeakMap()
const read=key=>{try{const r=JSON.parse(sessionStorage.getItem(key));if(r?.day===day())return r}catch{}return {}}
const write=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify({...v,day:day()}));return true}catch{return false}}
const roster=ps=>ps.map(p=>p.studentId??p.id).sort()
const allowed=['Speak','Practice','Analyze','Read','Know']
const safeCode=code=>typeof code==='string'&&/^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code)
export function activeClass(){
 const v=read(currentKey)
 return safeCode(v.code)&&valid(v.date)?v.code:''
}
export function lessonSession(cls,demo=false){
 if(instances.has(cls))return instances.get(cls)
 const code=String(cls.code||'').trim().toUpperCase()
 const key=prefix+(demo?'practice:':'school:')+code+':'
 let tag='',ids='',warning='',hold=false,active='',lost=false
 const get=d=>read(key+d)
 const date=()=>{
   if(valid(active))return active
   const v=read(currentKey)
   if(!demo&&v.code===code&&valid(v.date))return v.date
   const last=get('last').date
   return valid(last)?last:day()
 }
 function select(d){
   if(!valid(d))return
   active=d
   if(!demo&&safeCode(code))write(currentKey,{code,date:d})
   write(key+'last',{date:d})
 }
 async function prepare(ps){
   tag='';ids=''
   const list=roster(ps)
   if(!list.length||new Set(list).size!==list.length||!list.every(id=>typeof id==='string'&&id))return
   try{
     const bytes=new TextEncoder().encode(JSON.stringify([day(),cls.classId,list]))
     const digest=await crypto.subtle.digest('SHA-256',bytes)
     tag=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
     ids=JSON.stringify(list)
   }catch{lost=true}
 }
 function check(d,ps){
   const a=get(d).seats, sorted=roster(ps)
   return !!tag&&!!a&&a.tag===tag&&ids===JSON.stringify(sorted)&&
     typeof a.bits==='string'&&a.bits.length===sorted.length&&/^[01]+$/.test(a.bits)
 }
 function restore(d,ps){
   const a=get(d).seats
   warning=''
   if(!check(d,ps)){
     if(a)warning='The class list changed. Check attendance again.'
     hold=!!a
     return new Set()
   }
   hold=false
   return new Set(roster(ps).filter((_,i)=>a.bits[i]==='1'))
 }
 function save(d,ps,absent){
   const list=roster(ps)
   if(!valid(d)||!tag||JSON.stringify(list)!==ids){lost=true;return false}
   const bits=list.map(id=>absent.has(id)?'1':'0').join('')
   const ok=write(key+d,{...get(d),seats:{tag,bits}})
   lost=!ok;warning='';hold=false
   return ok
 }
 function warn(d){
   if(lost)return 'Attendance is temporary. Check it again when you return.'
   if(warning)return warning
   const v=read(noticeKey),a=get(d).seats
   if(!demo&&v.code===code&&v.date===d&&Number.isInteger(v.count)&&v.count>0&&
     (!a||hold||a.bits?.split('1').length-1!==v.count))
     return 'Grades shows '+v.count+' absent. Check attendance here before awarding.'
   return ''
 }
 function set(d,{tab,itemId,speech,extra,chosenLight}){
   if(!valid(d))return
   select(d)
   const data=get(d)
   const selection={
     tab:['class','homework','progress','awards'].includes(tab)?tab:'homework',
     itemId:typeof itemId==='string'&&/^[a-zA-Z0-9_.:-]{1,100}$/.test(itemId)?itemId:'',
     speech:!!speech,extra:allowed.includes(extra)?extra:'',chosenLight:allowed.includes(chosenLight)?chosenLight:''
   }
   write(key+d,{...data,...selection})
 }
 function detective(d,count){
   if(!valid(d))return
   select(d)
   if(demo){rehearse(count);return}
   if(safeCode(code))location.assign('./detective.html?v=5&from=lesson#'+encodeURIComponent(code)+'/'+d)
 }
 function portal(d){
   if(demo){location.assign('/');return}
   select(d)
   try{sessionStorage.setItem('spark-return-v1','1')}catch{}
   location.assign('/?live=1#teacher:cl-today')
 }
 function classCode(){
   const selection=get(date())
   return activityCode(selection.extra||selection.chosenLight||'Speak',date()+code+selection.itemId)
 }
 const url=()=>location.origin+'/five-lights/class.html#'+classCode()
 function joinInfo(){return missionFor(classCode()).label+' · '+missionFor(classCode()).title+
   '\nScan or open My Class and enter the code. Everyone follows the same speaking prompts at your pace. No names or XP are sent.\n'+url()}
 function joinQR(){
   const bits=qrMatrix(url()),c=document.createElement('canvas')
   c.width=c.height=(bits.length+8)*6;c.style.cssText='width:180px;height:180px;display:block;margin:8px auto;border-radius:8px'
   c.setAttribute('role','img');c.setAttribute('aria-label','Scan for speaking prompts. Code '+classCode())
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
   ctx.fillStyle='#09152f';bits.forEach((row,y)=>row.forEach((on,x)=>{if(on)ctx.fillRect((x+4)*6,(y+4)*6,6,6)}))
   return c
 }
 const api={prepare,save,restore,confirmed:check,warning:warn,set,get,date,detective,portal,classCode,joinInfo,joinQR}
 instances.set(cls,api)
 return api
}
lessonSession.clear=()=>{
 try{
  for(const key of Object.keys(sessionStorage))
    if(key.startsWith(prefix)||[currentKey,'spark-return-v1',noticeKey].includes(key))sessionStorage.removeItem(key)
 }catch{}
}
