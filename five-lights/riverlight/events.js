// Teacher-run events. Only the monthly casebook can outlive this document.
// Keep the authorized display labels and companions out of every game record.
import * as art from './art.js?rooms=4'
import {classCode} from './roster.js'
import {decks} from '../aurora/decks.js'
import {mount as activities,modes as games} from './activities.js?rooms=5'
import {mount as vault} from './vault.js?rooms=6'
import {mount as cup} from './cup.js?rooms=5'
import {mount as mission,isSolved} from './mission.js?rooms=3'
import {mount as starlight} from './starlight.js?rooms=4'

const events={activities,vault,cup,mission,starlight}
const modes=['rally','comet','heist','dragon','bolt','mystery'].map((id,i)=>({id,name:games[i][0]}))
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const caseSet=()=>({dojo:0,solved:[],attempts:[],caseIndex:0})
const visits=new Map()
let watching=false

export function openEvent(root,{mode,code,players,present,onLeave,onAttendance,sound,scope,portrait,lesson,arcade}){
 if(!Object.hasOwn(events,mode)||!classCode(code)||typeof scope!=='string'||!/^[a-f0-9]{64}$/i.test(scope)||
    !Array.isArray(players)||!players.length||players.length>10||players.some(p=>typeof p?.name!=='string'||!p.name.trim())||
    !Array.isArray(present)||!present.length||new Set(present).size!==present.length||
    present.some(id=>!Number.isInteger(id)||id<0||id>=players.length))throw Error('Check class and attendance')
 const ids=present.slice()
 const date=new Date(Date.now()+9*3600000).toISOString().slice(0,10)
 if(arcade&&(lesson||!['activities','vault'].includes(mode)||!Number.isInteger(arcade.index)||
    !modes[arcade.index]||!Number.isInteger(arcade.deck)||!decks[arcade.deck]))throw Error('Unknown game')
 const key=scope+'|'+date+(lesson?'|'+lesson.slot+'|'+ids.join('.'):arcade?'|arcade|'+
    (mode==='vault'?'vault':arcade.index+'|'+arcade.deck):'')
 if(!visits.has(key))visits.set(key,{ship:lesson?.day===1,towerCases:caseSet(),shipCases:caseSet(),round:null,deck:0,mode:'rally'})
 const visit=visits.get(key)
 const state={
  players:players.map(({name,pet,stage,house},id)=>({id,name:lesson?'Seat '+(id+1):name,house:art.letters.includes(house)?house:null,
   pet:Number.isInteger(pet)&&pet>=0&&pet<5?pet:0,stage:Number.isInteger(stage)&&stage>=0&&stage<=5?stage:-1})),
  size:players.length,teams:[ids],teacher:{},date,sound:!!sound,round:visit.round,deck:visit.deck,mode:visit.mode
 }
 if(arcade&&mode==='activities'&&!state.round){
  state.mode=modes[arcade.index].id;state.deck=arcade.deck;state.arcLaunch=true
 }
 const link=new URL('./my.html',import.meta.url)
 link.searchParams.set('class',classCode(code))
 const {body}=document,previous=body.dataset.page,immersive=body.classList.contains('immersive')
 const toastNode=document.getElementById('toast')
 let disposed=false,teardown,toastTimer,recording,context
 function toast(message){
  if(disposed||!toastNode)return
  clearTimeout(toastTimer)
  toastNode.textContent=message;toastNode.classList.add('shown')
  toastTimer=setTimeout(clearToast,2800)
 }
 function clearToast(){
  clearTimeout(toastTimer)
  if(toastNode){toastNode.classList.remove('shown');toastNode.textContent=''}
 }
 function music(s,cue){
  if(disposed||!s.sound||cue!=='hatch'||document.hidden||arcade?.offline){recording?.pause();return}
  recording??=new Audio(new URL('./riverlight.mp3',import.meta.url).href)
  recording.volume=.4;recording.currentTime=33.7
  recording.play().catch(()=>{})
 }
 function quiet(){if(document.hidden)recording?.pause()}
 function chime(cue='tap'){
  if(disposed||!state.sound||document.hidden)return
  try{
   const audio=context??=new AudioContext(),t=audio.currentTime
   const tone=audio.createOscillator(),gain=audio.createGain(),length=cue==='tap'?.09:.35
   if(audio.state==='suspended')audio.resume().catch(()=>{})
   tone.frequency.value=({magic:820,good:590,egg:860,undo:350,tap:490}[cue]||550)
   tone.frequency.exponentialRampToValueAtTime(tone.frequency.value*(cue==='undo'?.6:1.09),t+length)
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.05,t+.01)
   gain.gain.exponentialRampToValueAtTime(.0001,t+length)
   tone.connect(gain);gain.connect(audio.destination);tone.start(t);tone.stop(t+length+.02)
  }catch{}
 }
 function save(){
  visit.round=state.round;visit.deck=state.deck;visit.mode=state.mode
  return true
 }
 const api={...art,state,arcade:!!arcade,lesson:!!lesson,decks:lesson?[lesson.deck]:decks,modes,escape,go,save,toast,chime,music,
  eventScope:scope,eventMemory:visit,classLabel:lesson?'Speaking practice':escape(classCode(code)),studentLink:escape(link.href),
  hero:(p,px)=>lesson?art.crest(art.letters[p.id%5],px):portrait(p.id,px),roleName:id=>escape(state.players[id].name),
  present:()=>ids.slice(),daily:()=>visit.ship?visit.shipCases:visit.towerCases,
  immersive:on=>body.classList.toggle('immersive',!!on)}
 function close(){
  if(disposed)return
  disposed=true
  teardown?.();teardown=null
  document.removeEventListener('visibilitychange',quiet)
  recording?.pause();context?.close().catch(()=>{})
  for(const day of [visit.towerCases,visit.shipCases]){
   // Never resume a timed bonus halfway through with a different word.
   const g=day.vault
   if(day.custom&&g&&(g.phase==='bonus'||g.extra&&g.phase==='sentence')){
    g.phase='invite';g.extra=false
   }
   if(day.custom&&g?.phase==='score'&&g.extra)g.returnPhase='invite'
   delete day.custom;delete day.cue
  }
  clearToast();root.replaceChildren()
  body.classList.toggle('immersive',immersive)
  if(previous==null)delete body.dataset.page
  else body.dataset.page=previous
 }
 function go(page){
  if(disposed)return
  if(!Object.hasOwn(events,page)){
   close()
   if(page==='teacher')onAttendance()
   else onLeave()
   return
  }
  if(page==='starlight'&&!isSolved(api))page='mission'
  teardown?.();teardown=null
  clearToast();root.replaceChildren()
  body.dataset.page=page;api.immersive(true);window.scrollTo(0,0)
  try{teardown=events[page](root,api,page)}catch(error){close();throw error}
 }
 if(!watching){art.watchArt();watching=true}
 document.addEventListener('visibilitychange',quiet)
 go(mode)
 return close
}
