import {hero, pet, petNames, houses, crest, egg, icon, watchArt} from './art.js?rooms=4'
import {decodePass} from './pass.js'
import {getCase} from './clues.js'

const el = id => document.getElementById(id)
const demo = {
  p: {avatar: 1, pet: 0, house: 'S', stage: 1, balance: 10, style: {}},
  seat: 0, roster: [0, 1, 2, 3, 4], week: 1
}
const hash = location.hash.slice(1)
const card = hash ? decodePass(hash) : demo
// A second scan can change only the fragment in an already open tab.
addEventListener('hashchange', () => location.reload())

const magic = {
  Speak: ['Bubble rings', '#8befff', 'Two bubbles for every word. Catch one and it whispers your sentence back!'],
  Practice: ['Petal storm', '#ffaccd', 'Each time we try again, another flower opens in the castle garden.'],
  Analyze: ['Star chart', '#c2b1ff', 'Look up! If we join the stars, we might find a path to our next clue.'],
  Read: ['Flying pages', '#ffefd1', 'I folded your words into paper birds. Can you hear their wings?'],
  Know: ['Sun sparks', '#ffcd66', 'I hid a tiny sunrise in every word. Now our secret glows in the dark.']
}
const streams = ['M20 146 Q3 35 150 54','M88 155 C15 52 186 96 150 54',
 'M150 154 C227 127 62 51 150 54','M212 155 C285 52 114 96 150 54','M280 146 Q297 35 150 54']
const weave = `<svg class="loom" viewBox="0 0 300 180">
  ${streams.map((d,i)=>`<path class="thread" d="${d}" pathLength="1" stroke="${Object.values(magic)[i][1]}" style="--i:${i}"/>`).join('')}
  <path class="star" pathLength="1" d="M150 11 161 42 194 43 168 63 177 96 150 76 123 96 132 63 106 43 139 42 Z"/>
  <path class="gleam" d="M150 29Q153 50 171 54Q152 56 150 75Q147 57 130 54Q147 52 150 29"/>
</svg>`
function flourish(skill) {
  return `<div class="flourish ${skill}" style="color:${magic[skill][1]}">${
    Array.from({length:9},(_,i)=>`<i style="--x:${11+9.75*i}%;--y:${12+2.5*(i-4)**2}%;--i:${i%3}"></i>`).join('')
  }</div>`
}

