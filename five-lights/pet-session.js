import {mountPupil} from './pupil-world.js?v=181';
import {openMarket} from './school-market.js?v=14';
import {openStudio} from './studio.js?v=181';
import {stage} from './show.js?v=181';
import {decorateCastle} from './castle-life.js?v=5';
import {createLookMemory} from './look-memory.js?v=18';

export async function mountPet(auth,root,{shared,active,dialog}){
 const memory=await createLookMemory(auth.studentId,{demo:!!auth.demo||shared});
 if(!active())return;
 let current=auth.board;
 const withLook=memory.withLook;
 const refresh=async()=>current=await auth.refresh();
 function studio(pet){
  return (s,done)=>{
   if(!active()||s.studentId!==auth.studentId)return;
   dialog(openStudio(withLook(s),{pet,shared,practice:!!auth.demo,remembered:memory.remembered(pet),
    apply:(value,opts)=>memory.apply(pet,value,shared?{}:opts),close:(_ok,msg)=>{
     dialog(null);if(active())done(current,msg)
   }}))
  }
 }
 function dressedStage(canvas,s,opts){
  const actor=stage(canvas,withLook(s),opts);
  return {...actor,update:(next,options)=>actor.update(withLook(next),options)}
 }
 function market(board,run,fetch,done){
  dialog(openMarket(board,run,fetch,updated=>{
   dialog(null);if(!active())return;if(updated)current=updated;done(updated)
  }))
 }
 return mountPupil(root,{...auth,signature:memory.signature,shared,refresh,withLook,stage:dressedStage,petStudio:studio(true),wardrobe:studio(false),market,decorateCastle})
}
