// Public practice material only. No roster, lesson identifiers or XP state.
// Put the most obvious shortcuts first. Each level then adds to the same list.
function pack(id, title, description, rows) {
  return {id, title, description, icon:id, cards:rows.map(([word, ...words])=>({word,words}))}
}

export const decks = [
  pack('tower', 'Midnight Castle', 'Uncover the secrets of a magical kingdom.', [
    ['lantern', 'light', 'dark', 'carry', 'flame', 'glass'],
    ['crown', 'king', 'head', 'queen', 'gold', 'jewels'],
    ['dragon', 'fire', 'fly', 'wings', 'scales', 'monster'],
    ['knight', 'armor', 'sword', 'horse', 'fight', 'king'],
    ['potion', 'magic', 'drink', 'bottle', 'liquid', 'witch'],
    ['shield', 'protect', 'block', 'knight', 'sword', 'metal'],
    ['dungeon', 'prison', 'underground', 'castle', 'dark', 'locked'],
    ['wizard', 'magic', 'wand', 'spell', 'hat', 'beard'],
    ['throne', 'chair', 'king', 'queen', 'sit', 'royal'],
    ['ghost', 'scary', 'dead', 'white', 'haunt', 'boo'],
    ['tower', 'tall', 'castle', 'top', 'building', 'stairs'],
    ['treasure', 'gold', 'chest', 'pirate', 'coins', 'buried']
  ]),
  pack('forest', 'Wild Woods', 'Track tiny treasures and animals hiding in the woods.', [
    ['acorn', 'squirrel', 'oak', 'tree', 'nut', 'seed'],
    ['owl', 'night', 'bird', 'hoot', 'eyes', 'fly'],
    ['pebble', 'rock', 'small', 'stone', 'smooth', 'river'],
    ['spider', 'web', 'eight', 'legs', 'insect', 'catch'],
    ['mushroom', 'fungus', 'grow', 'cap', 'eat', 'poison'],
    ['nest', 'bird', 'eggs', 'tree', 'home', 'twigs'],
    ['thunder', 'lightning', 'loud', 'storm', 'sound', 'rain'],
    ['fox', 'orange', 'tail', 'clever', 'red', 'dog'],
    ['rainbow', 'colors', 'sky', 'rain', 'seven', 'sun'],
    ['butterfly', 'wings', 'caterpillar', 'fly', 'insect', 'flowers'],
    ['pond', 'water', 'lake', 'frog', 'fish', 'small'],
    ['ant', 'tiny', 'insect', 'hill', 'colony', 'carry']
  ]),
  pack('compass', 'Lost Island', 'Pack for a journey across land and sea.', [
    ['compass', 'north', 'direction', 'needle', 'map', 'lost'],
    ['tent', 'camping', 'sleep', 'outside', 'poles', 'shelter'],
    ['raft', 'boat', 'float', 'river', 'wood', 'water'],
    ['volcano', 'lava', 'erupt', 'mountain', 'hot', 'ash'],
    ['rope', 'tie', 'climb', 'knot', 'string', 'pull'],
    ['cave', 'dark', 'hole', 'bats', 'rock', 'mountain'],
    ['island', 'water', 'land', 'ocean', 'surrounded', 'sea'],
    ['binoculars', 'see', 'far', 'eyes', 'look', 'closer'],
    ['map', 'directions', 'lost', 'paper', 'find', 'roads'],
    ['waterfall', 'water', 'river', 'cliff', 'fall', 'down'],
    ['anchor', 'ship', 'boat', 'heavy', 'stop', 'chain'],
    ['footprint', 'foot', 'shoe', 'walk', 'sand', 'track']
  ]),
  pack('satchel', 'Lost and Found', 'Guess the everyday objects left behind at school.', [
    ['ribbon', 'bow', 'tie', 'gift', 'hair', 'wrap'],
    ['scissors', 'cut', 'paper', 'sharp', 'blades', 'pair'],
    ['umbrella', 'rain', 'wet', 'open', 'dry', 'hold'],
    ['sandwich', 'bread', 'lunch', 'eat', 'cheese', 'ham'],
    ['mirror', 'reflection', 'see', 'face', 'look', 'glass'],
    ['zipper', 'jacket', 'close', 'open', 'pull', 'teeth'],
    ['eraser', 'pencil', 'mistake', 'rub', 'remove', 'paper'],
    ['ticket', 'movie', 'enter', 'buy', 'show', 'seat'],
    ['helmet', 'head', 'protect', 'bike', 'wear', 'safe'],
    ['whistle', 'blow', 'sound', 'coach', 'loud', 'referee'],
    ['key', 'lock', 'door', 'open', 'metal', 'turn'],
    ['glove', 'hand', 'fingers', 'wear', 'cold', 'winter']
  ])
]

