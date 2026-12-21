import {createActors,drawFaces} from './cast.js?v=5';
import {normalizeLook,renderPortrait} from './avatar.js';
import {fittingRoom} from './fitting.js?v=6';
import {schoolDoors} from './entry.js?v=6';
import {openStudio} from './studio.js?v=6';
// SPARKADE · The Five Lights. This adventure uses only a local, invented class.
const $=q=>document.querySelector(q), app=$('#app'),scene=$('#scene'),play=$('#play'),ui=$('#ui'),topbar=$('#top'),panel=$('#panel'),veil=$('#veil'),fx=$('#magic'),ctx=fx.getContext('2d');
const Rules=PointsCore.SPARKADE, pets=Rules.COMPANIONS, care=PointsCore.CARE;
const paths={
 castle:'<path d="M2 21V5h3v3h3V3l4-2 4 2v5h3V5h3v16h-7v-5a3 3 0 0 0-6 0v5H2ZM2 11h6m8 0h6M12 6v3"/>',
 paw:'<g stroke="none" fill="currentColor"><ellipse cx="4" cy="10" rx="2.6" ry="3.6" transform="rotate(-20 4 10)"/><ellipse cx="9" cy="5.5" rx="2.5" ry="3.7"/><ellipse cx="15.4" cy="5.5" rx="2.5" ry="3.7"/><ellipse cx="20" cy="10" rx="2.6" ry="3.6" transform="rotate(20 20 10)"/><path d="M4 18C4 15 9 10 12 10s8 5 8 8c0 6-5 3-8 3s-8 3-8-3Z"/></g>',
 hanger:'<path d="M9 6a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2L2.5 18c-1 .7-.5 2 1 2h17c1.5 0 2-1.3 1-2L12 10.8"/>',
 bag:'<path d="M4 8h16l1.6 13H2.4L4 8ZM8 11V6a4 4 0 0 1 8 0v5"/>',
 sound:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5ZM15 8a6 6 0 0 1 0 8m3.5-11.5a11 11 0 0 1 0 15"/>',
 mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5ZM16 9l6 6m0-6-6 6"/>',
 menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',check:'<path d="m4 12 5 5L20 6"/>',
 sparkle:'<path fill="currentColor" stroke="none" d="M12 0c1.2 9 2.8 10.5 12 12-9 1-10.7 3-12 12C10.7 15 9 13 0 12 9 10.6 10.8 9 12 0Z"/>',
 map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 moon:'<path d="M21 15a9.6 9.6 0 1 1-12-12 9 9 0 0 0 12 12Z"/>',
 drop:'<path d="M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Zm-3 13a3 3 0 0 0 2 3"/>',
 apple:'<path d="M12 8c-9-6-13 6-6 13 2 2 4 0 6 0s4 2 6 0c7-7 3-19-6-13Zm0 0c0-5 4-6 6-6 0 3-2 5-6 6ZM9 2l3 6"/>',
 heart:'<path d="M12 21C7 17 2 13 2 8A5 5 0 0 1 12 6 5 5 0 0 1 22 8C22 13 17 17 12 21Z"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 book:'<path d="M12 6C9 3 6 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v15"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="m9 4 1-2h4l1 2 2 1 3 0 2 4-2 2v2l2 2-2 4h-3l-2 1-1 2h-4l-1-2-2-1H4l-2-4 2-2v-2L2 9l2-4h3Z"/>',
 crown:'<path d="m2 6 5 5 5-8 5 8 5-5-3 13H5ZM5 16h14"/>',
 cap:'<path d="M4 14a8 8 0 0 1 16 0M2 14h19c0 7-9 4-19 2Z"/>',
 wizard:'<path d="m5 16 6-13 6 2-3 1 5 10M2 18q10-6 20 0c-2 5-18 5-20 0Z"/>'};
