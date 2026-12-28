import {signInStudent} from '../school-access.js?v=220'
import {visitGuard} from '../visit-guard.js?v=220'
import {createLookMemory} from '../look-memory.js?v=18'
import {fitArtwork,stillFrame} from './density.js?v=1'
import {createActors} from '../cast.js?v=18'
import {lookFor} from '../show.js?v=181'
import {classCode,position,rosterScope} from './roster.js'
import {casebook} from './casebook.js?book=1'
import {crest,houses,letters} from './art.js'
import {decodePass} from './pass.js'

const root = document.getElementById('visit')
const preset=classCode(new URLSearchParams(location.search).get('class'))
const fragment = location.hash.slice(1)
const assignment = decodePass(fragment)
history.replaceState(null, '', location.pathname + (preset?'?class='+encodeURIComponent(preset):'') + (assignment ? '#' + fragment : ''))

export function januaryWeek(now=Date.now()){
  // Midnight in Seoul. Week one can be rehearsed before the first lesson.
  const date=new Date(now+9*3600000).toISOString().slice(0,10)
  return date<'2027-01-11'?1:date<'2027-01-18'?2:date<'2027-01-25'?3:4
}
function room(board){
  return JSON.stringify([board.classId||'',board.classCode||'',board.className||''])
}

async function pocketKey(board,personal,order){
  if(!personal||!(board.classId||board.classCode||order.code))return ''
  // Old marks lacked a class boundary. Never import them into another room.
  try{
    const classId=board.classId||[board.classCode||'',order.code]
    const scope=await rosterScope({classId},order.ids.map(studentId=>({studentId})))
    return 'sparkade:jan27:v2:'+scope+':'+order.seat
  }catch{return ''}
}

function start() {
  let stopped = false, stopGate, drawTimer, statusTimer
  // Capture the actual submitted selection, including keyboard/autofill.
  // Discard the roster as soon as the opaque class scope has been derived.
  let order=null,book,weekTimer
  function chooseSeat(event){
    const select=event.target.querySelector('select[name=studentId]')
    const task=select&&position(select)
    order=task?{...task,id:select.value,code:classCode(root.querySelector('#gateTitle')?.textContent),
      ids:Array.from(select.options,o=>o.value).filter(Boolean).sort()}:null
  }
  root.addEventListener('submit',chooseSeat,true)
  function cover(){if(document.hidden)book?.close()}
  document.addEventListener('visibilitychange',cover)
  function dispose() {
    if (stopped) return
    stopped = true
    root.removeEventListener('submit',chooseSeat,true);order=null
    document.removeEventListener('visibilitychange',cover)
    clearTimeout(weekTimer)
    book?.close()
    book=null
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
    if (!studentId || board?.ok===false || board?.me?.studentId !== studentId || (order && order.id!==studentId)) return reset()
    const originalRoom=room(board)
    const memory = await createLookMemory(studentId, {demo:!personal})
    if (stopped) return
    const card = document.getElementById('portrait').content.cloneNode(true)
    const find = selector => card.querySelector(selector)
    const title = find('h1'), caption = find('figcaption'), canvas = find('canvas')
    const loading = find('#loading'), balance = find('#balance'), update = find('#update')
    const reload = find('#refresh'), badge = find('.my-house')
    // Only the verified student's own board can supply a House at home.
    // Never infer it from a class seat, a pet or a ceremony on this device.
    function showHouse(key) {
      badge.hidden = true
      badge.replaceChildren()
      if (!letters.includes(key)) return
      const h = houses[key]
      badge.style.setProperty('--house-glow',h.glow)
      badge.innerHTML = crest(key,46) + '<div><strong>House ' + h.name + '</strong><p>' + h.motto + '</p></div>'
      badge.hidden = false
    }
    const actors = createActors(canvas)
    find('#leave').onclick = () => {
      if (stopped) return
      logout()
      dispose()
    }
    let friend='your companion'
    function checkWeek(){
      clearTimeout(weekTimer)
      if(stopped||!book)return
      const week=januaryWeek()
      book.update(week,friend)
      if(week<4){
        const midnight=Date.UTC(2027,0,4+7*week,-9)
        weekTimer=setTimeout(checkWeek,Math.min(86400000,Math.max(1,midnight-Date.now())))
      }
    }
    if(order){
      const {seat,roster}=order
      const code=order.code||classCode(board.classCode)||classCode(board.className)
      find('.kicker').textContent=(code||'Riverlight')+' · Seat '+(seat+1)
      const key=await pocketKey(board,personal,order)
      order=null
      if(stopped)return
      book=casebook(find('.student'),{seat,roster},key)
    }

    // Paint a still frame using the same look, wardrobe and pet art as the
    // castle. Retry only while the school image sheets are still loading.
    function paint(me) {
      const s = memory.withLook(me)
      const first = String(me.name || '').trim().split(/\s+/)[0]
      title.textContent = first ? 'Hi, ' + first + '!' : 'Welcome!'
      showHouse(me.house)
      const n = me.balance
      balance.textContent = Number.isFinite(n) ? n + (n === 1 ? ' Sparkle' : ' Sparkles') : 'Balance unavailable'
      const pet = s.companion
      const kind = PointsCore.SPARKADE.companion(pet?.species)
      const stage = pet?.state === 'egg' ? 0 : pet?.stage
      const known = !!kind && Number.isInteger(stage) && stage >= 0 && stage <= 5
      const companion = known && (stage ? kind.name : kind.name + ' egg')
      friend=companion||'the castle owl'
      checkWeek()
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
        clearTimeout(drawTimer)
        const ready = stillFrame(actors) === Infinity
        loading.hidden = ready
        if (ready) return
        if (Date.now() < deadline) drawTimer = setTimeout(draw, 140)
        else loading.textContent = 'Portrait unavailable. Try reloading this page.'
      }
      fitArtwork(canvas,draw)
    }

    reload.onclick = async () => {
      if (stopped || reload.disabled) return
      clearTimeout(statusTimer)
      reload.disabled = true
      update.textContent = 'Checking your castle…'
      try {
        const next = await refresh()
        if (stopped) return
        if (next?.ok===false || next?.me?.studentId !== studentId || room(next)!==originalRoom) return reset()
        paint(next.me)
        update.textContent = 'Up to date.'
        statusTimer = setTimeout(() => { update.textContent = '' }, 2400)
      } catch (error) {
        if (!stopped && error?.code==='session') return reset()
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
