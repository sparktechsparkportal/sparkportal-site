// Sky guardian. The two sides of each fin share an edge and a travelling wave.
window.makeGuardian=function(){
 const T=THREE,{sin,cos,abs,PI,sqrt,pow,min,max}=Math,root=new T.Group();
 root.name="Guardian of the crossing";
 const V=(x,y,z)=>new T.Vector3(x,y,z),tau=PI*2;
 let seed=814;const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function mesh(g,m){
   const o=new T.Mesh(g,m);root.add(o);return o;
 }
 // A hand-drawn star chart in the fin's own coordinates; it moves with the skin.
 function skySilk(top){
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=768;
   const c=canvas.getContext('2d');c.translate(768,0);
   const grd=c.createLinearGradient(0,0,0,768);
   (top?['#b4ffff','#21709a','#122d78','#171b5a','#45368e','#635fc1','#9ffbff']:['#fff7cb','#93f8fc','#43c7ec','#4f9bdb','#4961af','#7579c8','#b8ffff']).forEach((color,i)=>grd.addColorStop(i/6,color));
   c.fillStyle=grd;c.fillRect(-768,0,1536,768);
   const line=(path,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(path))};
   function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
   function star(x,y,r,amp=1){
     c.save();c.translate(x,y);c.scale(r,r*amp);
     c.beginPath();c.moveTo(0,-1);
     for(let i=0;i<4;i++){c.quadraticCurveTo(.095,-.095,1,0);c.rotate(PI*.5)}
     c.fillStyle='#fff4bd';c.shadowBlur=11;c.shadowColor='#ffa333';c.fill();c.restore()
   }
   c.lineJoin=c.lineCap='round';
   for(let side=0;side<2;side++){
     c.scale(-1,1);
     const haze=c.createLinearGradient(0,0,768,0);
     haze.addColorStop(0,top?'#0d1d58cc':'#dbfffee8');haze.addColorStop(.29,'#75f6ff00');haze.addColorStop(.87,'#4aedff44');haze.addColorStop(1,'#d5fffcfa');
     c.fillStyle=haze;c.fillRect(0,0,768,768);
     c.globalCompositeOperation='lighter';
     for(let j=0;j<66;j++){
       let x=j*11+35;
       line('M'+x+' 781 Q'+(x-120)+' 399 '+(70+.8*x)+' 178','#58cfff16',1+random()*2.7)
     }
     for(let i=0;i<310;i++){
       const x=random()*737,y=random()*648+71;
       dot(x,y,random()**3*2.95+.35,'#c6ffff9c');
     }
     c.globalCompositeOperation='source-over';
     // Aurora-shaped markings follow the leading and trailing edges.
     for(let k=0;k<6;k++){
       c.save();c.translate(0,k*10);
       line('M0 108 Q109 220 198 171 C341 94 543 273 752 101',k===0?'#ffe4a1':k===2?'#a6feffb9':'#d0fcff38',k===0?5:3);
       line('M0 709 Q140 490 267 573 Q405 652 523 590 Q666 500 759 573',k===3?'#fff0ac':'#c6fdff6a',k===3?4:2);
       c.restore()
     }
     const stars=[[75,313],[144,357],[201,305],[275,392],[336,357],[385,422],[454,400],[488,286],[550,329],[626,270],[686,342]];
     line('M'+stars.map(p=>p.join(' ')).join(' L'),'#fee79fdb',2.75);
     line('M201 305 L185 458 L275 392 M454 400 L560 448 L550 329','#ffe79fab',2.25);
     for(const [x,y] of stars.concat([[185,458],[560,448]])){
       dot(x,y,10,top?'#2b3b7b':'#2974a3');dot(x,y,7,'#ffc874');dot(x,y,4,'#fff8df');star(x,y,10+random()*12,1.4)
     }
     for(let j=0;j<14;j++){
       const x=158+39*j,y=487+sin(j*.66)*25;
       dot(x,y,3+(j%3)*2,'#b7fffc');if(j%3===1)star(x+12,y+21,5,1.55)
     }
     if(!top) for(let k=0;k<5;k++){
       c.save();c.translate(0,k*28);
       line('M34 195 Q88 243 132 188','#367eb89c',9);line('M34 201 Q88 249 132 194','#afffff',5);c.restore()
     }
   }
   c.fillStyle=top?'#184486':'#2c71aa';
   const gem=new Path2D('M0 218 C22 366 46 380 105 410 Q36 439 0 618 Q-36 439 -105 410 C-46 380 -22 366 0 218 Z');
   c.fill(gem);c.strokeStyle='#f8db8a';c.lineWidth=5;c.stroke(gem);star(0,410,60,2.2);
   for(let i=0;i<3;i++)star(0,625+35*i,8-i*1.4,1.55);
   const m=new T.CanvasTexture(canvas);m.colorSpace=T.SRGBColorSpace;m.anisotropy=2;
   return new T.MeshPhongMaterial({map:m,emissiveMap:m,emissive:0xffffff,emissiveIntensity:top?.38:.68,specular:0x628eb9,shininess:34})
 }
 const starGold=new T.MeshBasicMaterial({color:0xffdf92}),gleam=new T.MeshBasicMaterial({color:0xe0ffff}),
 indigo=new T.MeshPhongMaterial({color:0x15325d,emissive:0x06102d,shininess:52}),
 cyan=new T.MeshPhongMaterial({color:0x48bcd1,emissive:0x0a647e}),
 orb=new T.SphereGeometry(1,20,12);
 function oval(x,y,z,a,b,c,m){const o=mesh(orb,m);o.position.set(x,y,z);o.scale.set(a,b,c);return o}
 const water=[];
 function grid(u,v,mat,indexReversed=false){
   const geo=new T.BufferGeometry(),points=new Float32Array((u+1)*(v+1)*3),uv=[],indices=[];
   for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
     uv.push(i/u,1-j/v);
     if(i===u||j===v)continue;
     let a=(u+1)*j+i,b=a+1,c=a+u+1,d=c+1;
     if(indexReversed)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c)
   }
   geo.setIndex(indices);
   geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const o=mesh(geo,mat);o.frustumCulled=false;
   function refresh(){geo.attributes.position.needsUpdate=true;if(!mat.isMeshBasicMaterial)geo.computeVertexNormals()}
   return {geo,points,refresh};
 }
 // Rounded hydrofoil cross-sections and a backward sweep near the wing tips.
 const U=82,W=28;
 for(const s of [1,-1]){
   const {points,refresh}=grid(U,W,skySilk(s>0),s<0);
   const rows=[];
   for(let i=0;i<=U;i++){
     const x=i/U*2-1,r=abs(x),d=Math.exp(-pow(x*4,2)),full=(1-r*r)**.67;
     const fore=2.06-2.48*r**1.85-.49*r**7+.09*Math.exp(-pow((r-.139)*9,2));
     const length=.002+(2.68+1.92*d)*full;
     const samples=[];
     for(let j=0;j<=W;j++){
       const a=j/W,q=.5-.5*cos(PI*a),z=fore-q*length;
       const bulge=pow(max(0,sin(PI*a)),.79)*(.17+.4*d)*(.36+.64*full)*(1-.51*q);
       const y=bulge*s-.16*r*r-.18*q*q*(1-r)+.124*sin(PI*q)*r;
       samples.push({index:(j*(U+1)+i)*3,q,y,z})
     }
     rows.push({x:x*5.5,r,amp:r**1.82,samples});
   }
   water.push(t=>{
     for(const {x,r,amp,samples} of rows){
       let wave=t*1.99-r*1.86,dx=x*(1-.1*amp*sin(wave)**2);
       for(const {q,y,z,index:k} of samples){
         const bend=1.98*amp*sin(wave-.77*q)+.115*(1-r)*sin(t*1.99-q*2.34);
         points[k]=dx;points[k+1]=y+bend;points[k+2]=z+.12*amp*cos(wave-.77*q);
       }
     }
     refresh()
   })
 }
 // Ribbon-like cephalic fins and three tapering, flowing tail filaments.
 function tendril(center,radius,width,mat,n=28,k=9){
   const {points,refresh}=grid(k,n,mat),trig=[];
   for(let j=0;j<=k;j++)trig.push([cos(tau*j/k),sin(tau*j/k)]);
   water.push(t=>{
     let pos=center(0,t),last=pos;
     for(let i=0;i<=n;i++){
       let u=i/n,next=center((i+1)/n,t),f=next.clone().sub(last).normalize(),a=f.clone().cross(V(0,1,0)).normalize(),b=f.clone().cross(a);
       let w=radius(u),x=0;
       for(const [co,si] of trig){
         const j=(i*(k+1)+x++)*3,A=co*w,B=si*w*width;
         points[j]=pos.x+A*a.x+B*b.x;points[j+1]=pos.y+A*a.y+B*b.y;points[j+2]=pos.z+A*a.z+B*b.z;
       }
       last=pos;pos=next;
     }refresh()
   })
 }
 const heads=[];
 for(const s of [-1,1]){
   const side=new T.Group();root.add(side);heads.push(side);
   for(const o of [
     oval(1.12*s,-.024,1.922,.233,.187,.238,indigo),
     oval(1.199*s,-.04,2.062,.131,.134,.118,starGold),
     oval(1.221*s,-.043,2.084,.101,.107,.109,indigo),
     oval(1.255*s,-.012,2.169,.035,.041,.04,gleam)
   ])side.add(o);
   const antenna=(u,t)=>V(s*(.71+.23*sin(u*PI*1.28)+.2*u),.1*sin(1.99*t-.48)-.15*sin(u*PI)+.32*u*u+.07*sin(t*1.99-2*u)*u,1.67+1.1*u);
   tendril(antenna,u=>.238*(1-u)**.6+.003,.6,cyan,19,13);
   tendril((u,t)=>antenna(u,t).add(V(0,.13*(1-u),.005)),u=>.041*(1-u)+.012,.7,starGold,19,8);
   const ribbon=(u,t)=>V(s*(.38+.92*u+.73*u*sin(t*1.63-u*4.91)),.1*sin(t*1.99-2.3)-.13+(.34+u*.34)*sin(t*1.99-u*5.6-2.18)*u,-1.98-4.71*u);
   tendril(ribbon,u=>.012+.132*(1-u)**1.1+.056*sin(PI*u**4)**2,.26,cyan,28,9);
   tendril((u,t)=>ribbon(u,t).add(V(0,-.022,0)),u=>.011+.009*(1-u),1.2,gleam,28,6);
 }
 const spine=(u,t)=>V(.72*u*sin(1.44*t-u*5),.121*sin(t*1.99-2.34)-.18+.68*u*sin(t*1.99-2.34-u*6.76),-2.01-6.25*u);
 tendril(spine,u=>.014+.19*(1-u)**2,.76,indigo,38,10);
 tendril((u,t)=>spine(u,t).add(V(0,-.14*(1-u)**2-.01,0)),u=>.012+.013*(1-u),1,starGold,38,6);
 const beads=[];
 for(let i=0;i<12;i++){
   const d=.04+.065*(1-i/12);
   beads.push(oval(0,0,0,d,d,.099,i%2?gleam:starGold))
 }
 const update=(t=0)=>{
   for(const f of water)f(t);
   for(const h of heads)h.position.y=.11*sin(t*1.99-.48);
   beads.forEach((o,i)=>o.position.copy(spine(.085+i*.081,t)))
 };
 update();return {root,update};
};
