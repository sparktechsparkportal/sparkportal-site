/* One verified classroom visit. No names, balances or receipts are saved here.
   The owner ledger and the restricted staff door have different contracts. */
const denied = () => ({ok:false,message:'Check the class and refresh before awarding again.'})
const busy = () => ({ok:false,message:'Finish the current change first.'})
const unknown = () => ({ok:false,message:'Check the latest school total before making another change.'})
const text = s => typeof s==='string' && !!s.trim()
const definite = e => e?.outcomeUnknown===false ||
  ['owner','session','signin','busy','paused','setup','unavailable','access'].includes(e?.code)

export function wallet({cls,run,behaviours,controls,valid}={}){
  const classId=cls?.classId,code=cls?.code
  const owner=typeof run==='function' && controls==null
  const staff=run==null && typeof controls?.award==='function'
  const enabled=(owner||staff) && text(classId) && text(code) && typeof valid==='function'
  function choices(){
    const all=owner?behaviours:controls?.reasons
    if(!enabled||!Array.isArray(all))return []
    const rows=all.filter(b=>b && (!owner || (b.active!==false && Number(b.points)===1)))
      .map(b=>({key:owner?b.behaviourId:b.key,label:b.label}))
    return rows.filter(r=>text(r.key)&&text(r.label)&&rows.filter(v=>v.key===r.key).length===1)
  }
  const options=choices()
  function eligible(id){
    if(!enabled||!text(id)||cls.classId!==classId||cls.code!==code||!Array.isArray(cls.students))return
    const rows=cls.students.filter(s=>s?.studentId===id)
    if(rows.length!==1||(owner?rows[0].active===false:rows[0].active!==true))return
    try{if(valid(id)===true)return rows[0]}catch{}
  }
  function reason(key){
    const current=choices().find(r=>r.key===key)
    return current && options.some(r=>r.key===key && r.label===current.label)
  }
  const awarded=new Map()
  let sending=false,pending=null,stale=false

  async function send(task,again=false){
    if(stale)return unknown()
    if(sending || (pending && pending!==task))return busy()
    const {id,key,undo,before,requestId}=task
    if((again&&pending!==task)||!eligible(id))return denied()
    if(undo ? awarded.get(id)!==requestId : awarded.has(id)||!reason(key))return denied()
    pending=task
    sending=true
    const check=()=>{stale=true;return unknown()}
    const uncertain=()=>({
      ok:false,message:'No confirmation yet. Check this same change again.',
      retry:()=>send(task,true)
    })
    try{
      const batchId='a'+requestId
      const reply=owner?
        await (undo?run('portalPointsUndo',{classId,batchId}):
          run('portalPointsAward',{classId,awards:[{batchId,studentIds:[id],behaviourId:key}]})):
        await (undo?task.undoStaff():controls.award(id,requestId,{kind:'sparkle',key}))
      if(!eligible(id))return check()
      if(staff && reply?.ok===false && reply.retry===true)return uncertain()
      if(reply?.ok!==true || reply.ready===false || (reply.classId!=null&&reply.classId!==classId))return check()
      if(owner){
        const total=reply.totals?.[id]?.points
        if(total!==before+(undo?0:1))return check()
        if(undo){
          if(reply.found!==true)return check()
        }else if(reply.saved!=null||reply.skipped!=null){
          const saved=Array.isArray(reply.saved)&&reply.saved.includes(batchId)
          const repeated=again&&Array.isArray(reply.skipped)&&reply.skipped.includes(batchId)
          if(!saved&&!repeated)return check()
        }
      }
      pending=null
      if(undo){awarded.delete(id);return {ok:true}}
      awarded.set(id,requestId)
      const result={ok:true}
      if(owner||typeof reply.undo==='function'){
        const reversal={...task,undo:true,undoStaff:reply.undo}
        result.undo=()=>send(reversal)
      }
      return result
    }catch(e){
      if(eligible(id)&&!definite(e))return uncertain()
      return check()
    }finally{sending=false}
  }

  async function give(id,key){
    if(stale)return unknown()
    if(sending||pending)return busy()
    const student=eligible(id)
    if(!student || !reason(key) || awarded.has(id) || (owner&&!Number.isFinite(student.points)))return denied()
    let requestId
    try{requestId=crypto.randomUUID()}catch{return denied()}
    return send({id,key,requestId,before:student.points,undo:false})
  }
  return {reasons:options.map(r=>({...r})),give}
}
