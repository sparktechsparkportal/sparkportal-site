import {signInStudent} from '../school-access.js?v=220'
import {visitGuard} from '../visit-guard.js?v=220'
import {createLookMemory} from '../look-memory.js?v=18'
import {createActors} from '../cast.js?v=18'
import {lookFor} from '../show.js?v=181'
import {classCode,position} from './roster.js'
import {egg} from './art.js'
import {decodePass} from './pass.js'
import {getCase} from './clues.js'

const root = document.getElementById('visit')
const preset=classCode(new URLSearchParams(location.search).get('class'))
const fragment = location.hash.slice(1)
const assignment = decodePass(fragment)
history.replaceState(null, '', location.pathname + (preset?'?class='+encodeURIComponent(preset):'') + (assignment ? '#' + fragment : ''))

// A numbered clue assignment is independent of the school account. Never
// substitute the practice portrait or save anything from this visit.
export function januaryWeek(now=Date.now()){
  // Midnight in Seoul. Week one can be rehearsed before the first lesson.
  const date=new Date(now+9*3600000).toISOString().slice(0,10)
  return date<'2027-01-11'?1:date<'2027-01-18'?2:date<'2027-01-25'?3:4
}
async function pocketKey(id,personal,seat,size) {
  if(!personal)return ''
  try{
    const bytes=new TextEncoder().encode(['riverlight-january-2027',id,seat,size].join('/'))
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    return 'sparkade:jan27:'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
  }catch{return ''}
}
function offerClues(find, {roster, seat, week},storageKey,friend) {
  const {title, clues} = getCase(roster, seat, week)
  if (!clues.length) return
  clues.sort((a,b) => b.week - a.week)
  const open = find('.clues'), letter = find('#letter')
  const prev = find('#prev'), next = find('#next')
  const practice=find('#practice'),ready=find('#ready')
  let page = 0,covered=false,done=[]
  if(storageKey)try{
    const prior=JSON.parse(localStorage.getItem(storageKey))
    if(Array.isArray(prior))done=prior.filter(n=>Number.isInteger(n)&&n>0&&n<=40)
  }catch{}
  const mark=i=>10*(clues[i].week-1)+clues.slice(0,i+1).filter(c=>c.week===clues[i].week).length
  function badge(){
    const learned=clues.every((c,i)=>done.includes(mark(i)))
    const old=done.some(value=>value<=10*(week-1))
    open.innerHTML=egg(learned?'R':'A',47)+'<b>'+(learned?'Review my clue egg':old?'A new clue egg':'Open my clue egg')+'</b>'
    open.dataset.ready=String(learned)
  }
  badge()
  function show(i) {
    const clue = clues[i]
    if (!clue) return
    page = i
    covered=false
    ready.hidden=true
    practice.textContent='Try it from memory'
    letter.querySelector('.prompt').textContent='Say it in your own words'
    letter.querySelector('#starter').hidden=false
    letter.querySelector('#response').textContent=done.includes(mark(i))?friend+' remembers your last practice. Can you explain it another way?':'Keep your clue secret until class. Leave your phone at home.'
    letter.querySelector('#seat').textContent = 'Seat ' + (seat + 1) + ' · Week ' + clue.week
    letter.querySelector('#fact').textContent = clue.text
    letter.querySelector('#starter').textContent = clue.starter
    letter.querySelector('#position').textContent = (i + 1) + ' of ' + clues.length
    prev.disabled = i === 0
    next.disabled = i === clues.length - 1
    letter.scrollTop = 0
  }
  find('#case-title').textContent = title
  find('nav').hidden = clues.length < 2
  prev.onclick = () => show(page - 1)
  next.onclick = () => show(page + 1)
  find('#close').onclick = () => letter.close()
  open.onclick = () => {
    show(0)
    letter.showModal()
  }
  practice.onclick=()=>{
    if(covered){show(page);ready.hidden=false;practice.textContent='Try again';return}
    covered=true;ready.hidden=true
    letter.querySelector('#starter').hidden=true
    letter.querySelector('#fact').textContent='Tell '+friend+' your clue in a full sentence. What might it mean?'
    letter.querySelector('.prompt').textContent=''
    letter.querySelector('#response').textContent='Your clue is hidden. Say it out loud, then check.'
    practice.textContent='Check my words'
  }
  ready.onclick=()=>{
    if(!done.includes(mark(page)))done.push(mark(page))
    if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(done))}catch{}
    ready.hidden=true
    badge()
    letter.querySelector('#response').textContent=friend+' sent a trail of stars to the castle. Remember your seat number for class!'
    letter.classList.remove('glimmer')
    requestAnimationFrame(()=>letter.classList.add('glimmer'))
  }
  open.hidden = false
}

