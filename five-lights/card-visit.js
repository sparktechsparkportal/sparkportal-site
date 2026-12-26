import {mountStudent} from './student-visit.js?v=220'
import {pupilCardRequest} from './school-access.js?v=220'

const closed=new Set(['signin','gone','link','session'])
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const error=code=>Object.assign(Error('Visit unavailable'),{code})
// Only the initial exchange uses the card. All later calls carry a short,
// pupil-specific visit handle in the request body, never a teacher session.
export function startVisit(root,scan){
 let live=true,version=0,dispose,visit='',expiry,opening=false
 const sample=scan==='practice'
 function reset(){
  version++;clearTimeout(expiry);dispose?.();dispose=undefined
  scan=visit='';opening=false
 }
 function message(title,detail,retry){
  if(!live)return
  root.innerHTML='<section class="card-arrival"><img class="mark" src="assets/wordmark.webp" alt="SPARKADE"><img class="spark" src="star.svg" alt=""><h1 role="status"></h1><p></p></section>'
  const box=root.firstElementChild
  box.querySelector('h1').textContent=title
  box.querySelector('p').textContent=detail||''
  if(retry){
   const b=document.createElement('button')
   b.type='button';b.textContent='Try again';b.onclick=retry
   box.append(b)
  }else if(opening)box.setAttribute('aria-busy','true')
  else if(!sample){
   const b=document.createElement('button')
   b.type='button';b.textContent='Use class code and PIN'
   b.onclick=()=>location.replace('./join.html')
   box.append(b)
  }
 }
 function leave(){
  if(!live)return
  reset()
  message('See you soon!',sample?'Scan the practice card for another visit.':'Scan your card to come back to the courtyard.')
 }
 function invalid(){
  if(!live)return
  reset()
  message('Try your card again','Scan your own SPARKADE card. If it still won’t open, ask your teacher for a new one.')
 }
 async function read(action,id){
  const stamp=version
  for(let i=0;i<3;i++){
   if(!live||stamp!==version)throw error('session')
   const r=await pupilCardRequest(action==='open'?{action,card:scan}:{action,visit})
   if(!live||stamp!==version)throw error('session')
   if(r?.reason==='busy'&&i<2){await pause(950*(i+1)+Math.random()*430);continue}
   if(!r?.ok)throw error(r?.reason||'unavailable')
   if(!r.board?.ok||!r.board.me?.studentId||(id&&r.board.me.studentId!==id)||
      r.board.students||!r.visit||!(Date.parse(r.expires)>Date.now()))throw error('link')
   if(action==='refresh'&&r.visit!==visit)throw error('session')
   return r
  }
 }
 async function run(name,fields={}){
  if(!live||!visit)throw error('session')
  let body
  if(name==='portalPointsStudentCare')body={action:'care',care:fields.action,visit}
  else if(name==='portalPointsStudentWish')body={action:'wish',itemId:fields.itemId,on:fields.on,visit}
  else throw error('unavailable')
  const stamp=version,r=await pupilCardRequest(body)
  if(!live||stamp!==version)throw error('session')
  if(closed.has(r?.reason))invalid()
  return r
 }
 async function open(){
  if(!live||opening)return
  if(window.self!==window.top||location.origin!=='https://sparkportal.kr'||
     (!sample&&!/^[A-Za-z0-9_-]{43}$/.test(scan)))return invalid()
  const stamp=++version
  opening=true
  message('Opening your courtyard…')
  function failed(){
   if(!live||version!==stamp)return
   reset()
   message('The castle couldn’t open','Check your Wi-Fi and scan your card again.')
  }
  if(sample){
   scan=''
   dispose=mountStudent(root,{demo:true,leave,failed})
   return
  }
  try{
   const data=await read('open')
   if(!live||version!==stamp)return
   scan='';visit=data.visit
   const studentId=data.board.me.studentId
   const refresh=async()=>{
    if(!live||version!==stamp||!visit)throw error('session')
    try{return (await read('refresh',studentId)).board}
    catch(e){if(live&&version===stamp&&closed.has(e?.code))invalid();throw e}
   }
   expiry=setTimeout(leave,Math.max(0,Math.min(1800000,Date.parse(data.expires)-Date.now())))
   dispose=mountStudent(root,{card:{studentId,board:data.board,refresh,run,logout:leave,personal:false},failed,leave})
  }catch(e){
   if(!live||version!==stamp)return
   opening=false
   if(closed.has(e?.code))return invalid()
   message('Almost there',e?.code==='busy'?'The courtyard is busy. Try again in a moment.':'Check your Wi-Fi and try again.',open)
  }
 }
 open()
 return ()=>{live=false;reset()}
}
