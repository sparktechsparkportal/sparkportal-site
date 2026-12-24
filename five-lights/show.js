import {createActors} from './cast.js?v=18';
import {normalizeLook} from './avatar.js?v=18';
const rules=PointsCore.SPARKADE;
export const sample=['Rowan','Lily','Finn','Hazel','Leo','Ivy','June'].map((name,i)=>({
 name,previewLook:normalizeLook({base:[1,3,5,6].includes(i)?'girl':'boy',hair:[0,0,1,2,2,1,0][i],outfit:[1,2,3,4,0,1,3][i],pin:['none','star','none','bow','none','none','tiara'][i],glasses:i===2?'round':'none',skin:i%3,jacket:['#183164','#8e3f51','#176061','#795295','#183164','#176061','#d47f32'][i]}),
 companion:{species:rules.COMPANIONS[i%5].id,stage:1}
}));
export function avatarFor(s){
 const look=s.avatarV2;
 const legacy=/^\d{9}$/.test(s.look)?String(s.look):'';
 return {v:1,body:look?.body||(['body-01','body-01','body-02','body-02','body-03','body-03'][legacy[1]]||'body-01'),
  hair:look?.hair||(['hair-01','hair-01','hair-03','hair-01','hair-01','hair-02','hair-02','hair-04','hair-04','hair-04'][legacy[2]]||'hair-01'),
  outfit:look?.outfit||'outfit-01'};
}
export function lookFor(s) {
 if(s.previewLook)return normalizeLook(s.previewLook);
 const av=avatarFor(s),ha=av.hair,out=av.outfit;
 const girl=ha==='hair-02'||ha==='hair-04';
 const items=new Set(s.market?.dress||[]);
 const jacket=items.has('mk-festival-jacket')?'#8e3f51':items.has('mk-hanbok-vest')?'#795295':items.has('mk-explorer-jacket')?'#176061':'#183164';
 return normalizeLook({glasses:items.has('mk-round-glasses')?'round':'none',pin:items.has('mk-crown-hairpin')?'tiara':items.has('mk-star-badge')?'star':'none',jacket,base:girl?'girl':'boy',skin:av.body==='body-02'?2:0,hair:ha==='hair-02'?1:ha==='hair-03'?2:0,outfit:out==='outfit-02'?1:out==='outfit-03'?3:0});
}
// One clock for the whole lineup. A settled pose sleeps until the next
// blink or pet effect. Input and changes to the viewport wake it immediately.
const stages=new Set(),slow=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let frameId=null,wakeTimer=null;
function stopClock(){
 if(frameId!==null)cancelAnimationFrame(frameId);
 clearTimeout(wakeTimer);frameId=wakeTimer=null;
}
function requestFrame(){
 clearTimeout(wakeTimer);wakeTimer=null;
 if(stages.size&&!document.hidden&&frameId===null)frameId=requestAnimationFrame(paintStages);
}
function paintStages(ms){
 frameId=null;
 if(document.hidden)return;
 let next=Infinity;
 for(const item of stages){
  if(item.due<=ms+1)item.due=item.paint(ms);
  next=Math.min(next,item.due);
 }
 if(next===Infinity)return;
 const wait=next-performance.now()-10;
 if(wait>6)wakeTimer=setTimeout(requestFrame,wait);
 else requestFrame();
}
function refreshStages(){
 stopClock();
 for(const item of stages)item.due=0;
 requestFrame();
}
export function stage(canvas,initial,options={}){
 const actors=createActors(canvas),item={due:0,paint};
 let s=initial,opt=options,look=lookFor(s),action='',reaction=0,until=0,visible=true;
 function refresh(){item.due=0;requestFrame()}
 const sizeObserver=globalThis.ResizeObserver&&new ResizeObserver(refresh);
 const viewObserver=globalThis.IntersectionObserver&&new IntersectionObserver(([entry])=>{
  if(visible!==entry.isIntersecting){visible=entry.isIntersecting;refresh()}
 });
 function paint(ms){
  if(!canvas.isConnected){destroy();return Infinity}
  if(!visible)return Infinity;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return sizeObserver?Infinity:ms+300;
  const pet=s.companion,child=opt.showChild!==false,both=child&&!!pet&&opt.showPet!==false;
  const size=Math.min(h*(opt.scale||.77),w/(both?1.69:1.1));
  const reacting=!slow?.matches&&ms<until;
  actors.update({...look,crest:opt.crest,closeUp:opt.closeUp,x:.5-(both?size/w*(pet.stage>1?.30:opt.closeUp?.296:.255):0),y:opt.floor||.892,size:size/h,
   moving:false,night:!!opt.night,action:reacting?action:'idle',reaction,pet:pet?.species||'dragon',stage:pet?.stage??0,petGear:s.petGear,showPet:!!pet&&opt.showPet!==false,showChild:child,crowd:opt.crowd,scene:'wardrobe'});
  // Classroom projectors frequently run at reduced browser zoom. The actors
  // already account for pixel ratio, so boost only small, low-density lineups.
  // Keep the extra backing pixels inside the existing crowd budget.
  const density=globalThis.devicePixelRatio||1;
  const boost=opt.crowd&&density<1.25?Math.max(1,Math.min(1.25,Math.sqrt(180000/(w*h)))/Math.max(.5,density)):1;
  const delay=actors.frame(slow?.matches?2:ms*.001+(opt.phase||0),Math.round(w*boost),Math.round(h*boost));
  return ms+Math.max(opt.crowd&&!reacting?70:40,delay);
 }
 function destroy(){
  sizeObserver?.disconnect();viewObserver?.disconnect();
  if(!stages.delete(item)||stages.size)return;
  stopClock();
  document.removeEventListener('visibilitychange',refreshStages);
  window.removeEventListener('resize',refreshStages);
  slow?.removeEventListener?.('change',refreshStages);
 }
 if(!stages.size){
  document.addEventListener('visibilitychange',refreshStages);
  window.addEventListener('resize',refreshStages);
  slow?.addEventListener?.('change',refreshStages);
 }
 stages.add(item);sizeObserver?.observe(canvas);viewObserver?.observe(canvas);requestFrame();
 return {
  update(student,opts={}){s=student;look=lookFor(s);opt={...opt,...opts};refresh()},
  react(a){reaction++;action=['jump','snack','cheer'].includes(a)?'jump':a==='drink'?'wave':'pet';until=performance.now()+(action==='jump'?720:1550);refresh()},
  destroy
 }
}