function start() {
  let stopped = false, stopGate, drawTimer, statusTimer
  // The chooser lists the active class. Match the teacher's ordering and retain
  // only its position and count in memory. The school verifies identity.
  let order=null
  function chooseSeat(event){
    const select=event.target
    if(!select.matches('select[name=studentId]'))return
    order=position(select)
  }
  root.addEventListener('change',chooseSeat)
  function dispose() {
    if (stopped) return
    stopped = true
    root.removeEventListener('change',chooseSeat);order=null
    clearTimeout(drawTimer)
    clearTimeout(statusTimer)
    guard.stop()
    stopGate?.()
    root.replaceChildren()
  }
  function reset() {
    dispose()
    location.reload()
  }
  const guard = visitGuard(root, reset)
  window.addEventListener('pagehide', dispose, {once:true})
  window.addEventListener('pageshow', e => { if (e.persisted) reset() })
  window.addEventListener('hashchange', reset, {once:true})

  async function open({studentId, board, personal, refresh, logout}) {
    if (stopped) return
    if (!studentId || board?.me?.studentId !== studentId) return reset()
    const memory = await createLookMemory(studentId, {demo:!personal})
    if (stopped) return
    const card = document.getElementById('portrait').content.cloneNode(true)
    const find = selector => card.querySelector(selector)
    const title = find('h1'), caption = find('figcaption'), canvas = find('canvas')
    const loading = find('#loading'), balance = find('#balance'), update = find('#update')
    const reload = find('#refresh')
    const actors = createActors(canvas)
    find('#leave').onclick = () => {
      if (stopped) return
      logout()
      dispose()
    }
    // Use the authenticated roster when signing in directly. An optional
    // practice handout can still be opened separately on phone.html.
    const assigned=order && board.me.studentId===studentId
    if(assigned){
      const matches=classCode(board.className)==='5-3CM2'&&assignment?.seat===order.seat&&assignment.roster.join(',')===order.roster.join(',')
      find('.kicker').textContent=(classCode(board.className)||'Riverlight')+' · Seat '+(order.seat+1)
      const task={...order,week:Math.max(januaryWeek(),matches?assignment.week:1)}
      const key=await pocketKey(studentId,personal,task.seat,task.roster.length)
      if(stopped)return
      const friend=PointsCore.SPARKADE.companion(board.me.companion?.species)?.name||'your companion'
      offerClues(find,task,key,friend)
    }

    // Paint a still frame using the same look, wardrobe and pet art as the
    // castle. Retry only while the school image sheets are still loading.
    function paint(me) {
      const s = memory.withLook(me)
      const first = String(me.name || '').trim().split(/\s+/)[0]
      title.textContent = first ? 'Hi, ' + first + '!' : 'Welcome!'
      const n = me.balance
      balance.textContent = Number.isFinite(n) ? n + (n === 1 ? ' Sparkle' : ' Sparkles') : 'Balance unavailable'
      const pet = s.companion
      const kind = PointsCore.SPARKADE.companion(pet?.species)
      const stage = pet?.state === 'egg' ? 0 : pet?.stage
      const known = !!kind && Number.isInteger(stage) && stage >= 0 && stage <= 5
      const companion = known && (stage ? kind.name : kind.name + ' egg')
      caption.textContent = known ? companion + (stage ? ' · ' + kind.stages[stage-1] : '') :
        pet ? 'Pet details unavailable' : 'Ask your teacher about your first egg.'
      canvas.setAttribute('aria-label', 'My character' + (known ? ' with my ' + companion : ''))
      actors.update({...lookFor(s), x:known ? (stage > 1 ? .315 : .335) : .5, y:.904,
        size:.77, showChild:true, showPet:known, pet:pet?.species, stage, petGear:s.petGear,
        scene:'wardrobe', closeUp:true, reducedMotion:true, moving:false, action:'idle'})
      clearTimeout(drawTimer)
      loading.textContent = 'Painting your portrait…'
      const deadline = Date.now() + 20000
      function draw() {
        if (stopped) return
        const ready = actors.frame(0,440,344) === Infinity
        loading.hidden = ready
        if (ready) return
        if (Date.now() < deadline) drawTimer = setTimeout(draw, 140)
        else loading.textContent = 'Portrait unavailable. Try reloading this page.'
      }
      draw()
    }

    reload.onclick = async () => {
      if (stopped || reload.disabled) return
      clearTimeout(statusTimer)
      reload.disabled = true
      update.textContent = 'Checking your castle…'
      try {
        const next = await refresh()
        if (stopped) return
        if (next?.me?.studentId !== studentId) return reset()
        paint(next.me)
        update.textContent = 'Up to date.'
        statusTimer = setTimeout(() => { update.textContent = '' }, 2400)
      } catch {
        if (!stopped) update.textContent = 'Couldn’t refresh. Showing the last update.'
      } finally {
        reload.disabled = false
      }
    }
    paint(board.me)
    root.replaceChildren(card)
    guard.signedIn()
    title.focus({preventScroll:true})
  }
  stopGate = signInStudent(root, open, preset||(assignment?'5-3CM2':''))
}

if (window.self === window.top) start()
else root.textContent = 'Open this link in your browser to sign in.'
