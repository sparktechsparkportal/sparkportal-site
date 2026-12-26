// Teacher controls for the numbered-seat rehearsal. No school identities or remote calls.
const teamNames=['Amber','Sapphire','Jade','Ruby','Opal','Pearl','Cobalt','Topaz','Silver','Gold'];
const tabs=['Give XP','Attendance','Teams','Review'];
const days=['2027-01-11','2027-01-13'];
const reasons=['Contest winner','Project excellence','Essay of the month'];
const checks=['Spoke in a full sentence','Completed the homework','Explained the evidence','Read with expression','Recalled a definition'];
const details=['Speak in a full sentence','Complete the homework','Explain the evidence','Read with expression','Recall a definition'];
const range=n=>Array.from({length:n},(_,i)=>i);
const label=d=>new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
const clone=o=>JSON.parse(JSON.stringify(o));
const dayKeys=['size','present','teams','deck','mode','turns','coverage'];
const active=s=>range(s.size).filter(i=>s.present[i]);
const count=n=>n+' turn'+(n===1?'':'s');
const changed=(before,after)=>before.some((id,i)=>id!==after[i]);
function shuffled(ids) {
 const a=[...ids];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 if(a.length>1&&!changed(ids,a))a.push(a.shift());
 return a;
}
function group(ids,n) {
 const teams=range(Math.min(ids.length,Math.max(1,n))).map(()=>[]);
 ids.forEach((id,i)=>teams[i%teams.length].push(id));
 return teams;
}
function synchronize(s) {
 const seen=new Set(),ids=active(s);
 let teams=s.teams.map(t=>t.filter(i=>ids.includes(i)&&!seen.has(i)&&seen.add(i))).filter(t=>t.length);
 const missing=ids.filter(i=>!seen.has(i));
 for(const id of missing){
  if(!teams.length||s.teacher.individual)teams.push([id]);
  else teams.reduce((a,b)=>a.length<=b.length?a:b).push(id);
 }
 s.teams=teams;
}
export function mount(root,api) {
 const state=api.state,T=state.teacher;
 T.records??=[];T.snapshots??={};T.skill??=0;T.tab??=0;
 state.turns??=range(10).map(()=>0);state.coverage??=[];
 synchronize(state);
 const iz=api.icon,e=x=>api.escape(String(x)),players=state.players;
 const crew=()=>active(state),ids=()=>range(state.size),student=i=>e(players[i].name);
 const recent=()=>T.records.filter(r=>r.day===state.date);
 const received=(i,kind)=>recent().find(r=>!r.undone&&r.id===i&&r.kind===kind);
 const xp=()=>api.skills[T.skill],seatTurn=i=>state.turns[i]||0;
 const pending=()=>crew().filter(i=>seatTurn(i)===Math.min(...crew().map(seatTurn)));
 let dialog=null,swap=null,lastTap=null;
 const btn=(action,text,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-t="'+action+'" '+attrs+'>'+text+'</button>';
 const iconbtn=(act,icon,name,cls='')=>btn(act,iz(icon),cls,'aria-label="'+name+'" title="'+name+'"');
 const opt=(k,text,val)=>'<option value="'+e(k)+'"'+(k===val?' selected':'')+'>'+e(text)+'</option>';
 const dropdown=(action,title,options,disabled=false)=>'<label class="td-select"><span>'+title+'</span><select aria-label="'+title+'" data-field="'+action+'" '+(disabled?'disabled':'')+'>'+options+'</select></label>';
 function empty(id){return '<p class="td-notice">'+e(id)+'</p>'}
 const portrait=(i,w=52)=>'<span class="td-portrait" style="width:'+w+'px" aria-hidden="true">'+api.hero(players[i],w)+'</span>';
 const eggAction=i=>{
  const fresh=players[i].stage<0,action=fresh?'egg-':'hatch-',name=fresh?'Give egg to '+student(i)+' and choose a house':'Hatch egg for '+student(i);
  return btn(action+i,iz('egg')+'<span>'+(fresh?'<i>Give </i>egg':'Hatch')+'</span>','td-egg','aria-label="'+name+'" title="'+name+'"');
 };
 const tier=i=>players[i].house?e(api.houses[players[i].house].name):'Choose a house';
 const shell=document.createElement('section');shell.className='auTeacher';shell.setAttribute('aria-label','Teacher practice');
 root.replaceChildren(shell);
 function dismiss(){
  if(!dialog)return;
  const old=dialog;dialog=null;old.close();old.remove();
 }
 function popup(title,content,focus){
  dismiss();
  const d=dialog=document.createElement('dialog');d.className='td-modal';d.setAttribute('aria-labelledby','td-title');
  d.innerHTML='<div class="td-line"><h2 id="td-title">'+title+'</h2>'+iconbtn('close','close','Close')+'</div>'+content;
  shell.append(d);d.addEventListener('cancel',evt=>{evt.preventDefault();dismiss()});d.showModal();if(focus)d.querySelector(focus)?.focus();
 }
 function store(text,tone='tap',focus=''){
  const saved=api.save();api.chime(tone);draw(focus);
  if(saved!==false&&text)api.toast(text);
  else if(saved===false)api.toast('This visit only. Saving is unavailable.');
 }
 function top(){
  const n=crew().length,ongoing=state.round;
  const title=api.modes.find(m=>m.id===state.mode)?.name||'Activity';
  const remain=ongoing&&Number.isFinite(ongoing.remaining)?' · '+Math.ceil(ongoing.remaining/60000)+' min left':'';
  return '<div class="td-heading"><div><span class="td-kicker">Teacher desk</span><h1>'+e(state.classCode)+' <span>· '+label(state.date)+'</span></h1></div>'+btn('history',iz('clock')+'History','td-ghost')+'</div>'+
   '<div class="td-board"><div class="td-plan"><div class="td-line"><h2>'+e(title)+'</h2>'+iconbtn('settings','settings','Lesson settings','td-small')+'</div>'+
   '<p>'+e(api.decks[state.deck].name)+' · '+state.coverage.length+'/15 words'+remain+'</p></div>'+
   '<div class="td-launch">'+btn('launch',iz('play')+(ongoing?'Resume activity':'Start activity'),'td-main',n?'':'disabled')+'</div></div>'+
   (n?'':empty('Mark a seat present to start.'))+
   '<nav class="td-tabs" aria-label="Lesson controls">'+tabs.map((x,i)=>btn('tab-'+i,x+(i===1?' <span>'+n+'/'+state.size+'</span>':''),'','aria-pressed="'+(i===T.tab)+'"')).join('')+'</nav>';
 }
 function awards(){
  const n=crew().length;const light=xp(),awarded=crew().filter(i=>received(i,light)).length;
  return '<div class="td-skills" role="group" aria-label="Choose a Light">'+api.skills.map((l,i)=>btn('skill-'+i,e(l),'td-skill','aria-pressed="'+(T.skill===i)+'"')).join('')+'</div>'+
   '<div class="td-caption"><span>'+details[T.skill]+'</span><b>'+awarded+'/'+n+' checked</b></div>'+
   '<div class="td-cards">'+ids().map(i=>{
    const p=players[i],absent=!state.present[i],r=received(i,light);
    return '<article class="td-seat'+(absent?' is-away':'')+'">'+portrait(i)+'<div class="td-info"><b>'+student(i)+'</b><span>'+(absent?'Absent':count(seatTurn(i)))+'</span></div>'+
     (absent?btn('mark-'+i,'Arrived','td-action','aria-label="Mark '+student(i)+' present"'):
       btn(r?'undo-'+r.key:'xp-'+i,iz(r?'check':'plus')+(r?'Done':'1 XP'),'td-action'+(r?' is-done':''),'aria-label="'+(r?'Undo ':'Give ')+light+' XP for '+student(i)+'"'))+
     (absent||p.stage>=1?'':eggAction(i))+
     (absent?'':iconbtn('student-'+i,'award','Sparkles and profile for '+student(i),'td-person'))+'</article>';
   }).join('')+'</div>'+
   '<p class="td-foot">'+iz('light')+(awarded?'Tap Done to undo a check. ':'')+'Each Light earns one XP per lesson. Activities count separately.</p>';
 }
 function attendance(){
  return '<div class="td-line td-space">'+dropdown('size','Class size',range(10).map(i=>opt(i+1,(i+1)+' seat'+(i?'s':''),state.size)).join(''),!!state.round)+
   btn('all',iz('check')+'All present','td-muted')+'</div><p class="td-copy">Tap a seat to mark an absence or a late arrival.</p>'+
   '<div class="td-attendance">'+ids().map(i=>btn('mark-'+i,portrait(i,44)+'<strong>'+student(i)+'</strong><span>'+ (state.present[i]?iz('check')+'Present':'Absent')+'</span>','td-roll','aria-pressed="'+state.present[i]+'" aria-label="'+student(i)+(state.present[i]?' present':' absent')+'"')).join('')+'</div>'+
   (state.round?empty('Class size is fixed for this round. Attendance can change at any time.'):'');
 }
 function teamView(){
  const n=crew().length;
  if(!n)return empty('Mark seats present to build teams.');
  return '<div class="td-line td-space">'+dropdown('teams','Groups',range(n).map(i=>opt(i+1,i===0?'One crew':i===n-1?'Solo teams':(i+1)+' teams',state.teams.length)).join(''))+
   btn('shuffle','Shuffle','td-muted',n===1?'disabled':'')+'</div>'+
   '<p class="td-copy" aria-live="polite">'+(swap===null?'Tap two seats to swap them. Dragging is optional.':student(swap)+' selected. Tap a second seat or a team to move.')+'</p>'+
   '<div class="td-teamgrid">'+state.teams.map((members,k)=>'<section class="td-group" data-group="'+k+'"><div class="td-line"><h3>'+(members.length===1?'Solo · '+(k+1):state.teams.length===1?'Class':teamNames[k])+'</h3>'+
    (swap!==null&&!members.includes(swap)&&state.teams.find(m=>m.includes(swap))?.length>1?btn('move-'+k,'Move here','td-muted'):'<span>'+members.length+'</span>')+'</div>'+
    members.map(i=>btn('swap-'+i,portrait(i,42)+student(i)+(swap===i?iz('check'):''),'td-chip','draggable="true" aria-pressed="'+(swap===i)+'"')).join('')+'</section>').join('')+'</div>';
 }
 function houses(){
  const here=crew(),ready=here.filter(i=>players[i].house),next=here.find(i=>players[i].stage<0);
  if(!here.length)return '';
  return '<h2 class="td-sub">House ceremony</h2><p class="td-copy">'+ready.length+' of '+here.length+' present seats have joined a house.</p>'+
   '<div class="td-houses">'+Object.entries(api.houses).map(([key,h])=>{
    const members=ready.filter(i=>players[i].house===key);
    return '<div>'+api.crest(key,40)+'<span><b>'+e(h.name)+'</b>'+(members.length?members.map(student).join(', '):'No seats yet')+'</span></div>';
   }).join('')+'</div>'+(next===undefined?'':btn('egg-'+next,iz('egg')+'Give egg to '+student(next),'td-muted td-next'));
 }
 function review(){
  const minimum=pending(),wordList=api.decks[state.deck].words;
  const caption=!minimum.length?'No one is marked present.':minimum.length===crew().length?'Everyone has had the same number of turns.':'Fewest turns · '+minimum.map(student).join(', ');
  return '<h2>Speaking turns</h2><p class="td-copy">'+caption+'</p>'+
   '<div class="td-review">'+crew().sort((a,b)=>seatTurn(a)-seatTurn(b)).map(i=>'<div class="td-turn">'+portrait(i,40)+'<b>'+student(i)+'</b><meter aria-label="'+student(i)+' turns" min="0" max="'+Math.max(1,...crew().map(seatTurn))+'" value="'+seatTurn(i)+'"></meter><span>'+count(seatTurn(i))+'</span></div>').join('')+'</div>'+houses()+
   '<h2 class="td-sub">Vocabulary · '+state.coverage.length+'/'+wordList.length+'</h2><div class="td-tags">'+wordList.map(([w],i)=>'<span class="'+(state.coverage.includes(i)?'is-seen':'')+'">'+(state.coverage.includes(i)?iz('check')+'<span class="td-sr">Used </span>':'')+e(w)+'</span>').join('')+'</div><p class="td-foot">Checks show words used in the current Activity.</p>';
 }
 function draw(focus=''){
  dismiss();
  shell.innerHTML=top()+'<div class="td-paper">'+[awards,attendance,teamView,review][T.tab]()+'</div>'+
   '<p class="td-private">'+iz('lock')+'Teacher screen · Sample seats only</p>';
  if(focus)shell.querySelector('[data-t="'+focus+'"],[data-field="'+focus+'"]')?.focus({preventScroll:true});
 }
 function settings(){
  const locked=!!state.round;
  popup('Lesson settings',(locked?empty('Resume the activity to finish this round before changing the lesson.'):'')+
   '<div class="td-stack">'+dropdown('date','Practice lesson',days.map(d=>opt(d,label(d)+' 2027',state.date)).join(''),locked)+
   dropdown('mode','Activity',api.modes.map(m=>opt(m.id,m.name,state.mode)).join(''),locked)+
   dropdown('deck','Vocabulary',api.decks.map((d,i)=>opt(i,d.name,state.deck)).join(''),locked)+
   '<p class="td-copy">'+api.decks[state.deck].words.map(a=>e(a[0])).join(' · ')+'</p></div>'+
   '<p class="td-foot">These dates and word sets are for rehearsal.</p>'+btn('close','Done','td-main'));
 }
 function configure(key,value){
  if(state.round||state[key]===value)return;
  if(key==='date'){
   T.snapshots[state.date]=Object.fromEntries(dayKeys.map(k=>[k,clone(state[k])]));
   const snapshot=T.snapshots[value];
   state.date=value;
   if(snapshot)Object.assign(state,clone(snapshot));
   else {
    state.coverage=[];state.turns=range(10).map(()=>0);
    state.present=range(10).map(i=>i<state.size);synchronize(state);
   }
   T.individual=state.teams.length===crew().length&&crew().length>1;
  }else if(key==='deck'){
   state.deck=value;state.coverage=[];state.turns=range(10).map(()=>0);
  }else state.mode=value;
  if(state.selected>=state.size)api.pick(crew()[0]??0);
  swap=null;store('Practice plan updated');settings();dialog.querySelector('[data-field="'+key+'"]').focus();
 }
 function panel(i){
  const p=players[i];
  const used=received(i,'sparkle');
  popup(student(i),'<div class="td-bio">'+portrait(i,78)+'<div><b>'+tier(i)+'</b><p>'+iz('sparkle')+p.balance+' Sparkles</p></div>'+api.pet(p,64)+'</div>'+
   '<div class="td-stats">'+api.skills.map(l=>'<span><b>'+p.lights[l]+'</b>'+e(l)+'</span>').join('')+'</div>'+
   (p.stage<1?btn((p.stage<0?'egg-':'hatch-')+i,iz('egg')+(p.stage<0?'Give egg':'Hatch egg'),'td-muted'):'')+
   '<h3 class="td-sub">Major achievement</h3>'+
   (used?empty('A distinction was already given this lesson.'):'<div class="td-stack">'+dropdown('reason','Reason',reasons.map((t,i)=>opt(i,t,0)).join(''))+btn('reward-'+i,iz('sparkle')+'Award one Sparkle','td-main')+'</div>')+
   btn('check-'+i,'Private deduction','td-warning',p.balance<1?'disabled':''));
 }
 function deduction(i){
  popup('Private deduction','<p class="td-copy">Take one Sparkle from '+student(i)+'? Pet growth and Five Lights stay intact. Only this teacher screen shows the deduction.</p>'+
   '<div class="td-line td-space">'+btn('close','Cancel','td-muted')+btn('minus-'+i,'Take one Sparkle','td-warning')+'</div>');
 }
 function updateGrowth(p){
  p.peak=Math.max(p.peak,p.balance);
  if(p.stage>0)p.stage=Math.max(p.stage,1+Math.min(4,Math.floor(p.peak/25)));
 }
 function receipt(i,kind,amount,reason){
  if(!state.present[i])return;
  const p=players[i];
  if(kind!=='deduction'&&received(i,kind))return;
  if(kind==='sparkle'||kind==='deduction'){
   if(p.balance+amount<0)return;
   p.balance+=amount;updateGrowth(p);
  }else p.lights[kind]+=amount;
  const key=T.serial=(T.serial||0)+1;
  T.records.unshift({key,id:i,kind,amount,reason,day:state.date});
  const text=kind==='deduction'?'Private adjustment recorded':kind==='sparkle'?'One Sparkle awarded':'+1 '+kind+' XP';
  store(players[i].name+' · '+text,kind==='deduction'?'tap':'good',kind==='sparkle'||kind==='deduction'?'student-'+i:'undo-'+key);
 }
 function undo(key,fromLog=false){
  const rec=recent().find(r=>r.key===key&&!r.undone);
  if(!rec)return;
  const p=players[rec.id];
  if(api.skills.includes(rec.kind)){
   if(p.lights[rec.kind]<rec.amount){api.toast('Finish the activity retry before undoing this XP.');return}
   p.lights[rec.kind]-=rec.amount;
  }
  else{
   if(p.balance-rec.amount<0){api.toast('That Sparkle has been spent.');return}
   p.balance-=rec.amount;updateGrowth(p);
  }
  rec.undone=true;store('Undone for '+p.name,'undo','xp-'+rec.id);
  if(fromLog)log();
 }
 function log(){
  popup('Teacher history','<p class="td-copy">'+label(state.date)+' · Manual changes only</p><div class="td-log">'+(recent().map(r=>'<div><span><b>'+student(r.id)+' · '+(r.kind==='deduction'?'−1 Sparkle':r.kind==='sparkle'?'+1 Sparkle':e(r.kind)+' XP')+'</b><br>'+e(r.reason)+'</span>'+(r.undone?'<strong>Undone</strong>':btn('revert-'+r.key,iz('undo')+'Undo','td-muted','aria-label="Undo '+e(r.kind)+' for '+student(r.id)+'"'))+'</div>').join('')||empty('Give XP or award a distinction to see it here.'))+'</div>');
 }
 function adjust(from,to,drop=false){
  if(!crew().includes(from))return;
  const team=state.teams.find(a=>a.includes(from));
  if(drop){
   const dest=state.teams[to];
   if(!dest||team===dest||team.length<2)return;
   team.splice(team.indexOf(from),1);dest.push(from);
  }else{
   if(!crew().includes(to))return;
   state.teams=state.teams.map(a=>a.map(i=>i===from?to:i===to?from:i));
  }
  swap=null;store('Teams updated','tap','swap-'+from);
 }
 function click(ev){
  const b=ev.target.closest('[data-t]');if(!b||b.disabled)return;
  const [action,index]=b.dataset.t.split('-'),i=Number(index);
  // A quick double-tap can land on the replacement Undo or attendance button.
  if(lastTap?.action==='mark'&&ev.detail&&ev.timeStamp-lastTap.at<380&&
     Math.hypot(ev.clientX-lastTap.x,ev.clientY-lastTap.y)<22)return;
  if(['xp','undo','mark'].includes(action)){
   const id=action==='undo'?recent().find(r=>r.key===i)?.id:i;
   const key=[T.tab,T.skill,id].join('-');
   if(lastTap?.key===key&&ev.timeStamp-lastTap.at<380&&
     (ev.detail>1||ev.pointerType==='touch'||(ev.detail&&lastTap.action==='mark'&&action==='xp')))return;
   lastTap={key,at:ev.timeStamp,action,x:ev.clientX,y:ev.clientY};
  }else lastTap=null;
  switch(action){
   case 'tab':T.tab=i;swap=null;store('', 'tap',b.dataset.t);break;
   case 'skill':T.skill=i;store('', 'tap',b.dataset.t);break;
   case 'student':panel(i);break;
   case 'close':dismiss();break;
   case 'settings':settings();break;
   case 'history':log();break;
   case 'egg':case 'hatch':dismiss();api.pick(i);api.go(action==='egg'?'sort':'hatch');break;
   case 'launch':if(crew().length){state.arcLaunch=true;api.go('activities')}break;
   case 'xp':receipt(i,xp(),1,checks[T.skill]);break;
   case 'reward':receipt(i,'sparkle',1,reasons[Number(dialog.querySelector('select').value)]);break;
   case 'check':deduction(i);break;
   case 'minus':receipt(i,'deduction',-1,'Private correction');break;
   case 'undo':case 'revert':undo(i,action==='revert');break;
   case 'all':state.present=range(10).map(k=>k<state.size);synchronize(state);store('All seats present','tap','all');break;
   case 'mark':state.present[i]=!state.present[i];synchronize(state);store(players[i].name+(state.present[i]?' is present':' is absent'),'tap','mark-'+i);break;
   case 'swap':if(swap===null||swap===i){swap=swap===i?null:i;draw('swap-'+i)}else adjust(swap,i);break;
   case 'move':if(swap!==null)adjust(swap,i,true);break;
   case 'shuffle':{
    const order=shuffled(state.teams.flat());state.teams=state.teams.map(t=>order.splice(0,t.length));
    swap=null;store('Seats shuffled','tap','shuffle');break;
   }
  }
 }
 function change(ev){
  const key=ev.target.dataset.field,value=ev.target.value,n=Number(value);
  if(key==='size'&&!state.round&&n>=1&&n<=10){
   state.present=range(10).map(k=>k<n&&(k>=state.size||state.present[k]));
   state.size=n;synchronize(state);
   if(state.selected>=n)api.pick(crew()[0]??0);
   store('Class size changed','tap','size');
  }else if(key==='teams'){
   state.teams=group(crew(),n);T.individual=n===crew().length&&n>1;swap=null;store('Teams updated','tap','teams');
  }else if(['date','mode','deck'].includes(key))configure(key,key==='deck'?n:value);
 }
 shell.addEventListener('click',click);shell.addEventListener('change',change);
 shell.addEventListener('dragstart',ev=>{
  const t=ev.target.closest('.td-chip');if(!t)return;
  ev.dataTransfer.setData('application/x-spark-seat',t.dataset.t.slice(5));ev.dataTransfer.effectAllowed='move';
 });
 shell.addEventListener('dragover',ev=>{if(ev.target.closest('.td-group')&&ev.dataTransfer.types.includes('application/x-spark-seat'))ev.preventDefault()});
 shell.addEventListener('drop',ev=>{
  const g=ev.target.closest('.td-group');
  if(!g||!ev.dataTransfer.types.includes('application/x-spark-seat'))return;
  ev.preventDefault();
  const f=+ev.dataTransfer.getData('application/x-spark-seat'),r=ev.target.closest('.td-chip');
  if(r)adjust(f,+r.dataset.t.slice(5));else adjust(f,+g.dataset.group,true);
 });
 draw();
 return ()=>{dismiss();shell.remove()};
}
