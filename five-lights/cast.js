// A full-body cel animation system. Each figure shares the same horizon, light, and ground plane.
const image=name=>{const i=new Image();i.src='assets/'+name+'.webp';return i};
import {kidCell} from './avatar.js?v=18';
import {dressCompanion,petLift,petMood} from './companion-art.js?v=13';
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let critters,elders;
const ids=['dragon','wolf','sunbird','otter','grove'];
const tints=['#3cdcc8','#7cb7fb','#ff8851','#7ee2ff','#b5df59'];
const frames=[
 [[34,12,268,276],[368,4,249,285],[688,5,251,283],[981,25,293,265],[1327,20,267,267]],
 [[5,333,301,250],[327,332,311,233],[640,340,306,247],[952,357,336,202],[1306,342,300,234]],
 [[28,638,270,287],[337,631,288,295],[643,642,293,284],[976,654,282,271],[1300,651,288,272]]];
const {min,max,abs,sin,cos,exp,PI}=Math;
const ready=i=>i?.complete&&i.naturalWidth>0;
const limit=(v,lo=0,hi=1)=>min(hi,max(lo,v));
const memory=new Map();

function frame(src,box,code,shader){
 if(!ready(src))return;
 if(memory.has(code))return memory.get(code);
 const a=document.createElement('canvas');const [x,y,w,h]=box;a.width=w;a.height=h;
 const b=a.getContext('2d',{willReadFrequently:true});b.drawImage(src,x,y,w,h,0,0,w,h);
 let p=b.getImageData(0,0,w,h),d=p.data;
 for(let i=0;i<d.length;i+=4){
  d[i+3]=(d[i+3]-29)*1.19;
  if(d[i+3]&&shader)shader(d,i);
 }
 b.putImageData(p,0,0);
 if(memory.size>108)memory.delete(memory.keys().next().value);
 memory.set(code,a);return a;
}
function petCell(j,row){
 critters??=image('pets');
 let [x,y,w,h]=frames[row][j];return frame(critters,[x-2,y-2,w+4,h+4],'pet'+j+row)
}
export function drawFaces(){
 critters??=image('pets');
 if(!ready(critters)){critters.addEventListener('load',drawFaces,{once:true});return}
 for(const node of document.querySelectorAll('.petArt')){
  let index=+node.dataset.pet,source=petCell(index,0);
  let g=node.getContext('2d');g.clearRect(0,0,node.width,node.height);let h=node.height*.95,w=h*source.width/source.height;
  g.translate(node.width,0);g.scale(-1,1);g.drawImage(source,(node.width-w)/2,node.height*.036,w,h);g.setTransform(1,0,0,1,0,0);
 }
}
function ellipse(g,x,y,s,d,alpha){
 g.save();g.translate(x,y);g.scale(s,d);
 const grad=g.createRadialGradient(0,0,0,0,0,1);
 grad.addColorStop(0,'rgba(40,16,32,'+alpha+')');grad.addColorStop(.55,'rgba(38,15,35,'+alpha*.5+')');grad.addColorStop(1,'rgba(48,12,32,0)');g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
}
function sprite(g,tile,x,y,scale,anchor,base,flip,jump,night,reflection,shadow=1,details){
 if(!tile)return;
 const w=tile.width*scale,h=tile.height*scale,u=anchor*scale,v=base*scale;
 function draw(reflected=false){
  g.drawImage(tile,-u,-v,w,h);
  if(details){g.save();g.translate(-u,-v);g.scale(scale,scale);details(g,reflected);g.restore()}
 }
 g.save();g.translate(x,y);
 // Ground reflection fades away from the boots. A drifting second shadow would make the feet look loose.
 if(reflection&&!jump){g.save();g.scale(flip?-1:1,-.42);g.globalAlpha=.14;draw(true);g.restore()}
 ellipse(g,w*.10,1,w*.62,min(h*.074,w*.14),.49*shadow);
 ellipse(g,0,-1,w*.41,min(h*.043,w*.065),.72*shadow);
 g.save();g.translate(0,-jump);g.scale(flip?-1:1,1);

 draw();
 g.restore();g.restore()
}
function magicEgg(g,x,y,size,id,t){
 g.save();g.translate(x,y);ellipse(g,0,0,size*.48,size*.092,.61);
 g.rotate(sin(t*3)*.048);g.scale(size/100,size/100);let q=g.createRadialGradient(-16,-75,1,-8,-61,61);q.addColorStop(0,'#fffdf3');q.addColorStop(.25,'#ffe397');q.addColorStop(.4,tints[id]);q.addColorStop(.92,'#1e3050');q.addColorStop(1,'#ffc679');
 g.beginPath();g.moveTo(0,-100);g.bezierCurveTo(-31,-100,-68,0,0,0);g.bezierCurveTo(68,0,31,-100,0,-100);g.fillStyle=q;g.shadowColor='#ffcc66';g.shadowBlur=25;g.fill();g.strokeStyle='#ffefbc';g.lineWidth=.8;g.stroke();
 g.clip();g.strokeStyle='#fedc7a';g.lineWidth=1.45;
 for(let n of [-1,1]){g.beginPath();g.moveTo(-40,-42+12*n);g.bezierCurveTo(-21,-32+n*12,20,-32+n*12,40,-42+n*12);g.stroke()}
 g.fillStyle='#fff6ae';g.beginPath();for(let i=0;i<16;i++){let r=i%2?5:i%4===0?19:11;g.lineTo(Math.cos(i*PI/8)*r,-39+Math.sin(i*PI/8)*r)}g.fill();g.restore()
}
function charm(g,t,x,y,h,id){
 if(!id||id==='none')return;
 g.save();let tint=({cap:'#ffacc0',wizard:'#75e6ff',crown:'#ffd360'})[id];g.fillStyle=tint;g.shadowColor=tint;g.shadowBlur=8;
 for(let i=0;i<11;i++){
  const f=(t*.33+i*.3819)%1,a=f*5.3+i,r=(.3+.14*sin(i))*h;
  g.save();g.translate(x+r*cos(a),y-h*f*.98);g.rotate(i+t);g.globalAlpha=sin(f*PI);g.scale(h/250,h/250);
  if(id==='cap'){g.beginPath();g.ellipse(0,0,2.5,5,0,0,2*PI);g.fill()}
  else{g.beginPath();for(let n=0;n<8;n++){let r=n%2===0?6:1.3;g.lineTo(cos(n*PI/4)*r,sin(n*PI/4)*r)}g.fill()}
  g.restore()
 }g.restore()
}
const bounds=[[[31,13,223,222],[331,12,201,223],[604,12,190,222],[878,34,220,200],[1156,18,203,218]],[[31,262,234,236],[321,263,221,235],[591,263,220,234],[855,282,257,214],[1149,263,226,235]],[[25,525,247,242],[314,529,224,239],[568,528,240,240],[858,546,252,220],[1143,527,242,240]],[[21,796,256,293],[307,807,236,283],[556,794,257,295],[839,816,268,271],[1124,797,269,293]]];
function grown(id,stage){
 elders??=image('grown');
 const [x,y,w,h]=bounds[stage-2][id];
 return frame(elders,[x-4,y-4,w+8,h+8],'adult'+id+':'+stage)
}
function detailsFor(id,stage,row,gear,t,pat,age){
 const [x,y]=stage===1?frames[row][id]:bounds[stage-2][id],pad=stage===1?2:4;
 return (g,reflected)=>{
  g.translate(pad-x,pad-y);
  dressCompanion(g,id,stage,row,gear);
  if(!reflected&&t!=null)petMood(g,id,stage,row,gear?.personality,t,pat,age)
 }
}
const portraitRequests=new WeakMap();
const speciesId=pet=>Number.isInteger(pet)&&ids[pet]?pet:max(0,ids.indexOf(pet));
const stageOf=value=>limit(Math.floor(Number(value??1))||0,0,5);
// Render at the supplied pixel size, even if the canvas has no CSS layout.
// A previous image load must never replace a more recently selected outfit.
export function drawPetPortrait(canvas,pet,stage=1,petGear={}){
 const g=canvas.getContext('2d'),id=speciesId(pet),w=canvas.width,h=canvas.height;
 stage=stageOf(stage);
 portraitRequests.delete(canvas);
 g.clearRect(0,0,w,h);
 if(stage===0){magicEgg(g,w/2,h*.95,min(w,h)*.87,id,0);return}
 const tile=stage===1?petCell(id,0):grown(id,stage);
 if(!tile){
  const src=stage===1?critters:elders;
  if(src.complete)return;
  const render=()=>{if(portraitRequests.get(canvas)===render)drawPetPortrait(canvas,pet,stage,petGear)};
  portraitRequests.set(canvas,render);src.addEventListener('load',render,{once:true});return
 }
 const margin=['crown','wizard'].includes(petGear?.head||petGear?.style)?.17:.035;
 const k=min(w*.94/tile.width,h*(.96-margin)/tile.height);
 g.save();g.imageSmoothingQuality='high';
 g.translate((w-tile.width*k)/2,(h-tile.height*k)/2+h*(margin-.035)/2);g.scale(k,k);
 g.drawImage(tile,0,0);detailsFor(id,stage,0,petGear)(g);g.restore()
}
export function createActors(canvas){
 const g=canvas.getContext('2d');let c,prev=0,start=0,lastAction='',lastReaction,stride=0,petX=0,petY=0,stamp='',face=1;
 function paint(t,width=canvas.clientWidth,height=canvas.clientHeight){
  if(!c)return;
  const w=width||canvas.width,h=height||canvas.height;
  // Keep the source detail on small figures. Limit extra backing pixels on
  // large projectors and Retina screens, without going below CSS resolution.
  const budget=c.crowd?230000:2100000;
  const dpr=width&&height?min(2,globalThis.devicePixelRatio||1,max(1,Math.sqrt(budget/(w*h)))):1;
  const still=reduced?.matches||c.reducedMotion;
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';
  const dt=limit(t-prev,0,.12);prev=t;let x=c.x*w,y=c.y*h,s=c.size*h,id=speciesId(c.pet);
  if(lastAction!==c.action||lastReaction!==c.reaction){start=t;lastAction=c.action;lastReaction=c.reaction}
  const age=t-start,cheer=c.action==='dance',wave=c.action==='wave',pat=c.action==='pet',jump=c.action==='jump',running=c.moving;
  if(running){stride+=dt*11.8;if(abs(c.dx)>.15)face=c.dx<0?-1:1}else face=1;
  let cursor=0,lift=0,loading=false;
  const blink=(t+1.2)%4.85;
  const bounce=q=>max(0,4*q*(1-q));
  if(running)cursor=4+Math.floor(stride)%4;
  else if(jump||cheer){
   const tempo=cheer?age%1.42:age;
   cursor=tempo<.075?9:tempo<.555?8:tempo<.68?9:cheer?10:0;
   if(cursor===8)lift=s*.13*bounce((tempo-.075)/.48);
  }else if(pat)cursor=3;
  else if(wave)cursor=2;
  else if(blink<.14)cursor=1;
  if(still){cursor=pat?3:wave?2:0;lift=0}
  const reflection=['select','home','wardrobe'].includes(c.scene);
  const stage=stageOf(c.stage),spacing=(stage>1?.62:c.closeUp?.60:.524);
  if(c.crest>=2&&c.showChild){
   const mid=x+(c.showPet?s*.29:0),radius=s*(c.showPet?.72:.41)
   g.save()
   g.translate(mid,y+2);g.scale(radius,radius*.142)
   g.lineWidth=.009;g.strokeStyle='#fff4b6';g.fillStyle='#85efff37'
   g.beginPath();g.arc(0,0,1,0,2*PI);g.fill();g.stroke()
   g.beginPath();g.arc(0,0,.91,0,2*PI);g.stroke()
   g.fillStyle='#fff2b2'
   for(let p=0;p<12;p++){
    g.rotate(PI/6);g.beginPath();g.moveTo(.926,0);g.lineTo(.946,.047);g.lineTo(.985,0);g.lineTo(.946,-.047);g.fill()
   }
   g.restore()
  }
  if(c.showPet){
   const destination=min(w-s*.264,x+(c.showChild?s*(spacing+(running?.162:0)-(pat?.024:0)):0));
   const key=c.scene+id+stage+c.showChild;
   if(key!==stamp||Math.abs(destination-petX)>s*1.7||!c.showChild||!c.playing){petX=destination;petY=y;stamp=key}
   const follow=still?1:1-exp(-dt*15);
   petX+=(destination-petX)*follow;petY+=(y-petY)*follow;
   if(stage===0)magicEgg(g,petX,petY,c.showChild?s*.49:s,id,still?0:t);
   else{
    let r=running?(still?0:1):(cheer||pat||jump||wave&&age>.4)?2:0;
    let tile=stage===1?petCell(id,r):grown(id,stage);
    if(!tile)loading=true;
    else{
     let intended=s*(c.showChild?(c.closeUp?[0,.66,.68,.72,.75,.79]:[0,.56,.60,.68,.714,.78])[stage]:1);
     if(id===4&&c.showChild)intended*=.88;
     const factor=min(intended/tile.height,(c.showChild?(stage>1?.842:r===1?.748:c.closeUp?.714:.633)*s:s*1.17)/tile.width);
     let hop=running?.092*s*bounce((t*3.08)%1):cheer?.115*s*bounce((age*1.72)%1):jump?.097*s*bounce(age/.6):0;
     if(id===2&&running)hop+=s*.085;
     if(still)hop=0;
     else if(!running&&!cheer&&!jump&&!wave)hop+=tile.height*factor*petLift(id,c.petGear?.personality,t,pat,age);
     const details=detailsFor(id,stage,r,c.petGear,still||running||cheer||jump||wave?null:t,pat,age);
     sprite(g,tile,petX,petY,factor,tile.width*.5,tile.height-3,running&&face>0,hop,c.night,reflection,max(.51,1-hop/s*2),details)
    }
   }
  }
  if(c.showChild){
   const {tile,pin,feet}=kidCell(c,cursor);
   if(tile)sprite(g,tile,x,y,s/348,pin,feet,face<0,lift,c.night,reflection,cursor===8?.45:1);
   else loading=true;
   if(!still)charm(g,t,x,y,s,c.hat)
  }
  // Return how long an idle stage may keep this exact frame. Retry pending
  // sheets even with motion disabled, so a cold load never freezes blank.
  if(loading)return 120;
  if(still)return Infinity;
  if(running||c.action!=='idle'||(c.showChild&&c.hat&&c.hat!=='none'))return 0;
  let delay=c.showChild?(blink<.14?.14:4.85)-blink:Infinity;
  if(c.showPet){
   if(!stage)return 0;
   // Match companion-art's petMood/petLift cycles, including playful hops.
   const mood=c.petGear?.personality;
   const period=mood==='playful'?3.7:mood==='sleepy'?6:mood==='calm'?8:5;
   const phase=(t+.4*id)%period;
   if(phase<1.7)return 0;
   delay=min(delay,period-phase);
  }
  return delay*1000
 }
 return {update(v){c=v},frame:paint}
}
