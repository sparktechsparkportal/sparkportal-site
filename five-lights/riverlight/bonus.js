import {activeClass,classCode,classList} from './roster.js'

const inFlight=new Set()
const text=s=>typeof s==='string'&&!!s.trim()

// Only the owner supplies run. The school resolves the value of each reason.
// Submit all +1 batches under one school lock. Never retry an uncertain write.
export async function awardGroup({run,cls,recipients,reason,amount,valid}={}){
 const blocked={status:'blocked'},uncertain={status:'uncertain'}
 const classId=cls?.classId,code=classCode(cls?.code),key=reason?.key,label=reason?.label
 if(typeof run!=='function'||typeof valid!=='function'||!text(classId)||!code||inFlight.has(classId)||
    !text(key)||!text(label)||!Number.isInteger(amount)||amount<1||amount>10||
    !Array.isArray(recipients)||!recipients.length||recipients.length>60)return blocked
 const current=()=>valid()===true&&cls.classId===classId&&classCode(cls.code)===code&&
   cls.active!==false&&!cls.archived&&reason.key===key&&reason.label===label
 let sent=false
 inFlight.add(classId)
 try{
  if(!current())return blocked
  const targets=Array.from(recipients,({studentId,name,balance,points})=>({studentId,name,balance,points}))
  const ids=targets.map(t=>t.studentId)
  if(new Set(ids).size!==ids.length||targets.some(t=>!text(t.studentId)||!text(t.name)||
     !Number.isSafeInteger(t.balance)||!Number.isSafeInteger(t.points)||!Number.isSafeInteger(t.points+amount)))return blocked
  const data=await run('portalPointsData',{classId})
  if(!current()||data?.ok!==true||data.ready===false||
     !classList(data.classes).some(c=>c.classId===classId&&c.code===code))return blocked
  const kids=activeClass(data.cls,{classId,code})
  const reasons=data.behaviours.filter(b=>b?.behaviourId===key)
  if(reasons.length!==1||reasons[0].active!==true||reasons[0].archived||
     reasons[0].label!==label||reasons[0].points!==1)return blocked
  const matches=(s,t)=>s&&s.studentId===t.studentId&&s.name===t.name&&s.balance===t.balance&&s.points===t.points
  if(recipients.length!==targets.length||targets.some((t,i)=>!matches(recipients[i],t)||
     data.cls.students.filter(s=>s?.studentId===t.studentId).length!==1||
     !matches(kids.find(s=>s.studentId===t.studentId&&s.active===true),t)))return blocked
  const awards=Array.from({length:amount},()=>({batchId:'a'+crypto.randomUUID(),studentIds:ids,behaviourId:key}))
  const batches=new Set(awards.map(a=>a.batchId))
  if(batches.size!==amount||!current())return blocked
  sent=true
  const result=await run('portalPointsAward',{classId,awards})
  if(!current()||result?.ok!==true||result.ready===false||(result.classId!=null&&result.classId!==classId)||
     !Array.isArray(result.saved)||result.saved.length!==amount||!result.saved.every(id=>batches.delete(id))||
     batches.size||!Array.isArray(result.skipped)||result.skipped.length||
     !targets.every(t=>result.totals?.[t.studentId]?.points===t.points+amount))return uncertain
  return {status:'saved'}
 }catch{return sent?uncertain:blocked}
 finally{inFlight.delete(classId)}
}
