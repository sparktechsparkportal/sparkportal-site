// Mounted only by an authenticated teacher or the isolated practice session.
const style = `
.sc-show.cr-teacher .sc-details{display:none}
.sc-show.cr-teacher .sc-lineup.sc-single{bottom:calc(var(--cr-height,82px) + max(3.4dvh,18px) + env(safe-area-inset-bottom))}
.cr-bar{position:absolute;z-index:4;bottom:max(1.8dvh,9px,env(safe-area-inset-bottom));max-width:96%;width:max-content;left:50%;transform:translateX(-50%);color:#ffefc8;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;padding:9px 12px;max-height:38dvh;overflow:auto;background:linear-gradient(175deg,#233c68,#101733 85%);border:1px solid #ffdf93;border-radius:25px;box-shadow:0 0 0 2px #442b1d,0 8px 28px #19123280,inset 0 0 0 3px #ffffff10}
.cr-bar[hidden]{display:none}
.cr-bar .sc-btn{font-size:clamp(15px,1.32vw,21px);min-height:44px;max-width:100%;white-space:normal;line-height:1.2}
.cr-bar .cr-xp{background:linear-gradient(#285c80,#16355e);color:#fff;border-color:#86e8ff}
.cr-bar .cr-action{padding-inline:.55em;max-width:min(33vw,410px);text-align:center;font-size:clamp(14px,1.24vw,20px);line-height:1.24;overflow-wrap:anywhere}
.cr-bar .cr-action strong,.cr-bar .cr-action small{display:block}
.cr-bar .cr-action small{font-size:.84em;color:#d6e6ff}
.cr-bar .cr-saved{font:700 clamp(17px,1.6vw,24px)/1.22 var(--heading);color:#fff1b7}
.cr-bar .cr-saved::before{content:"✦";color:#ffe383;display:inline-block;margin-right:.4em;text-shadow:0 0 15px #ffc05d}
.cr-bar.cr-many{width:min(96%,630px);border-radius:18px}
.cr-bar.cr-many .sc-btn{flex:1 1 155px}
.cr-bar.cr-many .cr-action{flex-basis:100%;max-width:100%}
.sc-show.cr-teacher .sc-tools{flex-wrap:wrap;justify-content:flex-end;flex-shrink:1}
.sc-show.cr-teacher .sc-bar{flex-wrap:wrap}
.sc-show.cr-teacher .sc-logo{width:clamp(94px,12vw,184px)}
.sc-show.cr-teacher .sc-return{color:#ffe3a2}
.cr-teacher .sc-prompt{white-space:normal}
.sc-show.cr-teacher .sc-btn.cr-pets{padding-inline:1em;min-height:44px;background:linear-gradient(#ffeeff,#d9c3ff);border-color:#ffe8ab;color:#352259;box-shadow:var(--shadow),inset 0 0 0 1px #ae8cd4;flex-direction:column;gap:2px}
.cr-pets small{font-size:.8em;font-weight:600}
.sc-show.cr-teacher .cr-menu{position:absolute;z-index:5;top:max(2dvh,8px);right:2vw;display:grid;gap:9px;padding:15px;border-radius:22px;border:var(--edge);box-shadow:var(--shadow);background:#101c39;color:#fff1c8;max-height:90dvh;overflow:auto;max-width:min(96vw,355px)}
.sc-show.cr-teacher .cr-menu p{margin:0;padding:.5em;line-height:1.4;font-size:16px}
.sc-show.cr-teacher .cr-menu[hidden]{display:none}
@media(max-width:950px){.cr-teacher .sc-logo{display:none}.sc-show.cr-teacher .sc-tools{gap:5px}.sc-show.cr-teacher .sc-tools .sc-btn{padding-inline:.6em}.cr-teacher .sc-time span,.cr-teacher .sc-full span{display:none}}
@media(max-width:680px){.cr-bar{padding:8px;gap:6px;border-radius:19px}.cr-bar .cr-action{flex-basis:100%;max-width:100%}.cr-bar .sc-btn{padding:9px 12px;flex:1 auto}.sc-show.cr-teacher .sc-tools{justify-content:space-between;width:100%}.sc-show.cr-teacher .sc-bar{justify-content:center}.sc-show.cr-teacher .sc-badge{max-width:90vw}.sc-show.cr-teacher .sc-lineup.sc-single{top:max(25%,164px)}}
@media(max-height:540px){.cr-bar{gap:5px;padding:5px;max-height:34dvh}.cr-bar .sc-btn{min-height:34px;font-size:14px}.cr-bar .cr-action{font-size:13px;flex-basis:auto}.sc-show.cr-teacher .sc-bar{flex-wrap:nowrap}.sc-show.cr-teacher .sc-tools{width:auto;flex-wrap:nowrap}.sc-show.cr-teacher .sc-lineup.sc-single{top:30%}.sc-show.cr-teacher .sc-badge{max-width:25vw}}
@media(prefers-reduced-motion:no-preference){.cr-saved::before{animation:cr-glint .68s ease-out}@keyframes cr-glint{0%{transform:rotate(-80deg) scale(.4)}60%{transform:rotate(25deg) scale(1.6)}}}
`
function el(tag,cls,txt=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n
}
export function teacherCourt(screen,cls,showCastle,options,actions){
 let closeCards,pupil=null,stop,live=true,busy=false,pending=null,last=null,wait
 const bar=el('div','cr-bar'),menu=el('div','cr-menu')
 menu.hidden=bar.hidden=true
 bar.setAttribute('role','group');bar.setAttribute('aria-label','Class rewards')
 menu.setAttribute('role','group');menu.setAttribute('aria-label','Teacher menu')
 const locked=()=>busy||!!pending||!menu.hidden||!!closeCards||!!document.querySelector('.pqc-dialog')
 const click=(label,run,extra='')=>{
  const b=el('button','sc-btn '+extra,label);b.type='button'
  b.onclick=()=>{if(live&&!busy&&b.isConnected)run()}
  return b
 }
 const gold=(label,run)=>click(label,run,'sc-gold')
 const note=(title,detail='')=>{
  const n=el('div','cr-action')
  n.setAttribute('role','status');n.append(el('strong','',title))
  if(detail)n.append(el('small','',detail))
  return n
 }
 const select=s=>{pupil=s;if(stop)render()}
 stop=showCastle(screen,cls,options.leave,{decorateCastle:options.decorateCastle,add:options.add,onSelect:select,locked})
 const w=screen.querySelector('.sc-show'),q=s=>w.querySelector(s)
 w.classList.add('cr-teacher')
 w.append(el('style','',style),bar,menu)
 const back=q('.sc-return')
 back.textContent=actions.demo?'Class tools':'My classes'
 back.onclick=()=>{if(!locked())actions.demo?options.leave():actions.classes()}
 const more=click('Menu',()=>{if(!locked())openMenu()})
 q('.sc-tools').append(more)
 const canOpenPets=!!(actions.pets||actions.verifyEgg)
 const directory=canOpenPets?click('Pets & eggs',()=>openPets(),'cr-pets'):null
 if(directory)q('.sc-nav').append(directory)
 function openPets(id){
  if(!live||locked())return
  if(actions.pets)actions.pets(id,studentId=>{if(live)stop.focusStudent(studentId)})
  else actions.verifyEgg?.(id)
 }
 function petButton(s){
  const label=!s.companion?'Give egg':s.companion.state==='egg'||s.companion.stage===0?'Hatch egg':'View pet'
  const button=click(label,()=>openPets(s.studentId),'cr-pets')
  const needed=globalThis.PointsCore.SPARKADE.EGG_MARK-s.balance
  if(!s.companion&&needed>0)button.append(el('small','',needed+' more ✦ needed'))
  return button
 }
 function closeMenu(){menu.hidden=true;more.focus()}
 function openMenu(){
  menu.hidden=false
  menu.replaceChildren(click('Back to courtyard',closeMenu))
  if(actions.pupilCards)menu.append(gold('Student QR cards',()=>{
   closeMenu()
   closeCards=actions.pupilCards(()=>{closeCards=null;if(live)more.focus()})
  }))
  if(actions.verifyCards)menu.append(click('Student QR cards',actions.verifyCards))
  if(!canOpenPets)menu.append(el('p','','Only the class owner can give and hatch eggs.'))
  if(actions.lesson)menu.append(click('Class tools',options.leave))
  if(actions.remember)menu.append(click('Quick entry',()=>{
   menu.replaceChildren(note('Remember this device?'),el('p','','Anyone using this browser can open your courtyards and award Sparkles for up to 30 days. Use only on your private device. Signing out forgets it.'),
    gold('Remember this device',async()=>{
     busy=true;menu.replaceChildren(note('Saving…'))
     let ok=false
     try{ok=await actions.remember()}catch{}
     busy=false
     menu.replaceChildren(note(ok?'Quick entry is on':'Could not save quick entry',ok?'Open SPARKADE on this device to go straight to class.':'Check your connection and browser storage.'),click('Done',closeMenu))
    }),click('Cancel',closeMenu))
  }))
  if(actions.logout)menu.append(click(actions.demo?'Exit practice':'Sign out',actions.logout))
  menu.firstElementChild.focus()
 }
 menu.onkeydown=e=>{if(e.key==='Escape'&&!busy){e.stopPropagation();closeMenu()}}
 function draw(...children){
  clearTimeout(wait)
  bar.hidden=false;bar.replaceChildren(...children)
  bar.classList.toggle('cr-many',children.length>4)
  w.style.setProperty('--cr-height',bar.offsetHeight+'px')
 }
 const size=new ResizeObserver(()=>{if(!bar.hidden)w.style.setProperty('--cr-height',bar.offsetHeight+'px')})
 size.observe(bar)
 function render(){
  if(!live||pending||busy)return
  clearTimeout(wait)
  if(directory)directory.hidden=!!pupil
  if(!pupil){
   bar.hidden=true
   const h=q('.sc-prompt')
   if(!h.classList.contains('sc-reward')){
    const title=cls.students.length>10?h.textContent.split(' · ')[0]+' · ':''
    h.textContent=h.title=(actions.demo?'Practice · ':'')+title+(directory?'Choose a student':'Choose a student to give points')
   }
   return
  }
  const id=pupil.studentId,activity=actions.activity?.(id),parts=[]
  if(activity&&!activity.disabled){
   parts.push(note(activity.title),click('+1 '+activity.light+' XP',()=>save({kind:'xp',activity}),'cr-xp'))
  }else if(actions.lesson){
   if(activity?.disabled?.includes('Loading')){
    wait=setTimeout(render,650);parts.push(note('Loading lesson…'))
   }else{
    if(activity?.disabled?.includes('Already'))parts.push(note('XP already given',activity.title))
    parts.push(click('Lesson XP',()=>{options.leave();actions.lesson()}))
   }
  }
  if(actions.reasons.length)parts.push(gold('✦ Give 1 Sparkle',reasons))
  else parts.push(note('No one-Sparkle reasons available'))
  if(canOpenPets)parts.push(petButton(pupil))
  if(last&&last.id===id)parts.push(click('Undo last',()=>undo(last)))
  draw(...parts)
 }
 function reasons(){
  draw(note('1 Sparkle for '+pupil.name,pupil.dailyIndex?'Check student '+pupil.dailyIndex+' in Daily Update before choosing a reason.':'Choose a reason'),
   ...actions.reasons.map(r=>gold(r.label,()=>save({kind:'sparkle',key:r.key}))),click('Cancel',render))
 }
 function save(choice){
  const id=pupil.studentId,requestId=crypto.randomUUID()
  send({id,run:()=>actions.award(id,requestId,choice)})
 }
 function undo(item){send({id:item.id,undo:true,run:item.undo})}
 async function send(task){
  if(busy||!live||task.id!==pupil?.studentId)return
  busy=true;pending=task;draw(note(task.undo?'Undoing…':'Saving for '+pupil.name+'…'))
  let r
  try{r=await task.run()}catch{r={retry:true}}
  if(!live)return
  busy=false
  if(!r?.ok){
   if(r?.retry){
    draw(note('Save unconfirmed',r.message||'Check your connection.'),gold('Check again',()=>send(task)),click('Close',()=>{pending=null;draw(note('Check the lesson log before giving more points.'),click('Back',render))}))
   }else{
    pending=null
    draw(note(r?.message||'Could not confirm this reward.'),click('Back',render))
   }
   return
  }
  pending=null
  if(task.undo)last=null
  else{
   last=r.undo?{id:task.id,undo:r.undo}:null
   stop.celebrate()
  }
  const message=note(task.undo?'Undone':pupil.name+'  +'+String(r.label||'1 Sparkle').replace(/^\+/,''),actions.demo?'Practice only':'')
  message.classList.add('cr-saved')
  const ready=canOpenPets&&!pupil.companion&&pupil.balance>=globalThis.PointsCore.SPARKADE.EGG_MARK
  draw(message,...(ready?[petButton(pupil)]:[]),...(last?[click('Undo',()=>undo(last))]:[]),gold('Done',()=>stop.everyone()))
 }
 render()
 if(actions.openEggs&&actions.pets){
  if(actions.eggPupilId)stop.focusStudent(actions.eggPupilId)
  openPets(actions.eggPupilId)
 }
 return ()=>{live=false;closeCards?.();clearTimeout(wait);size.disconnect();stop()}
}
