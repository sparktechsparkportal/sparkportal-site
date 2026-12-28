import {currentMission} from './mission.js'

function panel(api,title,content,handler){
 const dialog=document.getElementById('choice')
 const sheet=document.createElement('div')
 sheet.className='au-dialog court-sheet'
 sheet.innerHTML=`<div class="au-dialog-head"><h2 id="court-title">${title}</h2><button class="au-round" data-tool="close" aria-label="Close">${api.icon('close')}</button></div>${content}`
 sheet.onclick=e=>{
  const el=e.target.closest('[data-court]')
  if(el&&!el.disabled)handler?.(el.dataset.court,dialog,sheet)
 }
 dialog.replaceChildren(sheet)
 dialog.setAttribute('aria-labelledby','court-title')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 sheet.querySelector('[data-tool=close]').focus({preventScroll:true})
}

export async function showPass(api,id,week,roster){
 if(api.student||!Number.isInteger(id)||!api.state.players[id])return
 const p=api.state.players[id],view=api.state.view
 const active=()=>view===api.state.view&&!document.getElementById('screen').inert
 try{
  if(!roster){
   ;({week,roster}=currentMission(api))
  }
  if(!active())return
  if(!roster.includes(id)){
   panel(api,p.name,'<p>This seat joined after the case started. Review the case team before handing out cards.</p><button class="au-primary" data-court="case">January mystery</button>',()=>api.go('mission'))
   return
  }
  const {homeURL,drawQR}=await import('./post.js')
  if(!active())return
  const url=homeURL(p,id,roster,week),code=drawQR(url)
  panel(api,p.name+' · Week '+week,`<div class="court-pass">
   <div class="court-code"></div>
   <p>Share with ${p.name} for home practice. Send a fresh card for each new chapter.</p>
   <div><a class="au-primary" target="_blank" rel="noopener noreferrer">Open card</a><button data-court="copy" class="au-mini">Copy link</button></div>
   <input readonly hidden aria-label="Phone link"><span role="status"></span>
   <small>Practice snapshot · Anyone with this link can see this seat’s card.</small></div>`,
   async(action,d,sheet)=>{
    const field=sheet.querySelector('input')
    try{
     await navigator.clipboard.writeText(url.href)
     sheet.querySelector('[role=status]').textContent='Link copied'
    }catch{
     field.hidden=false;field.value=url.href;field.focus();field.select()
     sheet.querySelector('[role=status]').textContent='Select and copy the link above.'
    }
   })
  const pass=document.querySelector('#choice .court-pass')
  pass.querySelector('a').href=url.href
  pass.querySelector('.court-code').append(code)
 }catch(error){
  if(active())api.toast('Could not open this phone card. Please try again.')
 }
}

const reasons=['Major achievement','Contest winner','Project excellence','Essay of the month']
function distinction(s,id){
 return s.teacher.records?.find(row=>row.id===id&&row.kind==='sparkle'&&!row.undone&&row.day===s.date)
}
// Share the practice teacher desk's ledger, per-lesson limit and growth rule.
function reward(api,id,reason){
 const s=api.state,T=s.teacher,p=s.players[id]
 if(api.student||!p||!api.present().includes(id)||!reasons.includes(reason)||distinction(s,id))return
 T.records??=[];T.serial=(T.serial||0)+1
 T.records.unshift({key:T.serial,id,kind:'sparkle',amount:1,reason,day:s.date})
 p.balance++;p.peak=Math.max(p.peak,p.balance)
 if(p.stage>0)p.stage=Math.max(p.stage,1+Math.min(4,Math.floor(p.peak/25)))
 api.save()
 return true
}