const I=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const coin='<img class="coin" src="star.svg" alt="">',trim='<i class="trim">'+coin+'</i>',line=(s)=>'<h1 class="title">'+trim+s+trim+'</h1>';
const B=(cmd,txt,style='sub',more='')=>'<button data-cmd="'+cmd+'" class="'+style+'" '+more+'>'+txt+'</button>',R=(cmd,icon,title)=>B(cmd,I(icon),'round','title="'+title+'" aria-label="'+title+'"');
const artwork=i=>'<canvas class="petArt" width="440" height="392" data-pet="'+i+'" aria-hidden="true"></canvas>';
const portrait=i=>'<div class="portrait">'+artwork(i)+'</div>';
const stamp=()=>new Date().toISOString(),clamp=(x,min,max)=>Math.max(min,Math.min(max,x)),KEY='five-lights-v1';
const rooms=['Lantern Garden','Moon Library','Waterfall Bridge','Observatory','Crown Hall'];
const tasks=['Word meanings','Grammar','Sentence building','Reading clues','Royal riddles'];
import {sample} from './show.js?v=6';
const names=sample.map(s=>s.name);
const newPupil=(id)=>({id,pet:null,hatchedAt:null,awards:[{points:18,at:stamp(),label:'Starting Sparkles'}],purchases:[],look:{...sample[id].previewLook},care:{},level:'starter',clear:[],runs:{},stats:{},journal:[],last:0});
let db={active:0,night:false,audio:false,players:names.map((n,i)=>newPupil(i)),ledger:[],version:1},saved=true;
try{let d=JSON.parse(localStorage.getItem(KEY));if(d?.version===1&&Array.isArray(d.players)&&[5,7].includes(d.players.length)){
 if(d.players.length===5){
   for(const a of d.ledger)if(a.who===5)a.who=names.length;
   d.players.push(newPupil(5),newPupil(6));
 }
 db=d;
}}catch{saved=false}
for (const pupil of db.players) {
  pupil.look=normalizeLook(pupil.look);
}
let p=db.players[db.active],choice=p.pet??0,page='select',modal='',level=p.level,actor=null,engine=null,canvas=$('#actors'),preview=false,previewStage=1,petIndex=choice;
let pos={x:.44,y:.87,dx:0,dy:0,moving:false},target=null,act='idle',actEnd=0,clock=0,activeRoom=0,phase='',feedback=false,miss=[],walk=false,teacherIndex=db.active;
const held=new Set(),save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));saved=true}catch{saved=false;notice('Storage is off. Progress lasts until you close this page.')}};
const wallet=(student=p)=>student.awards.reduce((s,a)=>s+(a.undone?0:a.points),0)-student.purchases.reduce((s,b)=>s+b.price,0);
const earned=(student=p)=>student.awards.reduce((s,a)=>s+(a.undone?0:Math.max(0,a.points)),0);
const growth=()=>Rules.growth({hatchedAt:p.hatchedAt,awards:p.awards,purchases:p.purchases,now:Date.now()});
let stage=growth().stage,lastFocus,toastTimer;
function notice(txt){let el=$('#toast');el.textContent=txt;el.classList.add('open');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('open'),2600)}
function animate(a,sec=1.4){act=a;actEnd=clock+sec}
function show(title,content,wide=false,key='dialog'){
 if(!modal)lastFocus=document.activeElement;
 modal=key;held.clear();target=null;pos.moving=false;veil.hidden=false;ui.inert=play.inert=topbar.inert=true;panel.className='frame'+(wide?' wide':'');
 panel.innerHTML=B('close',I('close'),'round x','aria-label="Close"')+'<h2 id="paneltitle">'+title+'</h2>'+content;
 for(const node of panel.querySelectorAll('.studentFace'))renderPortrait(node,db.players[Number(node.dataset.child)].look,'avatar');
 panel.scrollTop=0;panel.querySelector('.x').focus({preventScroll:true})
}
function close(){modal='';veil.hidden=true;ui.inert=play.inert=topbar.inert=false;panel.innerHTML='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null}
let audioEl=new Audio(),audioCtx,musicFile='';
audioEl.loop=true;audioEl.volume=.22;
function music(){
 if(!db.audio||document.hidden||page==='school'||page==='welcome'){audioEl.pause();return}
 const file=night()?'night':'day'; if(file!==musicFile){musicFile=file;audioEl.src='assets/audio/sparkade-'+file+'.mp3'}
 if(audioEl.paused)audioEl.play().catch(()=>{});
}
function chime(kind='tap'){
 if(!db.audio)return;
 try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();let t=audioCtx.currentTime;
 let notes={yes:[523,659,784,1047],no:[392,330],win:[523,659,784,988,1047,1318,1568],tap:[740],pick:[660,988],hop:[440,660]}[kind];
 notes.forEach((f,i)=>{let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),at=t+.083*i;osc.type='sine';osc.frequency.value=f;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.07,at+.019);gain.gain.exponentialRampToValueAtTime(.0001,at+.36);osc.connect(gain).connect(audioCtx.destination);osc.start(at);osc.stop(at+.39)})
 }catch{}
}
function night(){return page==='game'?[1,3,4].includes(activeRoom):page==='select'&&!preview?false:db.night}
function header(){
 if(page==='school'||page==='welcome'){topbar.replaceChildren();return}
 let ctrl=R('audio',db.audio?'sound':'mute',db.audio?'Mute sound':'Enable sound')+R('menu','menu','Game menu');
 const emblem='<div class="demo-id">'+B('classes','‹ Home','go-back')+B('change','<small>Sample · Switch</small><strong>'+names[db.active]+' ▾</strong>','exitDemo','aria-label="Switch sample player, now '+names[db.active]+'"')+'</div>';
 const tabs=[['home','castle','My Castle'],['companion','paw','Companion'],['wardrobe','hanger','Wardrobe'],['shop','bag','Shop']];
 const normal=emblem+'<nav aria-label="Castle">'+tabs.map(([id,icon,label])=>B(id,I(icon)+label,'navbtn'+(id===page||page==='select'&&id==='home'?' active':''))).join('')+'</nav><div class="rail">'+B('wallet',coin+'<b>'+wallet()+'</b><span>Sparkles</span>','pill','aria-label="Sparkles wallet"')+ctrl+'</div>';
 topbar.innerHTML=page==='game'?'<div class="rail">'+R('map','map','Castle map')+'<h3><small>Sample · '+names[db.active]+'</small><br>'+rooms[activeRoom]+'</h3></div><div id="progress"></div><div class="rail">'+ctrl+'</div>':normal;
 if(page==='game')progress();
}
function change(to){actEnd=0;if(modal)close();page=to;app.dataset.page=to;target=null;walk=false;held.clear();pos.moving=false;feedback=false;act='idle';ui.innerHTML=play.innerHTML=scene.innerHTML='';play.className='';scene.style.cssText='';scene.className='';canvas.style.visibility='hidden';actor=null;stage=growth().stage;header();music()}
const bg=(url)=>{scene.style.backgroundImage='url("assets/'+url+'")'};
const court=()=>bg(db.night?'court-night-v2.webp':'court-day-v2.webp');
function cardList(){return pets.map((s,i)=>B('pick:'+i,artwork(i)+'<span>'+s.name+'</span>'+(choice===i?'<i class="check">'+I('check')+'</i>':''),'card','aria-pressed="'+(choice===i)+'"')).join('')}
function select(){
 change('select');
 bg('palace.png');setActors('preview');
 ui.innerHTML='<section class="tray">'+line('Choose your companion')+'<div class="cards">'+cardList()+'</div><div class="launch">'+B('start',I('sparkle')+'Meet my pet'+I('sparkle'),'gold')+'</div></section>'+(preview?B('companion',I('paw')+'Preview growth','sub viewGrowth'):'');drawFaces()
}
function start(){
 if(wallet()<10){show('An egg needs 10 Sparkles','<p>Your teacher can award Sparkles in class. The egg itself is free.</p>'+B('teacher','Teacher demo','gold'));return}
 show('Meet your '+pets[choice].name,portrait(choice)+'<p>The castle has lost its five magic lights. Follow the clues to bring them back.</p><div class="row">'+['starter','explorer'].map((l,i)=>B('level:'+l,'<b>'+['Starter','Explorer'][i]+'</b><span>'+['Grades 1–2','Grades 4–5'][i]+'</span>','skill'+(level===l?' on':''),'aria-pressed="'+(level===l)+'"')).join('')+'</div><p class="muted">This free egg is for '+names[p.id]+' in the sample class. Once it hatches, you’ll stay a team.</p>'+B('hatch','Hatch & play','gold')+B('close','Choose another companion','textbtn'));drawFaces()
}
function hatch(){
 if(p.pet!==null||wallet()<10)return;
 p.pet=choice;p.hatchedAt=stamp();p.level=level;save();stage=1;chime('win');enter(0,true)
}
function home(){if(p.pet===null){select();return}change('home');court();setActors('lobby');animate('wave',1.25);
 const size=Math.min(.407,.59*innerWidth/innerHeight);
 pos={x:.5-size*innerHeight/innerWidth*.26,y:compact()?.76:.815,dx:0,dy:0,moving:false};
 play.className='live';phase='courtyard';
 const next=p.clear.length>=5?-1:p.clear.length;
 ui.innerHTML='<div class="sceneTitle"><div class="eyebrow">'+names[p.id]+' &amp; '+pets[p.pet].name+'</div><h1>My Castle</h1><div class="lights">'+rooms.map((r,i)=>'<span class="'+(p.clear.includes(i)?'lit':'')+'" title="'+r+'">'+coin+'</span>').join('')+'</div></div><div class="footbar row">'+B('map',I('map')+'Castle map')+B(next===-1?'festival':'enter:'+next,next===-1?'Royal celebration':(p.runs[next]?'Resume':'Explore')+' '+rooms[next],'gold')+B('companion',I('paw')+'My room')+'</div>'+R('night',db.night?'sun':'moon',db.night?'Daytime':'Nighttime').replace('class="round"','class="round corner"')
}
// Render the movable party independently from the painted locations.
let configType='',fitting;
function setActors(t){configType=t;actor=true;engine??=createActors(canvas)}
let friends, lastGreeting=-1;
function welcome(){
 change('welcome');bg('court-day-v2.webp');preview=false;friends=null;lastGreeting=-1;ui.scrollTop=0;
 ui.innerHTML=schoolDoors(I);
 const [boy,girl]=ui.querySelectorAll('.friends');
 friends=[createActors(boy),createActors(girl)];
 document.title='SPARKADE · Classes and students';
 welcomeActors(clock);
}
function welcomeActors(t){
 if(t-lastGreeting<.08)return;
 lastGreeting=t;
 const area=$('.welcomeArt');
 if(!area||!friends)return;
 const {clientHeight:h,clientWidth:w}=area;
 if(!h||!w)return;
 const size=Math.min(h*.78,w/2.06,455);
 const common={night:false,action:'idle',showChild:true,pet:'wolf',stage:1,scene:'wardrobe',size:size/h};
 friends[0].update({...common,...normalizeLook({base:'girl',outfit:2,pin:'star',skin:1,jacket:'#8e3f51'}),x:.5-.54*size/w,y:.874,showPet:false});
 friends[0].frame(t+1.8);
 friends[1].update({...common,...normalizeLook({base:'boy',outfit:1,hairColor:'#171421'}),x:.5-.54*size/w,y:.902,showPet:true});
 friends[1].frame(t);
}
function actors(t){
 if(page==='welcome'){welcomeActors(t);return}
 if(!engine||!actor)return;
 canvas.style.visibility='visible';
 const ratio=innerWidth/innerHeight, aspect=innerHeight/innerWidth;
 let v={x:.5,y:.84,size:.36,moving:false,dx:0,dy:0,action:clock<actEnd?act:'idle',pet:pets[p.pet??choice].id,stage:stage||1,night:night(),showPet:true,showChild:true,petGear:p.petGear,...p.look};
 if(configType==='studio'){
  const spot=$('.stageSpace');if(!spot||!fitting)return;
  const rect=spot.getBoundingClientRect(), pair=p.pet!==null;
  Object.assign(v,fitting.look);
  v.showPet=pair;
  v.y=(rect.top+.925*rect.height)/innerHeight;
  v.size=Math.min(rect.height*.782,rect.width/(pair?1.51:1.06),533)/innerHeight;
  v.x=(rect.left+rect.width*.5)/innerWidth-v.size*aspect*(pair?.255:0);
  if(v.action==='idle'&&pair&&t%13>11.5)v.action='pet';
 }else if(configType==='preview'){
  if(v.action==='idle'&&t%12>10.34&&t%12<11.5)v.action='pet';let r=scene.getBoundingClientRect();v.y=(r.top+r.height*.91)/innerHeight;v.size=Math.min(r.height/innerHeight*.76,ratio*.63);v.x=ratio<1.05?.5-v.size*aspect*.26:.36;
 }else if(configType==='lobby'){v={...v,...pos,size:Math.min(.235+(pos.y-.59)*.77,ratio*.59)}}
 else if(configType==='display'){
  const area=$('.model');if(!area)return;const r=area.getBoundingClientRect();v.x=(r.left+r.width*.5)/innerWidth;v.y=(r.top+r.height*.87)/innerHeight;v.size=Math.min(r.height*.72,r.width*.75)/innerHeight;
  v.showChild=page!=='companion';v.showPet=!v.showChild;v.stage=previewStage;v.pet=pets[petIndex].id;
  if(v.showChild)v.size*=.92;
  if(walk){v.x+=.18*Math.sin(t*2)*r.width/innerWidth;v.dx=Math.cos(t*2);v.moving=true}
 }else if(configType==='game'){
  v={...v,...pos,size:playerSize(pos.y)};
  if(phase==='win'){v.size=Math.min(.32,ratio*.51);v.x=.5-v.size*aspect*.27}if(phase==='hatch'){v.stage=0;v.showChild=false;v.x=.5;v.y=.82;v.size=Math.min(.315,ratio*.41)}
 }
 v.scene=page;v.playing=page==='game'||page==='home';
 engine.update(v);engine.frame(t)
}
const bits=[],sparks=Array.from({length:43},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.8+.33,f:Math.random()*3+1}));
function burst(x=.5,y=.55,n=36,color='#ffe896'){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)n=4;
 for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=40+Math.random()*165;bits.push({x:x*innerWidth,y:y*innerHeight,dx:s*Math.cos(a),dy:s*Math.sin(a)-69,color:i%3===0?'#fff3cf':color,age:0,end:Math.random()*.66+.68})}
}
function light(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x-r*.19,y-r*.19);ctx.lineTo(x,y-r*1.25);ctx.lineTo(x+r*.19,y-r*.19);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.19,y+r*.19);ctx.lineTo(x,y+r*1.25);ctx.lineTo(x-r*.19,y+r*.19);ctx.fill()
}
function particles(dt,t){
 const w=innerWidth,h=innerHeight;if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}ctx.clearRect(0,0,w,h);
 ctx.shadowBlur=0;
 for(let s of sparks){let fade=.5+.5*Math.sin(s.f+t*s.f*.67);ctx.globalAlpha=fade;let y=(1+(s.y-t*.012*s.r)%1)%1;if(page==='select'&&y>.56)continue;light((s.x+Math.sin(t*.35+s.f)*.008)*w,y*h,s.r*(.6+fade), '#ffedaa')}
 if(page==='select'){
  let r=scene.getBoundingClientRect(),k=Math.max(r.width/2098,r.height/749);
  for(let [x,y] of [[1087,231],[957,328],[1228,330],[673,335],[1692,290],[1095,602],[1496,160]]){
   const a=Math.sin(t*1.1+x)**14;ctx.globalAlpha=a;light((x-1049)*k+w/2,r.bottom-(749-y)*k*.82,16*a*k,'#fffbd0')
  }
 }
 for(let i=bits.length-1;i>=0;i--){let b=bits[i];b.age+=dt;if(b.age>=b.end){bits.splice(i,1);continue}b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=156*dt;ctx.globalAlpha=1-b.age/b.end;light(b.x,b.y,5*(1-b.age/b.end)+1,b.color)}
 ctx.globalAlpha=1;ctx.shadowBlur=0
}
function companion(){
 change('companion');petIndex=p.pet??choice;previewStage=stage||1;bg('dorm.jpg');scene.className='roomscene';setActors('display');petView()
}
function petView(){
 let s=pets[petIndex],own=p.pet!==null,now=growth(),live=own&&previewStage===stage;
 let stageText=previewStage===0?'Egg':s.stages[previewStage-1];
 let note=live?(now.growsTonight?'Grows into '+s.stages[now.tonightStage-1]+' at midnight in Seoul.':now.nextMark?'Next growth at '+now.nextMark+' Sparkles.':'Fully grown.'):(previewStage<2?'Your teacher can hatch a free egg at 10 Sparkles.':'Reach '+Rules.MARKS[previewStage-1]+' Sparkles to unlock this stage at the next Seoul midnight.');
 let steps=[0,1,2,3,4,5].map(i=>B('stage:'+i,i===0?'Egg':i,'slot'+(i===previewStage?' on':''),'aria-label="'+(i===0?'Egg':'Stage '+i)+'" aria-pressed="'+(i===previewStage)+'"')).join('');
 const actions=care.ACTIONS.map((k,i)=>B('care:'+k,I(['heart','drop','apple','paw'][i])+care.LABELS[k],'sub')).join('');
 ui.innerHTML='<div class="split"><div class="model"><div class="modelLabel">'+stageText+'</div></div><div class="pane frame"><div class="eyebrow">'+(live?'My room':'Growth preview')+'</div><h2>'+s.name+'</h2><div class="slots">'+steps+'</div><p>'+note+'</p>'+(live?B('gear','Style my pet','gold')+'<div class="actions">'+actions+'</div><p class="muted">Care is free and never changes growth.</p>':own?B('stage:'+stage,'Back to my companion','gold'):B('start','Choose '+s.name,'gold'))+B('home',own?'Back to castle':'See all companions','textbtn')+'</div></div>'
}
const hats=[['none','No aura',0],['cap','Rose petals',4],['wizard','Frost motes',8],['crown','Starlight',12]];
function owned(h){return h==='none'||p.purchases.some(v=>v.hat===h)}
function dress(mode){
 if(mode==='shop'){change('shop');court();setActors('display');closet();return}
 change('wardrobe');court();setActors('studio');
 fitting=fittingRoom(ui,p.look,p.pet!==null,hats.filter(([k])=>owned(k)),B,I,names[db.active]);
}
function closet(){
 const shop=hats.slice(1).map(([k,n,c])=>'<div class="item">'+'<span class="aura '+k+'">'+I('sparkle')+'</span><h3>'+n+'</h3>'+B((owned(k)?'equip:':'buy:')+k,owned(k)?p.look.hat===k?'Wearing':'Wear':coin+c,owned(k)?'sub':'gold',p.look.hat===k?'disabled':'')+'</div>').join('');
 ui.innerHTML='<div class="split"><div class="model"></div><div class="frame pane"><h2>Castle shop</h2><p class="muted">Choose a magical trail. Your wardrobe keeps every trail you buy.</p>'+shop+B('wardrobe','My wardrobe','sub')+'</div></div>'
}
function purchase(k,confirm=false){
 let item=hats.find(h=>h[0]===k);if(!item||owned(k))return;
 let [hat,n,price]=item;
 if(wallet()<price)return notice('You need '+(price-wallet())+' more Sparkles.');
 if(!confirm)return show('Buy the '+n+'?', '<p>Spend '+price+' Sparkles from '+names[p.id]+'’s sample wallet? You’ll have '+(wallet()-price)+' left.</p>'+B('pay:'+hat,'Buy & wear','gold')+B('close','Cancel','sub'));
 p.purchases.push({hat,price,at:stamp()});p.look.hat=hat;save();close();header();closet();animate('dance');chime('yes')
}
// The five castles share one movement model. Landing on a word opens its seal.
const chapterGoal=['Gather the light seeds','Catch the missing pages','Collect the rainbow drops','Find the wandering stars','Wake the royal stars'];
let run,coords=[],coins=[],collected=0,readyAt=0,lastFrame=0,festivalAt=0;
const compact=()=>innerWidth<740;
const playerSize=y=>Math.min(innerWidth/innerHeight*.267,.142+(y-.56)*.22);
function roll(i){
 const key=p.level+'-'+i;
 let history=p.stats[key]||[],pool=[0,1,2,3,4,5,6,7].filter(v=>!history.includes(v));
 for(let k=pool.length-1;k>0;k--){let v=Math.floor(Math.random()*(k+1));[pool[v],pool[k]]=[pool[k],pool[v]]}
 if(pool.length<3){let exclude=pool.slice();pool.push(...history.filter(v=>!exclude.includes(v)))}
 const order=pool.slice(0,3);p.stats[key]=[...history.filter(v=>!order.includes(v)),...order].slice(-5);
 return {order,index:0,gathered:0,level:p.level,first:0,errors:[],answered:false}
}
function progress(){
 let bar=$('#progress');if(!bar||!run)return;
 bar.innerHTML='<div class="lights" aria-label="'+run.index+' out of 3 seals">'+[0,1,2].map(i=>'<span class="'+(i<run.index?'lit':'')+'">'+coin+'</span>').join('')+'</div>'
}
function enter(i,hatching=false){
 if(p.pet===null||!rooms[i]||i>p.clear.length)return;
 activeRoom=i;
 run=p.runs[i]??=roll(i);p.last=i;
 change('game');setActors('game');save();
 if(i<4){scene.innerHTML='<svg class="crop" viewBox="'+[(i%2)*836+1,Math.floor(i/2)*470+1,833,467].join(' ')+'" preserveAspectRatio="xMidYMid slice"><image width="1672" height="941" href="assets/realms.png"/></svg>';scene.className='realm'}else bg('court-night-v2.webp');
 play.className='live';spawn();
 if(hatching){phase='hatch';ui.innerHTML='<div class="question"><div class="eyebrow">The Five Lights</div><h2>Your egg is glowing!</h2><p>Tap the egg to meet your '+pets[choice].name+'.</p></div><button class="egg" data-cmd="reveal" aria-label="Hatch egg"></button><div class="under">'+B('reveal','Tap to hatch','gold')+'</div>';return}
 continueRoom()
}
function reveal(){if(phase!=='hatch')return;burst(.5,.65,100);chime('win');animate('dance',1.8);continueRoom()}
function spawn(){pos={x:.445,y:.895,dx:0,dy:0,moving:false};target=null;held.clear()}
function continueRoom(){if(run.index>=3){victory();return}if(run.gathered<3){gather();return}ask()}
function gather(){
 phase='gather';feedback=false;coins=[];collected=run.gathered;
 const guide=compact()?'Tap the glowing objects.':'Walk with WASD or the arrow keys, or tap a glowing object.';
 ui.innerHTML='<div class="question"><div class="eyebrow">Quest '+(activeRoom+1)+' of 5</div><h2>'+chapterGoal[activeRoom]+'</h2><p>'+guide+'</p></div><div class="under"><div class="sign" id="find">'+coin+' '+collected+' / 3</div></div>';
 let icons=[coin,I('book'),I('drop'),coin,coin];
 let paths=[[[.19,.72],[.5,.63],[.78,.79]],[[.74,.70],[.4,.62],[.18,.81]],[[.32,.64],[.77,.79],[.14,.79]],[[.8,.68],[.15,.77],[.5,.64]],[[.65,.79],[.18,.67],[.78,.62]]];
 for(let i=collected;i<3;i++){
  let [x,y]=paths[activeRoom][i],el=document.createElement('button');el.dataset.cmd='get:'+i;el.className='orb';el.setAttribute('aria-label','Collect light '+(i+1));el.innerHTML=icons[activeRoom];play.append(el);coins.push({id:i,x,y,el})
 }
 setCoins()
}
function setCoins(){for(let o of coins){
 const drift=activeRoom===0?0:.026+.009*activeRoom;
 o.xx=o.x+drift*Math.sin(clock*(.7+activeRoom*.22)+o.id*2.5);o.yy=o.y+drift*.39*Math.sin(clock*1.9+o.id);
 o.el.style.left=o.xx*100+'%';o.el.style.top=o.yy*100+'%'
}}
function collect(o){
 if(!coins.includes(o))return;
 o.el.remove();coins=coins.filter(c=>c!==o);burst(o.xx,o.yy-.04,24);chime('pick');animate('jump',.75);
 if(target?.obj===o)target=null;
 collected++;run.gathered=collected;save();$('#find').innerHTML=coin+' '+collected+' / 3';
 if(collected===3){target=null;held.clear();pos.moving=false;phase='transition';readyAt=clock+.5}
}
function current(){return LESSONS[run.level][activeRoom][run.order[run.index]]}
function ask(){
 phase='answer';feedback=false;miss=[];actEnd=0;spawn();play.innerHTML='';let q=current();run.errors??=[];
 ui.innerHTML='<div class="question"><div class="eyebrow">'+tasks[activeRoom]+' &nbsp; · &nbsp; '+(run.index+1)+' / 3</div><h2>'+q.q+'</h2></div><div class="under"><div class="sign" id="guide">'+(compact()?'Tap your answer.':'Walk to your answer, click it, or press 1, 2 or 3.')+'</div></div>';
 play.innerHTML=q.choices.map((s,i)=>B('answer:'+i,'<span class="letter">'+(i+1)+'</span><span>'+s+'</span>','answer','aria-label="'+(i+1)+'. '+s+'"')).join('');placeAnswers();progress();
}
function placeAnswers(){
 const xs=compact()?[.185,.5,.815]:[.2,.5,.80];
 coords=xs.map(x=>({x,y:.76}));[...play.children].forEach((el,i)=>{el.style.left=coords[i].x*100+'%';el.style.top=(innerHeight<550||compact()?58:54)+'%'})
}
function answer(i){
 if(phase!=='answer'||feedback||miss.includes(i))return;
 let q=current(),el=play.children[i];target=null;held.clear();pos.moving=false;
 if(i!==q.answer){
  miss.push(i);if(!run.errors.includes(run.index))run.errors.push(run.index);save();el.classList.add('wrong');el.disabled=true;chime('no');animate('wave',.7);
  $('#guide').textContent=miss.length===2?'Try the last glowing answer.':'Almost! Read the clue and try another word.';
  return
 }
 feedback=true;let idx=run.index;
 if(!run.errors.includes(idx))run.first++;
 run.index++;save();progress();
 el.classList.add('right');[...play.children].forEach(b=>{b.disabled=true});
 burst(pos.x,pos.y-.12,48);chime('yes');animate('dance',2.8);
 ui.innerHTML='<div class="question good"><div class="eyebrow">'+(idx===2?'All three seals opened':'Seal opened')+'</div><h2>'+q.choices[i]+'</h2><p>'+q.why+'</p></div><div class="under">'+B('next',run.index===3?'Restore the light':'Next question','gold')+'</div>'
}
function victory(){
 const i=activeRoom,first=!p.clear.includes(i);if(first)p.clear.push(i);
 p.journal.unshift({i,first:run.first,level:run.level,errors:run.errors.map(e=>run.order[e])});p.journal=p.journal.slice(0,40);delete p.runs[i];save();
 phase='win';feedback=false;spawn();pos.y=.812;play.innerHTML='';animate('dance',6);chime('win');burst(.27,.46,75);burst(.73,.46,75);
 ui.innerHTML='<div class="question"><div class="eyebrow">'+p.clear.length+' of 5 castle lights restored</div><h2>'+rooms[i]+' is glowing!</h2><p>'+['The flowers open and a path to the library appears.','The last book clicks into place. A bridge appears in the mist.','The rainbow lights a path to the stars.','The stars draw a crown. The castle doors swing open.','The five lights shine together. The King is waiting!'][i]+'</p></div><div class="under row">'+B('map','Castle map')+(i===4?B('festival','Join the celebration','gold'):B('enter:'+(i+1),'Enter '+rooms[i+1],'gold'))+'</div>'
}
function festival(){if(p.clear.length<5)return;change('festival');bg('king-flight.jpg');festivalAt=0;chime('win');ui.innerHTML='<div class="end frame"><div class="eyebrow">All five lights restored</div><h2>The castle shines again!</h2><p>'+names[p.id]+' and '+pets[p.pet].name+' lit the way. The King has come to celebrate.</p><div class="row">'+B('journal','Quest journal')+B('map','Play again','gold')+'</div></div>'}
function move(dt){
 if(modal||(page!=='game'&&page!=='home'))return;
 if(phase==='transition'&&clock>=readyAt){ask();return}
 if(phase==='gather')setCoins();
 if(!['gather','answer','courtyard'].includes(phase)||feedback)return;
 const key=(a,b)=>held.has(a)||held.has(b)?1:0;
 let dx=key('arrowright','d')-key('arrowleft','a'),dy=key('arrowdown','s')-key('arrowup','w');
 let aspect=innerWidth/innerHeight,velocity=.63*Math.min(1.97,Math.max(.77,aspect*.86)),speed=velocity*dt;
 if(dx||dy)target=null;
 if(target){
  dx=((target.obj?.xx??target.x)-pos.x)*aspect;dy=((target.obj?.yy??target.y)-pos.y)*1.55;
  speed=Math.min(speed,Math.hypot(dx,dy));if(speed<.0001&&!target.obj)target=null
 }
 let d=Math.hypot(dx,dy);
 pos.moving=d>.0002;
 if(d){
  const oldX=pos.x,oldY=pos.y;
  pos.dx=dx/d;pos.dy=dy/d;pos.y=clamp(pos.y+pos.dy*speed/1.55,.594,phase==='courtyard'?(compact()?.762:.828):.91);
  let size=playerSize(pos.y)/aspect;
  if(phase==='courtyard'){
   size=Math.min((.235+(pos.y-.59)*.77)/aspect,.59);
   pos.x=clamp(pos.x+pos.dx*speed,Math.max(.06,size*.32),1-size*.83);
   if(pos.y<.608&&Math.abs(pos.x-.5)<.098){pos.y=.66;pos.moving=false;target=null;held.clear();castleMap();return}
   if(target&&pos.y=== (compact()?.762:.828)&&Math.abs(pos.x-target.x)<.01)target=null;
  }else pos.x=clamp(pos.x+pos.dx*speed,Math.max(.055,size*.29),Math.max(.816,1-size*.79));
  if(Math.abs(oldX-pos.x)+Math.abs(oldY-pos.y)<1e-7){pos.moving=false;if(!target?.obj)target=null}
  if(Math.random()<dt*6)burst(pos.x,pos.y,1)
 }
 const near=(x,y)=>Math.hypot((pos.x-x)*aspect,(pos.y-y)*1.45)<Math.min(.054,aspect*.083);
 if(phase==='gather')for(let o of coins){if(near(o.xx,o.yy))collect(o)}
 if(phase==='answer')coords.forEach((c,i)=>{if((!target||target.index==null||target.index===i)&&near(c.x,c.y))answer(i)})
}
function goAnswer(i){if(phase==='answer'&&!feedback&&!miss.includes(i)&&coords[i]){target={...coords[i],index:i}}}
play.addEventListener('pointerdown',e=>{if(e.target.closest('button')||modal||feedback)return;if(phase==='hatch')return reveal();
 if(phase==='courtyard'){
  let x=e.clientX/innerWidth,y=e.clientY/innerHeight;
  if(y<.6&&Math.abs(x-.5)<.11){target={x:.5,y:.594};return}
  if(y<.57){animate('pet',1.6);chime('pick');return}
  let size=Math.min((.235+(pos.y-.59)*.77)*innerHeight/innerWidth,.59);
  target={x:clamp(x,.36*size,1-size*.84),y:clamp(y,.605,compact()?.762:.828)};
  return
 }
 target={x:e.clientX/innerWidth,y:clamp(e.clientY/innerHeight,.61,.91)}});
