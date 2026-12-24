import * as T from './three.module.js';
import {createStory} from './story.js';
import {makeSoftware} from './software.js';
import {back,front} from './light.js';
const $=s=>document.querySelector(s), stage=$('main'),cmd=$('#call'),motion=$('#motion'),wide=$('#wide');
const light=$('#sun').getContext('2d'),fx=$('#glow').getContext('2d');
const world=createStory(),reduce=matchMedia('(prefers-reduced-motion:reduce)');
let canvas=$('#cast'),render,software=false,w,h,paused=reduce.matches,t=0,request=null,last=0,af=0,sluggish=0,started=0;
function fallback(){
  if(software)return;
  const copy=canvas.cloneNode(false);canvas.replaceWith(copy);canvas=copy;
  render?.dispose();software=true;render=makeSoftware(canvas);
}
try{
  const opts={alpha:true,antialias:true,powerPreference:'high-performance'};
  const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts);
  if(!context)fallback();
  else{
    render=new T.WebGLRenderer({...opts,canvas,context});
    render.shadowMap.enabled=true;
    render.shadowMap.type=T.PCFShadowMap;
    render.setClearColor(0,0);render.outputColorSpace=T.SRGBColorSpace;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();resize()},{once:true});
  }
}catch{fallback()}
function resize(){
  const W=Math.max(1,stage.clientWidth),H=Math.max(1,stage.clientHeight);
  const ratio=Math.min(software?1.6:2, Math.max(software?1.25:1,devicePixelRatio||1),
    (software?1340:2260)/Math.max(W,H));
  w=Math.round(W*ratio);h=Math.round(H*ratio);
  for(const g of [light,fx]){g.canvas.width=w;g.canvas.height=h}
  render.setSize(w,h,false);world.size(w,h);draw();
}
function draw(){
  world.pose(t,request);
  light.clearRect(0,0,w,h);back(light,w,h,t,world.pairs);
  try{render.render(world.scene,world.cam)}
  catch(error){if(software)throw error;fallback();resize();return}
  fx.clearRect(0,0,w,h);front(fx,w,h,t,world.pairs,request);
}
function next(now){
  af=0;if(paused||document.hidden)return;
  if(!started)started=now;
  const delta=last?now-last:0;
  if(delta>=1000/(software?30:60)-1||!last){
    if(!software&&now-started>2500){
      sluggish=delta>85?sluggish+1:Math.max(0,sluggish-2);
      if(sluggish>=12){fallback();resize()}
    }
    last=now;t+=Math.min(delta/1000,.115);draw();
  }
  af=requestAnimationFrame(next);
}
function sync(){
  cancelAnimationFrame(af);last=0;
  const text=paused?'Play':'Pause';motion.setAttribute('aria-label',text);motion.title=text;
  $('#pause').toggleAttribute('hidden',paused);$('#play').toggleAttribute('hidden',!paused);
  if(!paused&&!document.hidden)af=requestAnimationFrame(next);
}
function wish(pair,x=.5,y=.91){
  request={pair,when:t,x,y};
  $('#said').textContent=['The dragon flutters its wings.','The wolf bounds through a ring of light.','Both companions welcome the star.'][pair<0?2:pair];
  if(paused){
    if(reduce.matches){request.when=t-.96;draw();return}
    paused=false;sync();
  }
}
function locate(e){
  const b=stage.getBoundingClientRect();
  const x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
  let d=Infinity,pair=0;
  for(const p of world.pairs){
    for(const [u,v] of [p.face,p.chest,p.glow,p.paws]){
      const score=Math.hypot(w*x-u,h*y-v)/p.unit;
      if(score<d){d=score;pair=p.index}
    }
  }
  return {pair,x,y,d};
}
$('#sky').onclick=e=>{if(e.target!==e.currentTarget)return;const {pair,x,y}=locate(e);wish(pair,x,y)};
$('#sky').onpointermove=e=>{e.currentTarget.style.cursor=locate(e).d<.59?'pointer':'crosshair'};
$('#left').onclick=()=>wish(0);$('#right').onclick=()=>wish(1);
cmd.onclick=()=>wish(-1);
motion.onclick=()=>{paused=!paused;sync()};
if(document.fullscreenEnabled){
  wide.hidden=false;
  wide.onclick=async()=>{try{if(!document.fullscreenElement)await stage.requestFullscreen();else await document.exitFullscreen()}catch{wide.hidden=true}};
  document.addEventListener('fullscreenchange',()=>{
    wide.title=document.fullscreenElement?'Exit full screen':'Full screen';
    wide.setAttribute('aria-label',wide.title);
    resize();
  });
}
reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});
document.addEventListener('visibilitychange',sync);
window.addEventListener('resize',resize);
resize();sync();$('#note').textContent='';
