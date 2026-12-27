// Student keys are used only in memory. Sorting the same authorized roster at
// both doors keeps clues paired even when the two lists are returned in a different order.
export const compare=(a,b)=>a===b?0:a<b?-1:1
export const classCode=value=>typeof value==='string'&&/^[A-Z0-9][A-Z0-9 -]{0,15}$/i.test(value.trim())?value.trim().toUpperCase():''
export function classList(rows){
 if(!Array.isArray(rows))throw Error('Class list unavailable')
 const list=rows.filter(c=>c?.active!==false&&c?.archived!==true).map(c=>{
  const code=classCode(c?.code)
  if(!code||typeof c.classId!=='string'||!c.classId.trim())throw Error('Missing class')
  const count=Number.isInteger(c.students)&&c.students>=0?c.students:null
  return {code,classId:c.classId,count,title:typeof c.name==='string'?c.name.trim().slice(0,30):''}
 })
 for(const k of ['code','classId'])if(new Set(list.map(c=>c[k])).size!==list.length)throw Error('Ambiguous class')
 return list.sort((a,b)=>compare(a.code,b.code))
}
export function activeClass(cls,wanted){
 if(typeof cls?.classId!=='string'||!cls.classId.trim()||!classCode(cls.code)||cls.active===false||cls.archived===true||
  wanted&&(cls.classId!==wanted.classId||classCode(cls.code)!==wanted.code)||!Array.isArray(cls.students))throw Error('Unverified class')
 const kids=cls.students.filter(s=>s?.active!==false&&!s?.archived)
 if(kids.some(s=>!s||typeof s.name!=='string'||!s.name.trim()||typeof s.studentId!=='string'||!s.studentId.trim())||
    new Set(kids.map(s=>s.studentId)).size!==kids.length)throw Error('Check register')
 return kids.sort((a,b)=>compare(a.studentId,b.studentId))
}
export function position(chooser){
 const values=Array.from(chooser.options,option=>option.value).filter(Boolean)
 if(!values.length||values.length>10||new Set(values).size!==values.length)return null
 const seat=values.sort(compare).indexOf(chooser.value)
 return seat>=0?{seat,roster:values.map((_,i)=>i)}:null
}
export async function rosterScope(cls,kids){
 const bytes=new TextEncoder().encode(JSON.stringify(['riverlight:room:1',cls.classId,kids.map(s=>s.studentId)]))
 const sum=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('')
}
export function labels(kids){
 const base=PointsCore.shortNames(kids.map(s=>s.name))
 const used=new Set()
 return base.map((name,i)=>{
  const first=name||'Student '+(i+1)
  let out=first,n=1
  while(used.has(out.toLowerCase()))out=first+' · '+(++n)
  used.add(out.toLowerCase());return out
 })
}
