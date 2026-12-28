import {fitArtwork,stillFrame} from './density.js?v=1'
import {createActors} from '../cast.js?v=18'
import {normalizeLook,hairNames,outfits,colors,names,pinOptions,pinNames,glassOptions,glassNames} from '../avatar.js?v=18'

// Each visit owns its drafts. Only the confirmed look goes back to the open
// courtyard. The mirror never receives a student record or writes to school.
const sections=['Me','Hair','Outfit','Magic']
const fields=[
 ['base','skin','glasses'],
 ['hair','hairColor','fringe'],
 ['outfit','jacket','neck'],
 ['pin','tie']
]
const options={
 base:['Character',['Boy','Girl'],['boy','girl']],
 skin:['Skin tone',names.skin],
 glasses:['Glasses',glassNames,glassOptions],
 hairColor:['Hair color',names.hairColor,colors.hairColor],
 fringe:['Bangs',['Natural','Soft','Swept','Curly','Loose'],['natural','soft','sweep','curly','loose']],
 outfit:['Clothes',outfits],
 jacket:['Color',names.jacket,colors.jacket],
 neck:['Collar',['None','Bow','Scarf','Buckle'],['none','ascot','scarf','buckle']],
 pin:['Hair charm',pinNames,pinOptions],
 tie:['Hair ties',['None','Ribbon','Sun','Leaf'],['none','ribbon','sun','leaf']]
}
function field(k,look){
 const [title,labels,values]=k==='hair'?['Hair style',hairNames[look.base]]:options[k]
 const swatches=colors[k]
 return `<div class="glass-field" role="group" aria-label="${title}">
  <div>${title}</div><div class="glass-picks">
  ${labels.map((label,i)=>{
    const value=values?values[i]:i
    const swatch=swatches?` class="glass-color" style="--swatch:${swatches[i]}" aria-label="${label}" title="${label}"`:''
    return `<button data-glass="${k}" data-option="${i}" aria-pressed="${value===look[k]}"${swatch}>${swatches?'':label}</button>`
  }).join('')}
  </div></div>`
}
export function createMirror(root,{initial,accept,pet}={}){
 const styles=new Map()
 let timer,version=0
 function style(i){
  if(!styles.has(i))styles.set(i,{tab:0,look:normalizeLook(initial?.(i)||{})})
  return styles.get(i)
 }
 const portrait=(i,size)=>`<canvas class="glass-actor" data-glass-actor="${i}" width="400" height="400" style="width:${size}px" aria-hidden="true"></canvas>`
 function controls(i){
  const {tab,look}=style(i)
  return `<div class="glass-tabs" role="group" aria-label="Customize">
   ${sections.map((label,j)=>`<button data-glass="tab" data-option="${j}" aria-pressed="${j===tab}">${label}</button>`).join('')}
   </div><div class="glass-fields">${fields[tab].map(k=>field(k,look)).join('')}</div>`
 }
 function panel(i,header,label,lights){
  return `<section class="v-stage v-mirror">
   ${header}
   <div class="glass-woods">
    <div class="glass-frame" role="img" aria-label="My character">
     <div class="v-fire">${lights}</div>
     ${portrait(i,440)}
     <span role="status" class="glass-load">Opening the mirror…</span>
    </div>
   </div>
   <article tabindex="-1">
    <div class="v-label">House Ceremony · ${label}</div>
    <h1>Create <em>your character</em></h1>
    <div class="glass-controls">${controls(i)}</div>
    <footer><button data-voyage="ready" class="au-primary" disabled>This is me</button>
     <button data-voyage="guests" class="v-link">Switch traveler</button></footer>
    <small>Your look stays for this visit.</small>
   </article></section>`
 }
 function stop(){clearTimeout(timer);version++}
 function paint(){
  stop()
  const token=version
  const ready=root.querySelector('[data-voyage=ready],[data-do=saveAvatar]'),note=root.querySelector('.glass-load')
  if(ready)ready.disabled=true
  const actors=[...root.querySelectorAll('[data-glass-actor]')].map(canvas=>{
   const i=+canvas.dataset.glassActor,look=style(i).look
   const pair=canvas.closest('.v-person')&&pet?.(i)
   const actor=createActors(canvas)
   actor.update({...look,x:pair ? .325 : .5,y:.935,size:pair ? .67 : .87,
    showChild:true,showPet:!!pair,pet:pair?.species,stage:pair?.stage,petGear:pair?.gear,
    scene:'wardrobe',closeUp:true,reducedMotion:true,moving:false,action:'idle'})
   return {canvas,actor}
  })
  const start=performance.now()
  function tick(){
   if(token!==version)return
   clearTimeout(timer)
   let pending=false
   for(const item of actors){
    if(!item.done&&item.canvas.isConnected){
     item.done=stillFrame(item.actor)===Infinity
     if(!item.done)pending=true
    }
   }
   if(note)note.hidden=!pending
   if(ready)ready.disabled=pending
   if(pending&&performance.now()-start<18000)timer=setTimeout(tick,100)
   else if(pending&&note)note.textContent='Picture unavailable. Try a different style.'
  }
  let started=false
  for(const item of actors)fitArtwork(item.canvas,()=>{
   item.done=false
   if(started)tick()
  })
  started=true
  tick()
 }
 function change(button,i){
  const current=style(i),key=button.dataset.glass,n=Number(button.dataset.option)
  if(key==='tab')current.tab=n
  else{
   if(!fields[current.tab].includes(key))return
   const values=options[key]?.[2]
   current.look=normalizeLook({...current.look,[key]:values?values[n]:n})
  }
  const holder=root.querySelector('.glass-controls')
  holder.innerHTML=controls(i)
  holder.querySelector(`[data-glass="${key}"][data-option="${n}"]`)?.focus({preventScroll:true})
  if(key!=='tab')paint()
 }
 return {panel,portrait,controls,paint,change,look:i=>({...style(i).look}),confirm:i=>accept?.(i,{...style(i).look}),dispose(){stop();styles.clear()}}
}