if (card) {
  watchArt()
  const {p, seat, roster, week, solved} = card
  const {title, brief, clues} = getCase(roster, seat, week)
  const companion = p.stage === 0 ? 'Companion egg' : petNames[p.pet]
  const pal = p.stage < 0 ? {...p, stage: 1} : p
  const hidingPlace = p.stage === 0 ? 'inside my shell' : [
    'in a curl of smoke','under my paw','in a sunbeam','inside a bubble','under a leaf'
  ][p.pet]
  el('seat').textContent = `${hash ? '5-3CM2' : 'Preview'}  ·  Seat ${seat + 1}`
  el('balance').innerHTML = icon('sparkle') + p.balance + (p.balance === 1 ? ' Sparkle' : ' Sparkles')
  el('balance').hidden = false
  el('house').innerHTML = p.house ? crest(p.house, 32) + houses[p.house].name : 'My traveler'
  el('pair').innerHTML = hero(p) + pet(pal)
  el('companion').textContent = p.stage < 0 ? 'Visiting companion · ' + companion : companion
  el('week').textContent = 'January mission  ·  ' + (solved ? 'Solved' : 'Week ' + week)
  el('title').textContent = solved ? 'The Winter Star is awake!' : title
  el('fresh').textContent = hash ? 'Practice card · Scan at home for updates' : 'Preview · Sign in for your own clue egg'
  if (hash) el('school').href = './my.html#' + hash
  el('pocket').hidden = false
  el('weave').hidden = !solved
  el('secret').hidden = !!solved
  if (solved) el('read').className = 'quiet'

  // Only numbered rehearsal ticks stay on this device. No audio is captured.
  const key = 'sparkade.riverlight.jan27.rehearsal.v1.' + (hash ? roster.join('') + '.' + seat : 'demo')
  let flags = []
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) flags = saved.filter(i => Number.isInteger(i) && i >= 0 && i < 13)
  } catch {}
  const practiced = new Set(flags)
  // The clue egg is a new letter every week, separate from the companion.
  const openedKey = key + '.egg.' + week
  let opened = clues.some((c, i) => c.week === week && practiced.has(i))
  try {opened ||= localStorage.getItem(openedKey) === '1'} catch {}
  // New messages first, preserving order within a week and stable indices across scans.
  const pile = clues.map((c,i) => ({...c, i})).sort((a, b) => b.week - a.week)
  let page = 0, phase = 'read'
  function home() {
    const remembered = pile.find(c => practiced.has(c.i))
    const ready = pile.every(c => practiced.has(c.i))
    const story = remembered ? `“I remember our week ${remembered.week} clue. I tucked it ${hidingPlace} for safekeeping.”` : brief
    el('brief').textContent = solved ? `“You and your class woke the star! Want to see what I learned?”` : story
    const label = (ready || solved ? 'Review my clue' : 'Practice my clue') + (pile.length === 1 ? '' : 's')
    const read = el('read')
    if (solved) read.textContent = label
    else {
      read.classList.add('egg-button')
      read.classList.toggle('opened', opened)
      read.innerHTML = '<span class="clue-egg" aria-hidden="true">' + egg(opened ? 'R' : 'A', 52) +
        (opened ? '<svg class="crack" viewBox="0 0 100 115"><path d="M16 47L36 56 48 39 63 57 83 45"/></svg>' : '') +
        '</span><span>' + (opened ? label : 'Open my clue egg') + '</span>'
    }
  }
  function draw(next) {
    phase = next
    const current = pile[page], done = practiced.has(current.i)
    const skill = p.trick || Object.keys(magic)[(p.pet + current.week - 1) % 5]
    const [name,, surprise] = magic[skill]
    const littleSecret = ['A bubble secret', 'Petal promise', 'Starlit trail', 'Paper wings', 'Tiny sunrises'][Object.keys(magic).indexOf(skill)]
    const reaction = p.trick && current.week > 1 ? [
      '', '', 'Your words opened a tiny door in the castle wall! Shall we listen at the keyhole?',
      'I tucked your charm inside a moonbeam. Only you and I know where to look.',
      'All our clues belong together, just like the two of us.'
    ][current.week] : surprise
    const final = phase === 'star'
    const reward = phase === 'reward'
    const recall = phase === 'recall'
    const check = phase === 'check'
    const read = phase === 'read'
    const scene = el('scene')
    scene.hidden = read || check
    scene.className = phase
    scene.innerHTML = scene.hidden ? '' : (final ? weave : reward ? flourish(skill) : '') + pet(pal, 116, recall ? 0 : 2)
    el('heading').textContent = final ? 'Star weaving' : reward ? (p.trick ? name : littleSecret) :
      'Week ' + current.week + (current.week === 4 ? ' · Final hearing' : ' · My clue')
    // Remove both the clue and the sentence starter while the child recalls them.
    el('fact').textContent = read || check ? current.text : ''
    el('starter').textContent = read ? current.starter : ''
    el('say').textContent = read ? (done ? 'Already practiced · Say it again' : 'Try a full sentence') :
      check ? 'Did you remember every part?' : companion
    el('reply').textContent = recall ? 'Tell me your clue from memory. Say a full sentence out loud.' :
      reward ? '“' + reaction + '”' : final ? '“We wove all five lights into one star. Make a wish with me!”' : ''
    el('practice').textContent = {
      read:'Hide my clue', recall:'Check my words', check:'I said it from memory',
      reward:'Done', star:'Watch again'
    }[phase]
    el('again').hidden = read && !done
    el('again').textContent = final ? 'Back home' : reward || check ? 'Try again' : recall ? 'Peek at my clue' : 'Undo practice check'
    el('more').hidden = pile.length < 2 || !read && !reward
    el('position').textContent = (page + 1) + ' of ' + pile.length
    el('prev').disabled = page === 0
    el('next').disabled = page === pile.length - 1
    el('clue').scrollTop = 0
  }
  function remember(value) {
    const id = pile[page].i
    if (value) practiced.add(id)
    else practiced.delete(id)
    try {localStorage.setItem(key, JSON.stringify([...practiced]))} catch {}
    home()
  }
  home()
  el('read').onclick = () => {
    if (!opened && !solved) {
      opened = true
      try {localStorage.setItem(openedKey,'1')} catch {}
      home()
    }
    page = Math.max(0, pile.findIndex(c => !practiced.has(c.i)))
    draw('read')
    el('clue').showModal()
  }
  el('weave').onclick = () => {
    if (!solved) return
    draw('star')
    el('clue').showModal()
  }
  el('close').innerHTML = icon('close')
  el('close').onclick = () => el('clue').close()
  el('practice').onclick = () => {
    if (phase === 'reward') return el('clue').close()
    if (phase === 'check') remember(true)
    draw({read:'recall', recall:'check', check:'reward', star:'star'}[phase])
  }
  el('again').onclick = () => {
    if (phase === 'star') return el('clue').close()
    if (phase === 'read') remember(false)
    draw('read')
  }
  el('prev').onclick = () => {page--; draw('read')}
  el('next').onclick = () => {page++; draw('read')}
} else {
  el('invalid').hidden = false
}
