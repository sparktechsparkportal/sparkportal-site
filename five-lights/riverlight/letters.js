import {getCase} from './clues.js'
import {isSolved} from './mission.js'
import {homeURL, drawQR} from './post.js'

const el = (tag, cls, text) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text) n.textContent = text
  return n
}

function letter(p, seat, roster, week, final) {
  const {title, clues} = getCase(roster,seat,week)
  const current = clues.filter(c => c.week === week)
  if (!current.length || !p) throw Error('Invalid seat or week')
  const card = el('article', 'rl-letter')
  const cover = el('div','rl-mail-cover')
  const seal = el('div','rl-mail-seal')
  seal.innerHTML = '<svg viewBox="0 0 60 23" width="58" height="22" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M1 12h14m30 0h14M30 1l2.4 8L41 12l-8.6 2.7L30 22l-2.5-7.3L19 12l8.5-3Z"/><path d="m15 2 1.2 3 3 1-3 1-1.2 3-1.1-3-3-1 3-1Zm30 12 1.2 3 3 1-3 1-1.2 3-1.1-3-3-1 3-1Z" fill="currentColor"/></svg>'
  seal.append(el('strong','', 'Seat '+(seat+1)), el('span','','Week '+week))
  const returnAddress = el('div','rl-mail-title')
  returnAddress.append(el('b','','SPARKADE  /  5-3CM2'), el('h2','',title),
    el('p','',final ? 'Try Star weaving with your pet at home!' : 'Open your letter. Practice speaking out loud.'),
    el('p','','Bring your letter. Leave your phone at home.'))
  const code = el('div','rl-mail-code')
  code.append(drawQR(homeURL(p,seat,roster,week)),el('b','','Scan at home'))
  cover.append(seal,returnAddress,code)

  const inside = el('div','rl-mail-inside')
  const facts = el('ol','rl-mail-facts')
  facts.dataset.count = current.length
  for (const clue of current) facts.append(el('li','', clue.text))
  const caption = week === 4 ? 'Your final challenge' : current.length === 1 ? 'Your secret clue' : 'Your secret clues'
  inside.append(el('h3','',caption),facts)

  const reply = el('div','rl-mail-reply')
  const starters = [...new Set(current.map(c => c.starter))]
  reply.append(el('h3','','Practice saying a full sentence'))
  for (const line of starters) reply.append(el('p','', '“'+line+'”'))
  reply.append(el('div','rl-writing-lines'))
  card.append(cover,inside,el('div','rl-fold','Fold the bottom up to keep your letter secret'),reply)
  return card
}

// One print job at a time. The packet stays hidden in the normal screen
// stylesheet, even if loading the printer or the fonts takes a long time.
let cancel
export async function printLetters(api,week,roster) {
  if (api.student) return
  if (!Array.isArray(roster) || !roster.length) throw Error('No seats')
  cancel?.()
  const packet = el('div')
  packet.id = 'rl-print'
  packet.hidden = true
  const final = week === 4 && isSolved()
  let sheet
  roster.forEach((id,index) => {
    if (index % 2 === 0) {
      sheet = el('section','rl-letter-sheet')
      packet.append(sheet)
    }
    sheet.append(letter(api.state.players[id],id,roster,week,final))
    if (index % 2 === 0) sheet.append(el('div','rl-cut','Cut here'))
  })

  const style = el('link')
  style.rel = 'stylesheet'
  style.href = new URL('./letters.css',import.meta.url).href
  function cleanup() {
    packet.remove()
    style.remove()
    window.removeEventListener('afterprint',cleanup)
    window.removeEventListener('pagehide',cleanup)
    window.removeEventListener('hashchange',cleanup)
    if (cancel === cleanup) cancel = null
  }
  cancel = cleanup
  window.addEventListener('pagehide',cleanup)
  window.addEventListener('hashchange',cleanup)
  try {
    const ready = new Promise((resolve,reject) => {
      style.onload = resolve
      style.onerror = () => reject(Error('Print styles unavailable'))
      document.head.append(style)
    })
    await Promise.all([ready, document.fonts?.ready])
    if (cancel !== cleanup) return
    document.body.append(packet)
    window.addEventListener('afterprint',cleanup)
    window.print()
  } catch (error) {
    cleanup()
    throw error
  }
}
