// Display only receipts returned by the active lesson. Earlier tab entries may
// have no timestamp. Keep their relative order and never guess which was latest.
export function lessonJournal({get, save, pupils}){
  const recorded=new Map()
  const name=id=>pupils().find(s=>s.studentId===id)?.name||'Former student'
  const units=(r,key)=>r.stats?.[key]?.turns||[]
  const all=r=>[...r.awards,...Object.values(r.stats||{}).flatMap(g=>g.turns||[])]
  function confirm(r,before,method,fields){
    if(!['LessonXP','LessonTurn'].includes(method))return
    const ids=new Set(all(before).map(a=>a.id))
    const requested=new Set(fields.studentIds||[fields.studentId])
    const added=(method==='LessonXP'?r.awards:units(r,fields.itemId)).filter(a=>
      a.id&&!ids.has(a.id)&&requested.has(a.studentId)&&(!a.requestId||a.requestId===fields.requestId)&&
      (method==='LessonXP'?a.itemId===fields.itemId&&a.light===fields.light:a.result===fields.result))
    if(new Set(added.map(a=>a.studentId)).size!==added.length)return
    const time=Date.now()
    for(const a of added)recorded.set(a.id,{time,group:fields.requestId})
  }
  function entries(){
    const data=get()
    if(!data)return []
    const items=[]
    const batches=new Map()
    for(const a of data.awards){
      if(!a.id)continue
      const group=recorded.get(a.id)?.group||a.id
      if(!batches.has(group))batches.set(group,[])
      batches.get(group).push(a)
    }
    const push=(list,key,label,turn=false)=>{
      const ids=list.map(a=>a.id)
      const at=recorded.get(ids[0])?.time || 0
      const title=data.lesson.items.find(i=>i.id===key)?.label||'Previous activity'
      const names=list.map(a=>name(a.studentId))
      const summary=(names.length===1?names[0]:names.length+' students')+' · '+label
      const latest=!turn||units(data,key).at(-1)?.id===ids[0]
      const run=()=>{
        if(get()!==data||!latest)return
        return save(turn?'LessonTurnUndo':'LessonUndo',{ids})
      }
      items.push({at,summary,detail:title+(names.length>1?' · '+names.join(', '):''),run:latest&&key!=='c-word-detective'?run:null,state:key==='c-word-detective'?'Undo the pair in Word Detective':''})
    }
    for(const group of batches.values())push(group,group[0].itemId,group[0].light+' +1')
    for(const [itemId,stats] of Object.entries(data.stats||{})){
      for(const a of stats.turns||[])if(a.id)push([a],itemId,'Speak · '+({correct:'Correct',incomplete:'Incomplete',wrong:'Wrong'}[a.result]||'Turn'),true)
    }
    return items.reverse()
  }
  return {entries,confirm}
}
