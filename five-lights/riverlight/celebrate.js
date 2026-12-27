import {voyage} from './voyage.js?story=1'
import {hero} from './art.js'
const people=['Piper','Rowan','Sol'].map((name,i)=>({name,avatar:[1,2,7][i],stage:-1,pet:0,house:null}))
const stop=voyage(document.getElementById('screen'),{people,ids:[0,1,2],preview:true,projecting:new URLSearchParams(location.search).get('story')==='1',
 portrait:(i,px)=>hero(people[i],px),leave:()=>location.assign('./#trail'),
 save:(i,k)=>{people[i].house=k;return true}})
window.addEventListener('pagehide',stop,{once:true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
