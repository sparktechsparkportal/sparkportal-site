// The teacher desk remains in the first window. Only send the fields the class can see.
export function displayView(cls){
 const match=cls.students.findIndex(s=>s.studentId===cls.focus?.studentId);
 const students=cls.students.map((s,i)=>{
  const av=s.avatarV2;
  return {
   studentId:'seat'+i,name:String(s.name).slice(0,30),
   look:/^\d{9}$/.test(s.look)?s.look:undefined,
   avatarV2:av?{body:av.body,hair:av.hair,outfit:av.outfit}:undefined,
   market:{dress:(s.market?.dress||[]).filter(id=>typeof id==='string'&&id.startsWith('mk-'))},
   previewLook:cls.demo?s.previewLook:undefined,
   companion:s.companion?{species:s.companion.species,stage:s.companion.stage}:undefined
  }
 });
 const g=cls.goal,a=cls.focus;
 const focus=a?.delta>0&&(match>=0||a.group)?{label:a.label,delta:a.delta,...(match>=0?{studentId:'seat'+match}:{group:a.group})}:null;
 return {code:cls.code,demo:!!cls.demo,goal:g&&{name:g.name,target:g.target,progress:g.progress},focus,students}
}
export function displayLink(){
 let win,snapshot;
 function send(){
  if(win&&!win.closed)win.postMessage({type:'sparkade:class',snapshot},location.origin)
 }
 function ready(e){
  if(win&&e.source===win&&e.origin===location.origin&&e.data?.type==='sparkade:ready')send()
 }
 function close(){
  window.removeEventListener('message',ready);snapshot=null;
  if(win&&!win.closed){send();win.close()}
  win=null
 }
 function update(cls,open=false){
  if(!cls){close();return}
  if(win?.closed)close();
  if(!win&&!open)return;
  const next=displayView(cls);
  if(!open&&!next.focus&&JSON.stringify(next)===JSON.stringify(snapshot))return true;
  snapshot=next;
  if(!win){
   window.addEventListener('message',ready);
   win=window.open('./display.html?v=10','_blank','popup,width=1280,height=800');
   if(!win){close();return false}
  }else{send();if(open)win.focus()}
  return true
 }
 return {update,close}
}
