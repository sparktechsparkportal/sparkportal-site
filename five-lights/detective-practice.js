import {decks,parseDeck} from './detective-cases.js?v=3'

// A returning v2 game keeps the cards that were actually in play. New
// games start with one of the themed packs instead.
const legacy=parseDeck([
  'acorn | tree, seed, squirrel, brown, oak',
  'lantern | flame, glass, carry, light, dark',
  'pebble | small, rock, smooth, beach, throw',
  'ribbon | bow, wrap, gift, tie, hair'
].join('\n'))
const packs=new Map(decks.map(d=>[d.id,d.cards]))
packs.set('legacy',legacy)
const seatIds=size=>Array.from({length:size},(_,n)=>'p'+(n+1))
const sizeOK=n=>Number.isInteger(n)&&n>=1&&n<=60
const hereOK=(list,ids)=>Array.isArray(list)&&list.every(id=>ids.includes(id))&&new Set(list).size===list.length
function roleOK(row,ids){
  if(!Array.isArray(row)||row.length!==4)return false
  const [k,s,definition,sentence]=row
  return (ids.includes(k)||k==='clue')&&ids.includes(s)&&k!==s&&
    ['c','p'].includes(definition)&&['c','p','w'].includes(sentence)
}
function shuffled(length){
  const indices=Array.from({length},(_,i)=>i)
  for(let i=length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const item=indices[i]
    indices[i]=indices[j]
    indices[j]=item
  }
  return indices
}
function restore(raw,v2){
  if(!raw)return
  let saved
  try{saved=JSON.parse(raw)}catch{return}
  if(!sizeOK(saved?.size))return
  const {size,here,log}=saved,ids=seatIds(size)
  if(!hereOK(here,ids)||!Array.isArray(log)||!log.every(row=>roleOK(row,ids)))return
  if(v2)return {size,here,log,deckId:log.length?'legacy':decks[0].id,
    order:log.length?[0,1,2,3]:shuffled(decks[0].cards.length),roundStart:0}
  const {roundStart,deckId,order}=saved,pack=packs.get(deckId)
  if(!pack||!Number.isInteger(roundStart)||roundStart<0||roundStart>log.length||
    !Array.isArray(order)||order.length!==pack.length||new Set(order).size!==pack.length||
    !order.every(i=>Number.isInteger(i)&&i>=0&&i<pack.length))return
  return {size,here,log,deckId,order,roundStart}
}

// Scope comes from the public class code and date, or the standalone sample.
// The persisted shape is limited to numbered seats, selected pack, permutation,
// round boundary and outcome codes. No supplied card text or player names.
export function practiceLedger(scope='sample'){
  if(typeof scope!=='string'||!/^[a-z0-9_.-]{1,40}$/i.test(scope))throw Error('Invalid practice scope.')
  const key='sparkade.wd.practice.v3.'+scope
  const oldKey='sparkade.wd.practice.v2.'+scope
  let restored,available=true
  try{
    restored=restore(localStorage.getItem(key),false)||restore(localStorage.getItem(oldKey),true)
  }catch{available=false}
  let {size,here,log,deckId,order,roundStart}=restored||{
    size:6,here:seatIds(6),log:[],deckId:decks[0].id,
    order:shuffled(decks[0].cards.length),roundStart:0
  }
  let deck=order.map(i=>packs.get(deckId)[i])
  function persist(){
    if(!available||deckId==='custom')return
    try{
      localStorage.setItem(key,JSON.stringify({size,here,log,deckId,order,roundStart}))
    }catch{available=false}
  }
  // Persist the first shuffle even if the teacher refreshes before turn one.
  // Keep the v2 source untouched, including on write failure.
  persist()
  function current(){
    const scores={},people=seatIds(size).map((id,i)=>{
      scores[id]={Know:0,Speak:0}
      return {id,name:'Player '+(i+1)}
    })
    const records=log.map(([k,s,definition,sentence],n)=>{
      if(definition==='c'&&k!=='clue')scores[k].Know=1
      const delta=sentence==='c'?1:sentence==='w'?-1:0
      scores[s].Speak=Math.max(-1,Math.min(1,scores[s].Speak+delta))
      return {n,k:{pupil:k},s:{pupil:s},definition,sentence}
    })
    return {people,scores,records,custom:deckId==='custom',deckId,roundStart,here:here.slice(),
      deck:deck.map(({word,words})=>({word,words:words.slice()}))}
  }
  const update=()=>{persist();return current()}
  return {
    current,
    stored:()=>available&&deckId!=='custom',
    resize(n){
      if(log.length||!sizeOK(n))throw Error('Choose 1 to 60 players before the first turn.')
      size=n;here=seatIds(size)
      return update()
    },
    add(){
      if(size===60)return current()
      here.push('p'+(++size))
      return update()
    },
    attendance(list){
      if(!hereOK(list,seatIds(size)))throw Error('Choose each player once from the practice seats.')
      here=list.slice()
      return update()
    },
    reset(){
      log=[];roundStart=0;here=seatIds(size)
      return update()
    },
    chooseDeck(id,customText=''){
      if(log.length)throw Error('Reset practice before changing cards.')
      if(id==='custom'){
        // Keep the teacher's original order for editing and replay.
        deck=parseDeck(customText)
        order=[]
      }else{
        const pack=packs.get(id)
        if(!pack)throw Error('Choose a practice deck.')
        order=shuffled(pack.length)
        deck=order.map(i=>pack[i])
      }
      deckId=id
      return update()
    },
    rematch(){
      roundStart=log.length
      return update()
    },
    save(t,present){
      if(t?.n!==log.length)throw Error('This turn has changed. Check the current card.')
      const row=[t.k,t.s,t.definition,t.sentence]
      if(!(present instanceof Set)||present.size!==here.length||!here.every(id=>present.has(id))||
        !roleOK(row,here)||(t.k==='clue'&&here.length!==1))throw Error('Check attendance, roles and both results.')
      log.push(row)
      return update()
    },
    undo(){
      if(log.length>roundStart)log.pop()
      return update()
    }
  }
}
