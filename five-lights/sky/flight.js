/* The sky gardens · a three dimensional fly-through. */
window.makeFlight=function(scene){
 const root=group(scene);let s=1549;
 const f=(l=0,h=1)=>{s=s*16807%2147483647;return l+(h-l)*s/2147483647},pick=a=>a[Math.floor(f(0,a.length))];
 const stone=batch(root,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),lights=batch(root,new T.MeshBasicMaterial({vertexColors:true})),S=stone.add,L=lights.add;
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,10),shaft=new T.CylinderGeometry(1,1,1,8,1,true),taper=new T.CylinderGeometry(.18,1,1,8,1,true),spire=new T.ConeGeometry(1,1,8),boulder=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1),dome=new T.SphereGeometry(1,12,6,0,tau,0,PI/2);
 const cream=0xffe2c2,shell=0xeaafb1,gold=0xffbf50,blue=0x493578,pearl=0xfff6c9,jade=0x355452;
 // Streaks of illuminated falling water. Each ribbon spreads gently into a veil.
 const water=canvasTexture(256,c=>{
  for(let i=0;i<256;i++){
   const alpha=f(.23,.83)*sin(PI*i/256)**.38;
   c.fillStyle='rgba(161,214,255,'+alpha+')';c.fillRect(i,0,1,256);
   for(let j=0;j<3;j++){let y=f(0,256);let g=c.createLinearGradient(0,y-25,0,y+25);g.addColorStop(0,'#ffe7e400');g.addColorStop(.55,'#fff7cfab');g.addColorStop(1,'#ffe7e400');c.fillStyle=g;c.fillRect(i,y-25,1,50)}
  }
 });
 water.wrapT=T.RepeatWrapping;water.repeat.y=2.6;
 const spray=batch(root,new T.MeshBasicMaterial({map:water,transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true}));
 const ribbon=new T.PlaneGeometry(1,1,2,10),pa=ribbon.attributes.position;
 for(let i=0;i<pa.count;i++){const v=.5-pa.getY(i);pa.setX(i,pa.getX(i)*(.63+.75*v));pa.setZ(i,Math.sqrt(v)*.13)}
 const falls=(x,y,z,w,angle)=>{
   const H=y+15;
   for(let j=0;j<3;j++)spray.add(ribbon,j===1?pearl:0xecdeff,x+(j-1)*.14,y-H/2,z+j*.13,w*f(.8,1.25),H,w*4,angle+(j-1)*.44)
 };
 function tower(x,y,z,w,h,bulb){
   S(round,cream,x,y+h*.49,z,w,h,w);
   S(round,shell,x,y+.14*h,z,w*1.09,h*.3,w*1.09);
   S(round,gold,x,y+h,z,w*1.23,h*.045,w*1.23);
   S(round,gold,x,y+h*.65,z,w*1.08,h*.026,w*1.08);
   S(round,gold,x,y+h*.29,z,w*1.15,h*.027,w*1.15);
   S(shaft,shell,x,y+h*.81,z,w*1.03,h*.3,w*1.03);
   for(let j=0;j<8;j++){
    const a=j*PI/4;
    L(box,pick([pearl,gold,0xffaf74]),x+sin(a)*w*1.014,y+h*.805,z+cos(a)*w*1.014,w*.28,h*.23,w*.12,a);
    S(box,cream,x+sin(a+.39)*w,y+h*.69,z+cos(a+.39)*w,w*.118,h*.96,w*.17,a+.39);
    L(box,pick([gold,0xffdda4,0xee8858]),x+sin(a)*w*1.016,y+h*.48,z+cos(a)*w*1.016,w*.125,h*.115,w*.081,a)
   }
   const r=bulb?w*1.35:w*3.38;
   if(bulb)S(dome,gold,x,y+h*1.015,z,w*1.16,r,w*1.16);
   else {S(taper,pick([blue,0x364679,0x49579a]),x,y+h+r*.5,z,w*1.22,r,w*1.22);S(spire,gold,x,y+h+r,z,w*.31,r*.49,w*.31)}
   L(spire,pearl,x,y+h+r*1.18,z,w*.082,w*1.45,w*.082)
 }
 function island(x,y,z,r,style){
   const a0=Math.atan2(-x,5);
   S(round,jade,x,y-.65,z,r,1.24,r);
   for(let j=0;j<27;j++){
    const a=j*tau/27,l=f(.69,.98)*r,h=r*f(.65,1.62);
    S(boulder,pick([0x67506b,0x56485f,0x715261,0x775575]),x+l*sin(a),y-h*.81,z+l*cos(a),r*.29,h,r*.29,a,f(-.18,.18));
    S(leaf,pick([jade,0x52755d,0xa69955,0x415b51]),x+l*sin(a),y-.25,z+l*cos(a),r*.24,f(.42,1.24),r*.2,a);
   }
   for(let j=0;j<36;j++){
    let a=j*tau/36,l=f(.63,1.02)*r,h=f(.36,1.35)*r*.24,b=f(.19,.38)*h;
    if(j%3)S(spire,pick([0x315656,0x1d464e,0x618269]),x+l*sin(a),y+h*.48,z+l*cos(a),b,h,b);
    else S(leaf,pick([0xfa7d8d,0xfca66f,0xc04c6d]),x+l*sin(a),y+.51,z+l*cos(a),h*.59,h*.44,h*.58)
   }
   for(let j=0;j<3;j++){
    let a=a0+(j-1)*.84;
    falls(x+sin(a)*r*1.15,y+.17,z+cos(a)*r*1.15,f(.25,.5)*r,a)
   }
   S(round,cream,x,y+.45,z,r*.74,.95,r*.74);
   S(round,gold,x,y+.97,z,r*.78,.1,r*.78);
   S(round,shell,x,y+1.44,z,r*.53,.93,r*.53);
   tower(x,y+1.87,z,r*(style?.34:.207),r*(style?.71:1.19),style);
   for(let j=0;j<5;j++){let a=j*tau/5;tower(x+r*.52*sin(a),y+1,z+r*.52*cos(a),r*f(.08,.147),f(.33,.85)*r,false)}
 }
 // Receding aqueducts and an immense opening to pass through.
 function bridge(x1,z1,x2,z2,y,N,rise){
   const len=Math.hypot(x2-x1,z2-z1),yaw=Math.atan2(z1-z2,x2-x1),w=len/N;
   function add(g,col,u,h,b,X,Y,Z,rz=0){S(g,col,x1+u*cos(yaw)+b*sin(yaw),h,z1-u*sin(yaw)+b*cos(yaw),X,Y,Z,yaw,rz)}
   add(box,cream,len*.5,y,0,len,.69,1.48);
   add(box,gold,len*.5,y+.39,0,len,.13,1.53);
   for(let j=0;j<=N;j++){
    let u=w*j;
    add(box,shell,u,(y-rise-17)/2,0,1.14,y-rise+17,1.34);
    add(box,cream,u,y-rise,0,1.7,.47,1.63);
    add(box,cream,u,y+.84,0,.52,1,.72);
    add(spire,gold,u,y+1.83,0,.36,1.16,.36);
    if(j===N)break;
    let n=N===1?20:8;
    for(let k=0;k<n;k++){
      let a=PI*k/n,b=PI*(k+1)/n,dx=w*.5*(cos(a)-cos(b)),dy=rise*(sin(b)-sin(a)),q=u+w*.5*(1-(cos(a)+cos(b))*.5),h=y-rise+rise*(sin(a)+sin(b))*.5-.4;
      add(box,cream,q,h,0,Math.hypot(dx,dy)*1.1,.67,1.31,Math.atan2(dy,dx));
      if(k%2===0)add(box,shell,q,(h+y)/2,0,.24,y-h,.82)
    }
   }
 }
 const layout=[[-16,4,-38,5.6,1],[18,7,-56,7.1,0],[-23,6,-78,7,0],[16,2,-95,5.8,1],[-14,8,-114,4.82,1],[23,5,-137,7.8,0],[-19,4,-156,6.9,0],[17,5,-177,6.7,1],[-5,2,-198,10,0]];
 for(const args of layout)island(...args);
 bridge(-16,-38,-23,-78,4,5,3.1);bridge(18,-56,16,-95,2,5,2.85);
 bridge(-23,-78,-14,-114,6,4,3.16);bridge(-14,-114,-19,-156,4,5,3);
 bridge(23,-137,17,-177,5,5,3.4);bridge(-19,-156,-5,-198,3,5,2.9);
 bridge(-14,-86,14,-86,22,1,13);
 for(let i of [-1,1])tower(14*i,22,-86,2.12,6.22,false);
 for (const o of [stone.finish(),lights.finish(),spray.finish()]){
   o.material.transparent=true;
   o.material.forceSinglePass=true;
   o.material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       diffuseColor.a*=1.0-smoothstep(36.,69.,1./gl_FragCoord.w);
       if (diffuseColor.a<.005) discard;
       #include <opaque_fragment>
     `);
   }
 }
 // Softly lit puffs. Build one atlas and a depth-ordered field of billboards.
 const cloudTex=canvasTexture(512,c=>{
   for(let j=0;j<460;j++){
    const a=f(0,tau),r=f(.08,1)**.53,x=256+163*r*cos(a),y=276+96*r*sin(a)-.12*(170-Math.abs(x-256))+15*sin(x*.047),d=f(8,62)*(1.12-.27*r);
    let grad=c.createRadialGradient(x,y,0,x,y,d),color=y<224?'255,210,173':y<295?'250,153,166':'159,124,185';
    grad.addColorStop(0,'rgba('+color+',.55)');grad.addColorStop(.52,'rgba('+color+',.29)');grad.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=grad;c.fillRect(x-d,y-d,2*d,2*d)
   }
 });
 const cloudMat=new T.MeshBasicMaterial({map:cloudTex,transparent:true,depthWrite:false,vertexColors:true,fog:false,opacity:.77});
 const clouds=batch(root,cloudMat),quad=new T.PlaneGeometry();
 for(let j=0;j<85;j++){
   for(let i=-1;i<=1;i++){
   const x=i*f(8,27)+f(-4,4),h=i===0?f(-6,-1.2):f(-5,1),z=-225+2.5*j;
    clouds.add(quad,pick([0xfff4ee,0xffd9df,0xfff8ff]),x,h,z,f(11,26),f(7,13),1,f(-.2,.2),f(-.11,.11),-.19)
   }
 }
 const bank=clouds.finish();bank.renderOrder=2;
 bank.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>","diffuseColor.a*=1.-smoothstep(28.,64.,1./gl_FragCoord.w);\n#include <opaque_fragment>");
 };
 return{root,update(t){water.offset.y=t*.61;bank.position.x=sin(t*.18)*1.2;bank.position.y=.26*sin(.42*t)}}
};


