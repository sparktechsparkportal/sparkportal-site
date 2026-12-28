import {voyage} from './voyage.js?story=4'
import {createMirror} from './mirror.js?v=1'
const root=document.getElementById('screen')
const people=Array.from({length:3},(_,i)=>({name:'Traveler '+(i+1),stage:-1,pet:0,house:null}))
const mirror=createMirror(root)
const stop=voyage(root,{people,mirror,ids:[0,1,2],preview:true,projecting:new URLSearchParams(location.search).get('story')!=='0',
 leave:()=>location.assign(new URL('./#trail',import.meta.url)),
 save:(i,k)=>{people[i].house=k;return true}})
window.addEventListener('pagehide',stop,{once:true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
