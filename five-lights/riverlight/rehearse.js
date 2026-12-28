// A public teaching rehearsal. No sign-in, real class lookups or award services.
import {sampleCode} from './sample.js'
import {openLessons} from './lesson.js?v=1'
const query=new URLSearchParams(location.search)
const seats=Number(query.get('seats'))
const stop=openLessons(document.getElementById('screen'),{
 mode:'lesson',rehearsal:true,code:sampleCode,scope:'f'.repeat(64),
 players:Array.from({length:10},(_,i)=>({name:'Seat '+(i+1),pet:i%5,stage:1})),
 present:Array.from({length:Number.isInteger(seats)&&seats>0&&seats<=10?seats:5},(_,i)=>i),
 demoDay:query.get('day')==='1'?0:query.get('day')==='2'?1:null,sound:false
})
window.addEventListener('pagehide',stop,{once:true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
