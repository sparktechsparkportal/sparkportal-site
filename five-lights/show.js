import {createActors} from './cast.js?v=5';
import {normalizeLook,renderPortrait} from './avatar.js';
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
export function stage(canvas,initial,options={}){
 const actors=createActors(canvas);
 let s=initial,opt=options,action='',until=0,id,last=-1;
 const slow=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(ms){
  if(!canvas.isConnected)return;
  id=requestAnimationFrame(draw);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h||ms-last<(slow.matches?240:40))return;
  last=ms;
  const pet=s.companion,child=opt.showChild!==false,both=child&&!!pet&&opt.showPet!==false;
  const size=Math.min(h*(opt.scale||.77),w/(both?1.69:1.1));
  const react=ms<until?action:'idle';
  actors.update({...lookFor(s),x:.5-(both?size/w*(pet.stage>1?.30:.255):0),y:opt.floor||.892,size:size/h,
   moving:false,night:!!opt.night,action:slow.matches?'idle':react,pet:pet?.species||'dragon',stage:pet?.stage??0,petGear:s.petGear,showPet:!!pet&&opt.showPet!==false,showChild:child,scene:'wardrobe'});
  actors.frame(slow.matches?2:ms*.001)
 }
 id=requestAnimationFrame(draw);
 return {update(student,opts={}){s=student;opt={...opt,...opts};last=-1},react(a){action=['jump','snack','cheer'].includes(a)?'jump':a==='drink'?'wave':'pet';until=performance.now()+(action==='jump'?720:1550)},destroy(){cancelAnimationFrame(id)}}
}
const css=`
.sc-show{--edge:#ffe6a2;display:grid;grid-template-rows:auto 1fr auto;width:100%;height:100dvh;position:relative;isolation:isolate;pointer-events:auto;background:#081b3d;color:#fff5dc}
.sc-scene{position:absolute;inset:0 0 14%;background:linear-gradient(#10244a44,transparent 29%,transparent 80%,#07153491),url(assets/court-day-v2.webp) center center/cover;z-index:-1}
.sc-night .sc-scene{background-image:linear-gradient(#06132d44,transparent 40%,#06132d25),url(assets/court-night-v2.webp)}
.sc-bar,.sc-picks,.sc-name,.sc-tools,.sc-paging{display:flex;align-items:center;justify-content:center;gap:clamp(5px,1vw,16px)}
.sc-bar{justify-content:space-between;padding:1.6vh 2vw;background:linear-gradient(#071c40bd,transparent);min-width:0}
.sc-show button,.sc-show a{transition:transform .15s,filter .15s;color:inherit;text-decoration:none;cursor:pointer}
.sc-show .sc-btn,.sc-badge,.sc-name,.sc-page{border:1px solid #e8be74;background:linear-gradient(#193a6bfa,#081837fa);border-radius:40px;box-shadow:0 3px 10px #03132b52,inset 0 0 0 2px #fff2;padding:.58em 1em;font-size:clamp(15px,1.35vw,22px);white-space:nowrap}
.sc-show .sc-btn:hover,.sc-show .sc-btn:focus-visible{background:#305ca2}
.sc-logo{display:flex;align-items:center;justify-content:center;width:min(20vw,252px);height:clamp(44px,7.8vh,74px);padding:3px 12px;border:2px solid #deb565;border-radius:60px;background:#fff3d5;box-shadow:inset 0 0 0 3px #f9da9d,0 4px 12px #210e0070}
.sc-logo img{object-fit:contain;width:100%;max-height:100%}
.sc-badge{color:#ffe7ab;letter-spacing:.015em}
.sc-stage{position:relative;min-height:0;min-width:0}
.sc-canvas{position:absolute;inset:0;width:100%;height:100%}
.sc-title{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;position:absolute;bottom:0;left:0;right:0;gap:9px}
.sc-name{font:700 clamp(20px,2.3vw,36px)/1.15 var(--heading);padding:.37em 1em;gap:.56em;max-width:96%;white-space:normal;overflow-wrap:anywhere}
.sc-name small{font:700 .66em/1.2 var(--body);color:#ffe1a2}
.sc-show .sc-btn.sc-next,.sc-show .sc-btn.sc-next:hover,.sc-show .sc-btn.sc-next:focus-visible{color:#372202;background:linear-gradient(#fff8c4,#f9c34d);border:2px solid #f6d27a;box-shadow:inset 0 0 0 1px #ad681e,0 2px 0 #9a5412}
.sc-floor{padding:1.1vh 2vw max(1.8vh,env(safe-area-inset-bottom));background:radial-gradient(ellipse at 50% 110%,#23518b,#071634 80%);border-top:1px solid #f2c574;margin-top:1.7vh}
.sc-prompt{text-align:center;color:#ffe6a7;font-size:clamp(15px,1.25vw,20px);margin-bottom:1vh}
.sc-prompt.sc-reward{font-size:clamp(20px,2vw,32px);font-family:var(--heading);color:#ffda71}.sc-picks{align-items:stretch;gap:min(1.25vw,19px);min-width:0}
.sc-show .sc-person{flex:1 1 0;min-width:0;max-width:min(155px,17vh);padding:3px 2px 5px;border:1px solid #8a9ebf;border-radius:15px;display:grid;place-items:center;align-content:start;background:linear-gradient(#39609b,#112954);gap:.25vh;font-size:clamp(15px,1.4vw,22px);line-height:1.15;overflow-wrap:anywhere}
.sc-person canvas{height:min(9vh,9vw);width:100%;object-fit:contain;filter:drop-shadow(0 2px 3px #11213e60)}
.sc-person[aria-pressed=true]{background:linear-gradient(#fffbe5,#ffd774);border-color:#fff2af;color:#361f08;box-shadow:0 0 0 2px #fdbe48,0 0 16px #ffca405c}
.sc-person:hover{transform:translateY(-3px)}.sc-show button:focus-visible,.sc-show a:focus-visible{outline:3px solid white;outline-offset:2px}
@media(max-width:700px){.sc-logo{width:34vw;padding:4px 8px;height:40px}.sc-bar{flex-wrap:wrap;padding:10px 3vw;gap:8px}.sc-badge{order:3;width:100%;text-align:center;font-size:14px;padding:6px 12px}.sc-show .sc-btn{padding:.52em .7em;font-size:14px}.sc-floor{padding:10px 3vw 14px}.sc-picks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.sc-person canvas{height:min(7vh,14vw)}.sc-show .sc-person{width:100%;max-width:none;font-size:14px}.sc-scene{bottom:23%}.sc-name{font-size:21px;padding:.42em .75em}.sc-title{gap:5px}.sc-name small{font-size:14px}}
@media(max-width:425px){.sc-logo{width:26vw}.sc-tools{gap:4px}.sc-show .sc-btn{font-size:13px;padding:8px}.sc-title{bottom:0;gap:3px}.sc-name{font-size:19px}}
@media(max-height:520px){.sc-bar{flex-wrap:nowrap;padding:5px 2vw}.sc-logo{max-height:36px;width:20vw}.sc-show .sc-btn,.sc-badge{width:auto;font-size:13px;order:0;padding:6px 9px}.sc-name{font-size:18px}.sc-prompt{font-size:13px}.sc-picks{display:flex;gap:6px}.sc-show .sc-person{max-width:105px;font-size:13px}.sc-person canvas{height:8vh}.sc-floor{margin-top:6px;padding:4px 2vw 7px}}
`;
export function showCastle(root,cls=null,back=null,extensions={}){
 const demo=!cls,students=demo?sample.map(s=>({...s})):cls.students.filter(s=>s.active!==false);
 if(demo)try{
  const saved=JSON.parse(localStorage.getItem('five-lights-v1'));
  if(saved?.version===1)students.forEach((s,i)=>{
   const p=saved.players?.[i];
   if(p?.created&&p.look)s.previewLook=normalizeLook(p.look);
   if(Number.isInteger(p?.pet)&&rules.COMPANIONS[p.pet])s.companion={species:rules.COMPANIONS[p.pet].id,stage:1};
   if(p?.petGear)s.petGear=p.petGear
  })
 }catch{}


 const wrap=document.createElement('section');wrap.className='sc-show';
 wrap.innerHTML='<style>'+css+'</style><div class="sc-scene"></div><div class="sc-bar"><a class="sc-logo" aria-label="SPARKADE home" href="./"><img alt="SPARKADE" src="assets/wordmark.webp"></a><span class="sc-badge"></span><div class="sc-tools"><button class="sc-btn sc-time">Night</button><button class="sc-btn sc-full">Full screen</button><a class="sc-btn sc-return" href="./#classes">My classes</a></div></div><div class="sc-stage"><canvas class="sc-canvas" aria-hidden="true"></canvas><div class="sc-title"><div class="sc-name" aria-live="polite"><span></span><small></small></div><button class="sc-btn sc-next">See growth</button></div></div><div class="sc-floor"><div class="sc-prompt"></div><div class="sc-paging"><button class="sc-btn sc-prev" aria-label="Previous students">‹</button><div class="sc-picks" style="flex:1"></div><button class="sc-btn sc-more" aria-label="More students">›</button></div></div>';
 root.replaceChildren(wrap);
 const $=s=>wrap.querySelector(s);
 let index=demo?0:Math.max(0,students.findIndex(s=>s.studentId===cls.focus?.studentId)),night=false,shown=1,offset=0,art,clearDecor;
 const preload=new Image();preload.src='assets/court-night-v2.webp';
 const award=cls?.focus;
 const prompt=$('.sc-prompt'),hint=demo?'Choose a student to meet their companion':'Choose a student to see them in the castle';
 const canvas=$('.sc-canvas'),tray=$('.sc-picks');
 const badge=demo?'Castle preview · Sample class':String(cls.code||cls.name);
 $('.sc-badge').textContent=badge;
 prompt.textContent=hint;
 if(back){$('.sc-return').textContent='Class board';$('.sc-return').onclick=e=>{e.preventDefault();back()}}
 function update(){
  const s=students[index],pet=s.companion,kind=rules.companion(pet?.species);
  const current=demo?{...s,companion:{...pet,stage:shown}}:s;
  const opts={night,scale:.75,floor:.84};
  if(!art)art=stage(canvas,current,opts);else art.update(current,opts);
  $('.sc-name span').textContent=s.name;
  const reward=award?.delta>0&&s.studentId===award.studentId;
  prompt.classList.toggle('sc-reward',reward);
  prompt.textContent=reward?'✦  +'+award.delta+'  ·  '+award.label:hint;
  $('.sc-name small').textContent=kind?kind.name+' · '+(current.companion.stage?kind.stages[current.companion.stage-1]:'Egg'):(s.balance>=10?'Ready for an egg':'Earn 10 Sparkles for an egg');
  $('.sc-next').textContent=demo?(shown===5?'Back to baby':'See next stage'):'Say hello';
  $('.sc-next').hidden=!demo&&!pet;
  for(const b of tray.children)b.setAttribute('aria-pressed',String(Number(b.dataset.index)===index));
  clearDecor?.();clearDecor=extensions.decorateCastle?.($('.sc-scene'),{earned:demo?[0,0,50,150,300][shown-1]:0,night,season:'auto',room:false,owned:[],goal:!demo&&cls.goal?.target>0&&cls.goal.progress>=cls.goal.target});
 }
 function choose(i){index=i;shown=1;update();art.react(students[i].companion?'pet':'cheer')}
 function page(n){
  offset=n;tray.replaceChildren();
  for(let i=n;i<Math.min(n+7,students.length);i++){
   const s=students[i],btn=document.createElement('button'),pic=document.createElement('canvas'),label=document.createElement('span');
   btn.className='sc-person';btn.dataset.index=i;pic.width=212;pic.height=160;pic.setAttribute('aria-hidden','true');label.textContent=s.name;
   btn.append(pic,label);tray.append(btn);btn.onclick=()=>choose(i);renderPortrait(pic,lookFor(s),'avatar');
  }
  $('.sc-prev').hidden=!offset;$('.sc-more').hidden=offset+7>=students.length;
 }
 $('.sc-prev').onclick=()=>{page(offset-7);choose(offset)};
 $('.sc-more').onclick=()=>{page(offset+7);choose(offset)};
 $('.sc-time').onclick=()=>{night=!night;wrap.classList.toggle('sc-night',night);$('.sc-time').textContent=night?'Day':'Night';update()};
 $('.sc-next').onclick=()=>{if(demo){shown=shown%5+1;update()}art.react('pet')};
 canvas.onclick=()=>art.react(students[index].companion?'pet':'cheer');
 const full=()=>$('.sc-full').textContent=document.fullscreenElement?'Exit full screen':'Full screen';
 $('.sc-full').hidden=!document.fullscreenEnabled;$('.sc-full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>$('.sc-full').hidden=true)};
 document.addEventListener('fullscreenchange',full);full();
 if(students.length){page(Math.floor(index/7)*7);update();if(award?.delta>0&&students[index].studentId===award.studentId)art.react('cheer')}
 else{
  $('.sc-name span').textContent='Your castle is ready';
  $('.sc-prompt').textContent='Add students to see their avatars here.';
  $('.sc-paging').hidden=true;
  $('.sc-next').textContent='Add students';$('.sc-next').onclick=extensions.add;
  $('.sc-time').hidden=true;
  canvas.onclick=null
 }
 return ()=>{if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});art?.destroy();clearDecor?.();document.removeEventListener('fullscreenchange',full);wrap.remove()};
}