// Local classroom controls. No portal calls, student identifiers or credentials.
function castleMap(){
 if(p.pet===null){select();return}
 show('The Five Lights','<p class="muted">Restore each light to open the next place. Revisit a place for new questions.</p><div class="stack">'+rooms.map((n,i)=>{
 let done=p.clear.includes(i),locked=i>p.clear.length;
 return B('enter:'+i,(locked?I('lock'):coin)+'<span>'+n+'<small>'+tasks[i]+'</small></span><b>'+(locked?'Locked':p.runs[i]?'Resume':done?'Replay':'Explore')+'</b>','sub place '+(done?'done':''),locked?'disabled':'')
 }).join('')+'</div>'+B('home','Back to castle','textbtn'))
}
function journal(){
 let old=p.journal.slice(0,5);show('Quest journal','<p>'+names[p.id]+' · '+p.clear.length+' of 5 lights restored</p>'+(old.length?old.map(v=>'<div class="entry"><h3>'+rooms[v.i]+'</h3><p class="muted">'+(v.level==='starter'?'Starter':'Explorer')+' · '+v.first+' of 3 right on the first try</p>'+v.errors.map(e=>{let q=LESSONS[v.level][v.i][e];return '<details><summary>'+q.q+'</summary><p>'+q.choices[q.answer]+' · '+q.why+'</p></details>'}).join('')+'</div>').join(''):'<p class="muted">Finish a quest to see which questions to practise again.</p>')+B('menu','Menu','sub'),true)
}
function menu(){
 show('Game menu',B('classes',I('book')+'Back to SPARKADE')+'<p class="muted">'+names[p.id]+' · Sample class · '+(saved?'Saved in this browser':'Playing without a save')+'</p><div class="row">'+B('home',I('castle')+'My Castle')+B('map',I('map')+'Castle map','sub',p.pet===null?'disabled':'')+'</div><div class="row">'+B('journal',I('book')+'Journal')+B('help','How to play')+'</div><div class="row">'+B('teacher','Teacher demo')+B('change','Switch player')+'</div><div class="sep">Level for new quests</div><div class="row">'+['starter','explorer'].map((l,i)=>B('difficulty:'+l,'<b>'+['Starter','Explorer'][i]+'</b><span>'+['Grades 1–2','Grades 4–5'][i]+'</span>','skill'+(p.level===l?' on':''))).join('')+'</div>'+B('close',page==='game'?'Resume quest':'Back to game','gold'),false,'menu')
}
function help(){show('How to play','<div class="stack help"><h3>Make your avatar</h3><p>Open Wardrobe to change your look. Save it, then choose a companion.</p><h3>Find the lights</h3><p>Choose a companion, then tap each glowing object. You can also walk with the arrow keys or WASD. Press Space to jump. Walk up to the castle door to open your map.</p><h3>Open the seals</h3><p>Walk to a glowing ring, tap the answer, or press 1, 2 or 3. A miss costs nothing. Read the clue and try again.</p><h3>Light the castle</h3><p>Open three seals in each place. The five lights unlock the royal celebration. Only teacher awards add Sparkles.</p></div>'+B('menu','Menu','sub'))}
function walletView(){
 let island=PointsCore.islandFor(earned());
 show('Sparkles','<div class="wallet">'+coin+wallet()+'</div><p>'+names[p.id]+'’s sample wallet</p><div class="sep">Castle progress</div><h3>'+earned()+' earned · Tier '+(island.stage+1)+'</h3><meter min="0" max="1" value="'+island.progress+'"></meter><p class="muted">'+(island.next===null?'Highest castle tier.':'Next tier at '+island.next+' earned.')+' Spending Sparkles never lowers your castle tier.</p><div class="row">'+B('teacher','Teacher demo')+B('shop','Shop','gold')+'</div>')
}
function roster(fn,selected,all=false){return '<div class="roster">'+db.players.map((s,i)=>B(fn+':'+i,'<canvas class="studentFace" data-child="'+i+'" width="212" height="160" aria-hidden="true"></canvas>'+names[i]+(fn==='switch'?'<span>'+(s.pet===null?'Choose a pet':pets[s.pet].name)+'</span>':'<span>'+coin+wallet(s)+'</span>'),'skill'+(selected===i?' on':''))).join('')+(all?B('who:'+names.length,'Whole class','skill'+(selected===names.length?' on':'')):'')+'</div>'}
function teacher(){
 let last=db.ledger.at(-1);
 show('Teacher demo','<p class="muted">These awards only affect the seven sample players.</p>'+B('schoolteacher',I('book')+'Go to teacher sign-in')+roster('who',teacherIndex,true)+'<div class="sep">Award '+(teacherIndex===names.length?'the whole class':names[teacherIndex])+'</div><div class="roster awards">'+PointsCore.defaultBehaviours().slice(0,8).map((v,i)=>B('award:'+i,v.label+'<b>+'+v.points+'</b>','skill')).join('')+B('award:9','Off task<b>−1</b>','skill')+'</div><p class="muted">'+(last?last.label+' · '+(last.who===names.length?'Whole class':names[last.who])+' · '+(last.points>0?'+':'')+last.points:'Choose a player or the whole class.')+'</p><div class="row">'+B('undo','Undo last','sub',last?'':'disabled')+B('close','Done','gold')+'</div>',true,'teacher')
}
function award(i){
 let v=PointsCore.defaultBehaviours()[i];if(!v)return;
 let b={label:v.label,points:v.points,at:stamp(),who:teacherIndex,uid:db.players.reduce((count,student)=>count+student.awards.length,0)+'-'+Date.now()};
 for(let s of db.players)if(b.who===s.id||b.who===names.length)s.awards.push({...b});
 db.ledger.push(b);save();header();teacher();chime('pick')
}
function undo(){
 let a=db.ledger.pop();if(!a)return;
 for(let s of db.players){let r=s.awards.find(b=>b.uid===a.uid);if(r){r.undone=true;r.undoneAt=stamp()}}
 save();header();teacher()
}
function choosePlayer(i){
 if(!db.players[i])return;
 db.active=i;p=db.players[i];teacherIndex=i;preview=false;choice=p.pet??0;level=p.level;stage=growth().stage;save();landing()
}
function trigger(cmd){
 const [action,s,n]=cmd.split(':'),i=Number(s);
 if(page!=='welcome'&&db.audio&&action!=='audio'&&action!=='classes'){music();if(!['get','answer','award'].includes(action))chime()}
 switch(action){
 case 'classes':location.hash='home';break;
 case 'schoolteacher':location.hash='classes';break;
 case 'gear':
  if(p.pet===null||page!=='companion'||studioOff)break;
  studioOff=openStudio({name:names[db.active],companion:{species:pets[p.pet].id,stage:stage||1},previewLook:p.look,petGear:p.petGear},{pet:true,demo:true,apply:gear=>{p.petGear=gear;save()},close:()=>{studioOff=null}});
  break;
 case 'pick': choice=i;preview=true;select();animate('wave',.94);break;
 case 'start':start();break;
 case 'level':level=s;start();break;
 case 'hatch':hatch();break;
 case 'reveal':reveal();break;
 case 'home':home();break;
 case 'stage':previewStage=i;walk=false;petView();break;
 case 'care':if(care.valid(s)){p.care[s]=stamp();save();animate(s==='pet'?'pet':s==='snack'?'jump':s==='walk'?'wave':'dance',2);walk=s==='walk';let r=$('.model').getBoundingClientRect();burst(r.x/innerWidth+r.width/innerWidth*.5,(r.y+r.height*.42)/innerHeight,18,'#ffaaba');notice(['That tickles!','A cool drink!','Crunch, crunch!','Let’s stretch our legs!'][care.ACTIONS.indexOf(s)])}break;
 case 'companion':companion();break;
 case 'wardrobe':case 'shop':dress(action);break;
 case 'style':
  if(page!=='wardrobe'||!fitting)break;
  if(s==='save'){
   p.look=normalizeLook(fitting.look);p.created=true;save();home();chime('yes');
   if(saved)notice('Avatar saved for '+names[p.id]+'!');
  }else{
    fitting.change(s,n);
  }
  break;
 case 'equip':if(owned(s)){p.look.hat=s;save();closet();animate('wave')}break;
 case 'pay':case 'buy':purchase(s,action==='pay');break;
 case 'audio':db.audio=!db.audio;save();header();music();chime('tap');break;
 case 'night':db.night=!db.night;save();home();break;
 case 'map':castleMap();break;
 case 'enter':enter(i);break;
 case 'get':{let o=coins.find(o=>o.id===i);if(o)target={obj:o}}break;
 case 'answer':goAnswer(i);break;
 case 'next':if(feedback)continueRoom();break;
 case 'festival':festival();break;
 case 'menu':menu();break;
 case 'help':help();break;
 case 'wallet':walletView();break;
 case 'journal':journal();break;
 case 'teacher':teacher();break;
 case 'who':teacherIndex=i;teacher();break;
 case 'award':award(i);break;
 case 'undo':undo();break;
 case 'change':show('Switch player','<p>Each sample player has their own companion, wardrobe and adventure.</p>'+roster('switch',db.active)+B('menu','Menu','sub'));break;
 case 'switch':choosePlayer(i);break;
 case 'difficulty':p.level=level=s;save();menu();break;
 case 'close':close();break
 }
}
scene.addEventListener('click',e=>{if(page==='select'&&!modal){animate('pet',1.65);chime('pick');burst(e.clientX/innerWidth,e.clientY/innerHeight,10)}});
document.addEventListener('click',e=>{
 if(page==='school'||studioOff)return;
 let b=e.target.closest('[data-cmd]');if(b&&!b.disabled)trigger(b.dataset.cmd);else if(e.target===veil)close()
});
document.addEventListener('keydown',e=>{
 if(page==='school'||studioOff)return;
 let k=e.key.toLowerCase();if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(k==='escape'){if(modal)close();else if(page!=='welcome')menu();return}
 if(modal){
  if(k==='tab'){const els=panel.querySelectorAll('button:not(:disabled),summary,a[href]');if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els[els.length-1].focus()}else if(!e.shiftKey&&document.activeElement===els[els.length-1]){e.preventDefault();els[0].focus()}}
  return
 }
 if(page==='game'||page==='home'){
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();held.add(k)}
 if(k===' '&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat){animate('jump',.73);chime('hop')}}
 if(page==='home')return;
 if(k==='enter'&&document.activeElement?.tagName!=='BUTTON'){if(feedback)continueRoom();else if(phase==='hatch')reveal()}
 if(['1','2','3'].includes(k)){if(phase==='answer')goAnswer(+k-1);else if(phase==='gather'&&coins[+k-1])target={obj:coins[+k-1]}}
 }
});document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>held.clear());document.addEventListener('visibilitychange',()=>{held.clear();music()});
window.addEventListener('resize',()=>{if(page==='game'&&phase==='answer')placeAnswers()});
function frame(ms){
 if(page==='school'||ms-lastFrame<15)return requestAnimationFrame(frame);
 let dt=lastFrame?Math.min((ms-lastFrame)/1000,.28):0;lastFrame=ms;
 if(!modal){for(let remain=dt;remain>0;remain-=.026){let tick=Math.min(remain,.026);clock+=tick;move(tick)}if(clock>actEnd)walk=false;
 if(page==='festival'&&clock>=festivalAt){burst(.14+Math.random()*.72,.1+Math.random()*.4,55,['#ffb861','#ff88a0','#89dfff'][Math.floor(Math.random()*3)]);festivalAt=clock+.52}
 actors(clock);particles(dt,clock)}
 requestAnimationFrame(frame)
}
function landing(){
 if(!p.created && p.pet===null)dress('wardrobe');else home()
}
let schoolOff,studioOff,routeId=0;
function route(){
 const stamp=++routeId;
 schoolOff?.();schoolOff=null;studioOff?.();studioOff=null;
 const hash=location.hash.slice(1);
 if(hash==='castle'){location.replace('./castle.html');return}
 if(['classes','student','add-class','add-students'].includes(hash)){
   friends=null;change('school');ui.scrollTop=0;
   document.title='SPARKADE · '+(hash==='student'?'Student sign-in':'My classes');
   ui.innerHTML='<div class="school-loading" role="status">Opening SPARKADE…</div>';
   import('./school.js?v=6').then(({mountSchool})=>{
    if(stamp===routeId)schoolOff=mountSchool(ui,hash);
   }).catch(()=>{if(stamp===routeId)ui.innerHTML='<div class="school-loading">Could not open the school. Please reload. <a href="./">Home</a></div>'});
   return;
 }
 if(location.hash==='#avatar'||location.hash==='#demo'){
   friends=null;
   document.title='SPARKADE · Avatar demo';
   if(location.hash==='#avatar')dress('wardrobe');else landing();
 } else welcome();
}
window.addEventListener('hashchange',route);
route();
requestAnimationFrame(frame);
