import {createActors} from '../cast.js?v=18'
import {normalizeLook} from '../avatar.js?v=18'
import {casebook} from './casebook.js?book=1'

// Fictional rehearsal only. No school connection, identity, wallet or storage.
const article=document.querySelector('.rehearsal')
const size=article.querySelector('#size'),week=article.querySelector('#week')
const actors=createActors(article.querySelector('canvas'))
actors.update({...normalizeLook({base:'boy',hair:0,outfit:0,pin:'star',jacket:'#153460'}),
  x:.335,y:.904,size:.77,showChild:true,showPet:true,pet:'dragon',stage:1,
  scene:'wardrobe',closeUp:true,reducedMotion:true,moving:false,action:'idle'})
const loading=article.querySelector('#loading')
const deadline=Date.now()+20000
function paint(){
  loading.hidden=actors.frame(0,440,344)===Infinity
  if(loading.hidden)return
  if(Date.now()<deadline)setTimeout(paint,140)
  else loading.textContent='Portrait unavailable. Try reloading this page.'
}
paint()
let book
function reset(){
  article.querySelector('dialog')?.remove()
  const roster=Array.from({length:Number(size.value)},(_,i)=>i)
  book=casebook(article,{seat:0,roster})
  week.onchange()
}
week.onchange=()=>book.update(Number(week.value),'Prism Dragon')
size.onchange=reset
reset()