const css=`
.sc-show{
 --gold:#ffe09b;--ink:#10284e;--glass:linear-gradient(#183765f7,#091c3cf7);
 --shadow:0 3px 10px #0716334d;--edge:1px solid #e6bc77;
 --size:clamp(14px,min(1.36vw,2.6dvh),22px);
 width:100%;height:100dvh;position:relative;isolation:isolate;pointer-events:auto;overflow:hidden;
 color:#fff8e5;background:#132349;font:700 var(--size)/1.22 var(--body)
}
.sc-show [hidden]{display:none!important}
.sc-scene{position:absolute;inset:0;z-index:-1;background:url(assets/court-day-v2.webp) center 62%/cover}
.sc-night .sc-scene{background-image:url(assets/court-night-v2.webp)}
.sc-scene::after{content:"";position:absolute;inset:0;background:linear-gradient(#031b4580,transparent 18%,transparent 71%,#34123036)}
.sc-show button,.sc-show a{font:inherit;color:inherit;text-decoration:none;cursor:pointer;transition:filter .18s,background-color .18s}
.sc-show :is(button,a):focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px #183359}
.sc-bar,.sc-tools,.sc-info,.sc-nav,.sc-details,.sc-tag{display:flex;align-items:center;gap:clamp(6px,.7vw,15px);justify-content:center;min-width:0}
.sc-bar{padding:max(1.8dvh,env(safe-area-inset-top)) 2vw 0;justify-content:space-between}
.sc-info{justify-content:flex-start}
.sc-logo{width:clamp(105px,14vw,224px);height:clamp(40px,6.8dvh,78px);border:2px solid #ffdf98;background:#fff6db;border-radius:60px;object-fit:contain;padding:4px .7em;box-shadow:var(--shadow),inset 0 0 0 1px #cea554;flex:none}
.sc-badge,.sc-progress,.sc-msg,.sc-tag,.sc-empty,.sc-show .sc-btn{background:var(--glass);border:var(--edge);box-shadow:var(--shadow);border-radius:999px}
.sc-badge,.sc-msg,.sc-show .sc-btn{padding:.58em .95em;white-space:nowrap}
.sc-badge{font-size:1.08em;color:var(--gold);max-width:20vw}
.sc-elide{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sc-progress{flex:0 1 32vw;min-width:0;padding:.35em 1.1em .49em;border-radius:1.1em}
.sc-goal{display:flex;gap:.6em;justify-content:space-between;align-items:baseline}
.sc-count{white-space:nowrap;color:var(--gold);font-variant-numeric:tabular-nums}
.sc-track{margin-top:.22em;height:.44em;background:#08142c;box-shadow:0 1px 0 #ffffff4d;border-radius:20px;overflow:hidden}
.sc-fill{height:100%;border-radius:20px;background:linear-gradient(90deg,#ffaf52,#ffed90);box-shadow:0 0 7px #ffe094}
.sc-complete .sc-fill{background:#68edca}
.sc-tools{flex:none}
.sc-show .sc-btn{min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:.44em}
.sc-btn svg{width:1.18em;height:1.18em;display:block;flex:none}
.sc-show .sc-btn:hover{filter:brightness(1.24)}
.sc-show .sc-btn.sc-gold,.sc-msg.sc-reward{color:#402310;background:linear-gradient(#fff4ba,#ffca65);border:1px solid #fff4c1;box-shadow:var(--shadow),inset 0 0 0 1px #d68d30,0 2px 0 #9c561f}
.sc-nav{padding:1.6dvh 2vw 0}
.sc-nav .sc-btn{padding:.48em;min-width:42px}
.sc-nav .sc-all{padding:.56em 1em}
.sc-msg{padding:.44em 1.05em;max-width:88vw;text-align:center}
.sc-reward{font:700 clamp(18px,2vw,36px)/1.2 var(--heading)}
.sc-lineup{position:absolute;inset:35% 2% max(1.9dvh,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;align-content:stretch;justify-content:center;margin:auto;max-width:208dvh;--columns:var(--wide-columns);--rows:var(--wide-rows)}
.sc-lineup.sc-few{inset:31% 3% 8%}
.sc-lineup.sc-single{inset:24% 2% 14%}
.sc-show .sc-person{position:relative;margin:0;padding:0;border:0;border-radius:22px;flex:0 0 calc((100% - 1px) / var(--columns));height:calc((100% - 1px) / var(--rows));min-width:0;min-height:0;display:flex;align-items:flex-end;justify-content:center;font-size:clamp(17px,min(2vw,3.3dvh),34px)}
.sc-person canvas{display:block;position:absolute;left:0;top:0;width:100%;height:calc(100% - .9em);filter:drop-shadow(0 1px 2px #24112b44)}
.sc-night .sc-person canvas{filter:drop-shadow(0 2px 2px #160f3080)}
.sc-tag{position:relative;max-width:95%;padding:.17em .78em;box-shadow:var(--shadow),inset 0 1px 1px #fff3}
.sc-person:is(:hover,:focus-visible) .sc-tag{background:#fff1be;color:#482311;border-color:white}
.sc-single .sc-person{flex-basis:100%;max-width:108dvh;font-size:clamp(25px,min(3.6vw,6dvh),56px)}
.sc-single .sc-tag{font-family:var(--heading);padding:.19em .95em}
.sc-single .sc-person canvas{height:calc(100% - .65em)}
.sc-details{position:absolute;bottom:max(3dvh,env(safe-area-inset-bottom));left:2%;right:2%}
.sc-empty{position:absolute;left:50%;top:57%;transform:translate(-50%,-50%);text-align:center;padding:1.35em 1.6em;border-radius:26px;width:max-content;max-width:90%}
.sc-empty strong{display:block;font:700 1.6em/1.2 var(--heading);color:var(--gold)}
.sc-empty p{margin:.65em 0}
@media(max-width:960px){
 .sc-bar{gap:9px}.sc-show .sc-tools .sc-btn{padding:.6em .75em}.sc-full span{display:none}.sc-badge{max-width:22vw}
}
@media(max-width:745px) and (min-height:521px){
 .sc-logo{display:none}.sc-bar{flex-wrap:wrap;padding:12px 3vw 0;gap:8px}
 .sc-badge{max-width:36vw;padding:.64em .7em;font-size:1em}
 .sc-progress{order:3;flex-basis:100%}.sc-nav{padding-top:10px}.sc-nav .sc-btn{flex:none}
 .sc-show .sc-tools .sc-btn{min-height:40px;padding:.52em .68em}.sc-time span,.sc-return svg{display:none}
 .sc-lineup{left:.5%;right:.5%}.sc-tag{padding:.2em .45em}.sc-details{flex-wrap:wrap}.sc-details .sc-msg{max-width:96vw}
 .sc-lineup.sc-single{top:29%;bottom:19%}.sc-lineup.sc-few{bottom:16%}
}
/* Wrap in the same order as the roster, including when the display returns
   from spotlight mode. Narrow rows always fill their width before wrapping. */
@media(max-aspect-ratio:11/10){
 .sc-many:not([data-seats="6"]){--columns:3;--rows:3}
 .sc-lineup[data-seats="7"] .sc-person:is(:nth-child(-n+2),:nth-last-child(-n+2)),
 .sc-lineup[data-seats="8"] .sc-person:is(:nth-child(4),:nth-child(5)){--columns:2}
 .sc-lineup[data-seats="10"] .sc-person:nth-child(n+4):nth-child(-n+7){--columns:4}
}
@media(max-aspect-ratio:4/5){
 .sc-show .sc-person{font-size:clamp(15px,3.75vw,26px)}
 .sc-show .sc-single .sc-person{font-size:clamp(24px,5vw,35px)}
 .sc-lineup.sc-many{top:36%}
 .sc-lineup[data-seats="6"]{--columns:2;--rows:3}
 .sc-lineup[data-seats="10"]{--rows:4}
 .sc-lineup[data-seats="10"] .sc-person:nth-child(n+4):nth-child(-n+7){--columns:3}
 .sc-lineup[data-seats="10"] .sc-person:is(:nth-child(-n+2),:nth-last-child(-n+2)){--columns:2}
}
@media(max-aspect-ratio:3/5){
 .sc-lineup[data-seats="8"]{--columns:2;--rows:4}
 .sc-lineup[data-seats="10"]{--columns:2;--rows:5;top:31%}
 .sc-lineup[data-seats="10"] .sc-person:nth-child(n+4):nth-child(-n+7){--columns:2}
}
@media(max-height:520px){
 .sc-show{--size:13px}.sc-bar{padding:5px 1.5vw 0}.sc-logo{display:none}
 .sc-show .sc-btn,.sc-badge,.sc-msg,.sc-show .sc-tools .sc-btn{min-height:0;padding:.44em .75em}
 .sc-progress{flex-basis:38vw;padding:.25em .8em .4em}.sc-nav{padding-top:5px}.sc-nav .sc-btn{min-width:32px}
 .sc-lineup.sc-single{top:28%;bottom:15%}.sc-reward{font-size:15px}
 .sc-show .sc-person{font-size:14px}.sc-show .sc-single .sc-person{font-size:20px}.sc-details{bottom:1.8dvh}
}
@media(max-width:560px) and (max-height:520px){.sc-time span,.sc-return svg{display:none}.sc-badge{max-width:20vw}.sc-progress{flex-basis:30vw}}
@media(max-width:745px){
 .sc-show .sc-tools:has(.sc-points){flex-wrap:wrap;flex-shrink:1}
 .sc-show .sc-bar:has(.sc-points){flex-wrap:wrap}
 .sc-show .sc-bar:has(.sc-points) .sc-logo{display:none}
}
@media(max-width:520px){
 .sc-show .sc-tools:has(.sc-points){width:100%;gap:5px;justify-content:space-between}
 .sc-show .sc-tools:has(.sc-points) .sc-btn{padding-inline:7px}
 .sc-show .sc-tools:has(.sc-points) .sc-return svg{display:none}
}
@media(prefers-reduced-motion:no-preference){
 .sc-reward,.sc-single .sc-tag{animation:sc-rise .32s ease-out both}
 @keyframes sc-rise{from{transform:translateY(12px);opacity:.2}}
}
`;