// These prompts also work with abstract targets. The listener needs something
// the speaker actually said, so simply seeing the answer won't do the job.
export const challenges = [
  {icon:'eye', title:'Spot the clue',
    prompt:'Give two details that help us recognize it.',
    starter:'You can tell by ___ and ___.',
    listen:'Which two details did the speaker give?'},
  {icon:'map', title:'On the scene',
    prompt:'Take us to a place where we might notice it.',
    starter:'Imagine you’re at ___. You notice ___.',
    listen:'Where were we? What happened there?'},
  {icon:'spark', title:'A close match',
    prompt:'Compare it to something else. How are they alike?',
    starter:'It reminds me of ___ because ___.',
    listen:'What did the speaker compare it to? Why?'},
  {icon:'key', title:'The missing piece',
    prompt:'Imagine it disappeared. Tell us what would change.',
    starter:'Without it, ___ would ___.',
    listen:'What change did the speaker predict?'},
  {icon:'moon', title:'After dark',
    prompt:'Tell a tiny story about it that happens at night.',
    starter:'Last night, just as I was about to ___, ___.',
    listen:'What happened first in the story?'},
  {icon:'crown', title:'Royal orders',
    prompt:'Tell a queen why she should care about it.',
    starter:'Your Majesty, this matters because ___.',
    listen:'What reason did the speaker give the queen?'},
  {icon:'paw', title:'Animal witness',
    prompt:'How might an animal react if it noticed this?',
    starter:'A ___ might ___ because ___.',
    listen:'Which animal was it? What did it do?'},
  {icon:'book', title:'Before and after',
    prompt:'Tell us what happens just before and just after it appears.',
    starter:'First ___. A moment later, ___.',
    listen:'Which two events did you hear, in order?'},
  {icon:'wing', title:'Visitor from space',
    prompt:'Explain it to an alien using an example from Earth.',
    starter:'On Earth, you’ll notice this when ___.',
    listen:'What example did the speaker give the alien?'}
]

const clean=s=>s.trim().replace(/\s+/gu, ' ')
const key=s=>s.normalize('NFKC').replace(/[‘’]/gu, "'").toLowerCase()
const known=new Map(decks.flatMap(d=>d.cards.map(c=>[key(c.word), c.words])))

export function avoid(card,level='normal'){
  const count=level==='easy'?2:level==='expert'?5:3
  return card.words.slice(0,count)
}

// Plain words can be pasted by line or comma. A pipe or tab reserves the
// rest of that line for the five words to avoid. No private input is stored.
// An unfamiliar plain word has an empty list. Apply the word-family rule.
export function parseDeck(text){
  const result=[], seen=new Map()
  const lines=String(text??'').normalize('NFC').split(/\r\n?|\n/u)
  lines.forEach((line,index)=>{
    if(!line.trim())return
    const lineNum=index+1
    const fail=message=>{throw new Error('Line '+lineNum+' — '+message)}
    if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f<>]/u.test(line))fail('Use plain words without special marks.')
    const add=(raw,custom)=>{
      const word=clean(raw), id=key(word)
      if(!word||word.includes(',')||!/[\p{L}\p{N}]/u.test(word))fail('Enter one word or phrase for each card.')
      if(word.length>40)fail('Keep each word or phrase to 40 characters.')
      if(seen.has(id))fail('This word already appears on line '+seen.get(id)+'. Keep one copy.')
      if(result.length>=36)fail('Use up to 36 cards in one set.')
      let words=known.get(id)?.slice()||[]
      if(custom!==undefined){
        words=custom.split(',').map(clean)
        if(words.length!==5||words.some(w=>!/[\p{L}\p{N}]/u.test(w)))fail('Add five words to avoid, separated by commas.')
        if(words.some(w=>w.length>28))fail('Keep each word to avoid within 28 characters.')
        const ids=new Set(words.map(key))
        if(ids.size!==5)fail('Use five different words to avoid.')
        if(ids.has(id))fail('Leave the answer out of the five words to avoid.')
      }
      seen.set(id,lineNum)
      result.push({word,words})
    }
    const parts=line.split(line.includes('|')?'|':'\t')
    if(parts.length===1)parts[0].split(',').forEach(value=>add(value))
    else if(parts.length===2)add(parts[0],parts[1])
    else fail('Use just one separator between the answer and its five words.')
  })
  if(!result.length)throw new Error('Add at least one word to start.')
  return result
}
