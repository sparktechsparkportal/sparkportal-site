// A practice session never calls the school gateway.
import {lights} from './light-rules.js?v=18'
export function practiceLessons(pupils,request){
 const uid=()=>crypto.randomUUID()
 const lessons=new Map(), credits=[], attempts=[], nominations=[],peaks={},seen=new Set()
 let library=[],libraryRevision='0'
 const blank=()=>Object.fromEntries(lights.map(l=>[l,0]))
 return async function simulate(method,p){
  const {date,classId,studentId,itemId,light,requestId,result}=p
  let wallet
  if(!lessons.has(date))lessons.set(date,{status:'scheduled',revision:'practice',items:[
   {id:'practice-a',kind:'homework',label:'Vocabulary workbook · pages 8–9',rule:'VOC.PAGES'},
   {id:'practice-b',kind:'homework',label:'Read aloud · Chapter 2',rule:'NOV.READ'},
   {id:'practice-c',kind:'class',label:'Explain a context clue',rule:'VOC.CLUE'},
   {id:'practice-d',kind:'class',label:'Retell a chapter',rule:'NOV.TALK'},
   {id:'practice-e',kind:'class',label:'Recall the new words',rule:'VOC.RECALL'}]})
  let lesson=lessons.get(date)
  if(!requestId||!seen.has(requestId)){
   if(method==='LessonEdit'){lesson={...lesson,items:p.items,revision:uid()};lessons.set(date,lesson)}
   if(method==='LessonXP')for(const id of p.studentIds){
    if(!credits.some(a=>a.date===date&&a.studentId===id&&a.itemId===itemId&&!a.undone))
      credits.push({date,id:uid(),itemId,studentId:id,light,requestId})
   }
   if(method==='LessonUndo')for(const a of credits)if(p.ids.includes(a.id))a.undone=true
   if(method==='LessonTurn')attempts.push({id:uid(),date,studentId,requestId,itemId,result,light})
   if(method==='LessonTurnUndo')for(const a of attempts)if(p.ids.includes(a.id))a.undone=true
   if(method==='LessonLibrary'){library=structuredClone(p.library);libraryRevision=uid()}
   if(method==='LessonNominate')nominations.unshift({id:uid(),studentId,category:p.category,title:p.title,date,status:'pending'})
   if(method==='LessonReview'){
    const n=nominations.find(n=>n.id===p.id)
    if(n?.status==='pending'){
     if(p.decision==='approve'){
      const batchId='mn'+n.id
      wallet={...await request('Award',{classId,awards:[{batchId,studentIds:[n.studentId],behaviourId:'change1'}]}),batchId}
     }
     n.status=wallet?'approved':'declined'
    }
   }
   if(requestId)seen.add(requestId)
  }
  const totals=Object.fromEntries(pupils().map(s=>[s.studentId,blank()]))
  const grouped=new Map(),stats={}
  for(const a of [...credits,...attempts]){
   if(a.undone||!totals[a.studentId])continue
   const k=a.date+'|'+a.itemId
   if(!grouped.has(k))grouped.set(k,{scores:{},turns:[]})
   const g=grouped.get(k),s=g.scores[a.studentId]??=blank()
   if(a.result){
    g.turns.push(a)
    const v=a.result==='correct'?1:a.result==='wrong'?-1:0
    s.Speak=Math.max(-1,Math.min(1,s.Speak+v))
    if(v===1&&a.light&&a.light!=='Speak')s[a.light]=1
   }else s[a.light]=1
   if(a.date===date)stats[a.itemId]=g
  }
  for(const g of grouped.values())for(const [id,s] of Object.entries(g.scores))for(const l of lights)totals[id][l]+=s[l]
  for(const [id,t] of Object.entries(totals)){peaks[id]??=blank();for(const l of lights)peaks[id][l]=Math.max(peaks[id][l],t[l])}
  return structuredClone({ok:true,lesson,totals,peaks,classId,date,stats,library,libraryRevision,nominations,wallet,
   awards:credits.filter(a=>!a.undone&&a.date===date),protectedIds:[...new Set([...credits,...attempts].filter(a=>a.date===date).map(a=>a.itemId))]})
 }
}