const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const symbols={
 day:icon('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0'),
 night:icon('M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'),
 full:icon('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5'),
 prev:icon('M15 5l-7 7 7 7'),next:icon('M9 5l7 7-7 7')
};
let courtAtNight=true;
const pageSize=10;

export function showCastle(root,cls=null,back=null,extensions={}){
 const demo=!cls,projector=!!extensions.projector;
 const students=demo?sample.map(s=>({...s})):(cls.students||[]).filter(s=>s.active!==false);
 if(demo)try{
  const saved=JSON.parse(localStorage.getItem('five-lights-v1'));
  if(saved?.version===1)students.forEach((s,i)=>{
   const p=saved.players?.[i];
   if(p?.created&&p.look)s.previewLook=normalizeLook(p.look);
   if(Number.isInteger(p?.pet)&&rules.COMPANIONS[p.pet])s.companion={species:rules.COMPANIONS[p.pet].id,stage:1};
   if(p?.petGear)s.petGear=p.petGear;
  });
 }catch{}

 const wrap=document.createElement('section');
 wrap.className='sc-show';
 wrap.setAttribute('aria-label','Class castle');
 wrap.innerHTML=`<style>${css}</style><div class="sc-scene" aria-hidden="true"></div>
  <div class="sc-bar">
   <div class="sc-info"><img class="sc-logo" src="assets/wordmark.webp" alt="SPARKADE"><span class="sc-badge sc-elide"></span></div>
   <div class="sc-tools">${projector?'':'<spark-sound></spark-sound>'}
    <button class="sc-btn sc-time"></button><button class="sc-btn sc-full"></button>
    ${projector?'':back?'<button class="sc-btn sc-return">'+symbols.prev+'Class board</button>':'<a class="sc-btn sc-return" href="./#classes">My classes</a>'}
   </div>
  </div>
  <div class="sc-nav">
   <button class="sc-btn sc-prev">${symbols.prev}</button>
   <button class="sc-btn sc-gold sc-all">Everyone</button>
   <div class="sc-msg sc-prompt sc-elide" role="status"></div>
   <button class="sc-btn sc-more">${symbols.next}</button>
  </div>
  <div class="sc-lineup"></div>
  <div class="sc-details" hidden><div class="sc-msg sc-elide" aria-live="polite"></div><button class="sc-btn sc-gold sc-next">Next stage</button></div>
  <div class="sc-empty" hidden><strong>Your castle is ready</strong><p></p></div>`;
 root.replaceChildren(wrap);
 const $=selector=>wrap.querySelector(selector);
 const label=(node,text)=>{node.title=node.textContent=text};
 const namedButton=(node,name,svg)=>{
  node.setAttribute('aria-label',name);node.title=name;
  node.innerHTML=svg+'<span>'+name+'</span>';
 };
 const locked=()=>!!extensions.locked?.();
 if(!projector)$('.sc-return').onclick=()=>{
  if(locked())return false;
  back?.();
 };
 if(back&&!projector&&typeof extensions.onPoints==='function'){
  const points=document.createElement('button');
  points.type='button';points.className='sc-btn sc-gold sc-points';
  points.textContent='Points';
  points.onclick=()=>{if(!locked())extensions.onPoints()};
  $('.sc-tools').prepend(points);
 }
 const badge=demo?'Sample class':(cls.demo?'Practice · ':'')+(cls.code||cls.name||'Class castle');
 label($('.sc-badge'),badge);
 const count=students.length,lineup=$('.sc-lineup'),hint=$('.sc-prompt'),all=$('.sc-all'),next=$('.sc-more'),prev=$('.sc-prev');
 const focus=cls?.focus?.delta<=0?null:cls?.focus;
 let index=focus?.studentId!=null?students.findIndex(s=>s.studentId!=null&&String(s.studentId)===String(focus.studentId)):-1;
 let award=focus?.delta>0&&(index>=0||focus.group)?focus:null;
 let offset=Math.floor(Math.max(0,index)/pageSize)*pageSize,shown=1,night=courtAtNight;
 let arts=[],timer,clearDecor,decorKey,page;
 function lighting(){
  const earned=demo?[0,0,50,150,300][shown-1]:0,key=night+':'+earned;
  if(decorKey===key)return;
  decorKey=key;
  wrap.classList.toggle('sc-night',night);
  namedButton($('.sc-time'),night?'Day':'Night',night?symbols.day:symbols.night);
  clearDecor?.();
  clearDecor=extensions.decorateCastle?.($('.sc-scene'),{
   earned,night,season:'auto',room:false,owned:[],goal:false
  });
 }
 function clear(){
  for(const item of arts)item.art.destroy();
  arts=[];lineup.replaceChildren();
 }
 function render(){
  // Projected rewards zoom one seat without rebuilding all the other canvases.
  // Keep only this page. The display discards the castle if any seat changes.
  if(!projector||page!==offset)clear();
  page=offset;
  lighting();
  const solo=index>=0,from=solo?index:offset,visible=solo?1:Math.min(pageSize,count-offset);
  const rows=visible<=3?1:2,columns=Math.max(1,Math.ceil(visible/rows));
  lineup.className='sc-lineup'+(solo?' sc-single':rows===1?' sc-few':visible>=6?' sc-many':'');
  lineup.dataset.seats=visible;
  lineup.style.setProperty('--wide-rows',rows);
  lineup.style.setProperty('--wide-columns',columns);
  $('.sc-nav').hidden=!count;
  all.hidden=!solo;
  prev.hidden=next.hidden=solo?count<2:count<=pageSize;
  prev.disabled=!solo&&offset===0;
  next.disabled=!solo&&offset+pageSize>=count;
  prev.setAttribute('aria-label',solo?'Previous student':'Previous group');
  next.setAttribute('aria-label',solo?'Next student':'Next group');
  hint.classList.toggle('sc-reward',!!award);
  const range=(offset+1)+'–'+(offset+visible)+' of '+count;
  hint.hidden=solo&&!award;
  label(hint,award?'✦ '+(award.group?award.group+' · ':'')+'+'+award.delta+(award.group?' each':'')+' · '+(award.label||'Well done!'):
    count>pageSize?range+' · Choose a student':'Choose a student');
  $('.sc-details').hidden=!solo;
  $('.sc-empty').hidden=!!count;
  const start=projector?offset:from,end=projector?Math.min(count,offset+pageSize):from+visible;
  for(let i=start;i<end;i++){
   const source=students[i];
   const student=demo&&solo?{...source,companion:{...source.companion,stage:shown}}:source;
   const name=student.name||'Student '+(i+1),pet=student.companion,kind=rules.companion(pet?.species);
   const companion=kind?kind.name+' · '+(kind.stages[pet.stage-1]||'Egg'):'';
   let item=arts[i-start];
   if(!item){
    const button=document.createElement('button'),canvas=document.createElement('canvas'),tag=document.createElement('span');
    button.className='sc-person';button.type='button';
    canvas.setAttribute('aria-hidden','true');
    tag.className='sc-tag';const text=document.createElement('span');text.className='sc-elide';label(text,name);tag.append(text);
    button.append(canvas,tag);lineup.append(button);
    const art=stage(canvas,student,{night,scale:solo?.76:.81,floor:.91,phase:i*.73,crowd:!solo});
    item={art,student,button,solo};
    arts.push(item);
    button.onclick=()=>index===i?art.react(pet?'pet':'cheer'):select(i);
   }
   const {art,button}=item;
   button.hidden=solo&&index!==i;
   if(button.hidden)continue;
   if(item.solo!==solo){
    item.solo=solo;
    art.update(student,{scale:solo?.76:.81,crowd:!solo});
   }
   button.setAttribute('aria-label',(solo?'Greet ':'Show ')+name+(kind?' · '+companion:''));
   if(solo){
    label($('.sc-details .sc-msg'),(demo?'Preview '+shown+' / 5 · ':'')+(companion||'Welcome to the castle!'));
    $('.sc-next').hidden=!demo;
    $('.sc-next').textContent=shown===5?'Back to baby':'Next stage';
   }
   if(award)art.react('cheer');
  }
  extensions.onSelect?.(solo?students[index]:null);
 }
 function select(i,keyboard=true){
  if(locked())return;
  clearTimeout(timer);award=null;shown=1;index=i;
  if(i>=0)offset=Math.floor(i/pageSize)*pageSize;
  render();
  if(keyboard)(i<0?lineup.querySelector('button'):all)?.focus({preventScroll:true});
 }
 function move(dir){
  if(locked())return;
  if(index>=0)select((index+dir+count)%count,false);
  else if(offset+dir*pageSize>=0&&offset+dir*pageSize<count){
   offset+=dir*pageSize;select(-1,false);
  }
 }
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);
 all.onclick=()=>select(-1);
 $('.sc-time').onclick=()=>{
  courtAtNight=night=!night;
  lighting();
  for(const {art,student} of arts)art.update(student,{night});
 };
 $('.sc-next').onclick=()=>{
  if(locked()||!demo||index<0)return;
  shown=shown%5+1;render();arts[0].art.react('pet');
 };
 const key=e=>{
  if(locked()||(e.key!=='Escape'&&e.target?.closest?.('.cr-bar')))return;
  if(document.querySelector('.tb-modal[open]')||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!count)return;
  if(e.key==='Escape'&&index>=0)select(-1);
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-1:1);
  else return;
  e.preventDefault();
 };
 const full=()=>namedButton($('.sc-full'),document.fullscreenElement?'Exit full screen':'Full screen',symbols.full);
 $('.sc-full').hidden=!document.fullscreenEnabled;
 $('.sc-full').onclick=()=>{if(!locked())(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>$('.sc-full').hidden=true)};
 document.addEventListener('fullscreenchange',full);document.addEventListener('keydown',key);full();
 if(!count){
  $('.sc-empty p').textContent=projector?'Waiting for the class to join.':'Add students to bring your class to the courtyard.';
  if(!projector&&extensions.add){
   const add=document.createElement('button');add.className='sc-btn sc-gold';add.textContent='Add students';
   add.onclick=()=>{if(!locked())extensions.add()};$('.sc-empty').append(add);
  }
 }
 render();
 if(award)timer=setTimeout(()=>select(-1,false),3800);
 const stop=()=>{
  clearTimeout(timer);clear();clearDecor?.();
  document.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',full);
  if(!projector&&document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  wrap.remove();
 };
 if(extensions.onSelect&&!projector)stop.focusStudent=id=>{
  const i=students.findIndex(s=>s.studentId===id);
  if(i>=0)select(i,false);
 };
 stop.everyone=()=>{if(index>=0&&arts.length)select(-1)};
 stop.celebrate=()=>{if(index>=0)arts[projector?index-offset:0]?.art.react('cheer')};
 if(projector)stop.reward=focus=>{
  if(locked())return;
  const target=focus?.delta>0&&focus.studentId!=null?students.findIndex(s=>s.studentId===focus.studentId):-1;
  const next=focus?.delta>0&&(target>=0||focus.group)?focus:null;
  if(!next&&!award)return;
  clearTimeout(timer);
  index=target;award=next;
  if(index>=0)offset=Math.floor(index/pageSize)*pageSize;
  render();
  if(award)timer=setTimeout(()=>select(-1,false),3800);
 };
 return stop;
}
