// Landmarks in the two painted sheets, measured before the crop, scale and flip.
// Far eye (0 if hidden), near eye, lens radius, poll x/y/width, pendant and shoulder.
// Rows are hatchling rest, run, delight, then the four older ages.
const pins=[
 [
  [83,77,137,89,25,120,51,80,110,192,160,159],
  [408,88,459,106,25,455,55,84,422,200,469,168],
  [716,86,773,101,25,753,50,78,739,191,791,157],
  [1039,61,1099,80,24,1078,36,85,1052,186,1112,150],
  [1347,86,1409,96,26,1393,53,84,1393,210,1436,164]
 ],[
  [37,396,88,406,23,76,373,71,83,505,126,466],
  [371,406,421,418,23,410,378,76,406,510,443,480],
  [679,418,733,422,23,718,386,71,730,508,767,471],
  [998,392,1058,408,23,1042,369,80,1035,502,1080,473],
  [1333,409,1389,415,24,1374,379,75,1399,511,1435,466]
 ],[
  [90,695,151,710,24,130,672,81,102,814,162,785],
  [412,705,477,721,24,464,680,85,424,819,478,789],
  [727,706,790,720,25,772,681,78,741,818,798,787],
  [1042,684,1117,705,25,1093,666,85,1057,803,1101,777],
  [1374,695,1440,716,26,1419,674,86,1394,822,1447,781]
 ],[
  [72,65,108,74,16,96,51,54,93,153,132,122],
  [352,64,388,75,16,382,45,58,363,148,402,119],
  [626,71,665,79,17,651,48,57,641,150,684,121],
  [908,58,949,71,16,936,43,59,918,147,958,119],
  [1170,70,1210,78,18,1198,50,60,1206,165,1238,126]
 ],[
  [53,308,83,316,12,72,300,43,65,404,111,365],
  [338,306,370,313,13,363,293,47,350,396,399,356],
  [609,316,642,320,14,630,300,47,614,395,658,369],
  [889,301,929,310,14,918,289,50,898,401,949,365],
  [1162,312,1196,317,14,1186,298,49,1188,409,1228,369]
 ],[
  [0,0,86,571,11,82,560,39,60,662,119,629],
  [0,0,366,569,11,362,558,40,338,652,390,617],
  [0,0,644,575,11,638,565,39,614,655,661,633],
  [894,559,931,568,11,919,553,44,888,650,951,624],
  [1165,573,1195,579,12,1185,564,44,1181,673,1226,635]
 ],[
  [0,0,77,846,10,77,837,38,43,960,115,914],
  [0,0,369,852,10,368,839,43,336,944,409,910],
  [0,0,648,852,10,646,841,40,608,937,675,918],
  [0,0,917,857,11,917,843,43,871,939,933,905],
  [0,0,1173,891,11,1176,877,44,1164,983,1219,948]
 ]
];
const ink='#482540', gold='#ffce63', ivory='#fff6d3';
const paths=new Map();
function paint(g,d,fill,stroke,width=1){
 let p=d;
 if(typeof d==='string'){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  p=paths.get(d)
 }
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
}
function oval(g,x,y,rx,ry,fill,stroke,width){
 const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);paint(g,p,fill,stroke,width)
}
function gloss(g,from,to,...colors){
 const grad=g.createLinearGradient(0,from,0,to);
 colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
 return grad
}
function tone(color,f){
 const n=parseInt(color.slice(1),16);
 return 'rgb('+[16,8,0].map(k=>Math.round((n>>k&255)*(1-Math.abs(f))+255*Math.max(0,f))).join(',')+')'
}
function gem(g,color,r){
 g.save();g.scale(r/10,r/10);
 const shape='M0 -13L10 0L0 13L-10 0Z';
 paint(g,shape,gloss(g,-10,12,ivory,'#ed9036',gold),ink,1.6);
 paint(g,'M0 -9L6.8 0L0 9L-6.8 0Z',gloss(g,-8,8,tone(color,.56),color,tone(color,-.53)),'#9b541c',1);
 paint(g,'M0 -8L2 -1L-6 0Z','#ffffffad');
 oval(g,-2,-3,1.6,1.6,'white');g.restore()
}
function crown(g,c){
 const shape='M-45 -2L-55 -42Q-26 -12 -20 -23L0 -56L20 -23Q26 -12 55 -42L45 -2Q-6 10 -45 -2Z';
 oval(g,0,1,46,10,'#24112850');
 paint(g,shape,gloss(g,-51,5,ivory,gold,'#ce6c18',gold),'#673332',3.7);
 paint(g,'M-43 -26L-21 -15L0 -43L21 -15L43 -26L38 -10Q0 0 -38 -10Z',gloss(g,-34,-4,tone(c,.45),c,tone(c,-.41)),'#ffed96',2);
 paint(g,'M-42 -8Q0 1 42 -8',null,ivory,2.9);
 for(const x of [-54,0,54])oval(g,x,x?-42:-55,6,6,ivory,'#a15d1f',2);
 g.translate(0,-13);gem(g,c,15)
}
function bow(g,c){
 g.rotate(.115);
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);
  paint(g,'M1 9L26 9L37 35L23 31L17 42Z',gloss(g,6,49,tone(c,-.48),c,tone(c,-.14)),ink,3);
  paint(g,'M1 -7Q49 -54 50 -14Q60 46 0 9Z',gloss(g,-30,25,tone(c,.65),c,tone(c,-.45),c),ink,3.4);
  paint(g,'M16 -12Q39 -33 45 -21M40 -2L40 3',null,'#fff6e1b5',3.5);
  paint(g,'M4 3Q19 -11 37 -4Q21 -5 9 7Z',tone(c,-.38));
  g.restore()
 }
 oval(g,0,1,13,16,gold,ink,3);gem(g,c,10)
}
function spectacles(g,p,c,shades=false){
 const [x,y,u,v,r]=p;
 g.translate(u,v);g.scale(r,r);
 const dx=(x-u)/r,dy=(y-v)/r;
 const metal=gloss(g,-1,1,tone(c,.38),c,tone(c,-.36),gold);
 function wire(d){
  paint(g,d,null,ink,.245);paint(g,d,null,metal,.145)
 }
 function lens(a,b,scale){
  g.save();g.translate(a,b);g.scale(scale,1);
  oval(g,0,0,1,1,shades?gloss(g,-1,1,'#a2dbfb','#14214d','#352551','#995a49'):gloss(g,-1,1,'#cbf9ff6e','#fffdf507','#a0d9ff33'),ink,.235);
  oval(g,0,0,1,1,null,metal,.142);
  paint(g,'M-.73 -.37Q-.48 -.85 .05 -.8M.37 -.73L.47 -.68',null,'#fffdebe6',.08);g.restore()
 }
 wire('M.98 -.02Q1.47 -.27 2.11 -.22');
 if(x){
  const br=new Path2D();br.moveTo(dx+.63,dy-.07);br.quadraticCurveTo(dx*.55,dy*.5-.48,-1,-.08);
  wire(br);lens(dx,dy,.69)
 }else wire('M-1 -.05Q-1.4 -.3 -1.93 -.06');
 lens(0,0,1);
 oval(g,1,-.06,.135,.135,gold,ink,.05)
}
function collar(g,p,c,style){
 const [ , , , , , , , ,x,y,sx,sy]=p;
 // The pendant and outer shoulder define the angle and length of the collar.
 const size=Math.hypot(sx-x,sy-y)/65;
 g.translate(x,y);g.rotate(Math.atan2(sy-y,sx-x)+.51);g.scale(size,size);
 const cloth=gloss(g,-39,-3,tone(c,.59),c,tone(c,-.4),tone(c,.08));
 if(style==='cape'){
  paint(g,'M-12 -22Q17 -9 54 -40C87 -32 99 21 142 30Q124 49 101 40Q72 59 44 37Q26 45 4 16Z',
   gloss(g,-38,43,tone(c,.45),c,tone(c,-.36),c),ink,2.8);
  paint(g,'M52 -31Q86 -24 99 33Q72 20 52 -31M32 -16Q59 -3 62 35Q43 20 32 -16',tone(c,-.26));
  paint(g,'M9 13Q27 38 45 30Q74 52 100 33Q117 43 132 31',null,gold,3);
  paint(g,'M41 -26Q73 -17 89 11',null,'#fffbe657',3)
 }
 if(style==='scarf'){
  paint(g,'M34 -27C67 -50 91 -7 116 -26L106 -9L122 -2Q93 13 47 -13Z',cloth,ink,2.6);
  paint(g,'M93 -17L90 2M99 -17L97 2',null,gold,2.8)
 }
 if(style!=='charm'){
  paint(g,'M-11 -30Q-5 -18 19 -26Q39 -31 53 -41Q62 -37 57 -21Q32 -5 5 -4Q-19 -4 -11 -30Z',cloth,ink,2.7);
  paint(g,'M-11 -24Q4 -10 52 -35',null,'#fff8de95',2.4);
  paint(g,'M-10 -13Q9 -1 52 -23',null,gold,2)
 }
 if(style==='scarf'){
  g.translate(44,-20);oval(g,0,0,11,10,cloth,ink,2.3);return
 }
 if(style==='bell'){
  oval(g,0,-14,7,9,gold,ink,2);
  paint(g,'M-18 6Q-16 -14 0 -14Q16 -14 18 6L21 12Q0 20 -21 12Z',gloss(g,-15,13,ivory,gold,'#ce721b',gold),ink,2.2);
  oval(g,0,12,4,4,ink);
  paint(g,'M-11 -3Q-9 -9 -4 -8',null,'white',2.5);
  paint(g,'M-17 6Q0 10 17 6',null,c,3);return
 }
 oval(g,0,2,20,21,'#2a112a50');
 oval(g,0,0,20,20,gloss(g,-19,20,ivory,gold,'#ae531f',gold),'#733730',2.2);
 oval(g,0,0,15,15,gloss(g,-15,15,tone(c,-.46),c),ivory,1.4);
 gem(g,c,12)
}
function wizard(g,c){
 const hat='M-42 -10Q-30 -34 -8 -59Q9 -83 39 -63Q17 -60 23 -38L37 -6Z';
 paint(g,hat,gloss(g,-70,-10,tone(c,.46),c,tone(c,-.5)),ink,3);
 paint(g,'M-30 -22Q-4 -14 29 -25L34 -14Q-6 -2 -37 -12Z',gloss(g,-24,-9,ivory,gold,'#bb5724'),ink,1.6);
 paint(g,'M-41 -11Q-65 -18 -64 -5Q-46 18 43 7Q82 -5 41 -13Q-10 -1 -41 -11Z',gloss(g,-13,8,c,tone(c,-.55)),ink,2.4);
 paint(g,'M-58 0Q-34 14 51 2',null,gold,2);
 paint(g,'M-6 -49L-3 -42L5 -41L-1 -36L1 -29L-6 -33L-13 -29L-11 -36L-17 -41L-9 -42Z',ivory);
 oval(g,38,-63,6,6,gold,ink,2);g.translate(-5,-11);gem(g,c,12)
}
function flower(g,c){
 for(let j=0;j<6;j++){
  oval(g,0,-24,16,25,gloss(g,-49,0,tone(c,.72),c,tone(c,-.37)),ink,2);
  paint(g,'M-10 -31Q-6 -47 5 -41',null,ivory,3);
  g.rotate(Math.PI/3)
 }
 oval(g,0,0,17,17,gloss(g,-18,16,ivory,gold,'#ed9a31'),ink,2);
 gem(g,c,10)
}
function garment(g,p,style,c){
 if(!style||style==='plain')return;
 g.save();g.lineJoin=g.lineCap='round';
 if(style==='glasses'||style==='shades')spectacles(g,p,c,style==='shades');
 else if(['bow','crown','flower','wizard'].includes(style)){
  const [,,,,,x,y,w]=p, ribbon=style==='bow'||style==='flower';
  g.translate(ribbon?p[2]+w*.52:x,ribbon?p[3]-w*.47:y);g.rotate(.1);
  const scale=w/(ribbon?139:100);g.scale(scale,scale);
  if(style==='flower')flower(g,c);else if(style==='wizard')wizard(g,c);else if(ribbon)bow(g,c);else crown(g,c)
 }else if(['cape','scarf','charm','bell'].includes(style))collar(g,p,c,style);
 g.restore()
}

