import {hairNames,outfits,colors,names,renderPortrait,warmWardrobe} from './avatar.js';
const tabs=['Avatar','Hair','Clothes','Extras'];
const pins=['none','star','bow','tiara'], glasses=['none','round','square','sun'];
const wand='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 12-12 4 4L7 21zM12 8l4 4M4 3v6M1 6h6M19 14v6m-3-3h6M20 2v3m-1.5-1.5h3"/></svg>';
const reset='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 .4 5"/></svg>';
const choose=arr=>arr[Math.floor(Math.random()*arr.length)];
export function fittingRoom(root,current,hasPet,trails,B,I){
 let look={...current},tab=0,pictures=[];
 const selected=(cmd,label,body,css,on)=>B('style:'+cmd,body,css,'aria-label="'+label+'" aria-pressed="'+on+'"');
 const pic=(delta={},crop='avatar')=>{
  const j=pictures.push([{...look,...delta},crop])-1;
  const [w,h]=crop==='outfit'?[220,220]:crop==='detail'?[170,144]:[236,178];
  return '<canvas data-look="'+j+'" width="'+w+'" height="'+h+'" aria-hidden="true"></canvas>';
 };
 const option=(key,value,label,crop='avatar')=>selected(key+':'+value,label,
     pic({[key]:value},crop)+'<span>'+label+'</span><i>'+I('check')+'</i>','aTile',look[key]===value);
 const group=(label,items,cls)=>'<div class="fitGroup"><h3>'+label+'</h3><div class="fitGrid '+cls+'">'+items.join('')+'</div></div>';
 function palette(name,key){
  return '<div class="palette"><h3>'+name+'</h3><div>'+colors[key].map((color,j)=>selected(key+':'+j,name+' '+names[key][j],
   '<i style="--dye:'+color+'">'+I('check')+'</i>','aDot',look[key]===(key==='skin'?j:color))).join('')+'</div></div>';
 }
 function options(){
  if(tab===0)return '<div class="fitGrid bases">'+['boy','girl'].map((v,i)=>option('base',v,['Boy','Girl'][i])).join('')+'</div>'+palette('Skin tone','skin');
  if(tab===1)return group('Hairstyle',hairNames[look.base].map((v,i)=>option('hair',i,v)),'styles')+palette('Hair color','hairColor');
  if(tab===2)return '<div class="fitGrid suits">'+outfits.map((v,i)=>option('outfit',i,v,'outfit')).join('')+'</div>'+palette('Outfit color','jacket');
  return group('Hair accessories',pins.map((v,i)=>option('pin',v,['None','Star','Bow','Crown'][i],'detail')),'extras')+
   group('Glasses',glasses.map((v,i)=>option('glasses',v,['No glasses','Round','Square','Shades'][i],'detail')),'extras')+
   (trails.length>1?group('Magic trail',trails.map(([id,name])=>selected('hat:'+id,name,name,'trailBtn',look.hat===id)),'effects'):'');
 }
 function paint(retain=false){
  const old=root.querySelector('.fitBody');
  const scroll=retain?old?.scrollTop||0:0;
  const focus=retain?document.activeElement?.dataset.cmd:null;
  pictures=[];
  root.innerHTML='<div class="studio">'+
   '<section class="tryOn" aria-label="Avatar preview"><div class="stageSpace"></div></section>'+
   '<section class="fittingBook" aria-label="Customize your avatar"><div class="fitHeader"><h1>'+(hasPet?'My avatar':'Create your avatar')+'</h1></div>'+
    '<div class="fitTabs">'+tabs.map((v,i)=>selected('tab:'+i,v,v,'fitTab',tab===i)).join('')+'</div>'+
    '<div class="fitBody">'+options()+'</div>'+
    '<div class="fitActions">'+B('style:reset',reset,'toolBtn','title="Reset my changes" aria-label="Reset my changes"')+
    B('style:shuffle',wand+'<span>Surprise me</span>','toolBtn shuffle','title="Surprise me" aria-label="Surprise me"')+
    B('style:save',I('check')+'Save avatar','gold')+'</div></section></div>';
  root.querySelectorAll('[data-look]').forEach(el=>renderPortrait(el,...pictures[el.dataset.look]));
  root.querySelector('.fitBody').scrollTop=scroll;
  if(focus)root.querySelector('[data-cmd="'+focus+'"]')?.focus({preventScroll:true});
 }
 paint();
 if(!navigator.connection?.saveData)(window.requestIdleCallback||window.setTimeout)(warmWardrobe);
 return {get look(){return look}, change(key,val){
  if(key==='tab'){tab=+val;paint();root.querySelector('[data-cmd="style:tab:'+tab+'"]').focus({preventScroll:true});return}
  if(key==='reset')look={...current};
  else if(key==='shuffle'){
   Object.assign(look,{hair:choose([0,1,2]),outfit:choose([0,1,2,3,4]),jacket:choose(colors.jacket),hairColor:choose(colors.hairColor),pin:choose(pins),glasses:choose(glasses)});
  } else if(key==='hat'&&!trails.some(t=>t[0]===val))return;
  else if(key==='skin'||key==='hair'||key==='outfit')look[key]=+val;
  else if(key==='hairColor'||key==='jacket')look[key]=colors[key][+val];
  else if(['pin','base','glasses','hat'].includes(key))look[key]=val;
  paint(true)
 }};
}
