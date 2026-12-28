// Owner-only, after the existing roster check. Store only the painted choices.
// Keep this browser's copy separate from one-visit ceremony changes.
import {normalizeLook} from '../avatar.js?v=18'
import {createMirror} from './mirror.js?v=3'

export async function avatarBook(cls,kids){
 const keys=await Promise.all(kids.map(async student=>{
  const bytes=new TextEncoder().encode(JSON.stringify(['riverlight:avatar:1',cls.classId,student.studentId]))
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  return 'riverlight.avatar.'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 }))
 const read=key=>{try{return localStorage.getItem(key)}catch{return undefined}}
 const original=keys.map(read)
 const portraits=original.map(value=>{
  try{
   const parsed=JSON.parse(value)
   if(parsed?.base!=='girl'&&parsed?.base!=='boy')return null
   return normalizeLook(parsed)
  }catch{return null}
 })
 return {
  get:i=>portraits[i],
  save(i,look){
   const key=keys[i]
   if(!key||read(key)!==original[i])return 'changed'
   const safe=look?normalizeLook(look):null
   const value=safe?JSON.stringify(safe):null
   try{
    if(safe)localStorage.setItem(key,value)
    else localStorage.removeItem(key)
    if(read(key)!==value)return 'unavailable'
   }catch{return 'unavailable'}
   original[i]=value;portraits[i]=safe
   return 'saved'
  }
 }
}

// Reuse the ceremony painter and wardrobe, without starting a ceremony.
export function avatarEditor(desk,{i,initial,school,popup,title,back,save,button,icon}){
 let mirror,saving=false,disposed=false
 function show(look){
  mirror?.dispose()
  mirror=createMirror(desk,{initial:()=>look})
  popup(title,`<div class="wardrobe">
   <div class="wardrobe-stage">
    <div class="wardrobe-preview" role="img" aria-label="Avatar preview">
     ${mirror.portrait(i,360)}
     <span role="status" class="glass-load">Loading preview…</span>
    </div>
   </div>
   <div class="glass-controls">${mirror.controls(i)}</div>
   <div class="wardrobe-actions">
    <div class="wardrobe-note">
     ${button('resetAvatar',icon('undo')+' Use school look','wardrobe-reset')}
     <small role="status" aria-live="polite">Saves only in this browser.</small>
    </div>
    <div>${button('cancelAvatar','Cancel','wardrobe-cancel')}${button('saveAvatar',icon('check')+' Save avatar','au-primary',true)}</div>
   </div>
  </div>`)
  mirror.paint()
  desk.querySelector('[data-glass=base][aria-pressed=true]')?.focus({preventScroll:true})
 }
 show(initial)
 function message(text){desk.querySelector('.wardrobe-note small').textContent=text}
 return {
  async handle(target){
   if(disposed||!desk.open||!desk.contains(target))return
   const control=target.closest('button')
   if(!control||control.disabled)return
   const id=control.dataset.do
   if(id==='cancelAvatar'||id==='close')return back()
   if(saving)return
   if(control.hasAttribute('data-glass')){
    mirror.change(control,i)
    if(control.dataset.glass==='tab')desk.querySelector('.glass-controls').scrollTop=0
   }else if(id==='resetAvatar'){
    show(school)
    message('School look preview. Save to apply.')
   }else if(id==='saveAvatar'){
    saving=true
    const look=mirror.look(i)
    const reset=JSON.stringify(look)===JSON.stringify(school)
    desk.querySelector('.glass-controls').inert=true
    desk.querySelector('[data-do=resetAvatar]').disabled=true
    control.disabled=true
    message('Checking class…')
    await save(reset?null:look)
   }
  },
  dispose(){disposed=true;mirror.dispose()}
 }
}
