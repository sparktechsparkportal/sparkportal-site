// Accessory coordinates follow the face in the animation cel, before the
// whole character is scaled, reflected or turned to face the other way.
function gradient(g,x,y,u,v,...colors){
 const fill=g.createLinearGradient(x,y,u,v);
 colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
 return fill
}
function paint(g,d,fill,rim,width=1){
 const p=typeof d==='string'?new Path2D(d):d;
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(rim){g.strokeStyle=rim;g.lineWidth=width;g.stroke(p)}
}
function oval(g,x,y,rx,ry,fill,rim,width){
 const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 paint(g,p,fill,rim,width)
}
function shadow(g,blur=0,dy=2){
 g.shadowColor=blur?'rgba(45,13,17,.56)':'transparent';
 g.shadowBlur=blur;g.shadowOffsetY=dy;
}
function frameColor(g,square){
 return square?gradient(g,0,-16,0,16,'#4a6e8d','#121d39','#1c2442','#2c476c')
              :gradient(g,0,-16,0,16,'#f8d286','#97552b','#642715','#ffc16d')
}
function lens(g,kind,x,foreshorten){
 const square=kind==='square',dark=kind==='sun';
 g.save();g.translate(x,0);g.scale(foreshorten,1);
 const shape=new Path2D();
 if(square)shape.addPath(new Path2D('M-9 -13Q0 -14 10 -13Q15 -12 15 -8L14 6Q13 13 7 13L-7 13Q-14 13 -14 6L-15 -7Q-15 -12 -9 -13Z'));
 else if(dark)shape.addPath(new Path2D('M-15 -5Q-15 -13 -8 -13Q0 -14 11 -11Q17 -10 14 0Q12 9 4 13Q-6 18 -12 9Q-15 3 -15 -5Z'));
 else shape.ellipse(0,0,14.7,15.6,0,0,Math.PI*2);
 const glass=dark?gradient(g,0,-13,0,15,'#141833','#26406a','#182037','#835248')
                 :gradient(g,0,-13,0,16,'#9fe3ff45','#fffcfa04','#ffe6ce2a');
 shadow(g,2,1.5);paint(g,shape,glass,square?'#0c0c28':'#491e15',square?4:3);
 shadow(g);paint(g,shape,null,frameColor(g,square),square?2.65:1.55);
 g.save();g.clip(shape);
 paint(g,'M-18 -5Q0 -14 16 -5L16 -17L-18 -17Z',dark?'#8fb5f45f':'#e7fcff37');
 paint(g,'M-18 10L-5 -16L-2 -16L-15 10ZM-14 12L0 -16L1 -16L-13 12Z','#fff8e244');
 paint(g,'M-10 -8Q-8 -11 -4 -11',null,'#fffce6bd',1.2);g.restore();
 g.restore()
}
function glasses(g,kind,distance,profile,angle){
 const square=kind==='square',dark=kind==='sun',metal=frameColor(g,square);
 // The hinge reaches back toward the ear. A side view only sees one lens.
 const turn=Math.max(0,Math.min(1,(distance-20)/12));
 const nearWidth=.64+.36*turn,hinge=-13*nearWidth,ear=-46+6*turn;
 const lift=angle*30*(1-turn);
 const arm=`M${ear} ${lift-2} Q${ear+12} ${lift*.69-5} ${hinge} -4`;
 shadow(g,2,1);paint(g,arm,null,square?'#161b30':'#562c1a',square?4:3);
 shadow(g);paint(g,arm,null,square?'#344563':'#bc8047',1.5);
 paint(g,`M${ear+5} ${lift*.86-3} L${ear+13} ${lift*.67-4}`,null,'#fff0ab',.85);
 if(!profile){
  const farWidth=Math.min(.94,Math.max(.30,(distance-11)/29));
  const bridge=`M${nearWidth*14} 0 Q${(distance+4)*.5} -7 ${distance-14*farWidth} -1`;
  paint(g,bridge,null,square?'#151c34':'#562a1a',square?4:3);
  paint(g,bridge,null,metal,1.5);
  if(dark)paint(g,`M${nearWidth*11} -7 Q${distance*.5} -10 ${distance-7*farWidth} -8`,null,'#deb577',1.3);
  lens(g,kind,distance,farWidth)
 }
 lens(g,kind,0,nearWidth);
 oval(g,hinge-2,-4,1.75,1.45,'#ffcb70','#734521',.7);
 oval(g,hinge-2.5,-4.5,.8,.6,'#fffbde')
}
const gold=g=>gradient(g,-9,-12,6,11,'#ffdc86','#ffffd0','#d68018','#ffe287','#a64807');
function gem(g,x,y,r){
 const blue=g.createRadialGradient(x-r*.34,y-r*.45,.2,x,y,r);
 blue.addColorStop(0,'#ebffff');blue.addColorStop(.3,'#69e9fa');
 blue.addColorStop(.78,'#0861ac');blue.addColorStop(1,'#112054');
 oval(g,x,y,r+1.45,r+1.7,gold(g),'#994b0d',.75);
 oval(g,x,y,r,r+.35,blue);oval(g,x-r*.35,y-r*.45,r*.32,r*.27,'white')
}
function star(g){
 const shape=new Path2D(),points=[];
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,r=i%2?6.9:15;
  const p=[r*Math.cos(a),r*Math.sin(a)];
  points.push(p);shape.lineTo(...p)
 }
 shape.closePath();shadow(g,3);paint(g,shape,gold(g),'#8b420c',2);shadow(g);
 for(let i=0;i<10;i++){
  const facet=new Path2D();facet.moveTo(0,0);
  facet.lineTo(...points[i]);facet.lineTo(...points[(i+1)%10]);facet.closePath();
  paint(g,facet,i%2?'#9f460353':'#fff1af75')
 }
 paint(g,shape,null,'#ffe394',.9);gem(g,0,0,3.2)
}
function bow(g){
 for(const side of [-1,1]){
  g.save();g.scale(side,1);
  shadow(g,3);
  paint(g,'M0 0Q6 13 10 22L14 16L22 16Q11 5 7 -3Z',gradient(g,10,3,9,21,'#730d22','#f54a46','#be162d'),'#6f1421',.8);
  paint(g,'M0 0C10 -8 19 -18 22 -10Q25 -1 21 8Q19 14 0 4Z',gradient(g,12,-13,16,12,'#ff9b60','#ec2942','#ae1326','#760e28','#ed3b39'),'#791029',1);
  shadow(g);
  paint(g,'M3 0 Q13 -1 20 -8Q13 -3 3 3Z','#690e2488');
  paint(g,'M4 2 Q10 -3 19 -2Q12 -1 5 3Z','#ff847453');
  paint(g,'M8 -5Q19 -14 21 -10',null,'#ffb079',1.3);
  paint(g,'M8 7L15 14',null,'#fc7563',1);g.restore()
 }
 oval(g,0,1,5.8,7.1,gold(g),'#964114',.95);gem(g,0,1,2.7)
}
function tiara(g){
 const enamel=gradient(g,-21,-7,15,6,'#ad5416','#fff19b','#dd8d29','#ffd57d','#a55113');
 shadow(g,3);
 paint(g,'M-33 -15Q-26 -3 -18 -19Q-7 1 2 -26Q10 -1 18 -19Q19 -4 28 -13L25 1Q2 11 -29 1Z',enamel,'#914303',1.5);
 shadow(g);
 paint(g,'M-32 -15Q-26 -2 -18 -18Q-7 1 2 -25Q10 -1 18 -18Q19 -4 28 -13',null,'#ffec9a',1.5);
 paint(g,'M-29 -3Q-3 5 26 -3L25 1Q2 11 -29 1Z',gold(g),'#934709',.8);
 paint(g,'M-27 -2Q-5 5 24 -2',null,'#fff7ce',1.3);
 for(const [x,y] of [[-33,-15],[-18,-19],[2,-26],[18,-19],[28,-13]])oval(g,x,y,2.3,2.3,gold(g),'#ffc85e',.55);
 gem(g,1,-6,4.65);gem(g,-17,-6,2.35);gem(g,17,-6,2.25)
}
function enamel(g,kind){
 const rim='#63331b',light='#fff1b2';
 if(kind==='moon'){
  const moon='M4 -18A18 18 0 1 0 17 9A15 15 0 0 1 4 -18Z';
  shadow(g,3);paint(g,moon,gold(g),rim,1.4);shadow(g);
  paint(g,'M-2 -15A15 15 0 0 0 -10 6',null,light,1.8);
  g.translate(9,-5);g.scale(.55,.55);star(g)
 }else if(kind==='flower'){
  const petal='M0 0C-19 -7 -6 -24 0 -17C8 -23 15 -6 0 0Z';
  for(let j=0;j<5;j++){
   shadow(g,2);paint(g,petal,gradient(g,0,-18,0,-1,'#fff8d9','#ffadbc','#dc4870'),'#7c3646',1.1);shadow(g);
   paint(g,'M-6 -13Q-5 -18 -3 -16M0 -3L0 -10',null,'#fff3d3',1);
   g.rotate(2*Math.PI/5)
  }
  gem(g,0,0,4.1)
 }else{
  shadow(g,3);const feather='M8 8Q-15 13 -20 -2L-12 0Q-21 -7 -23 -22Q-10 -20 -6 -14L-7 -19Q12 -13 8 8Z';
  paint(g,feather,gradient(g,-20,-19,7,9,'#fff4ab','#fb972d','#d22936','#721138'),rim,1.5);shadow(g);
  paint(g,'M-16 -14Q-7 -2 12 9M-10 -6L-15 -6M-4 -2L-5 -9M3 2L2 -4',null,light,1.35);gem(g,8,6,4)
 }
}
export function drawFinery(g,look,pose,eyes){
 if(!eyes||pose===11)return;
 const [x,y,fx=x,fy=y]=eyes,dist=Math.hypot(fx-x,fy-y);
 const profile=dist<19,angle=profile?[.02,.08,-.03,.09][pose-4]||0:Math.atan2(fy-y,fx-x);
 const headTilt=profile||dist>=26?angle:angle*.45;
 g.save();g.translate(x,y);g.rotate(headTilt);
 g.lineJoin='round';g.lineCap='round';
 if(look.tie&&look.tie!=='none'){
  const pigtails=look.base==='girl'&&look.hair===2
  for(const side of pigtails&&dist>=26?[-1,1]:[-1]){
   g.save()
   g.translate(side<0?(dist<26?-65:-46):40,pigtails?-51:-45)
   g.scale(.79,.79);g.rotate(side*.45)
   if(look.tie==='ribbon')bow(g)
   if(look.tie==='sun')star(g)
   if(look.tie==='leaf')enamel(g,'flower')
   g.restore()
  }
 }
 if(!profile&&![3,8,9,10].includes(pose)){
  if(look.neck&&look.neck!=='none'){
   g.save();g.translate(12,54);g.rotate(-.04)
   if(look.neck==='ascot'){g.scale(.86,.66);bow(g)}
   if(look.neck==='buckle'){
    paint(g,'M-36 -16Q-7 34 18 -15',null,'#753721',4)
    paint(g,'M-36 -16Q-7 34 18 -15',null,'#ffe198',2.1)
    g.translate(-6,9);oval(g,0,0,9,10,gold(g),'#824121',1)
    gem(g,0,0,6)
   }
   if(look.neck==='scarf'){
    const red=gradient(g,-24,-10,2,32,'#ffc06a','#ae2340','#e24b3a','#861937')
    paint(g,'M-30 0L-45 38L-31 43L-14 3Z',red,'#542535',1)
    paint(g,'M-46 -19Q-33 -3 15 -14L19 -4Q20 11 -19 9Q-46 6 -46 -19Z',red,'#642539',1)
    paint(g,'M-41 -8Q-31 3 13 0 M-43 33L-31 37',null,'#fec974',2.2)
   }
   g.restore()
  }
  if(look.crest){
   g.save();g.translate(-32,72);g.scale(.61,.61)
   oval(g,0,0,15,15,'#163869','#ffe694',1.6)
   g.scale(.78,.78);star(g);g.restore()
  }
  if(look.crest>=5){
   g.save();g.translate(-5,-57);g.shadowBlur=8;g.shadowColor='#ffdd67'
   oval(g,0,-8,42,8,null,'#fff7c2',2.5)
   g.translate(0,-7);g.scale(.63,.63);star(g);g.restore()
  }
 }
 if(look.pin==='star'||look.pin==='bow'){
  g.save();g.translate(dist<26?-46:-36,look.pin==='bow'?-36:-30);
  g.rotate(-.39);if(look.pin==='star')star(g);else bow(g);g.restore()
 }
 if(['moon','flower','feather'].includes(look.pin)){
  g.save();g.translate(dist<26?-46:-34,-29);g.rotate(-.25);enamel(g,look.pin);g.restore()
 }
 if(look.pin==='tiara'){
  g.save();
  const crownX=dist<26?-21:-6;
  const crownY=Math.max(-58,(31-y-crownX*Math.sin(headTilt))/Math.cos(headTilt));
  g.translate(crownX,crownY);g.rotate(dist<26?.09:-.065);tiara(g);g.restore()
 }
 if(['round','square','sun'].includes(look.glasses)){
  g.rotate(angle-headTilt);glasses(g,look.glasses,dist,profile,angle)
 }
 g.restore()
}
