// Painted animation cels. Separate neck and eye anchors let each outfit carry
// the same face through a wave, a four-frame run, a crouch and a jump.
import {drawFinery} from '../finery.js?v=18';

const sheets = ['hero','hero-alt','academy','scholar','varsity','sky'];
const sources = new Map(), tiles = new Map();
export function warmWardrobe(){
 for(let i=0;i<sheets.length;i++)sheet(i);
}
function sheet(i) {
 if (!sources.has(i)) {
  const src = new Image();
  src.src = '../assets/' + sheets[i] + '.webp';
  sources.set(i,src);
 }
 return sources.get(i);
}
const ready = im=>im.complete && im.naturalWidth;
export const hairNames={boy:['Tousled','Parted','Curls'],girl:['Ponytail','Bob','Double buns']};
export const outfits=['Explorer','Blazer','Plaid','Varsity','Aviator'];
const clothing=[0,2,3,4,5];
export const pinOptions=['none','star','bow','tiara','moon','flower','feather'];
export const glassOptions=['none','round','square','sun'];
export const pinNames=['None','Star','Bow','Tiara','Moon','Blossom','Phoenix'];
export const glassNames=['None','Round','Square','Shades'];
export const colors={
 skin:['#ffdac0','#ffebda','#f8ca9f'],
 hairColor:['#171421','#342119','#77472d','#b46b30','#e8c883','#664988','#964454','#244e62'],
 jacket:['#183164','#8e3f51','#176061','#795295','#d47f32','#efe4cf','#3469bd','#cf618b']
};
export const names={
 skin:['Peach','Ivory','Warm'],
 hairColor:['Midnight','Dark brown','Auburn','Caramel','Blond','Plum','Cherry','Ocean'],
 jacket:['Navy','Ruby','Jade','Violet','Amber','Ivory','Sapphire','Rose']
};
export function normalizeLook(look) {
 const base=look.base==='girl'||(!look.base && look.hair==='bob')?'girl':'boy';
 return {base, hair:Number.isInteger(look.hair)&&look.hair>=0&&look.hair<=2?look.hair:0,
  skin:[0,1,2].includes(Number(look.skin))?Number(look.skin):0,
  outfit:Number.isInteger(look.outfit)&&look.outfit>=0&&look.outfit<outfits.length?look.outfit:0,
  hairColor:colors.hairColor.includes(look.hairColor)?look.hairColor:'#342119',
  jacket:colors.jacket.includes(look.jacket)?look.jacket:'#183164',
  glasses:glassOptions.includes(look.glasses)?look.glasses:'none',
  pin:pinOptions.includes(look.pin)?look.pin:'none',
  fringe:['soft','sweep','curly','loose'].includes(look.fringe)?look.fringe:'natural',
  tie:['ribbon','sun','leaf'].includes(look.tie)?look.tie:'none',
  neck:['ascot','scarf','buckle'].includes(look.neck)?look.neck:'none',
  hat:['cap','wizard','crown'].includes(look.hat)?look.hat:'none'};
}
function indices(c){
 const h=c.hair*2 + Number(c.base==='girl');
 return [h,c.outfit===0&&h===1?1:clothing[c.outfit]];
}
// Coordinates are local to 362 px cells. Neck anchors coincide slightly
// inside the jaw line so the neck overlaps both painted surfaces.
const heads=[
 [[196,132,205,98,239,102],[196,132,205,98,239,102],[179,132,189,94,223,101],[194,174,213,160,244,170],
  [233,124,266,97],[222,126,258,99],[220,120,251,92],[219,132,252,104],
  [184,130,185,89,221,87],[193,211,220,189,255,185],[186,131,172,93,213,87]],
 [[195,133,203,98,236,102],[195,133,203,98,236,102],[181,133,189,95,222,100],[190,177,213,158,243,169],
  [222,127,262,98],[218,130,257,103],[220,124,253,93,272,101],[221,132,257,104],
  [181,130,183,89,220,87],[193,212,218,188,252,183],[186,131,172,93,213,87]],
 [[196,132,206,98,239,101],[196,132,206,98,239,101],[177,132,189,95,221,100],[184,176,214,160,243,167],
  [228,124,267,97],[220,128,260,99],[218,120,255,93],[219,133,254,104],
  [183,130,185,89,222,87],[195,213,222,188,255,186],[184,131,174,92,213,87]],
 [[191,136,199,97,230,100],[191,136,199,97,230,100],[181,136,194,98,225,101],[179,178,209,150,238,158],
  [214,139,250,101],[218,140,249,102],[214,136,247,98],[213,141,246,103],
  [185,136,181,91,216,89],[188,215,217,180,249,177],[186,137,174,94,214,89]],
 [[196,132,205,97,236,101],[196,132,205,97,236,101],[178,132,188,95,218,101],[185,177,214,160,243,169],
  [221,124,258,96],[218,126,255,99],[215,120,251,91],[218,133,252,104],
  [181,130,185,89,220,87],[195,213,221,189,253,187],[184,131,175,92,214,88]],
 [[195,134,204,98,236,100],[188,139,197,103,229,105],[180,134,190,98,221,103],[183,180,212,161,242,170],
  [223,125,259,99],[219,130,256,104],[218,122,252,96,272,102],[218,133,255,105],
  [181,130,188,89,223,89],[189,213,220,187,252,185],[183,131,173,93,213,88]]
];
const row=[0,360,701,1086];
const soles=[
 [350,350,350,343,692,692,674,692,1014,1067,1067],
 [351,351,351,350,693,693,672,693,1014,1068,1068],
 [351,351,351,345,692,693,666,694,1015,1069,1069],
 [354,354,354,351,699,699,675,699,1018,1074,1074],
 [352,352,352,350,693,693,665,694,1016,1070,1070],
 [352,352,352,349,694,694,659,694,1017,1070,1070]
];
const pins=[196,196,186,169,195,188,204,174,190,182,180];
const clamp=(v)=>Math.max(0,Math.min(1,v));
function cut(g,i,k,head) {
 const [x,y]=heads[i][k];
 const bob = i===3, tail = i===1, side=k>=4&&k<=7, down=k===3||k===9;
 // Retain the complete raised arms in the garment layer.
 
 const arms=k===8||k===10;
 let shape;
 if(arms){
  // Hands come forward on the leap and land in front of the hair.
  const leap=k===8;
  if(head){
   const left=leap?'L-171 -51 L-76 -51 L-63 -32 L-51 -14 L-36 -1':'L-186 -21 L-99 -21 L-79 -16 L-44 1';
   shape='M-185 -198 '+left+' L-20 1 L0 6 Q34 13 54 -3 L'+(leap?'60 -37 L66 -57 L92 -61':'74 -37 L100 -80')+' L196 -80 L196 -198 Z';
  }else{
   shape='M-355 400 L-355 -45 L'+(leap?'-180 -47 L-74 -47 L-63 -28 L-40 -6':'-185 -23 L-89 -23 L-74 -11 L-40 -5')+
    ' L-15 -4 L13 -1 L42 6 L'+(leap?'65 -19 L58 -75':'76 -8 L81 -70')+' L355 -90 L355 400Z';
  }
 } else if(side||down) {
  const back=tail?'L-190 -31 L-103 -31 L-72 -21':bob?'L-130 3 L-68 3':'L-172 -40 L-87 -28 L-65 -20';
  const shoulder=side?'L-56 -10 L-14 -6':'L-52 -15 L-14 -6';
  const jaw=side?'L20 12 L42 16 L56 6 L65 -18':'L23 26 L64 26 L96 18 L102 -30';
  if(head)shape='M-210 -210 '+back+' '+shoulder+' L3 3 '+jaw+' L138 -201 Z';
  else if(side)shape='M-375 405 '+(i===0?'L-375 -91 L-98 -75 L-85 -12 L-60 -3':'L-375 7 L-85 6 L-51 1')+' L-31 0 L-14 -9 L10 0 L19 14 L45 18 L53 -2 L154 -15 L370 394Z';
  else shape='M-365 410 L-369 7 L-85 3 L-61 1 L-32 2 L-15 -10 L8 -1 L26 25 L68 32 L121 -28 L355 392Z';
 } else {
  let rear=tail?'L-202 26 L-67 25 L-58 0':bob?'L-211 13 L-64 13 L-28 9':'L-167 0 L-35 0';
  let right=k===2?'L51 -9 L60 -32 L106 -89':'L118 8';
  if(head)shape='M-226 -295 '+rear+' L-19 0 L0 3 L16 7 L49 '+(bob?14:7)+' '+right+' L160 -287Z';
  else shape='M-364 420 L-364 21 L-67 15 L-29 '+(bob?14:2)+' L-16 '+(bob?7:-5)+' L-12 -5 L11 -5 L21 9 L50 '+(bob?16:10)+' '+(k===2?'L52 -9 L67 -45 L140 -47':'L149 13')+' L381 407Z';
 }
 if(head && i===0 && side)shape='M-106 -193 L-106 -50 L-83 -24 L-60 -13 L-16 -4 L3 3 L21 12 L38 15 L51 4 L68 -12 L122 -161Z';
 if(!head && bob && down)shape='M-365 410 L-365 12 L-62 9 L-18 4 L-8 -7 L9 -1 L27 24 L69 30 L121 -28 L355 392Z';
 if(!head && bob && side)shape='M-375 405 L-375 5 L-78 5 L-42 3 L-20 2 L-12 -7 L10 0 L19 14 L45 18 L53 -2 L154 -15 L370 394Z';
 if(head && down && !tail && !bob)shape='M-162 -205 L-119 -51 L-72 -27 L-21 -12 L-10 -5 L3 3 L23 26 L64 26 L96 18 L102 -30 L138 -201Z';
 g.translate(x,y);g.clip(new Path2D(shape));g.translate(-x,-y);
}
function paintPart(g,i,k,isHead,dx,dy,whole=false) {
 const r=Math.floor(k/4),y=row[r],height=row[r+1]-y;
 g.save();g.translate(dx,dy);
 if(!whole)cut(g,i,k,isHead);
 g.drawImage(sheet(i),(k%4)*362,y,362,height,0,0,362,height);
 g.restore();
}
function dye(g,c,w,h,k,eyes,neck) {
 const pixels=g.getImageData(0,0,w,h),d=pixels.data;
 const [ex,ey]=eyes,[nx,ny]=neck;
 const tint=colors.jacket.indexOf(c.jacket), hair=colors.hairColor.indexOf(c.hairColor);
 const dye=[[1,1,1],[1.9,.60,.88],[.32,1.35,1.12],[1.31,.76,2],[2.18,1.09,.22],[2.62,2.47,2.16],[.62,1.38,2.56],[2.38,1.12,1.62]][tint];
 const streak=[[.39,.45,.58],[1,1,1],[1.48,.61,.54],[1.83,1.32,.76],[2.31,1.87,1.23],[1.13,.82,1.48],[1.54,.65,.87],[.46,.89,1.25]][hair];
 const skin=[[1,1,1],[1.04,1.096,1.145],[.994,.956,.887]][c.skin];
 for(let i=0;i<d.length;i+=4){
  d[i+3]=(d[i+3]-29)*1.19;
  if(!d[i+3])continue;
  const r=d[i],a=d[i+1],b=d[i+2],l=.33*r+.48*a+.19*b;
  const x=i/4%w,y=Math.floor(i/(4*w));
  if(tint&&b>r+4&&b>a+2&&y>ny-15){
   const mix=clamp((b-r-4)/20)*clamp((b-a-2)/8);
   for(let z=0;z<3;z++)d[i+z]+=mix*(l*dye[z]+Math.max(0,l-91)*.24-d[i+z]);
   continue;
  }
  const face=y<ny+17&&x>ex-62&&x<ex+54&&(y<ny+3||Math.abs(x-nx)<18);
  const inCuff=c.outfit===4&&y-ny>53&&y-ny<96;
  const redness=r-a;
  const skinWeight=clamp((r-104)/33)*clamp((redness-14)/21)*clamp((redness-(a-b)*.78)/22);
  const ear=face&&((x-ex+43)/16)**2+((y-ey-12)/14)**2<1;
  const hairArea=y<ny+4&&(x<ex-12||y<ey-14||x>ex+45);
  const warm=r>b&&r>a&&a>b-3;
  if(hair!==1&&warm&&hairArea&&l<210&&(!(face&&y>ey-38&&r>147&&skinWeight>.32))&&!ear){
   const mix=clamp((213-l)/78)*clamp((r-b)/13)*(y>ey-42?clamp((y-ey+42)/15)*(1-clamp((l-91)/50)*skinWeight)+clamp((ey-y-27)/15):1);
   for(let z=0;z<3;z++)d[i+z]+=mix*(l*streak[z]-d[i+z]);
  }else if(c.skin&&r>114&&warm&&r-b>28&&b>42&&a-b<80){
   const hand=(y>ny+22&&y<ny+142&&(Math.abs(x-nx)>39&&!inCuff||k>=4&&k<=7))||((k===2||k===8||k===10)&&!face)||(k===9&&y>ny+84);
   if(face||hand){
    const mix=clamp((r-b-28)/25)*clamp((r-110)/36)*clamp((b-42)/28)*(face?1:skinWeight*clamp((r-143)/31));
    for(let z=0;z<3;z++)d[i+z]*=1-mix*(1-skin[z]);
   }
  }
 }
 g.save();g.resetTransform();g.putImageData(pixels,0,0);g.restore();
}
// One small LRU cache is shared by the player, fitting room and roster.
export function kidCell(c,k=0){
 const [hi,bi]=indices(c),bodyPose=k===1?0:k;
 const key=[hi,bi,c.hairColor,c.skin,c.jacket,c.pin,c.glasses,c.fringe,c.tie,c.neck,c.crest,k].join('/');
 const prev=tiles.get(key);
 if(prev){tiles.delete(key);tiles.set(key,prev);return prev}
 const head=sheet(hi),body=sheet(bi);
 const fringe=({soft:1,sweep:2,curly:4,loose:0})[c.fringe]
 const overlay=fringe!==undefined&&fringe!==hi&&![4,5,6,7].includes(k);
 if(overlay&&!ready(sheet(fringe)))return {};
 if(!ready(head)||!ready(body))return {};
 const [nx,ny]=heads[bi][bodyPose],[hx,hy,...eyes]=heads[hi][k];
 const dx=nx-hx,dy=ny-hy;
 const fit=eyes.map((v,j)=>v+(j%2?dy:dx));
 const tile=document.createElement('canvas');
 // Overscan for hairstyles extending above the collar in crouching poses.
 const top=18; tile.width=362;tile.height=top+row[Math.floor(k/4)+1]-row[Math.floor(k/4)];
 const g=tile.getContext('2d',{willReadFrequently:true});g.translate(0,top);
 if(hi===bi&&!(hi===5&&k===1))paintPart(g,bi,k,false,k===1?dx:0,k===1?dy:0,true);
 else {paintPart(g,bi,bodyPose,false,0,0);paintPart(g,hi,k,true,dx,dy)}
 if(overlay){
  // Mix front hair independently of the back by feathering an elliptical
  // patch between eye and crown anchors. Never overlay the eyes or ears.
  const [, ,fx,fy]=heads[fringe][k]
  const patch=document.createElement('canvas')
  patch.width=110;patch.height=68
  const m=patch.getContext('2d')
  const sx=k%4*362+fx-44,sy=row[Math.floor(k/4)]+fy-68
  m.drawImage(sheet(fringe),sx,sy,110,68,0,0,110,68)
  m.globalCompositeOperation='destination-in'
  m.translate(56,34);m.scale(1.56,1)
  const fade=m.createRadialGradient(0,0,15,0,0,32)
  fade.addColorStop(0,'#000');fade.addColorStop(.48,'#000e');fade.addColorStop(1,'#0000')
  m.fillStyle=fade;m.fillRect(-45,-34,90,68)
  g.drawImage(patch,fit[0]-44,fit[1]-68)
 }
 dye(g,c,tile.width,tile.height,k,[fit[0],fit[1]+top],[nx,ny+top]);
 drawFinery(g,c,k,fit);
 const cel={tile,pin:pins[k],feet:top+soles[bi][bodyPose]-row[Math.floor(k/4)],eye:[fit[0],fit[1]+top]};
 if(tiles.size>=56)tiles.delete(tiles.keys().next().value);
 tiles.set(key,cel);return cel;
}
export function renderPortrait(el,look,crop,schedule=fn=>fn()){
 const [hi,bi]=indices(look);
 const draw=()=>{
  if(!el.isConnected)return;
  const {tile,eye}=kidCell(look);
  if(!tile)return;
  const [x,y]=eye,g=el.getContext('2d');
  const box=crop==='outfit'?[x-124,y+46,218,218]:crop==='detail'?[x-105,y-96,184,156]:[x-134,y-102,236,178];
  g.clearRect(0,0,el.width,el.height);
  g.drawImage(tile,...box,0,0,el.width,el.height);
 };
 const fringe=({soft:1,sweep:2,curly:4,loose:0})[look.fringe];
 if(fringe!==undefined&&!ready(sheet(fringe))){
  Promise.all([sheet(fringe).decode(),sheet(hi).decode(),sheet(bi).decode()]).then(()=>schedule(draw)).catch(()=>{});return
 }
 if(ready(sheet(hi))&&ready(sheet(bi)))schedule(draw);
 else Promise.all([sheet(hi).decode(),sheet(bi).decode()]).then(()=>schedule(draw)).catch(()=>{});
}