export function classroom(root,api,{date,handle}){
 const {state:s,icon,hero,pet,go,pick}=api,day=api.daily(),ids=api.present()
 const wed=s.date.endsWith('13')
 const button=(name,label,i,cls='')=>`<button data-court="${name}" class="${cls}">${i?icon(i):''}${label}</button>`
 const trip=(name,label,i,cls='')=>`<button data-trip="${name}" class="${cls}">${i?icon(i):''}${label}</button>`
 const row=(name,label,i)=>button(name,label,i,'au-row')
 const card=p=>`<button class="court-seat" data-court="seat${p.id}" aria-label="${p.name}, ${p.balance} Sparkles. Give a Sparkle or share a phone card">
  <span class="court-figure ${p.stage<0?'alone':''}">${hero(p,220)}${p.stage<0?'':pet(p,120)}</span>
  <span class="court-tag">${p.name}<span>${icon('sparkle')}<b>${p.balance}</b></span></span></button>`
 function draw(){
  api.immersive(true)
  const count=ids.length
  const active=s.round&&api.modes.find(m=>m.id===s.round.mode)
  const lessonURL='./lesson.html?day='+(wed?2:1)+'&seats='+Math.max(1,count)
  root.innerHTML=`<section class="court-shell">
   <header><div><img src="../aurora/wordmark.webp" alt="SPARKADE"><small>Practice · This device</small></div><nav>
    <a class="live-classes" href="./classes.html">My classes</a>${button('tools','Class tools','settings')}</nav></header>
   <div class="court-intro"><p>${date} · January 2027</p><h1>5-3CM2</h1>
    <div>${count?'Choose a student to give a Sparkle.':'Choose who is here today.'}</div></div>
   <div class="court-cast ${count>5?'crowd':''} ${count===1?'single':''}" data-size="${count}" style="--columns:${count>5?Math.ceil(count/2):count}">
    ${count?ids.map(i=>card(s.players[i])).join(''):button('attendance','Take attendance','team','au-primary')}
   </div>
   <footer>
   ${button('lesson','Rehearse lesson','book','au-primary')}
   ${count?(day.vault?trip('vault','Resume Word Detective','light','rl-btn'):active?trip('rally','Resume '+active.name,'play','rl-btn'):button('activities','Games','play','rl-btn')):''}
   ${trip('mission','January mystery','star','rl-btn')}
   </footer>
  </section>`
  root.querySelector('.court-shell').onclick=e=>{
   const el=e.target.closest('[data-court]')
   if(el?.dataset.court==='lesson')return location.assign(lessonURL)
   if(el)action(el.dataset.court)
  }
 }
 function tools(){
  panel(api,'Class tools',`<div class="court-links">
    ${row('attendance','Attendance · '+ids.length+' of '+s.size,'team')}
    ${row('teacher','Give XP & manage teams','award')}
    <button class="au-row room-plan" data-court="guide">January walkthrough</button>
    ${row('cards','Home clues','person')}
    ${row('ceremony','House ceremony','shield')}
    ${row('cup','House Cup','award')}
    ${row('activities','More activities','play')}
    ${row('recap','Rewards & end lesson','book')}
    ${row('switch',wed?'Monday lesson':'Wednesday lesson','clock').replace('<button ',s.round||day.vault?'<button disabled ':'<button ')}
    ${row('book','Save book','gift')}
    ${row('settings','Sound & scenery','settings')}
    <a class="au-row" href="./school.html">${icon('lock')}School register &amp; XP</a></div>`,action)
 }
 function cards(){
  panel(api,'Home clues',`<p>Students can sign in at home and open their clue egg. Each clue egg shows the student’s seat number.</p><p>For paper copies, pause projection before printing.</p>${button('print','Print this week’s letters','book','au-primary')}
    ${currentMission(api).roster.map(id=>s.players[id]).map(p=>button('phone'+p.id,hero(p,42)+p.name+'<strong>Home link</strong>',null,'au-row')).join('')}
    <a class="au-mini" href="./my.html?class=5-3CM2">Student school sign-in</a>`,action)
 }
 function profile(id){
  const p=s.players[id],given=distinction(s,id)
  panel(api,p.name,`<div class="court-profile"><div>${hero(p,112)}${p.stage<0?'':pet(p,95)}</div>
   <h3>${p.balance} Sparkle${p.balance===1?'':'s'}</h3>
   ${given?`<p role="status">One Sparkle awarded today.</p>${button('undo'+id,'Undo award','undo','au-mini')}`:
   `<select aria-label="Reason for Sparkle">${reasons.map(x=>'<option>'+x+'</option>').join('')}</select>
    ${button('give'+id,'Give 1 Sparkle','sparkle','au-primary')}`}
    ${row('phone'+id,'Take-home clue','person')}
    ${row('visit'+id,p.stage>0?'Visit companion':p.stage===0?'Hatch egg':'Change character','pet')}
    ${row('xp'+id,'Give XP','award')}
   </div>`,action)
 }
 function action(k,d,sheet){
  const id=Number(k.match(/\d+$/)?.[0]),act=k.replace(/\d+$/,'')
  if(act==='seat'){pick(id);profile(id);return}
  if(act==='tools')return tools()
  if(act==='cards')return cards()
  if(act==='phone')return api.showPass(id)
  if(act==='print'){d.close();const {week,roster}=currentMission(api);return api.printLetters(week,roster)}
  if(act==='give'){
   if(reward(api,id,sheet.querySelector('select').value)){
    d.close();draw()
    const awarded=root.querySelector('[data-court="seat'+id+'"]')
    awarded?.classList.add('court-given');api.chime('magic');api.toast(s.players[id].name+' · +1 Sparkle')
   }
   return
  }
  if(act==='undo'){
   const row=distinction(s,id),p=s.players[id]
   if(!row||p.balance<1){sheet.querySelector('[role=status]').textContent='This Sparkle was already spent.';return}
   row.undone=true;p.balance--;api.save();d.close();draw();api.chime('undo');api.toast('Undone for '+p.name);return
  }
  d?.close()
  if(act==='visit'){pick(id);return go(s.players[id].stage===0?'hatch':s.players[id].stage>0?'pet':'portrait')}
  if(act==='xp'||act==='teacher'||act==='attendance'){if(act==='xp')pick(id);s.teacher.tab=act==='attendance'?1:0;return go('teacher')}
  if(act==='settings')return api.settings()
  handle(k)
 }
 draw()
}