// New outfits layer independent slots. Retain the former one-piece samples.
export function dressCompanion(g,id,stage,row,gear){
 if(!gear)return;
 const p=pins[stage===1?row:stage+1][id];
 const c=/^#[0-9a-f]{6}$/i.test(gear.color)?gear.color:'#bc4260';
 if(!gear.head&&!gear.collar&&!gear.frames)return garment(g,p,gear.style,c);
 garment(g,p,gear.collar,c);garment(g,p,gear.frames,c);garment(g,p,gear.head,c)
}

// Talismans and tiny species-specific details carry the idle animation. Keep
// the painted feet planted except during a short, deliberate hop.
const traces=[
 'M0 -9Q0 -1 7 0Q0 1 0 9Q-1 1 -7 0Q-1 -1 0 -9',
 'M0 -7L2 -3L6 -3L4 1L5 6L0 4L-5 6L-4 1L-6 -3L-2 -3Z',
 'M0 7C-11 1 1 -3 -2 -10Q10 1 0 7',
 'M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0',
 'M-4 6Q-10 -4 6 -8Q10 4 -4 6'
];
export function petMood(g,id,stage,row,mood,t,pat,age){
 const p=pins[stage===1?row:stage+1][id],w=p[7];
 const period=mood==='playful'?3.7:mood==='sleepy'?6:mood==='calm'?8:5;
 const phase=pat?age:(t+.4*id)%period;
 if(phase>2.15)return;
 g.save();g.translate(p[5]+w*.9,p[6]+w*.34);g.scale(w/70,w/70);
 for(let i=0;i<(pat?4:mood==='calm'?1:2);i++){
  let f=(phase-i*.23)/1.4;
  if(f<0||f>1)continue;
  g.save();g.globalAlpha*=Math.sin(Math.PI*f);
  g.translate(i*9+5*Math.sin(f*5+i),-f*57+(i%2)*6);
  g.rotate(.21*Math.sin(f*4+i));
  if(pat&&i%2===0){
   paint(g,'M0 7C-19 -4 -6 -14 0 -6C6 -14 19 -4 0 7Z','#ff6783',ivory,1.45)
  }else if(!pat&&mood==='curious'&&i===0){
   g.lineCap='round';
   const question='M-6 -4C-5 -14 9 -12 6 -4Q5 -1 0 1V3';
   paint(g,question,null,'#744229',5);paint(g,question,null,ivory,3);
   oval(g,0,9,2,2,ivory,'#744229',1)
  }else if(!pat&&mood==='sleepy'){
   g.lineJoin='round';paint(g,'M-6 -6H6L-6 6H6',null,'#514f80',5);
   paint(g,'M-6 -6H6L-6 6H6',null,'#f4ffff',3)
  }else{
   paint(g,traces[id],['#43efca','#91c7ff','#ffad31','#66cefe90','#a9da4a'][id],ivory,1.3);
   oval(g,-2,-2,1.55,1.55,ivory)
  }
  g.restore()
 }
 g.restore()
}
export function petLift(id,mood,t,pat,age){
 const arc=q=>q>0&&q<1?4*q*(1-q):0;
 const speed=[.49,.38,.59,.44,.52][id],height=[.085,.057,.111,.057,.026][id];
 if(pat)return height*(mood==='sleepy'?.45:mood==='playful'?1.25:.84)*
  (arc((age-.06)/speed)+(mood==='playful'?.6*arc((age-.1-speed)/speed):0));
 if(mood!=='playful')return 0;
 const f=(t+.4*id)%3.7;
 return height*(.69*arc(f/speed)+.36*arc((f-speed-.06)/speed))
}
