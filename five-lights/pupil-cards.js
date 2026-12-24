import {qrMatrix} from './qr.js?v=11';

// Keep these personal passes separate from class posters and projected displays.
const visit='https://sparkportal.kr/five-lights/visit.html#'
const expiresOn=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'Asia/Seoul'})
function make(tag,cls,...content){
 const e=document.createElement(tag)
 e.className='pqc-'+cls
 e.append(...content)
 return e
}
function codeImage(token,name){
 const grid=qrMatrix(visit+token),scale=10
 const canvas=make('canvas','qr')
 canvas.width=canvas.height=(grid.length+8)*scale
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','Personal QR card for '+name)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#07172f'
 grid.forEach((line,y)=>line.forEach((dark,x)=>{
  if(dark)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
 }))
 return canvas
}
function wipe(node){
 for(const image of node.querySelectorAll('canvas'))image.width=image.height=0
 node.replaceChildren()
}
export function openPupilCards({code,students,manage,demo=false,onClose}){
 if(document.querySelector('.pqc-dialog'))return
 const roster=students.filter(s=>s.active!==false)
 const ids=roster.map(s=>s.studentId),full=roster.map(s=>String(s.name||'').trim())
 const labels=globalThis.PointsCore?.shortNames(full)||full.map(n=>n.split(' ')[0])
 const pupils=ids.map((id,i)=>{
  const label=labels[i]||'Student'
  const repeats=labels.some((n,j)=>j!==i&&n.toLowerCase()===label.toLowerCase())
  return {id,name:repeats?label+' · No. '+(i+1):label}
 })
 const cards=new Map()
 let busy=false,closed=false,sheet,printTimer,idle
 const dialog=make('dialog','dialog'),body=make('div','body')
 const status=make('div','status')
 status.setAttribute('role','status')
 dialog.setAttribute('aria-label','Student QR cards')
 dialog.onkeydown=event=>event.stopPropagation()
 const button=(text,fn,cls='button')=>{
  const b=make('button',cls,text)
  b.type='button'
  b.onclick=()=>{if(!closed&&b.isConnected&&(!busy||fn===finish))fn()}
  return b
 }
 const line=(...nodes)=>make('div','actions',...nodes)
 const back=()=>button('All students',()=>list())
 const heading=make('div','heading',make('small','code',(demo?'Practice · ':'')+code),make('h2','title','Student QR cards'))
 const close=button('Close',finish,'close')
 const privacy=make('p','privacy',demo?'Practice cards open the same sample courtyard. No student data is used.':
  'Cards last 90 days. Anyone with a photo can enter as that student. Turn off screen sharing before showing a card.')
 dialog.append(make('div','top',heading,close),privacy,status,body)
 function renew(){
  clearTimeout(idle)
  idle=setTimeout(finish,180000)
 }
 function clearPrint(){
  clearTimeout(printTimer)
  if(sheet){wipe(sheet);sheet.remove();sheet=null}
  document.body.classList.remove('pqc-print')
 }
 function finish(){
  if(closed)return
  closed=true
  clearTimeout(idle)
  clearPrint()
  cards.clear()
  wipe(body)
  window.removeEventListener('hashchange',finish)
  window.removeEventListener('pagehide',finish)
  window.removeEventListener('afterprint',clearPrint)
  document.removeEventListener('visibilitychange',hide)
  if(dialog.open)dialog.close()
  dialog.remove()
  document.body.classList.remove('pqc-private')
  onClose?.()
 }
 function hide(){
  if(document.hidden&&!sheet)finish()
 }
 function page(...items){
  wipe(body)
  body.append(...items)
  dialog.scrollTop=0
  const target=body.querySelector('h3')
  if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
  else close.focus({preventScroll:true})
 }
 function available(p){
  const card=cards.get(p.id)
  return card&&(demo||card.until>Date.now())?card:null
 }
 function expiry(card){
  return demo?'Practice only':'Expires '+expiresOn.format(card.until)
 }
 function cardFor(p){
  const card=available(p)
  if(!card)throw Error()
  const copy=make('div','copy',make('small','mark','✦ SPARKADE ✦'),
   make('strong','name',p.name),make('span','class',code),
   make('span','instruction','Scan to enter your courtyard.'),
   make('small','expires',expiry(card)))
  return make('article','card',copy,codeImage(card.token,p.name))
 }
 function print(group){
  clearPrint()
  // Only the specific requested cards go into the print layout. Never print
  // a screenshot of the teacher's view or serialize a pass as text.
  try{
   if(getComputedStyle(dialog).getPropertyValue('--pqc-print-ready').trim()!=='1')throw Error()
   sheet=make('div','sheet')
   sheet.setAttribute('aria-hidden','true')
   for(const p of group)sheet.append(cardFor(p))
   document.body.append(sheet)
   document.body.classList.add('pqc-print')
   printTimer=setTimeout(clearPrint,60000)
   list('Collect the cards at the printer and give each one to its owner.')
   window.print()
  }catch{
   clearPrint()
   list('Printing was unavailable. Refresh your cards before trying again.')
  }
 }
 function list(message=''){
  status.textContent=message
  if(!pupils.length){page(make('p','hint','Add a student to this class first.'));return}
  const actions=line(button('Print class cards',classPrint,'primary'),button('Refresh',load,'link'))
  const rows=make('ul','list')
  for(const p of pupils){
   const card=available(p)
   const show=button(card?'Show QR':'Create QR',()=>card?reveal(p):update('issue',p),'button')
   show.setAttribute('aria-label',show.textContent+' for '+p.name)
   const student=make('div','student',make('strong','label',p.name),make('small','meta',card?expiry(card):'No active card'))
   const row=make('li','row',student,show)
   if(card&&!demo){
    const more=button('Manage',()=>options(p),'link')
    more.setAttribute('aria-label','Manage card for '+p.name)
    row.append(more)
   }
   rows.append(row)
  }
  page(actions,rows)
 }
 function classPrint(){
  const count=pupils.filter(p=>!available(p)).length
  status.textContent=''
  if(!count)return ready()
  const message=count===1?'Create the one missing card?':'Create '+count+' missing cards?'
  page(make('h3','headline',message),make('p','hint','Current cards will keep working. You can print the class set together.'),
   line(button('Create cards',()=>update('issue'),'primary'),back()))
 }
 function ready(){
  if(pupils.some(p=>!available(p)))return list('Some cards are missing. Refresh this class before printing.')
  const total=pupils.length+' card'+(pupils.length===1?'':'s')
  page(make('h3','headline',total+' ready to print'),
   make('p','hint','Use a private printer. Cut along the dotted lines and hand out each card face down.'),
   line(button('Print '+total,()=>print(pupils),'primary'),back()))
 }
 function reveal(p){
  if(!available(p))return list('This card has expired. Create a new one.')
  status.textContent=''
  page(make('h3','headline','Private card'),cardFor(p),
   line(button('Hide card',()=>list(),'primary'),button('Print card',()=>print([p]))))
 }
 function options(p){
  status.textContent=''
  page(make('h3','headline',p.name+' · '+code),make('p','hint','If a card is lost or shared, replace it or turn off access.'),
   line(button('Print card',()=>print([p])),button('Replace',()=>confirmChange(p,true)),button('Revoke',()=>confirmChange(p,false),'danger'),back()))
 }
 function confirmChange(p,replace){
  const action=replace?'Replace':'Revoke'
  page(make('h3','headline',action+' the card for '+p.name+'?'),
   make('p','hint',replace?'The old code will stop working. Give the new card to this student privately.':'The code will stop working. You can create a new card later.'),
   line(button('Cancel',()=>options(p)),button(action+' card',()=>update(replace?'replace':'revoke',p),'danger')))
 }
 function error(){
  cards.clear()
  status.textContent='Could not confirm the cards. Check the class before trying again.'
  page(button('Refresh cards',load,'primary'))
 }
 async function update(action,p){
  if(busy||closed)return
  busy=true
  status.textContent=action==='list'?'Checking active cards…':'Updating cards…'
  wipe(body)
  dialog.setAttribute('aria-busy','true')
  try{
   const result=await manage(action,p?.id)
   if(closed)return
   if(result?.ok!==true||(!Array.isArray(result.cards)&&action!=='revoke'))throw Error()
   if(!p)cards.clear()
   else cards.delete(p.id)
   const seen=new Set()
   for(const c of result.cards||[]){
    const until=typeof c.expires==='number'?c.expires:Date.parse(c.expires)
    if(!ids.includes(c.studentId)||seen.has(c.studentId)||typeof c.token!=='string'||
       !/^[A-Za-z0-9_-]{43}$/.test(c.token)||!Number.isFinite(until))throw Error()
    seen.add(c.studentId)
    cards.set(c.studentId,{token:c.token,until})
   }
   if(new Set([...cards.values()].map(c=>c.token)).size!==cards.size)throw Error()
   status.textContent=''
   if(action==='revoke'){
    if(cards.has(p.id))throw Error()
    list('Card revoked for '+p.name+'.')
   }else if(action==='list')list()
   else if(p)reveal(p)
   else ready()
  }catch{if(!closed)error()}
  finally{busy=false;dialog.removeAttribute('aria-busy')}
 }
 function load(){
  if(ids.some(id=>!id)||new Set(ids).size!==ids.length)return error()
  if(!demo)return update('list')
  for(const p of pupils)cards.set(p.id,{token:'practice'})
  list()
 }
 dialog.oncancel=finish
 dialog.onclose=finish
 dialog.addEventListener('pointerdown',renew)
 dialog.addEventListener('keydown',renew)
 window.addEventListener('pagehide',finish)
 window.addEventListener('hashchange',finish)
 window.addEventListener('afterprint',clearPrint)
 document.addEventListener('visibilitychange',hide)
 document.body.classList.add('pqc-private')
 document.body.append(dialog)
 dialog.showModal()
 renew()
 load()
 return finish
}
