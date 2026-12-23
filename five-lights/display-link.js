import {normalizeLook} from './avatar.js?v=18';
import {gearFor} from './look-memory.js?v=18';
// The teacher desk remains in the first window. Only send the fields the class can see.
export function displayView(cls){
 if(cls.paused)return {paused:true}
 if(cls.qr)return {qr:true,code:cls.demo?'':String(cls.code),demo:!!cls.demo}
 const match=cls.students.findIndex(s=>s.studentId===cls.focus?.studentId);
 const students=cls.students.map((s,i)=>{
  const av=s.avatarV2;
  return {
   studentId:'seat'+i,name:String(s.name).slice(0,30),
   look:/^\d{9}$/.test(s.look)?s.look:undefined,
   avatarV2:av?{body:av.body,hair:av.hair,outfit:av.outfit}:undefined,
   market:{dress:(s.market?.dress||[]).filter(id=>typeof id==='string'&&id.startsWith('mk-'))},
   previewLook:s.previewLook?normalizeLook(s.previewLook):undefined,
   petGear:s.petGear?gearFor(s.petGear):undefined,
   companion:s.companion?{species:s.companion.species,stage:s.companion.stage}:undefined
  }
 });
 const g=cls.goal,a=cls.focus;
 const focus=a?.delta>0&&(match>=0||a.group)?{label:a.label,delta:a.delta,...(match>=0?{studentId:'seat'+match}:{group:a.group})}:null;
 return {code:cls.code,demo:!!cls.demo,goal:g&&{name:g.name,target:g.target,progress:g.progress},focus,students}
}
export function displayLink(){
 let win,snapshot,tick,observer,lastAction=0
 const touch=()=>{lastAction=Date.now()}
 function state(){
  return !win?'off':snapshot?.paused?'paused':snapshot?.qr?'qr':'live'
 }
 function send(){
  if(win&&!win.closed)win.postMessage({type:'sparkade:class',snapshot},location.origin)
 }
 function receive(e){
  if(!win||e.source!==win||e.origin!==location.origin)return
  if(e.data?.type==='sparkade:ready')send()
  if(e.data?.type==='sparkade:idle'&&snapshot&&!snapshot.paused){
   snapshot={paused:true};observer?.('paused')
  }
 }
 function pulse(){
  if(win?.closed)return close()
  if(win)win.postMessage({type:'sparkade:heartbeat',lastAction},location.origin)
 }
 function close(){
  clearInterval(tick)
  window.removeEventListener('message',receive)
  window.removeEventListener('pointerdown',touch,true)
  window.removeEventListener('keydown',touch,true)
  snapshot=null
  if(win&&!win.closed){send();win.close()}
  win=null;observer?.('off')
 }
 function update(cls,open=false){
  if(!cls){close();return}
  if(win?.closed)close()
  if(!win&&!open)return false
  if(snapshot?.paused&&!open&&!cls.paused)return false
  const next=displayView(cls)
  if(!open&&!next.focus&&JSON.stringify(next)===JSON.stringify(snapshot))return true
  snapshot=next;touch()
  if(!win){
   try{win=window.open('./display.html?v=181','_blank','popup,width=1280,height=800')}
   catch{close();return false}
   if(!win){close();return false}
   window.addEventListener('message',receive)
   window.addEventListener('pointerdown',touch,true)
   window.addEventListener('keydown',touch,true)
   tick=setInterval(pulse,10000)
  }else{send();if(open)win.focus()}
  observer?.(state())
  return true
 }
 update.watch=fn=>{observer=fn;observer(state())}
 return {update,close}
}
