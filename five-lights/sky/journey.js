(()=> {
'use strict';
const $=id=>document.getElementById(id),display=(id,on)=>$(id).hidden=!on,icon=(id,sym)=>$(id).querySelector('use').setAttribute('href','#'+sym),label=(id,s)=>{$(id).title=s;$(id).setAttribute('aria-label',s)};
const canvas=$('view'), loader=new T.TextureLoader();
function fail(text){$('boot').style.opacity='1';$('boot').style.pointerEvents='auto';$('boot').lastElementChild.textContent=text}
const prefersLow=matchMedia('(prefers-reduced-motion: reduce)').matches;
async function load(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
 renderer.outputColorSpace=T.SRGBColorSpace;
 const [skyTile,stoneTile]=await Promise.all([loader.loadAsync('horizon.webp'),loader.loadAsync('marble.webp')]);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.075,160);
 scene.background=C(0x302344);
 const world=createGarden(scene,camera,skyTile,stoneTile),fx=createMagic(scene,world);
 const cast=await bringCast(scene,world,camera,fx),{hero,lumi}=cast,giant=makeGuardian(),sound=new CourtSound();
 scene.add(hero.root,lumi.root,giant.root);
 const feet=hero.root.position,pet=lumi.root.position;
 const shadowH=shade(scene,0,0,1.07,.81,.77),shadowD=shade(scene,0,0,1.2,1.05,.71);
 const warmth=new T.PointLight(0x77eaff,0,4,.85);scene.add(warmth);
 const pad=V(),wish=V(),goal=V(),aim=V(),focus=V(),dir=V(),ray=new T.Raycaster(),ground=new T.Plane(V(0,1,0),0);
 const flight=makeReturnFlight(scene,camera,world,giant,hero,lumi,fx,sound);
 let returnFade=0;
 const keys=new Set(),saveKey='sparkade.crossing.v1';
 let met=false;try{met=localStorage.getItem(saveKey)==='yes'}catch{}
 let time=0,pressed=null,tapTo=null,pan=0,yaw=0,elev=0,tilt=0,clicked=false,passed=false;
 let phase='home',since=0,stage=0,point=null,dwell=0,ready=0,hug=0,step=0,climb=0,breathe=0;
 let moved=0,fly=0,walk=0,caught=0,gap=0,dusk=0,night=0,pose=0,oldZ=0,panReset=0;
 let crossingOn=false,paused=false,checkpoint=false,quality=0,detail=1,last=0,count=0,start=0,anim=0,quietUntil=0,resetting=false;
 let ambient=0,voice=false,manualMute=false,menu='',retries=0,slow=false;
 const hold=()=>paused||document.hidden||!!room;
 const ang=(a,b,d)=>a+atan2(sin(b-a),cos(b-a))*d;
 const face=()=>{};
 const tweenPan=()=>{pan=0;elev=0};
 const reduced=prefersLow?.48:1;
 function resolution(){
   camera.aspect=innerWidth/innerHeight;camera.fov=clamp(50+max(0,1.16-camera.aspect)*19,50,68);camera.updateProjectionMatrix();
   let ratio=min(devicePixelRatio,quality===1?1.65:quality===2?.84:1.42,Math.sqrt((quality===1?3100000:quality===2?850000:2000000)/(innerWidth*innerHeight)));
   renderer.setPixelRatio(max(.54,ratio*(quality===0?detail:1)));renderer.setSize(innerWidth,innerHeight,false);
 }
 resolution();window.addEventListener('resize',resolution);
 const say=(s,life=2.8)=>{quietUntil=time+life;$('message').textContent=s;$('message').classList.add('show')};
 const action=(s,tag,sub='')=>{display('guide',true);display('interact',!!s);$('verb').textContent=s;icon('interact',tag||'spark');$('instruction').textContent=sub;display('instruction',!!sub)};
 const phaseTo=k=>{phase=k;since=0;updateUI()};
 
 // Live trial navigation. Sample class changes are memory-only, including rewards.
 let room='',drawer='',child=null,project='desk',shadowTime=0,award=false,waiting=0,previous=null,priorDusk=0;
 const trial=window.skyTrial={pair:cast.pair(),lights:{Speak:11,Practice:5,Analyze:2,Read:8,Know:4},changes:{}};
 window.skySession=async models=>{
   if(!trial.session){const {practiceSession}=await import('../practice.js?v=16');trial.session=practiceSession(structuredClone(models))}
   return trial.session;
 };
 function pairChanged(){
   const now=cast.pair();
   if(trial.pair[0]!==now[0])delete trial.changes['sample-1']?.previewLook;
   if(trial.pair[1]!==now[1])delete trial.changes['sample-1']?.petGear;
   trial.pair=now;cast.restyle(trial.changes['sample-1']||{}).catch(console.warn)
 }
 const showRoutes=()=>display('routes',phase==='home'&&!cast.choosing&&!paused&&!room);
 const getFocus=()=>{if(previous?.isConnected&&!previous.hidden)previous.focus({preventScroll:true});else canvas.focus({preventScroll:true})};
 function closeList(){
   if(!drawer)return;
   drawer='';display('curtain',false);
   for(let b of document.querySelectorAll('[data-drawer]'))b.setAttribute('aria-expanded','false');
   for(let item of ['routes','view','guide','choosePair'])$(item).inert=false;
   document.querySelector('header').inert=false;getFocus();clearInput();last=performance.now();
 }
 function list(name,b){
   if(room||paused||phase!=='home')return;
   activate();clearInput();previous=b;drawer=name;
   for(let item of ['routes','view','guide','choosePair'])$(item).inert=true;
   document.querySelector('header').inert=true;
   $('which').textContent=name==='play'?'Activities':'Teacher practice';
   display('playList',name==='play');display('staffList',name==='staff');
   b.setAttribute('aria-expanded','true');display('curtain',true);$('skyDismiss').focus({preventScroll:true})
 }
 const options=['teacher','lessons','pupil','wardrobe','care','petwear','lights','activities','mystery'];
 function enter(where){
   if(where==='home'){exitRoom();return}
   if(!options.includes(where)||paused||phase!=='home')return;
   if(!room){previous=drawer?previous:document.activeElement;priorDusk=dusk}
   closeList();clearInput();activate();sound.pause(true);
   if(child){child.remove();child=null}
   project='desk';room=where;award=false;tapTo=null;fx.marker.visible=false;
   document.body.classList.add('inRoom');display('room',true);
   for(let item of ['view','guide','routes','choosePair'])$(item).inert=true;
   document.querySelector('header').inert=true;
   const activity=where==='activities'||where==='mystery',staff=['teacher','lessons'].includes(where);
   $('room').classList.toggle('full',activity);
   $('roomName').textContent=staff?'Teacher practice':'Student practice';
   $('jumpTo').textContent=staff?'My Castle':'Teacher';
   $('jumpTo').onclick=()=>enter(staff?'pupil':'teacher');
   display('pending',true);$('pending').textContent=activity?'Opening Activity…':'Opening the castle…';
   const frame=child=document.createElement('iframe');
   frame.title=activity?'SPARKADE Activity':$('roomName').textContent;frame.allowFullscreen=true;
   frame.src=activity?'./'+where+'/?avatar='+trial.pair[0]+'&pet='+trial.pair[1]:'./practice.html?mode='+where;
   frame.onload=()=>{if(frame!==child)return;frame.focus({preventScroll:true});if(activity)display('pending',false)};
   $('room').append(frame);clearTimeout(waiting);
   waiting=setTimeout(()=>{if(frame===child&&!$('pending').hidden){$('pending').textContent='Still loading. Return to the courtyard and try again.'}},16000)
 }
 function exitRoom(){
   if(!room)return;clearTimeout(waiting);
   child?.remove();child=null;room='';display('room',false);document.body.classList.remove('inRoom');
   for(let item of ['view','guide','routes','choosePair'])$(item).inert=false;
   document.querySelector('header').inert=false;
   last=performance.now();clearInput();dusk=priorDusk;skyButton();tweenPan();
   for(const actor of [hero,lumi])actor.root.visible=true;
   shadowH.visible=shadowD.visible=true;
   sound.pause(false);updateUI();getFocus();
   if(award){say('+1 '+award+' XP · Practice',3.5);cast.cheer();sound.cue('discover');award=false}
 }
 function skyMessage(e){
  if(!child||e.source!==child.contentWindow||e.origin!==location.origin)return;
  const {type,where,layout,dark,skill}=e.data||{};
  if(type==='sky:loaded'){display('pending',false);clearTimeout(waiting)}
  if(type==='sky:scene'){project=layout;dusk=dark?1:0}
  if(type==='sky:pulse'){fx.pop(V(0,1.55,.6),0xffd167,35,1.85,1.45)}
  if(type==='sky:look')pairChanged();
  if(type==='sky:award'&&!award&&((room==='activities'&&skill==='Speak')||(room==='mystery'&&skill==='Analyze'))){trial.lights[skill]++;award=skill}
  if(type==='sky:return')exitRoom();
  if(type==='sky:nav')enter(where)
 }
 function stageRoom(stamp){
  if(document.hidden||!['lineup','pair'].includes(project)||stamp-shadowTime<34)return;
  shadowTime=stamp;const dt=min(.06,max(0,(stamp-last)/1000));last=stamp;
  time+=dt;night=follow(night,dusk,1.6,dt);
  hero.root.visible=lumi.root.visible=shadowH.visible=shadowD.visible=false;
  hero.hideShadow();lumi.hideShadow();warmth.intensity=0;
  camera.position.set(.19*sin(time*.25),project==='lineup'?2.08:1.88,5.3);camera.lookAt(0,project==='pair'&&camera.aspect<.93?.30:1.18,-.32);
  fx.update(time,dt,false,0,false,V(),V());world.update(time,dt,night,V(40,0,0),V(40,0,0),0);
  renderer.render(scene,camera)
 }
 window.addEventListener('message',skyMessage);
 for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>enter(b.dataset.open);
 for(const b of document.querySelectorAll('[data-drawer]'))b.onclick=()=>list(b.dataset.drawer,b);
 $('roomHome').onclick=exitRoom;$('skyDismiss').onclick=closeList;
 $('curtain').onclick=e=>{if(e.target===$('curtain'))closeList()};


 let closetLift=0,bridgeSide=0;
 function showPair(value){
   if(phase!=='home'||paused)return;
   activate();clearInput();tapTo=null;tweenPan();fx.marker.visible=false;cast.toggle(value);
   if(value){
    feet.set(-.67,.01,.66);pet.set(.73,.03,.48);wish.copy(pet);moved=walk=0;
    $('message').classList.remove('show');
   }else{
    canvas.focus({preventScroll:true});cast.cheer();sound.cue('spark');fx.pop(feet.clone().add(V(.05,1,.1)),cast.tint,20,.94,.71)
   }
   updateUI()
 }
 $('choosePair').onclick=()=>showPair(true);$('pairDone').onclick=()=>showPair(false);
 cast.onChange=person=>{pairChanged();
  const p=(person?feet:pet).clone().add(V(0,person?1:.58,.04));
  fx.pop(p,person?0xffdda4:cast.tint,24,1.16,.92);sound.cue(person?'spark':'pet');updateUI()
 };
function updateUI(){showRoutes();
   display('choosePair',phase==='home'&&!cast.choosing);
   $('view').setAttribute('aria-label','Explore the Sky Courtyard with '+cast.name+'. Use arrow keys to move, E for actions and Space to pause.');
   $('classroom').querySelector('p').textContent='Ask the student to explain how '+cast.name+' could help us cross the gap. Ask for a reason in the same sentence.';
   $('confirm').querySelector('p').textContent='Return to the start with '+cast.name+'? Your discovery will stay in this browser.';
  display('meter',phase==='return'||phase==='search'||phase==='fetch'||phase==='ready');
  $('count').textContent=caught+' / 3';$('lights').innerHTML=[0,1,2].map(i=>'<i class="'+(i<caught?'lit':'')+'"></i>').join('');
  $('vision').classList.remove('show');
  $('place').textContent=phase==='cove'||phase==='arrival'?'Starlight Cove':phase==='walking'?['Frost','Moonlight','Sunfire','Tidal','Grove'][cast.id]+' Crossing':'Sky Courtyard';
  display('help',phase==='home'||phase==='search'||phase==='cove');
  switch(phase){
   case 'home':action('Call '+cast.name+'','hand',met?'Guardian flight unlocked in the pause menu.':'');break;
   case 'search':action('Follow a light','spark','Lead '+cast.name+' to the three drifting lights.');break;
   case 'ready':action('Weave the bridge',cast.id===0?'crystal':'spark',cast.name+' has gathered all three lights.');break;
   case 'cross':action('Cross the bridge','walk');break;
   case 'walking':action('','walk','Walk through the golden ring.');break;
   case 'return':action('','spark','Drag or use left and right to fly through the rings.');$('place').textContent='Sky Trail';break;
   case 'cove':action('Ride the guardian','spark','Fly home with '+cast.name+'.');break;
   default:display('guide',false)
  }
 }
 function reset(){
  flight.clear();cast.toggle(false);bridgeSide=closetLift=0;returnFade=0;time=since=stage=dwell=ready=hug=step=climb=breathe=moved=fly=walk=caught=gap=0;keys.clear();pressed=point=tapTo=null;fx.marker.visible=false;
  dusk=night=yaw=pan=tilt=elev=pose=0;crossingOn=passed=false;retries=0;
  hero.root.rotation.set(0,0,0);lumi.root.rotation.set(0,0,0);
  feet.set(-.72,.01,.68);pet.set(.78,.03,.46);wish.copy(pet);giant.root.visible=false;
  fx.wisps.forEach(w=>w.got=false);$('message').classList.remove('show');
  $('day').disabled=false;icon('day','moon');label('day','Change to night');
  camera.position.set(0,1.85,4.82);aim.set(0,1.19,-.42);phaseTo('home');resetting=true;
 }
 function setSound(on){
   manualMute=!on;voice=on;icon('audio',on?'sound':'mute');label('audio',on?'Mute sound':'Turn sound on');
   if(on)sound.enable().then(ok=>{if(!ok&&voice&&!paused){setSound(false);say('Sound is unavailable in this browser.')}});else sound.disable();
 }
 const activate=()=>{if(!voice&&!manualMute)setSound(true)};
 function clearInput(){keys.clear();pressed=null;pad.setScalar(0)}
 function openPanel(kind){
   clearInput();paused=true;showRoutes();$('choosePair').inert=true;sound.pause(true);menu=kind;display('panel',true);$('selector').inert=$('choosePair').inert=true;$('view').inert=true;document.querySelector('header').inert=true;$('guide').inert=true;
   for(let item of ['options','classroom','approval','confirm'])display(item,kind===item);
   $('heading').textContent=({options:'Paused',classroom:'Teacher controls',approval:'Tell your teacher',confirm:'Restart the crossing?'})[kind];
   $('subtitle').textContent=kind==='approval'?'Speaking checkpoint':'The First Crossing';
   $('tips').textContent='Click the ground or use arrow keys to walk. Drag to look around. Click '+cast.name+' to play. Press E for the next action and Space to pause.';
   if(kind==='approval')$('prompt').textContent='How can '+cast.name+' help us cross the gap? Tell your teacher in one full sentence and include a reason.';
   if(kind==='classroom')modeLabel();
   display('replayFlight',met&&phase!=='return');$('replayFlight').textContent='Ride the guardian  ·  Best '+flight.best()+'/5';
   if(phase==='return')$('tips').textContent='Steer with the arrow keys or drag left and right. Guide the guardian through the five rings.';
   $(kind).querySelector('button').focus({preventScroll:true})
 }
 function resume(){display('panel',false);$('selector').inert=$('choosePair').inert=false;$('view').inert=false;document.querySelector('header').inert=false;$('guide').inert=false;paused=false;showRoutes();sound.pause(false);last=performance.now();canvas.focus({preventScroll:true})}
 function modeLabel(){$('mode').textContent='Speaking checkpoint · '+(checkpoint?'On':'Off');$('mode').setAttribute('aria-pressed',String(checkpoint));$('info').textContent=gap>0?'This bridge is already open. Restart to use the new setting.':checkpoint?'You check every word. A restart hides the bridge until the student repeats the full sentence.':'Explore freely. Turn on the checkpoint to require your approval before the bridge forms.'}
 $('mode').onclick=()=>{checkpoint=!checkpoint;modeLabel()};$('settings').onclick=()=>openPanel('classroom');$('done').onclick=()=>openPanel('options');$('reset').onclick=()=>openPanel('confirm');$('no').onclick=()=>openPanel('options');$('yes').onclick=()=>{reset();resume()};
 $('resume').onclick=resume;$('pause').onclick=()=>openPanel('options');$('cancel').onclick=resume;
 $('pass').onclick=()=>{resume();conjure()};
 $('again').onclick=()=>{retries++;$('prompt').textContent=retries===1?'Try again from the beginning. Tell your teacher how '+cast.name+' can help and why.':'Start from the beginning. “'+cast.name+' can help us cross the gap by … because …”'};
 $('quality').onclick=()=>{quality=(quality+1)%3;detail=1;$('quality').textContent='Quality · '+['Auto','High','Light'][quality];resolution()};
 $('audio').onclick=()=>setSound(!voice);
 $('day').onclick=()=>{dusk=1-dusk;skyButton();sound.cue('spark')};
 function skyButton(){icon('day',dusk?'sun':'moon');label('day',dusk?'Return to sunset':'Change to night')}
 display('expand',!!document.fullscreenEnabled);
 $('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('Full screen is unavailable in this view.')}};
 document.addEventListener('fullscreenchange',()=>{icon('expand',document.fullscreenElement?'small':'full');label('expand',document.fullscreenElement?'Exit full screen':'Full screen')});
 document.addEventListener('visibilitychange',()=>{clearInput();sound.pause(hold());last=performance.now()});window.addEventListener('blur',clearInput);
 function charm(){
   if(phase==='return'||phase==='fetch'||cast.choosing)return;
   if(phase==='home'){tapTo=null;tweenPan();phaseTo('meeting');sound.cue('chirp',.26)}
   else if(phase!=='casting'&&phase!=='arrival'){hug=1.34;sound.cue('pet');fx.pop(pet.clone().add(V(0,1,0)),0xffce96,22,.72,.78)}
 }
 function moveTo(x,z){tapTo=V(x,0,z);fx.marker.position.set(x,.029,z);fx.marker.visible=true}
 function fetch(w){
   if(!w||w.got||phase!=='search')return;
   point=w;tweenPan();let pos=V(w.x*.79,0,w.z+.79);moveTo(pos.x,pos.z);phaseTo('fetch');sound.cue('chirp',w.x*.25)
 }
 function nearest(){return fx.wisps.filter(w=>!w.got).sort((a,b)=>Math.hypot(a.x-feet.x,a.z-feet.z)-Math.hypot(b.x-feet.x,b.z-feet.z))[0]}
 function conjure(){tweenPan();moveTo(-.41,-4.48);phaseTo('approach')}
 function cross(){tweenPan();moveTo(-.12,-17.1);phaseTo('walking');sound.cue('chirp')}
 function takeOff(){clearInput();phaseTo('return');tweenPan();tapTo=null;pressed=null;dusk=0;skyButton();flight.begin();$('day').disabled=false}
 $('replayFlight').onclick=()=>{cast.toggle(false);resume();takeOff()};
 function next(){
   if(hold()||phase==='return'||cast.choosing)return;activate();canvas.focus({preventScroll:true});
   if(phase==='home')charm();
   else if(phase==='search')fetch(nearest());
   else if(phase==='ready'){if(checkpoint)openPanel('approval');else conjure()}
   else if(phase==='cross'||phase==='walking')cross();
   else if(phase==='cove')takeOff()
 }
 $('interact').onclick=next;
 document.addEventListener('keydown',e=>{
   if(room)return;if(drawer){if(e.key==='Escape'){e.preventDefault();closeList()}return}if(cast.choosing&&!paused){if(e.key==='Escape'){e.preventDefault();showPair(false);return}if(e.code==='Space'&&!document.activeElement.matches('button')){e.preventDefault();openPanel('options')}return}
   if(e.key==='Escape'||e.code==='Space'&&(!paused||!document.activeElement.matches('button'))){
    e.preventDefault();if(e.repeat)return;if(pressed)pressed=null;
    if(!paused)openPanel('options');else if(menu==='options'||menu==='approval')resume();else openPanel('options');return
   }
   if(hold())return;
   if(e.code==='KeyE'||e.key==='Enter'&&!document.activeElement.matches('button')){e.preventDefault();if(!e.repeat)next();return}
   if(['KeyA','KeyS','KeyW','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();keys.add(e.code);activate()
   }
 });document.addEventListener('keyup',e=>keys.delete(e.code));
 const canWalk=()=>!cast.choosing&&['home','search','ready','cross','walking','cove'].includes(phase);
 function onTap(e){
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
  const hit=(p,r)=>ray.ray.distanceToPoint(p)<r;
  if(phase==='search'){for(let w of fx.wisps)if(!w.got&&hit(w.g.position,.57)){fetch(w);return}}
  if(hit(pet.clone().add(V(0,.63,0)),.68)){charm();return}
  if(hit(feet.clone().add(V(0,1.12,0)),.67)&&['home','cove','search','ready'].includes(phase)){
    cast.cheer();fx.pop(feet.clone().add(V(.08,1.29,.16)),0xffe6a3,22,1.15,.88);sound.cue('spark');return
  }
  if(phase==='ready'&&hit(V(0,2,-18.92),2.9)){next();return}
  if(phase==='cross'&&(hit(V(0,2,-18.92),2.9)||hit(V(0,0,-9),1.6))){cross();return}
  if(!canWalk())return;
  let loc=ray.ray.intersectPlane(ground,V());
  if(!loc)return;
  if(phase==='walking'&&loc.z<-13){moveTo(0,-17.1);return}
  if(phase==='cross'&&loc.z<-5.15&&abs(loc.x)<2){cross();return}
  if(phase==='search')for(let w of fx.wisps)if(!w.got&&Math.hypot(w.x-loc.x,w.z-loc.z)<.81){fetch(w);return}
  if(phase==='walking'){moveTo(clamp(loc.x,-.75,.75),clamp(loc.z,-17.1,-5.04));return}
  const center=phase==='cove'?-18:0,r=phase==='cove'?2.3:4.32;
  loc.z-=center;loc.clampLength(0,r);moveTo(clamp(loc.x,-2.95,2.95),center+loc.z)
 }
 canvas.addEventListener('pointerdown',e=>{if(pressed||paused||cast.choosing||drawer||room)return;activate();pressed={x:e.clientX,y:e.clientY,pan,elev,id:e.pointerId,drag:false};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(!pressed||pressed.id!==e.pointerId)return;
  if(phase==='return'){flight.point(2*e.clientX/innerWidth-1);return}
  let dx=e.clientX-pressed.x,dy=e.clientY-pressed.y;
  if(Math.hypot(dx,dy)>5)pressed.drag=true;
  if(pressed.drag&&canWalk()){
    pan=clamp(pressed.pan+dx*2.52/innerWidth,-.56,.56);elev=clamp(pressed.elev+dy*2.4/innerHeight,-.14,.32)
  }
 });
 canvas.addEventListener('pointerup',e=>{if(!pressed||pressed.id!==e.pointerId)return;if(phase==='return')flight.point(2*e.clientX/innerWidth-1);else if(!pressed.drag)onTap(e);pressed=null});
 canvas.addEventListener('pointercancel',()=>pressed=null);
 function move(dt){
  let a=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let b=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  let controlled=canWalk()&&(a||b),dz=feet.z,dx=feet.x;
  if(controlled){tapTo=null;dir.set(a*cos(yaw)+b*sin(yaw),0,b*cos(yaw)-a*sin(yaw)).normalize()}
  else if(tapTo){dir.subVectors(tapTo,feet);dir.y=0;if(dir.length()<.105){dir.setScalar(0);tapTo=null}else dir.normalize()}
  else dir.setScalar(0);
  if(dir.lengthSq()){
   let v=phase==='walking'?3.54:phase==='approach'||phase==='fetch'?3.2:2.55;
   feet.addScaledVector(dir,min(dt*v,tapTo?Math.hypot(tapTo.x-dx,tapTo.z-dz):100));
   if((phase==='cross'||phase==='walking')&&feet.z<=-5.18&&abs(feet.x)<1.25){
     if(phase==='cross')phaseTo('walking');
     feet.x=clamp(feet.x,-.87,.87);feet.z=clamp(feet.z,-17.42,-5.18)
   }else if(phase==='walking'&&feet.z<-4.92){
     feet.x=clamp(feet.x,-.87,.87);feet.z=clamp(feet.z,-17.42,-5)
   }else {
     if(phase==='walking'&&feet.z>=-4.92&&controlled)phaseTo('cross');
     let k=phase==='cove'?-18:0,r=phase==='cove'?2.21:(phase==='cross'||phase==='walking')?5.36:4.61;
     feet.x=clamp(feet.x,k?-1.73:-3.03,k?1.73:3.03);feet.z=clamp(feet.z,k?k-1:-5.29,k?k+2.05:3.6);
     let d=Math.hypot(feet.x,feet.z-k);if(d>r){feet.x*=r/d;feet.z=(feet.z-k)*r/d+k}
   }
   face(hero.root,dir.x,dir.z,dt,13);
  }
  const speed=Math.hypot(feet.x-dx,feet.z-dz)/max(dt,.001);
  if(speed>.001){moved+=speed*dt;step-=dt;if(step<0){step=phase==='walking'?.255:.321;sound.cue('step',0);if(feet.z<-5.8&&feet.z>-14.1)fx.pop(feet,0x93ecff,4,.32,.62)}}
  walk=follow(walk,speed>.18?1:0,15,dt);fx.marker.visible=!!tapTo&&canWalk()&&phase!=='walking';
  if(phase==='walking'&&!tapTo&&$('interact').hidden){action('Continue crossing','walk')}
  if(phase==='search'&&!tapTo){const w=nearest();if(w&&Math.hypot(w.x-feet.x,w.z-feet.z)<.92)fetch(w)}
 }
 function progress(dt){
   const t=since;hug=max(0,hug-dt);breathe=0;
   if(phase==='meeting'){
     if(t<1.2)hug=.63;
     if(t>1.15){fx.pop(pet.clone().add(V(0,.94,0)),0xffef9b,23);sound.cue('spark');phaseTo('search')}
   }else if(phase==='fetch'){
     if(!tapTo&&t>.57&&pet.distanceTo(point.g.position)<1.28){
       point.got=true;fx.pop(point.g.position,point.c,46,1.08,1.37);caught++;sound.cue('spark',point.x*.27);
       if(caught===3){$('message').classList.remove('show');phaseTo('ready');sound.cue('pet')}else{phaseTo('search');say(['','A little sunlight.','One more light to go.'][caught],1.44)}
     }
   }else if(phase==='approach'&&!tapTo){
    phaseTo('casting');sound.cue('ignite')
   }else if(phase==='casting'){
    gap=smooth(t,.91,4.07);breathe=smooth(t,.61,1.02)*(1-smooth(t,3.75,4.08));
    if(t>1&&!crossingOn){crossingOn=true;sound.cue('bridge')}
    if(t>4.36){phaseTo('cross');sound.cue('chirp');fx.pop(V(0,.2,-6),0x8bffff,28)}
   }else if(phase==='walking'&&feet.z<=-16.86){
      tapTo=null;clearInput();tweenPan();phaseTo('arrival');dusk=1;skyButton();sound.cue('discover');$('day').disabled=true;
      fx.pop(V(.15,1.8,-18.62),0xffe1ab,88,2,1.5);
      try{localStorage.setItem(saveKey,'yes')}catch{}met=true
   }else if(phase==='arrival'){
     if(t>1.35&&!passed){
       passed=true;$('eyebrow').textContent='Starlight Cove';$('reveal').textContent='The Sky Guardian';$('meaning').textContent=cast.name+' has found a new friend.';$('vision').classList.add('show');sound.cue('wing')
     }
     if(t>4.1)$('vision').classList.remove('show');if(t>7.5){phaseTo('cove');$('day').disabled=false}
   }
 }
 function animateCast(dt){
   const z=feet.z,v=phase,flight=['fetch','approach','casting','cross','walking','arrival','return'].includes(v)||walk>.12;
   const s=v==='ready'||v==='casting'||v==='cross'||v==='walking'||v==='arrival'||v==='cove';
   let p=clamp(-feet.z/5),d=feet.x>1.12?-1:1;
   if(cast.choosing)wish.set(.73,.02,.48);else if(v==='home'&&moved<.01){
    const loop=(time+6)%20,curious=smooth(loop,11,12.65)*(1-smooth(loop,15,17.5));
    wish.set(.78+.16*curious*sin(time*2.14),.022+curious*(.5+.12*sin(time*3.1)),.46-.44*curious);
    if(curious>.18&&rnd()<dt*8)fx.pop(wish.clone().add(V(.19,.37,.15)),0xffd680,1,.34,.68)
   }
   else if(v==='meeting')wish.set(feet.x+1.085,.02,feet.z-.04);
   else if(v==='fetch')wish.set(point.x+.03,.5+.17*sin(time*4),point.z-.18);
   else if(v==='casting')wish.set(.47,1.08+.13*sin(time*3),-5.74);
   else if(v==='cross'||v==='walking')wish.set(v==='cross'?.98:.71,.99+.18*sin(time*4)+bridgeSide*.22,max(-17.81,z-1.36-.94*bridgeSide));
   else if(v==='arrival'||v==='cove')wish.set(feet.x+.97,v==='arrival'?.64+.14*cos(time*3):.02,feet.z-.37);
   else wish.set(feet.x+d*(hug>.05?1.1:1.31),flight?.49+.17*cos(time*4):.021,z-(hug>.05?.05:.23));
   let dist=pet.distanceTo(wish);if(dist>1.82)wish.y=max(.75,wish.y);
   fly=follow(fly,flight||dist>.61||wish.y>.16?1:0,7,dt);
   let moving=dist>.94;
   pet.lerp(wish,1-exp(-dt*(v==='fetch'?6.5:4.8)));
   if(moving&&v!=='casting')face(lumi.root,wish.x-pet.x,wish.z-pet.z,dt,7);
   else if(v==='casting'||v==='walking'||v==='arrival')face(lumi.root,-.36,-1,dt);
   else face(lumi.root,feet.x-pet.x,feet.z-pet.z+.45,dt,5);
   if(walk<.26){
    if(s&&!hug)face(hero.root,-feet.x,-18.5-z,dt,5);
    else face(hero.root,pet.x-feet.x,pet.z-feet.z,dt,5)
   }
   const petting=smooth(hug,0,.35),reach=max(petting,breathe);
   cast.tick(dt);
   hero.update(time,dt,{walk,reach,phase:v,side:pet.x>=feet.x?1:-1,since,bridgeSide});
   lumi.update(time,dt,{flying:fly,affection:petting,breath:breathe,phase:v,since,player:feet});
   if(fly>.7&&rnd()<dt*2.4)sound.cue('wing',clamp(pet.x*.21,-1,1));
   if(petting>.4&&rnd()<dt*17)fx.pop(hero.hand.getWorldPosition(V()),0xffe5aa,2,.45,.68);
   if(fly>.37&&rnd()<dt*21)fx.pop(pet.clone().add(V(v==='walking'?-.44:0,v==='walking'?.96:.29,v==='walking'?-.28:0)),cast.tint,2,.28,v==='walking'?.32:.51);
   shadowH.position.set(feet.x,.022,z);shadowD.position.set(pet.x,.021,pet.z);shadowD.material.opacity=clamp(.78-.49*pet.y,.1,.78);
   shadowD.visible=pet.z>-5.55||gap>0;
   warmth.color.set(cast.tint);warmth.position.copy(pet).add(V(0,.87,0));warmth.intensity=breathe*3+fly*.26+.17;
   const mouth=lumi.mouth.getWorldPosition(V());fx.update(time,dt,v==='search'||v==='fetch',gap,breathe>.04,V(.04,.08,-5.98-8.22*gap),mouth);
   let end=v==='arrival'||v==='cove';giant.root.visible=end;
   world.stars.visible=!end;world.gate.children[1].visible=!end;
   if(end){
    let u=v==='arrival'?since:since+7.5;
    let approach=smooth(u,.15,4.8),after=max(0,u-4.8);
    giant.root.scale.setScalar(.27+.094*approach+.145*smooth(after,0,2.7));
    giant.root.position.set(-1.91*(1-approach)+.36*sin(after*.87),2.67+.26*cos(u*1.28),-26+6.37*approach+2.73*smooth(after,0,2.4)+.25*sin(after*1.67));
    giant.root.rotation.set(.53+.25*cos(u*1.26),-.21*sin(u*.84),.23*cos(u*.9));giant.update(time,dt)
   }
 }
 function cameraTick(dt){
   yaw=follow(yaw,pan,6,dt);tilt=follow(tilt,elev,5,dt);
   let form=phase==='casting'||phase==='approach'||phase==='cross',arrive=phase==='arrival',onBridge=phase==='walking';
   pose=follow(pose,form?1:0,2.28,dt);climb=follow(climb,arrive?1:phase==='cove'?.6:0,1.49,dt);
   let small=clamp((1.09-camera.aspect)/.68);
   let center=phase==='home'&&moved<.01?0:(phase==='search'||phase==='fetch')?feet.x*.65:phase==='walking'||form?0:feet.x*.63+.07;
   if(phase==='search'&&small>.38)center=feet.x*.45;
   let distance=4.07+small*1.13+Math.max(0,.45-camera.aspect)*8+(onBridge?small*1.24:0)+(phase==='search'||phase==='fetch'?1+small*.49:.0)+pose*.85+climb*1.04;
   let z=feet.z,back=distance*cos(yaw),x=center+distance*sin(yaw);
   goal.set(x+.036*sin(time*.64)*reduced,1.97+.03*cos(time*.81)*reduced+pose*1.09+tilt*4.9+small*.21, z+back);
   let wide=phase==='search'||phase==='fetch'?1:0;
   focus.set(center,1.15+.014*sin(time*.72)+pose*.14+climb*1.04+tilt*.45+small*.34-wide*.09,z-1.19);
   focus.x-=sin(yaw)*1.16;
   if(onBridge){goal.y+=.47;focus.y+=.16}
   bridgeSide=follow(bridgeSide,onBridge&&!prefersLow?smooth(-z,5.2,7.65)*(1-smooth(-z,12.8,15.8)):0,6.2,dt);
   if(bridgeSide>.001){
    const angle=bridgeSide*1.06;
    goal.x+=distance*sin(angle);goal.z-=distance*(1-cos(angle));
    goal.y-=bridgeSide*.26;focus.z-=(.53-.23*small)*bridgeSide;focus.y+=.04*bridgeSide
   }
   closetLift=follow(closetLift,cast.choosing?1:0,5.5,dt);
   if(closetLift>.001){
    const inset=clamp($('selector').getBoundingClientRect().height/innerHeight||.19,.15,.48);
    const responsive=clamp((inset-.15)/.29);
    const d=3.68+small*1.32+responsive*.66+Math.max(0,.45-camera.aspect)*10;
    goal.lerp(V(.04,1.79,.68+d),closetLift);
    focus.lerp(V(0,.63-.66*responsive-small*.19,-.2),closetLift);
   }
   
   if(resetting){camera.position.copy(goal);aim.copy(focus);resetting=false}
   camera.position.lerp(goal,1-exp(-dt*(onBridge?5.7:4.2)));aim.lerp(focus,1-exp(-dt*(onBridge?6:4.3)));camera.lookAt(aim);
 }
 function frame(stamp){
   let elapsed=max(.001,(stamp-last)/1000);if(!room)last=stamp;
   if(room){stageRoom(stamp);anim=requestAnimationFrame(frame);return}if(!hold()){ 
    const dt=min(.077,elapsed);time+=dt;since+=dt;
    if(time>quietUntil)$('message').classList.remove('show');
    night=follow(night,dusk,1.12,dt);
    if(phase==='return'){
     const steer=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
     warmth.intensity=0;shadowH.visible=shadowD.visible=false;
     if(flight.update(time,dt,since,steer,night)){
       let points=flight.hits(); reset();returnFade=1;flight.fade(1);cameraTick(dt);
       say((points===5?'Perfect flight! ':'Welcome home! ')+points+' of 5 rings · Best '+flight.best()+'/5',5)
     }
     fx.update(time,dt,false,0,false,V(),V());
    }else {
      if(returnFade){returnFade=max(0,returnFade-dt*1.1);flight.fade(returnFade)}
      shadowH.visible=true;move(dt);progress(dt);animateCast(dt);cameraTick(dt)
    }
    world.update(time,dt,night,feet,pet,caught/3);
    sound.update({water:clamp(.75-abs(feet.z+6)*.072),wind:phase==='return'?.94:.26+fly*.22+walk*.24,near:clamp(1.4-feet.distanceTo(pet)*.37),night});
    renderer.render(scene,camera);count++;
    if(!start)start=stamp;if(stamp-start>2400){
      let rate=count*1000/(stamp-start);canvas.dataset.fps=rate.toFixed(0);
      if(time>4.5&&!quality&&rate<27&&detail>.77){detail=max(.76,detail-.12);resolution()}else if(!quality&&rate>52&&detail<1){detail=min(1,detail+.055);resolution()}count=0;start=stamp
    }
    canvas.dataset.stage=phase;
   }else start=count=0;
   anim=requestAnimationFrame(frame)
 }
 reset();last=performance.now();frame(last);
 $('boot').style.pointerEvents='none';$('boot').style.opacity='0';setTimeout(()=>$('boot').hidden=true,680);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();openPanel('options');$('tips').textContent='Graphics paused. Wait a moment, then resume.'});
 canvas.addEventListener('webglcontextrestored',()=>{resolution();$('tips').textContent='Graphics restored. Resume when you’re ready.'});
}
load().catch(e=>{console.error(e);fail('This courtyard needs WebGL. Open it in a recent Chrome or Edge window with graphics acceleration on.')});
})();
