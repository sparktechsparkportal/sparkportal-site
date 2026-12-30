// This page never opens the practice book. All school records live in the
// verified visit and the existing school service. Only short labels reach games.
import {signInTeacher} from '../school-access.js?v=220'
import {fitArtwork,stillFrame} from './density.js?v=1'
import {createActors} from '../cast.js?v=18'
import {lookFor} from '../show.js?v=181'
import {classCode,classList,activeClass,rosterScope,labels} from './roster.js'
import {manage,canSaveHouse} from './manage.js?story=4'
import {houseBook,voyage} from './voyage.js?story=5'
import {createMirror} from './mirror.js?v=3'
import {avatarBook,avatarEditor} from './wardrobe.js?v=1'
import {icon,crest,houses,letters} from './art.js'
import {wallet} from './give.js'
import {awardGroup} from './bonus.js?v=1'
import {bonusForm} from './bonus-form.js?v=1'

const $=id=>document.getElementById(id)
const access=$('access'),root=$('screen'),desk=$('desk'),toast=$('toast')
const local=file=>new URL(file,import.meta.url).href
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(id,label,style='rl-btn',disabled=false)=>`<button type="button" data-do="${id}" class="${style}" ${disabled?'disabled':''}>${label}</button>`
const emblem='<img src="assets/wordmark.webp" alt="SPARKADE">'
const today=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',weekday:'long',day:'numeric',month:'long'}).format(new Date())
const home=local('./my.html')
const studentURL=code=>home+'?class='+encodeURIComponent(code)
const isLive=r=>!closed&&r===room&&!!r&&access.contains(root)
let portal,attendanceReturn
const arcadeLink='<a href="riverlight/arcade.html" class="room-link">'+icon('play')+' Arcade</a>'
const intent=new URLSearchParams(location.search).get('open')
function endLaunch(message='The class could not be verified. Check the class in SPARK Portal and open the lesson again.'){
 dispose()
 document.documentElement.classList.remove('room-hidden')
 access.innerHTML='<div class="school-wrap"><article class="school-card"><h1>SPARK Portal</h1><p role="status">'+clean(message)+'</p><p>Stop sharing your screen before closing this tab.</p></article></div>'
}
function backToPortal(){
 endLaunch('Lesson closed. You can return to your original SPARK Portal tab.')
 window.close()
}
let staffBack,stopSignIn,owner,room,revision=0,closed=false,loading=false,busy=false,stopGame,paintTimer,alertTimer,expiry,offSince,game='',sound=true
function announce(t){
 clearTimeout(alertTimer);toast.textContent=t;toast.classList.add('shown')
 alertTimer=setTimeout(()=>{toast.textContent='';toast.classList.remove('shown')},3000)
}
let editor
function closeEditor(){
 editor?.dispose()
 editor=null
}
function dismiss(){
 closeEditor()
 if(desk.open)desk.close()
 const back=attendanceReturn
 attendanceReturn=null
 if(back&&!closed&&room&&game==='lesson')back(present())
 desk.replaceChildren()
}
function popup(title,body){
 desk.innerHTML=`<div class="au-dialog court-sheet"><header class="au-dialog-head"><h2 id="desk-title">${clean(title)}</h2>${btn('close',icon('close')+'<span>Close</span>','room-x',busy)}</header>${body}</div>`
 if(!desk.open)desk.showModal()
 desk.scrollTop=0
}
function stop(){
 stopGame?.();stopGame=null;game=''
 clearTimeout(paintTimer)
 document.body.className='immersive'
 document.body.dataset.page='classes'
}
function clear(){
 if(!document.hidden)document.documentElement.classList.remove('room-hidden')
 ++revision;stop();dismiss();room=null;busy=false;loading=false
 toast.replaceChildren();toast.classList.remove('shown');root.replaceChildren()
}
function dispose(){
 if(closed)return
 closed=true;portal?.close();portal=null;clear();clearTimeout(expiry)
 stopSignIn?.();owner=null;access.replaceChildren()
}
function lock(){
 if(portal)return endLaunch('This visit has ended. Open a new lesson from SPARK Portal.')
 dispose()
 document.documentElement.classList.remove('room-hidden')
 document.body.classList.add('immersive')
 access.innerHTML=`<div class="school-wrap"><article class="school-card"><h1>Class closed</h1><p>Open My classes to check your access again.</p><a class="au-primary" href="${local('classes.html')}">My classes</a></article></div>`
}
function activity(){
 if(!owner&&!room)return
 clearTimeout(expiry)
 expiry=setTimeout(()=>busy?activity():lock(),15*60000)
}
function status(title,copy,actions=''){
 root.innerHTML=`<section class="school-wrap"><article class="school-card">${emblem}<h1>${clean(title)}</h1><p role="status">${clean(copy)}</p>${actions}</article></section>`
}
function listButton(){
 return btn('list',icon('left')+' My classes')
}
function failure(){
 if(closed)return
 if(portal)return endLaunch()
 const onStage=game==='journey'
 clear()
 if(onStage){
  status('Ceremony closed','The guest list could not be verified. Stop sharing your screen before reopening your classes.',
   btn(owner?'list':'reload','Sharing is off · Check access','au-primary'))
  return
 }
 status('Check your register','This class could not be verified. No student information is displayed.',
  owner?btn('list','Refresh my classes','au-primary'):btn('reload','Check access','au-primary'))
}
async function data(classId){
 const d=await owner.run('portalPointsData',classId?{classId}:{})
 if(!d||d.ok===false||d.ready===false)throw Error('Unavailable')
 return d
}
async function list(){
 if(closed||busy)return
 clear();const version=revision;loading=true
 activity()
 status('My classes','Checking your school register…')
 try{
  const d=await data()
  if(closed||version!==revision)return
  const all=classList(d.classes)
  if(portal){
   const chosen=all.find(c=>c.classId===portal.classId&&c.code===portal.code)
   if(!chosen)return failure()
   return await load(chosen)
  }
  const selected=all
  const prompt=lessonEntry?'Teach a lesson':intent==='bonus'?'Give Sparkles':intent==='pets'?'Pets & eggs':'My classes'
  if(!selected.length){
   status('No active classes','Create a class to add your first students.',btn('create','Create a class','au-primary')+btn('list','Refresh')+`<a href="${local('./#trail')}" class="rl-btn">Practice</a>`);return
  }
  root.innerHTML=`<section class="school-wrap"><header><div>${emblem}</div><nav class="class-nav">${arcadeLink}${btn('exit','Sign out')}</nav></header>
   <section class="school-list"><div class="rl-eyebrow">${today()}</div><h1>${prompt}</h1>${prompt==='My classes'?'':'<p class="pick-instruction">Choose your class.</p>'}
   <div class="school-groups">${selected.map(c=>btn('load',`<span><strong>${clean(c.title||c.code)}</strong>${c.title&&c.title!==c.code?`<small>${clean(c.code)}</small>`:''}</span>${icon('right')}`,'room-group')).join('')}${btn('create',icon('plus')+' Create a class','room-group new-room')}</div>
   <footer>${btn('list',icon('refresh')+' Refresh','room-link')}<a href="${local('./#trail')}">Practice courtyard</a><a href="${home}">Student sign-in</a></footer>
   </section></section>`
  root.querySelectorAll('[data-do=load]').forEach((b,i)=>b.onclick=()=>{if(!busy&&!loading&&version===revision)load(selected[i])})
 }catch{if(version===revision)failure()}
 finally{if(version===revision)loading=false}
}
const lessonEntry=new URLSearchParams(location.search).get('lesson')==='1'
async function load(chosen,afterSave=false){
 if(busy||closed)return
 const sameClass=room?.cls.classId===chosen.classId
 const absent=sameClass?new Set(room.kids.filter((_,i)=>!room.present[i]).map(s=>s.studentId)):null
 // Giving an egg reloads the class. Retain the ceremony outfit only for
 // the same verified child during this open visit, even if seats changed.
 const outfits=new Map()
 if(sameClass)for(const [i,look] of room.looks)outfits.set(room.kids[i].studentId,look)
 clear();const version=revision;loading=true
 status(afterSave?'Checking school records':lessonEntry?'Lesson plan':chosen.code,lessonEntry&&!afterSave?'Opening the teaching schedule…':'Opening the courtyard…')
 try{
  const d=await data(chosen.classId)
  if(closed||version!==revision)return
  const rows=classList(d.classes)
  const found=rows.find(c=>c.classId===chosen.classId)
  if(!found||!afterSave&&found.code!==chosen.code)throw Error('No class')
  chosen=found
  await enter(d.cls,{chosen,run:owner.run,behaviours:d.behaviours,back:list,logout:owner.logout},version,absent,outfits,lessonEntry&&!afterSave)
  if(!afterSave&&version===revision&&room){
    loading=false
    if(lessonEntry)await play('lesson')
    else if(!portal&&room.kids.length&&owner){
     if(intent==='pets')nursery()
     if(intent==='bonus')bonus()
    }
   }
 }catch{if(version===revision)failure()}
 finally{if(version===revision)loading=false}
}
async function enter(cls,options,version,absent,outfits,planning=false){
 const kids=activeClass(cls,options.chosen),code=classCode(cls.code)
 if(portal&&(cls.classId!==portal.classId||code!==portal.code))throw Error('Class changed')
 if(portal&&!kids.length)throw Error('No active roster')
 if(!kids.length&&!owner){status(code,'This class has no active students.',listButton());return}
 const scope=await rosterScope(cls,kids)
 if(version!==revision||closed)return
 const [book,avatars]=await Promise.all([houseBook(cls,kids),owner?avatarBook(cls,kids):null])
 if(version!==revision||closed)return
 const r=room={kids,code,cls,book,avatars,scope,options,looks:new Map(),names:labels(kids),students:[],present:kids.map(s=>!absent?.has(s.studentId)),awards:new Map(),uncertain:new Set(),pending:null}
 r.students=kids.map((s,i)=>{
  if(outfits?.has(s.studentId))r.looks.set(i,outfits.get(s.studentId))
  const c=s.companion,pet=['dragon','wolf','sunbird','otter','grove'].indexOf(c?.species)
  const stage=pet<0?-1:c.state==='egg'?0:Number.isInteger(c.stage)&&c.stage>0&&c.stage<=5?c.stage:-1
  const house=letters.includes(s.house)?s.house:book.read(i)
  return {name:r.names[i],pet:Math.max(0,pet),stage,house}
 })
 r.wallet=wallet({cls,...options,valid:id=>isLive(r)&&!document.hidden&&r.present[kids.findIndex(k=>k.studentId===id)]===true})
 activity();if(!planning)draw()
}
function staff(cls,back,logout,controls){
 if(closed)return ()=>{}
 clear();staffBack=back
 access.append(root)
 const version=revision
 loading=true
 enter(cls,{back,logout,controls},version,null,null,!!portal).then(()=>{
  if(portal&&version===revision&&room){loading=false;return play('lesson')}
 }).catch(()=>{if(version===revision)failure()}).finally(()=>{if(version===revision)loading=false})
 return ()=>{clear();root.remove();staffBack=null}
}
async function signedIn(auth){
 if(closed)return
 owner=auth;access.replaceChildren(root)
 await list()
}
const appearance=(r,i)=>r.looks.get(i)??r.avatars?.get(i)??lookFor(r.kids[i])
const portrait=(i,px)=>`<canvas aria-hidden="true" class="school-actor" data-actor="${i}" style="width:${Math.max(32,+px||220)}px;aspect-ratio:1" width="360" height="360"></canvas>`
function paint(c){
 const i=+c.dataset.actor,student=room?.kids[i]
 if(!student||!Number.isInteger(i)||!c.isConnected||c.dataset.drawn)return
 c.dataset.drawn='yes'
 const model=room.students[i],seen=room,actor=createActors(c)
 const withPet=model.stage>=0,gear=student.petGear
 const small=parseInt(c.style.width)<80
 actor.update({...(appearance(room,i)),x:withPet&&!small?.325:.5,y:.93,size:withPet&&!small?.68:.86,showChild:true,showPet:withPet&&!small,
    pet:student.companion?.species,stage:model.stage,petGear:gear,scene:'wardrobe',closeUp:true,reducedMotion:true,moving:false,action:'idle'})
 let tries=0,retry
 function frame(){
  clearTimeout(retry)
  if(!isLive(seen)||!c.isConnected)return
  if(stillFrame(actor)!==Infinity&&++tries<90)retry=setTimeout(frame,160)
 }
 fitArtwork(c,frame)
}
const artWatch=new MutationObserver(mutations=>{
 if(!room)return
 for(const m of mutations)for(const n of m.addedNodes)if(n.nodeType===1){
  if(n.matches('canvas[data-actor]'))paint(n)
  n.querySelectorAll('canvas[data-actor]').forEach(paint)
 }
})
const present=()=>room.present.flatMap((ok,i)=>ok?[i]:[])
function draw(){
 if(!room||closed)return
 stop();dismiss()
 const r=room,ids=present(),n=ids.length
 document.body.dataset.page='trail'
 const canPlay=n>0&&r.kids.length<=10
 const title=String(r.cls.name||'').trim()
 if(!r.kids.length){
  status(title||r.code,'Add students or restore a name from the archive.',btn('students','Add students','au-primary')+btn('lesson','Teach lesson')+btn('edit','Edit class')+listButton());return
 }
 const hero=i=>btn('kid'+i,`<span class="court-figure">${portrait(i,226)}</span><span class="court-tag">${r.students[i].house?crest(r.students[i].house,24):''}${clean(r.names[i])}${r.awards.has(i)?icon('sparkle'):''}</span>`,'court-seat')
 root.innerHTML=`<section class="court-shell school-room">
  <header><div>${listButton()}</div><nav>${owner?btn('avatars',icon('edit')+' Edit avatars','room-link avatars-entry'):''}${n?btn('journey',icon('shield')+' House ceremony','room-link ceremony-entry'):''}${btn('attendance',icon('team')+' '+n+' here','room-link')}${btn('tools','Class tools')}</nav></header>
  <div class="court-intro"><p>${today()}${title&&title!==r.code?' · '+clean(r.code):''}</p><h1>${clean(title||r.code)}</h1><div>${r.pending?'Check the last award before giving another.':n?owner?(r.wallet.reasons.length?'Tap a portrait to edit the avatar, manage a pet or give a Sparkle.':'Tap a portrait to edit the avatar or manage a pet.'):r.wallet.reasons.length?'Choose a student to give a Sparkle.':'Choose a student to see their companion.':'Take attendance to begin.'}</div></div>
  <div class="court-cast ${n>5?'crowd':''}" style="--columns:${Math.min(5,n>5?Math.ceil(n/2):n)}" data-size="${n}">
   ${n?ids.map(hero).join(''):btn('attendance','Take attendance','au-primary')}</div>
  <footer class="room-actions">
    ${canPlay?btn('vault',icon('play')+' Word Detective','au-primary')+btn('activities','Arcade'):''}
    ${owner&&n?btn('bonus',icon('sparkle')+' Give Sparkles'):''}
    ${owner?btn('pets',icon('egg')+' Pets & eggs'):''}
    ${btn('lesson',icon('book')+' Lessons')}
   </footer>
 </section>`
}
function setup(){
 const r=room
 if(!owner||!isLive(r)||!r.kids.length)return
 const n=present().length
 popup('Class ready',`<p class="room-hint">${n} here · ${r.kids.length} active. Check who’s here before sharing the screen.</p>
  <div class="court-links">
   ${btn('lesson',icon('book')+' Teach lesson','au-row')}
   ${btn('attendance','Check attendance','au-row')}
   ${btn('avatars',icon('edit')+' Edit avatars','au-row')}
   ${btn('pets',icon('egg')+' Pets & eggs','au-row')}
   ${n?btn('project',icon('play')+' Project House ceremony','au-row project-entry'):''}
   ${btn('close','Open courtyard','au-row')}
  </div>`)
}
function tools(){
 const r=room,here=present().length
 const tile=(id,symbol,name)=>btn(id,icon(symbol)+name,'class-tile')
 const section=(label,items)=>`<section><h3>${label}</h3><div class="class-tiles">${items}</div></section>`
 const roster=owner?tile('avatars','edit','Edit avatars')+tile('pets','egg','Pets & eggs')+
  tile('students','team','Edit students')+tile('attendance','check','Attendance')+
  tile('edit','settings','Edit class')+tile('create','plus','Create a class'):
  tile('attendance','check','Attendance')+`<a href="${local('classes.html?manage=1')}" class="class-tile">${icon('lock')}Owner sign-in</a>`
 const games=(here?tile('project','shield','House ceremony')+tile('custom','book','Edit questions'):'')+
  (here&&r.kids.length<=10?tile('activities','play','Skyway Rally & more'):'')+tile('sound',sound?'sound':'mute',sound?'Sound on':'Sound off')
 const accessLinks=tile('copy','home','Copy sign-in link')+
  `<a class="class-tile" href="${studentURL(r.code)}" target="_blank" rel="noopener">${icon('right')}Student sign-in</a>`+
  (owner?tile('access','lock','Private PINs'):'')+tile('refresh','refresh','Refresh records')
 popup('Class tools',`<div class="class-tools">
  ${section('Class & students',roster)}
  ${section('Activities',games)}
  ${section('Access',accessLinks)}
  <p role="status"></p>
  ${btn('exit','Sign out','au-mini')}
 </div>`)
}
function nursery(){
 const r=room
 if(!owner||!isLive(r))return
 const {companion}=PointsCore.SPARKADE
 const rows=r.kids.map((s,i)=>{
  const pet=s.companion,kind=companion(pet?.species),egg=kind&&pet.state==='egg'&&pet.stage===0
  const ready=!pet&&Number.isFinite(s.balance)&&s.balance>=PointsCore.SPARKADE.EGG_MARK
  const rank=!r.present[i]?4:egg?0:ready?1:!pet?2:3
  const verb=['Hatch egg','Give egg',Number.isFinite(s.balance)?'Choose pet':'Check record','View pet','Away'][rank]
  const detail=kind?kind.name+(egg?' egg':''):pet?'Check record':rank===1?'Choose a companion':!pet&&Number.isFinite(s.balance)?s.balance+' / '+PointsCore.SPARKADE.EGG_MARK+' Sparkles':'No companion yet'
  return {rank,row:btn('pet'+i,portrait(i,56)+`<span>${clean(r.names[i])}<small>${clean(detail)}</small></span><b>${verb}</b>`,'nest-row'+(rank<2?' nest-ready':''),rank===4)}
 }).sort((a,b)=>a.rank-b.rank)
 popup('Pets & eggs',`<p class="room-hint">Eggs are free at 10 Sparkles. Choose together, then hatch when you’re ready.</p>
  <div class="nest">${rows.map(item=>item.row).join('')}</div>
   ${present().length?btn('bonus',icon('sparkle')+' Give Sparkles','au-primary'):''}
  ${btn('refresh','Refresh school records','au-mini')}`)
}
function bonus(){
 const r=room
 if(!owner||portal||!isLive(r)||loading||busy||game||!present().length)return
 if(r.pending)return popup('Check the last award',btn('retry','Check same change','au-primary'))
 if(r.uncertain.size)return popup('Check school records',btn('refresh','Refresh school records','au-primary'))
 const ids=present(),reasons=r.wallet.reasons
 if(!reasons.length)return popup('Give Sparkles','<p>This class needs an active one-Sparkle reason.</p>'+btn('refresh','Refresh school records','au-primary'))
 bonusForm({popup,title:r.code,names:ids.map(i=>r.names[i]),reasons,send:async (indexes,amount,reason)=>{
  if(busy||!isLive(r)||!owner||!desk.open||!indexes.length||!reasons.includes(reason))return
  const targets=indexes.map(j=>ids[j])
  const valid=()=>isLive(r)&&!!owner&&!document.hidden&&!document.documentElement.classList.contains('room-hidden')&&
    targets.every(i=>r.present[i]===true)
  if(!valid())return
  const recipients=targets.map(i=>{
   const {studentId,name,points,balance}=r.kids[i]
   return {studentId,name,balance,points:points+(r.awards.has(i)?1:0)}
  })
  busy=true
  popup('Giving Sparkles','<p role="status">Checking the register and saving this award…</p>')
  const result=await awardGroup({run:owner.run,cls:r.cls,recipients,reason,amount,valid})
  if(!isLive(r))return
  busy=false
  if(result.status!=='saved'){
   if(result.status==='uncertain')targets.forEach(i=>r.uncertain.add(i))
   return popup('Check school records','<p role="alert">'+(result.status==='uncertain'?
    'The school did not confirm every change. Check the balances before giving more.':
    'Nothing was sent. Check the class, reason and balances before trying again.')+'</p>'+btn('refresh','Refresh school records','au-primary'))
  }
  // Read back by stable identity after the whole group is committed. Never replay a write.
  await load(r.options.chosen,true)
  if(!isLive(room)||room.cls.classId!==r.cls.classId||document.hidden)return
  const confirmed=recipients.every(t=>room.kids.some(k=>k.studentId===t.studentId&&k.name===t.name&&
   k.balance===t.balance+amount&&k.points===t.points+amount))
  if(!confirmed){
   room.kids.forEach((_,i)=>room.uncertain.add(i))
   return popup('Review the award','<p>The school accepted this award. Check the latest balances before giving more.</p>'+btn('refresh','Refresh school records','au-primary'))
  }
  popup('Sparkles saved','<p role="status">+'+amount+' for '+targets.map(i=>clean(r.names[i])).join(', ')+'.</p>'+
    btn('pets',icon('egg')+' Pets & eggs','au-primary')+btn('close','Back to courtyard','au-mini'))
 }})
}
function attendance(){
 popup('Who’s here?',`<div class="attend">${room.names.map((name,i)=>`<label><input type="checkbox" data-person="${i}" ${room.present[i]?'checked':''}>${clean(name)} <small>Seat ${i+1}</small></label>`).join('')}</div>
 <p class="room-hint">Attendance applies to this visit. Absent children keep their clue numbers.</p>${btn('apply','Done','au-primary')}`)
}
function gallery(){
 const r=room
 if(!owner||!isLive(r)||!r.avatars)return
 popup('Edit avatars',`<div class="avatar-list">${r.kids.map((_,i)=>
  btn('avatar'+i,portrait(i,72)+`<span>${clean(r.names[i])}<small>Seat ${i+1}${r.present[i]?'':' · Away'}</small></span>${icon('edit')}`,'avatar-card')
 ).join('')}</div>`)
}
function customize(i){
 const r=room,student=r.kids[i],version=revision
 if(!owner||!isLive(r)||!r.avatars||!student||!desk.open||game)return
 const fromGallery=!!desk.querySelector('.avatar-list')
 if(!fromGallery&&!r.present[i])return
 function back(){
  closeEditor()
  if(fromGallery)gallery()
  else profile(i)
  desk.querySelector('[data-do="avatar'+i+'"]')?.focus()
 }
 function current(){
  return owner&&isLive(r)&&revision===version&&r.kids[i]===student&&desk.open&&editor===session&&
   !document.hidden&&!document.documentElement.classList.contains('room-hidden')
 }
 async function save(look){
  if(!current())return
  let valid=false
  try{valid=await verifyRoom(r)}catch{}
  if(!current())return
  if(!valid)return failure()
  const result=r.avatars.save(i,look)
  if(result==='changed'){
   closeEditor()
   return popup('Avatar changed',`<p>Another tab updated this look. Refresh before editing again.</p>${btn('refresh','Refresh class','au-primary')}`)
  }
  if(result==='saved')r.looks.delete(i)
  else r.looks.set(i,look??lookFor(student))
  draw()
  const target=r.present[i]?'kid'+i:'avatars'
  root.querySelector('[data-do="'+target+'"]')?.focus({preventScroll:true})
  announce(result==='saved'?(look?'Avatar saved in this browser.':'School look restored in this browser.'):'Browser storage unavailable. Applied for this visit only.')
 }
 const session=editor=avatarEditor(desk,{i,initial:appearance(r,i),school:lookFor(student),
  popup,title:'Edit avatar · '+r.names[i]+' · Seat '+(i+1),back,save,button:btn,icon})
}
function profile(i){
 const r=room,s=r.kids[i],p=r.students[i],won=r.awards.has(i)
 if(!s||!r.present[i])return
 const kind=PointsCore.SPARKADE.companion(s.companion?.species)
 const desc=p.stage<0?'No companion yet':kind?.name+(p.stage===0?' · Egg':' · Stage '+p.stage)
 const schoolHouse=letters.includes(s.house)?s.house:null
 let badge=''
 if(owner&&p.house){
  const linked=schoolHouse===p.house
  const where=linked?'School account':r.book.read(i)===p.house?'This browser only':'This visit only'
  badge=`<p class="room-hint">House ${houses[p.house].name} · ${where}</p>`
  if(!linked&&schoolHouse)badge+=`<p class="room-hint">Account House · ${houses[schoolHouse].name}</p>`
  if(!linked&&canSaveHouse(r.cls)&&(s.house==null||schoolHouse)){
   badge+=btn('house'+i,'Review House for home','au-mini')
  }
 }
 const allow=r.wallet.reasons.length&&(!owner||Number.isFinite(s.points))
 const award=r.pending?(i===r.pending.i?btn('retry','Check same change','au-primary'):'<p>Check the previous award first.</p>'):
  r.uncertain.has(i)?btn('refresh','Check school records','au-primary'):
  won?'<p>One Sparkle awarded.</p>'+(r.awards.get(i)?btn('undo'+i,'Undo this award','au-mini'):''):
  allow?`<select aria-label="Award reason" required><option value="">Choose a reason</option>${r.wallet.reasons.map((v,j)=>`<option value="${j}">${clean(v.label)}</option>`).join('')}</select>
  ${btn('give'+i,'Award 1 Sparkle','au-primary',true)}<small>Saves to the school record.</small>`:'<p>No award controls for this visit.</p>'
 const petName=p.stage<0?'Give egg':p.stage===0?'Hatch egg':'View pet'
 const actions=owner?`<div class="student-actions">
  ${btn('avatar'+i,icon('edit')+' Edit avatar','avatar-entry')}
  ${btn('pet'+i,icon(p.stage>0?'pet':'egg')+' '+petName,'pet-entry')}
 </div>`:''
 popup(r.names[i]+' · Seat '+(i+1),`<div class="court-profile">${portrait(i,154)}${actions}${badge}<h3>${clean(desc)}</h3>${award}<p role="status"></p></div>`)
 const select=desk.querySelector('select')
 if(select)select.onchange=()=>{desk.querySelector('[data-do^=give]').disabled=select.value===''}
}
async function issue(i,task,reversing=false){
 const r=room
 if(busy||!isLive(r)||!r.present[i]||document.hidden||!task)return
 busy=true
 popup(r.names[i],'<p role="status">Checking with school…</p>')
 let result
 try{result=await task()}catch{result={ok:false}}
 if(!isLive(r))return
 busy=false;r.pending=null
 if(result.ok){
  // The wallet has verified the exact one-point change and the owner.
  // Eligibility is always rechecked at the service before committing an egg.
  if(owner&&Number.isFinite(r.kids[i].balance))r.kids[i].balance+=reversing?-1:1
  if(reversing)r.awards.delete(i)
  else r.awards.set(i,result.undo)
  draw();announce(reversing?'Sparkle returned':r.names[i]+' · +1 Sparkle')
  return
 }
 if(result.retry)r.pending={i,reversing,task:result.retry}
 else r.uncertain.add(i)
 profile(i)
 const status=desk.querySelector('[role=status]')
 if(status)status.textContent=result.message||'Refresh before making another change.'
}
function edit(mode,student,house){
 if(!owner||busy||loading||closed)return
 const version=revision,r=room
 if(r?.pending)return popup('Check the last award',btn('retry','Check same change','au-primary'))
 const current=()=>!closed&&version===revision&&!!owner&&access.contains(root)
 const seat=student?r?.kids.indexOf(student):-1
 const valid=()=>current()&&!document.hidden&&!document.documentElement.classList.contains('room-hidden')&&
  (!['pet','house'].includes(mode)||isLive(r)&&r.present[seat]&&r.kids[seat]===student&&
   (mode!=='house'||r.students[seat].house===house&&canSaveHouse(r.cls)))
 manage({mode,house,cls:mode==='create'?null:r?.cls,student,run:owner.run,popup,dismiss,valid,
  lock:value=>{if(current()){busy=value;const x=desk.querySelector('.room-x');if(x)x.disabled=value}},
  onSaved:async (id,expectedPet)=>{
   if(!current())return
   if(!id)return list()
   await load({classId:id},true)
   if(!isLive(room)||room.cls.classId!==id||document.hidden)return
   if(mode==='create'&&!room.kids.length)edit('students')
   if(mode==='students'&&room.kids.length)setup()
   if(mode==='house'){
    const i=room.kids.findIndex(k=>k.studentId===student.studentId)
    const fresh=room.kids[i]
    if(!fresh||!room.present[i]||fresh.name!==student.name||fresh.house!==house){
     return popup('Check the House record',btn('refresh','Refresh school records','au-primary'))
    }
    popup('House saved to account',`<div class="court-profile">${crest(house,72)}
     <h3>${clean(room.names[i])} · ${houses[house].name}</h3>
     <p>Open My Riverlight at home or tap Refresh to see the badge.</p></div>`)
   }
   if(mode==='pet'){
    // Resolve the refreshed identity again. A new class order can move a seat.
    const i=room.kids.findIndex(k=>k.studentId===student.studentId)
    const pet=room.kids[i]?.companion
    if(i<0||!room.present[i]||!pet||room.kids[i].name!==student.name||
       !expectedPet||pet.species!==expectedPet.species||pet.state!==expectedPet.state||pet.stage!==expectedPet.stage||
       room.kids[i].balance!==student.balance){
     return popup('Check the pet record',btn('refresh','Refresh school records','au-primary'))
    }
    const egg=pet.state==='egg'&&pet.stage===0,kind=PointsCore.SPARKADE.companion(pet.species)
    if(!kind||(!egg&&(pet.state!=='pet'||!Number.isInteger(pet.stage)||pet.stage<1||pet.stage>5))){
     return popup('Check the pet record',btn('refresh','Refresh school records','au-primary'))
    }
    popup(egg?'Egg ready':'Pet hatched',`<div class="court-profile">${portrait(i,160)}
     <h3>${clean(room.names[i])} · ${clean(kind.name)}${egg?' egg':''}</h3>
     ${egg?btn('pet'+i,'Review hatching','au-primary'):''}
     ${btn('pets','Back to pets & eggs','au-mini')}</div>`)
   }
  }})
}
// Project only seat numbers. A private class can only reappear after the
// teacher closes the projected view and the existing register check passes.
async function playArcade(mode){
 const r=room
 if(!isLive(r)||portal||game||busy||loading||!present().length||r.kids.length>10)return
 dismiss();loading=true;stop();game='arcade'
 clearTimeout(alertTimer);toast.replaceChildren();toast.classList.remove('shown')
 const cover=roll=>{
  if(!isLive(r))return
  stop();game=roll?'roll':'back'
  status('Game closed','Stop projecting before showing student names.',btn('returnroom','Sharing is off · '+(roll?'Attendance':'Courtyard'),'au-primary'))
 }
 status('Arcade','Opening the game…')
 try{
  const {openEvent}=await import('./events.js?rooms=6')
  if(!isLive(r))return
  if(document.hidden)return cover(false)
  stopGame=openEvent(root,{mode,code:r.code,scope:r.scope,sound,present:present(),
   players:r.students.map((_,i)=>({name:'Seat '+(i+1),pet:i%5,stage:-1})),
   portrait:(i,px)=>crest(letters[i%5],px),onLeave:()=>cover(false),onAttendance:()=>cover(true)})
 }catch{if(isLive(r))cover(false)}
 finally{if(isLive(r))loading=false}
}
async function returnRoom(){
 const r=room,roll=game==='roll'
 if(!isLive(r)||portal||(!roll&&game!=='back')||loading||busy)return
 loading=true
 try{
  if(owner&&!await verifyRoom(r))return isLive(r)&&failure()
  if(!isLive(r)||document.hidden)return
  draw();if(roll)attendance()
 }catch{if(isLive(r))failure()}
 finally{if(isLive(r))loading=false}
}
async function play(mode){
 const r=room
 if(!r||loading||busy||game)return
 dismiss();loading=true
 clearTimeout(alertTimer);toast.replaceChildren();toast.classList.remove('shown')
 status('Lesson plan','Checking this class…')
 try{
  const [mod,ok]=await Promise.all([import('./lesson.js?v=2'),owner?verifyRoom(r).catch(()=>false):true])
  if(!isLive(r))return
  if(!ok||document.hidden)return failure()
  let linked
  if(portal){
   const {date,schedule,view}=portal
   const bytes=await portal.finish()
   let lessonData
   if(bytes){
    const {verifyLessonBytes}=await import('./portal-launch.js')
    lessonData=await verifyLessonBytes(bytes).catch(()=>undefined)
   }
   if(!isLive(r))return
   if(document.hidden||owner&&!await verifyRoom(r))return isLive(r)&&failure()
   linked={portal:{date,schedule,view},lessonData,onLeave:backToPortal,
    onMismatch:()=>endLaunch('The schedule and date did not match an open lesson. Check both in SPARK Portal.'),
    onAttendance:async back=>{
     if(!isLive(r)||attendanceReturn||loading)return
     loading=true
     try{
      if(owner&&!await verifyRoom(r))return isLive(r)&&failure()
      if(!isLive(r)||document.hidden)return
      attendanceReturn=back
      attendance()
     }catch{if(isLive(r))failure()}
     finally{if(isLive(r))loading=false}
    }}
  }
  if(!isLive(r))return
  stop();game='lesson'
  const cleanup=mod.openLessons(root,{mode,session:owner||r.options,code:r.code,players:r.students,present:present(),onLeave:draw,
   onAttendance:()=>{draw();attendance()},sound,scope:r.scope,...linked})
  if(isLive(r))stopGame=cleanup
  else cleanup?.()
 }catch{
  if(isLive(r)&&portal)return failure()
  if(isLive(r)){draw();announce('The activity could not open. Please try again.')}
 }finally{if(isLive(r))loading=false}
}
// Never switch portraits, seats or award targets underneath a live activity.
async function verifyRoom(r){
 const d=await data(r.options.chosen.classId)
 if(!isLive(r))return false
 const kids=activeClass(d.cls,r.options.chosen)
 const fields=(s,awarded=false)=>JSON.stringify([s.studentId,s.name,s.balance,awarded?s.points+1:s.points,s.companion?.species,
  s.companion?.stage,s.companion?.state,s.house,lookFor(s)])
 return classList(d.classes).some(c=>c.classId===r.cls.classId&&c.code===r.code)&&
  (d.cls.name||'')===(r.cls.name||'')&&kids.length===r.kids.length&&
  kids.every((s,i)=>fields(s)===fields(r.kids[i],r.awards.has(i)))
}
async function ceremony(r,projecting){
 clearTimeout(alertTimer);toast.replaceChildren();toast.classList.remove('shown')
 dismiss();stop();game='journey'
 if(owner){
  loading=true
  status('The House Ceremony','Checking the guest list…')
  try{
   const verified=await verifyRoom(r)
   if(!isLive(r))return
   if(!verified||document.hidden)return failure()
  }catch{if(isLive(r))failure();return}
  finally{if(isLive(r))loading=false}
 }
 document.body.dataset.page='voyage'
 const mirror=createMirror(root,{
  initial:i=>appearance(r,i),
  accept:(i,look)=>{if(isLive(r)&&r.present[i])r.looks.set(i,look)},
  pet:i=>r.students[i].stage<0?null:{species:r.kids[i].companion.species,stage:r.students[i].stage,gear:r.kids[i].petGear}
 })
 stopGame=voyage(root,{projecting,people:r.students,ids:present(),mirror,sound,leave:draw,
  setSound:v=>{sound=v},save:(i,k)=>{if(!isLive(r)||!r.present[i])return false;r.students[i].house=k;return r.book.write(i,k)}})
}
async function action(e){
 if(editor){
  if(!closed&&!busy&&!loading&&!document.hidden&&desk.contains(e.target)&&!document.documentElement.classList.contains('room-hidden'))return editor.handle(e.target)
  return
 }
 const b=e.target.closest('[data-do]')
 if(!b||b.disabled||busy||loading||closed||document.hidden||access.style.visibility==='hidden'||document.documentElement.classList.contains('room-hidden'))return
 const id=b.dataset.do,cmd=id.replace(/\d+$/,''),i=+id.slice(cmd.length)
 if(portal&&(!attendanceReturn||!desk.contains(b)||!['close','apply'].includes(id)))return
 if(id==='list')return room?room.options.back():owner?list():staffBack?.()
 if(id==='exit'){const logout=room?.options.logout||owner?.logout;clear();logout?.();return}
 if(id==='reload')return location.reload()
 if(id==='close')return dismiss()
 if(id==='create')return edit('create')
 if(!room)return
 const r=room
 if(id==='avatars'&&owner)return gallery()
 if(cmd==='avatar'&&owner&&desk.contains(b))return customize(i)
 if(id==='pets'&&owner)return nursery()
 if(id==='students'&&owner&&r.cls.students.length)return popup('Private roster',`<p class="room-hint">Stop projecting before opening student names and archived records.</p>${btn('roster','Screen sharing is off','au-primary')}`)
 if(id==='roster'&&owner&&desk.open)return edit('students')
 if(id==='edit'||id==='students'||id==='access')return edit(id)
 if(cmd==='house'&&owner&&desk.open&&canSaveHouse(r.cls)&&r.present[i]&&r.students[i]?.house){
  return edit('house',r.kids[i],r.students[i].house)
 }
 if(cmd==='pet'&&r.kids[i]&&r.present[i])return edit('pet',r.kids[i])
 if(id==='custom'&&present().length)return popup('Private ceremony editor',
  `<p class="room-hint">Stop sharing before opening student names or typing questions. For class, use numbered travelers. Private questions stay off the projector.</p>
   ${btn('project','Project with numbers','au-primary')}${btn('private','Sharing is off · Edit questions','au-mini')}`)
 if((id==='journey'||id==='project'||id==='private'&&desk.open)&&present().length)return ceremony(r,id!=='private')
 if(cmd==='kid')return profile(i)
 if(id==='tools')return tools()
 if(id==='attendance')return attendance()
 if(id==='apply'){
  const boxes=[...desk.querySelectorAll('input[data-person]')]
  if(boxes.length!==r.present.length)return
  if(r.pending&&!boxes[r.pending.i].checked){popup('Check the last award',btn('retry','Check same change','au-primary'));return}
  r.present=boxes.map(box=>box.checked)
  if(portal)return dismiss()
  return draw()
 }
 if(id==='refresh')return owner?load(r.options.chosen,true):location.reload()
 if(id==='sound'){sound=!sound;tools();desk.querySelector('[data-do=sound]')?.focus();return}
 if(id==='copy'){
  const status=desk.querySelector('[role=status]')
  try{await navigator.clipboard.writeText(studentURL(r.code));status.textContent='Class sign-in link copied.'}
  catch{status.textContent='Student link · '+studentURL(r.code)}return
 }
 if(cmd==='give'){
  const choice=desk.querySelector('select')
  if(!choice?.value||r.awards.has(i)||r.pending||r.uncertain.has(i))return
  const reason=r.wallet.reasons[+choice.value]
  if(reason)return issue(i,()=>r.wallet.give(r.kids[i].studentId,reason.key))
 }
 if(cmd==='undo'&&!r.pending)return issue(i,r.awards.get(i),true)
 if(cmd==='retry'&&r.pending)return issue(r.pending.i,r.pending.task,r.pending.reversing)
 if(id==='bonus'&&owner)return bonus()
  if(id==='returnroom')return returnRoom()
  if(['vault','activities'].includes(id))return playArcade(id)
  if(id==='lesson')return play(id)
}
let visibilityId=0
async function visibility(){
 const check=++visibilityId
 if(closed||(!room&&!owner))return
 if(document.hidden){
  offSince=Date.now();if(!busy)dismiss();document.documentElement.classList.add('room-hidden')
  return
 }
 if(offSince==null)return
 if(Date.now()-offSince>=300000)return lock()
 offSince=null
 const r=room
 try{
 if(owner&&!r&&!busy&&(!portal||!loading)){await list()}
 else if(portal&&r&&!owner)return lock()
 else if(r&&owner){
  try{
   const verified=await verifyRoom(r)
   if(check===visibilityId&&isLive(r)&&!verified)failure()
  }catch{if(check===visibilityId&&isLive(r))failure()}
 }
 }finally{if(check===visibilityId&&!document.hidden)document.documentElement.classList.remove('room-hidden')}
}
async function start(){
 if(window.self!==window.top){access.textContent='Open My classes in a new tab.';return}
 if(new URLSearchParams(location.search).has('portal')){
  try{
   const {receivePortalLaunch}=await import('./portal-launch.js')
   portal=await receivePortalLaunch()
   if(!portal||!lessonEntry)throw Error()
  }catch{return endLaunch('This link has expired. Launch the lesson again from SPARK Portal.')}
 }
 document.addEventListener('visibilitychange',visibility)
 for(const k of ['pointerdown','keydown'])document.addEventListener(k,activity,true)
 document.addEventListener('click',action)
 desk.oncancel=e=>{if(busy)e.preventDefault();else if(editor||attendanceReturn){e.preventDefault();dismiss()}}
 window.addEventListener('pagehide',dispose,{once:true})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 artWatch.observe(document.body,{childList:true,subtree:true})
 const ownerOnly=new URLSearchParams(location.search).has('manage')||(!portal&&['bonus','pets'].includes(intent))
 stopSignIn=signInTeacher(access,signedIn,'',staff,false,ownerOnly)
 // The shared sign-in uses hash links meant for the original single-page app.
 const gate=access.querySelector('.schoolGate')
 if(gate){
  const routes={'#student':'my.html','#practice':'arcade.html?play=practice','#classes':'classes.html','#teacher':'classes.html'}
  const heading=gate.querySelector('h1'),note=gate.querySelector('[data-note]')
  // The same gate may fall back to manual sign-in after a session expires.
  // Keep the teacher's destination visible without changing verification.
  const decorate=()=>{
   for(const link of gate.querySelectorAll('a')){
    const href=link.getAttribute('href')
    if(Object.hasOwn(routes,href))link.href=local(routes[href])
   }
   if(portal||!heading||!note)return
   const bonus=intent==='bonus'
   const manual=gate.classList.contains('teacherGate')&&gate.querySelector('[data-google]')
   const denied=bonus&&heading.textContent==='Pets & eggs'&&note.textContent.startsWith('Only the class owner')
   if(!manual&&!denied)return
   const title=bonus?'Give Sparkles':intent==='pets'?'Pets & eggs':lessonEntry?'Lessons':'My classes'
   const message=denied?'Only the class owner can give group Sparkles.':
    bonus?'Sign in as the class owner, then choose a class and the students to reward.':
    intent==='pets'?'Sign in as the class owner to choose or hatch an egg.':
    lessonEntry?'Sign in with your school account to choose a class and teach a lesson.':
    ownerOnly?'Sign in as the owner to manage classes and pets.':'Open your SPARK classes with your school account.'
   if(heading.textContent!==title)heading.textContent=title
   if(note.textContent!==message)note.textContent=message
   const back=gate.querySelector('.back')
   if(back&&manual){back.href=local('arcade.html');if(back.textContent!=='Back to Arcade')back.textContent='Back to Arcade'}
  }
  decorate()
  const watcher=new MutationObserver(decorate)
  watcher.observe(gate,{childList:true,subtree:true})
  window.addEventListener('pagehide',()=>watcher.disconnect(),{once:true})
 }
}
start()
