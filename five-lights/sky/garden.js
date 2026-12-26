/* Static meshes are batched by material; all coordinates in metres. */
const T=THREE,PI=Math.PI,tau=2*PI,{sin,cos,sqrt,abs,min,max,pow,atan2,exp}=Math,
V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=x=>new T.Color(x),clamp=(n,l=0,h=1)=>min(h,max(l,n)),mix=(a,b,t)=>a+(b-a)*t,
smooth=(x,a=0,b=1)=>{let y=clamp((x-a)/(b-a));return y*y*(3-2*y)},follow=(a,b,s,dt)=>mix(a,b,1-exp(-s*dt));
let seed=498972;function rnd(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*(seed/2147483647)}
const choose=a=>a[Math.floor(rnd(0,a.length))];
function mesh(gr,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);gr.add(o);o.position.set(x,y,z);return o}
function group(gr,x=0,y=0,z=0){const g=new T.Group();gr.add(g);g.position.set(x,y,z);return g}
function canvasTexture(size,draw){let c=document.createElement('canvas');c.width=c.height=size;let ctx=c.getContext('2d');draw(ctx,size);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex}
const halo=canvasTexture(128,(ctx,s)=>{let g=ctx.createRadialGradient(64,64,0,64,64,64);[1,.77,.35,.12,.045,0].forEach((a,i)=>g.addColorStop([0,.07,.2,.45,.74,1][i],'rgba(255,255,255,'+a+')'));ctx.fillStyle=g;ctx.fillRect(0,0,s,s)});
const soft=canvasTexture(128,(ctx,s)=>{let g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.28,'#ffffffd0');g.addColorStop(.74,'#ffffff36');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,s,s)});
function glow(gr,x,y,z,size,color,opacity=1,texture=halo){
 let o=new T.Sprite(new T.SpriteMaterial({map:texture,color,blending:T.AdditiveBlending,opacity,transparent:true,depthWrite:false,fog:false}));
 gr.add(o);o.position.set(x,y,z);o.scale.setScalar(size);o.renderOrder=4;return o}
function shade(gr,x,z,w,d,opacity=.75){let o=mesh(gr,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:soft,color:0x1c1039,opacity}),x,.018,z);o.rotation.x=-PI/2;return o}
function batch(parent,mat){
 let pp=[],nn=[],cc=[],ii=[],uvs=[];let o=new T.Object3D(),p=V(),nrm=new T.Matrix3();
 function add(g,c,x,y,z,sx=1,sy=1,sz=1,ry=0,rz=0,rx=0){
  o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();nrm.getNormalMatrix(o.matrix);
  let m=pp.length/3,L=g.attributes.position.count,col=C(c),at=g.attributes;
  for(let k=0;k<L;k++){p.fromBufferAttribute(at.position,k).applyMatrix4(o.matrix);pp.push(p.x,p.y,p.z);p.fromBufferAttribute(at.normal,k).applyMatrix3(nrm).normalize();nn.push(p.x,p.y,p.z);cc.push(col.r,col.g,col.b);uvs.push(at.uv?.getX(k)||0,at.uv?.getY(k)||0)}
  if(g.index)for(let j of g.index.array)ii.push(m+j);else for(let k=0;k<L;k++)ii.push(m+k);
 }
 function finish(){const g=new T.BufferGeometry();for(let [name,a,l] of [['position',pp,3],['color',cc,3],['normal',nn,3],['uv',uvs,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,l));g.setIndex(ii);pp=[];cc=[];nn=[];ii=[];uvs=[];return mesh(parent,g,mat)}
 return {add,finish}
}
function createGarden(scene,camera,skyTexture,stoneTexture){
 const clock={value:0},night={value:0},sunset=new T.HemisphereLight(0xffede0,0x96607e,1.55),sun=new T.DirectionalLight(0xffcd88,2.5),front=new T.DirectionalLight(0xffe6ef,.75);
 sun.position.set(-5,5,-9);front.position.set(3,6,4);scene.add(sunset,sun,front);
 const sky=mesh(scene,new T.SphereGeometry(120,44,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{tex:{value:skyTexture},clock,night},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform sampler2D tex;uniform float clock,night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
 vec3 n=normalize(dir);vec2 uv=vec2(.5+atan(n.x,-n.z)/1.94,.627+asin(n.y)/.83);
 vec2 q=uv;
 q.x+=.003*sin(.18*clock+uv.y*5.)*(1.-smoothstep(.21,.4,uv.y)+smoothstep(.64,.82,uv.y));
 q.x=1.-abs(mod(q.x,2.)-1.);vec3 c=texture2D(tex,clamp(q,.001,.999)).rgb;
 float hi=smoothstep(.887,1.008,uv.y),lo=1.-smoothstep(-.02,.16,uv.y);
 c=mix(c,vec3(.023,.019,.11),hi);c=mix(c,vec3(.32,.18,.42),lo);
 float warm=smoothstep(.57,1.,c.r)*smoothstep(.28,.95,c.g);
 vec3 nc=c*vec3(.09,.13,.43)+vec3(.021,.024,.07)+warm*vec3(.13,.2,.31)+vec3(.84,.64,.27)*smoothstep(.895,.997,c.g)*smoothstep(.93,1.,c.r);
 vec2 star=uv*vec2(390.,185.);float h=hash(floor(star));float b=smoothstep(.974,.9999,h)*exp(-58.*dot(fract(star)-.5,fract(star)-.5))*(.65+.35*sin(clock*2.+h*7300.))*smoothstep(.46,.75,uv.y);
 vec3 finalColor=mix(c,nc,night)+vec3(b*(night+.12));
 gl_FragColor=vec4(finalColor,1.);
 }`}));
 sky.frustumCulled=false;sky.renderOrder=-100;
 const arch=group(scene),pool=group(scene),trees=[],lamps=[],slabs=[],mats=[],stoneBatch=batch(arch,new T.MeshPhongMaterial({vertexColors:true,specular:0x684c35,shininess:30})),B=stoneBatch.add;
 const goldBatch=batch(arch,new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0xffde9a})),G=goldBatch.add;
 const warm=batch(arch,new T.MeshBasicMaterial({vertexColors:true})),W=warm.add;
 const cube=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,16),six=new T.CylinderGeometry(1,1,1,6),cone=new T.ConeGeometry(1,1,8),bud=new T.OctahedronGeometry(1,0),rock=new T.DodecahedronGeometry(1,0);
 const ivory=0xf3d3bd,bal=0xd4a995,cream=0xffe7be,brass=0xe8a85c,navy=0x433853,bronze=0x825537;
 stoneTexture.wrapS=stoneTexture.wrapT=T.RepeatWrapping;stoneTexture.anisotropy=4;
 const uniforms={clock,night,tex:{value:stoneTexture},hero:{value:V()},pet:{value:V()},dawn:{value:0}};
 const floorMat=new T.ShaderMaterial({uniforms,
 vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec3 w;uniform sampler2D tex;uniform float clock,night,dawn;uniform vec3 hero,pet;
 float hash(vec2 p){return fract(sin(dot(p, vec2(81.1,311.7)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float ao(vec2 p,vec2 o){vec2 s=p-o;float t=clamp(dot(s,vec2(.32,.65)),0.,1.35);s-=t*vec2(.65,1.1);return .65*exp(-dot(s,s)*6.);}
 void main(){
 vec2 p=w.xz;vec2 d=p-vec2(0.,p.y< -10.?-18.:0.);float r=length(d);float a=atan(d.y,d.x);
 vec2 uv=p/4.25;vec3 c=texture2D(tex,uv).rgb;
 float ink=1.-smoothstep(.01,.024,min(min(abs(r-2.48),abs(r-2.59)),min(abs(r-5.19),abs(r-5.3))));
 float rose=abs(r-(2.0+.38*pow(abs(cos(a*4.)),3.)));ink=max(ink,1.-smoothstep(.005,.018,rose));
 float edge=smoothstep(3.9,6.,r);float fleck=noise(p*3.+vec2(sin(clock*.58+p.x)*.15,.01));
 float shade=smoothstep(.24,.68,noise(p*.84)+.29*fleck+.06*sin(clock*.4))*smoothstep(1.9,4.,abs(d.x+.45));
 float light=1.-clamp(.3*edge+.55*shade+.46*smoothstep(-.3,4.,d.y)+.41*smoothstep(5.4,6.,r),0.,1.);
 float spec=exp(-pow(abs(p.x+.36*(cameraPosition.z-p.y)-cameraPosition.x),2.)*.39)*(.7+.3*fleck);
 c=mix(c,vec3(.94,.62,.23),ink);
 c*=mix(vec3(.46,.45,.62),vec3(1.02,.90,.75),light);
 c+=spec*(.25+.1*fleck)*vec3(1.,.79,.44)*(.34+light);
 c=mix(c,c*vec3(.33,.4,.71)+vec3(.011,.027,.077),night);
 c+=ink*vec3(.07,.058,.02)*(1.+dawn*1.5);
 c*=1.-.67*max(ao(p,hero.xz),ao(p,pet.xz)*(1.-smoothstep(0.,1.,pet.y)));
 gl_FragColor=vec4(c,1.);
 }`});
 function floor(z,r){let g=new T.CircleGeometry(r,96);g.rotateX(-PI/2);mesh(scene,g,floorMat,0,0,z);
  for(let [rad,y,h,c] of [[r,-.14,.27,ivory],[r+.04,-.34,.15,brass],[r-.08,-.58,.39,bal],[r-.27,-.89,.24,cream],[r-.1,-1.1,.18,brass],[r-.29,-1.45,.57,navy]]){
    B(new T.CylinderGeometry(rad,rad,h,80),c,0,y,z)}
  for(let i=0;i<26;i++){let a=i/26*tau;B(rock,choose([0x443652,0x81506b,0x664565,0x563c54]),cos(a)*(r-1.6),-5.05,z+sin(a)*(r-1.6),rnd(.8,1.6),rnd(1.8,4.5),rnd(.9,1.66),a,rnd(-.18,.18))}
 }
 floor(0,6.08);floor(-18,4.4);
 function torch(x,z,h,sc=1){
  const y=h;B(round,navy,x,y+.14*sc,z,.19*sc,.28*sc,.19*sc);
  for(let [r,b,l] of [[.26,.05,.095],[.22,.27,.079],[.185,.95,.077],[.23,1.02,.058]])G(six,brass,x,y+b*sc,z,r*sc,l*sc,r*sc);
  W(six,0xffeda3,x,y+.63*sc,z,.148*sc,.66*sc,.148*sc);
  for(let j=0;j<6;j++){let t=j*tau/6;G(round,bronze,x+sin(t)*.16*sc,y+.62*sc,z+cos(t)*.16*sc,.013*sc,.7*sc,.013*sc)}
  G(cone,bronze,x,y+1.22*sc,z,.30*sc,.39*sc,.30*sc);
  G(bud,brass,x,y+1.47*sc,z,.059*sc,.2*sc,.059*sc);
  const s=glow(scene,x,y+.68*sc,z+.255*sc,1.83*sc,0xff9535,.72);lamps.push(s);s.material.depthTest=true
 }
 function railing(z,r,n,far){
  const start=far?.37:.295,end=far?PI-.37:2.06;
  for(let side of [-1,1]){
   for(let i=0;i<=n;i++){
    let a=mix(start,end,i/n);let x=side*sin(a)*r,w=z+(far?1:-1)*cos(a)*r;
    for(let [size,y,h,c] of [[.47,.09,.18,bal],[.42,.21,.075,ivory],[.34,.46,.49,ivory],[.365,.71,.075,brass],[.44,.8,.134,cream],[.48,.89,.06,ivory]]){
     B(cube,c,x,y,w,size,h,size,side*a*(far?1:-1))
    }
    if(i%2===0)torch(x,w,.923,i===0?1:.74);else G(bud,brass,x,1.11,w,.117,.26,.117);
    if(!far)shade(scene,x,w,.97,1.04,.56);
    if(i===n)break;
    let aa=a+(end-start)/n,xx=side*sin(aa)*r,ww=z+(far?1:-1)*cos(aa)*r,ang=atan2(w-ww,xx-x),wid=Math.hypot(xx-x,ww-w);
    for(let [y,h,l,c] of [[.075,.15,.32,bal],[.61,.12,.26,ivory],[.693,.04,.264,brass]])B(cube,c,(x+xx)*.5,y,(w+ww)*.5,wid,h,l,ang);
    for(let k=1;k<6;k++){let u=mix(x,xx,k/6),v=mix(w,ww,k/6);B(round,ivory,u,.35,v,.055,.47,.055);B(bud,bal,u,.32,v,.104,.176,.104)}
   }
  }
 }
 railing(0,5.9,5,false);railing(-18,4.22,5,true);
 // Scattered garden beds and flowers
 let bot=batch(arch,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),plant=bot.add;
 let leaf=new T.SphereGeometry(1,5,3),gr=new T.PlaneGeometry(1,1);gr.rotateX(-PI/2);
 function garden(x,z,r){
  B(round,bal,x,.12,z,r,.24,r);B(round,ivory,x,.25,z,r+.04,.08,r+.04);B(round,0x624051,x,.3,z,r-.05,.03,r-.05);
  for(let i=0;i<46;i++){let a=rnd(0,tau),v=rnd(0,r*.94);plant(leaf,choose([0x155657,0x163c36,0x273732,0x486341]),x+cos(a)*v,.38,z+sin(a)*v,.225,rnd(.14,.27),.23,a)}
  for(let j=0;j<365;j++){let a=rnd(0,tau),v=r*sqrt(rnd(0,1.15)),xx=x+cos(a)*v,zz=z+sin(a)*v,k=rnd(.034,.09);
    let h=.48+.12*(1-v/r)+rnd(-.05,.07);
    plant(bud,choose([0x1a6c53,0x548655,0x538657,0x3a754b,0x1b6e67,0x749a68]),xx,h-.048,zz,k,.17,k*.56,rnd(0,6),rnd(-1.2,1.2));
    if(j%3===0){let col=choose([0xf17484,0xfda3ad,0xffbe92,0xef3a53,0xf9685f,0xb255b2,0xffc395]);let y=h+.07+rnd(.04,.13);k*=1.23;
     for(let i=0;i<5;i++){let t=i*1.2566;plant(bud,col,xx+k*.57*sin(t),y,zz+k*.57*cos(t),k*.58,k*.49,k*.72,t,.2,.35)}
     plant(bud,0xffcb59,xx,y+.023,zz,k*.48,k*.47,k*.48,a)
    }
   }
  shade(scene,x,z,r*3,r*2.7,.85)
 }
 for(let [x,z,r] of [[-4.39,-1.2,1.11],[4.56,-.6,1.11],[-3.42,-3.69,.77],[3.54,-3.68,.77],[-3.06,-17.9,.84],[3.04,-17.2,.87]])garden(x,z,r);
 for(let [i,x,z,s,a] of [[7,-4.45,-1.17,1.22,-.27],[24,4.7,.15,1.07,1.4],[57,-3.15,-18,.68,2.3],[16,3.17,-17.3,.65,1.8]]){
  let tr=makeBlossom(i);tr.root.position.set(x,.18,z);tr.root.rotation.y=a;tr.root.scale.setScalar(s);scene.add(tr.root);trees.push(tr)
 }
 for(let j=0;j<400;j++){
  let a=rnd(0,tau),r=rnd(1,5.6),x=r*cos(a),z=r*sin(a),s=rnd(.028,.072);
  plant(gr,choose([0xfea8b3,0xe07e9a,0xffdbc5,0xbf5068]),x,.016,z,s,s,s*.54,a,rnd(-.17,.17))
 }
 bot.finish();
 // Gold celestial gateway at the far end
 let gate=group(scene,0,2.16,-18.92);
 for(let [r,b,c] of [[2.37,.127,0x664059],[2.52,.045,brass],[2.255,.06,0xffc676],[2.147,.026,0xffefab],[2.63,.019,0xffce72]]){
    G(new T.TorusGeometry(r,b,8,96),c,0,2.16,-18.92)
 }
 for(let i=0;i<32;i++){let a=i*tau/32;G(bud,i%4?brass:cream,sin(a)*2.39,2.16+cos(a)*2.39,-18.75,i%4?.054:.126,i%4?.094:.36,.08,0,-a)}
 for(let i of [-1,1]){let x=i*2.25;B(cube,navy,x,.33,-18.92,.74,.66,.74);G(cube,brass,x,.66,-18.92,.85,.21,.86);G(cone,brass,x,1.37,-18.92,.32,1.31,.32)}
 const stars=group(gate);for(let j=0;j<4;j++){
  let m=new T.MeshBasicMaterial({color:0xffeca4});let q=mesh(stars,new T.OctahedronGeometry(1),m,0,0,.05);q.scale.set(j%2?.056:.103,j%2?.65:1,.078);q.rotation.z=PI/4*j;
 }const heart=glow(gate,0,0,.2,3.95,0xffb144);
 stoneBatch.finish();goldBatch.finish();warm.finish();
 let petalMat=new T.MeshPhongMaterial({color:0xffffff,side:T.DoubleSide,specular:0xffb9af,shininess:24});
 let petals=new T.InstancedMesh(new T.SphereGeometry(1,5,3),petalMat,175),tmp=new T.Object3D(),drops=[];
 for(let i=0;i<175;i++){drops.push([rnd(-7,7),rnd(0,7),rnd(-20,3),rnd(.019,.064),rnd(.22,.85),rnd(-PI,PI)]);petals.setColorAt(i,C(choose([0xfd7391,0xffbda0,0xffd6c8,0xff92af])))}petals.frustumCulled=false;scene.add(petals);
 // Flocks skim the horizon. A few little lanterns rise from the valley after dusk.
 const flockGeo=new T.BufferGeometry(),verts=new Float32Array(14*6*3);
 flockGeo.setAttribute('position',new T.BufferAttribute(verts,3));
 const birds=mesh(scene,flockGeo,new T.MeshBasicMaterial({color:0x422438,side:T.DoubleSide,transparent:true}));birds.frustumCulled=false;
 const drifting=group(scene),floaters=[];
 for(let i=0;i<20;i++){
    let l=group(drifting),star=glow(l,0,0,.09,1.96,0xff985a,.74);
    mesh(l,new T.CylinderGeometry(.165,.136,.375,6),new T.MeshBasicMaterial({color:choose([0xffbd68,0xffe9aa,0xffedbb])}));
    floaters.push([l,star,rnd(-22,22),rnd(-39,-23),rnd(0,26),rnd(.34,.65)])
 }
 const c1=C(0xffede0),c2=C(0xa7caff),c3=C(0xffce8a),c4=C(0x9cbfff);
 function update(t,dt,N,pos,pet,lit){
   clock.value=t;night.value=N;
   birds.visible=N<.76;birds.material.opacity=.72-.7*N;
   for(let k=0;k<14;k++){
    const x=((t*1.83)%80)-40-1.35*k,y=5.86+sin(.7*t+.97*k)*.49+(k%2?.32:-.36),z=-37+k*(k%2?.64:-.61),f=.285*sin(5.76*t+k*.46);
    verts.set([x,y,z,x-.14,y+f,z+.77,x+.21,y,z,x,y,z,x-.14,y+f,z-.77,x+.21,y,z],k*18)
   }flockGeo.attributes.position.needsUpdate=true;
   drifting.visible=N>.27;
   if(drifting.visible)for(let [l,g,x,z,y,v] of floaters){
      let p=((t*v+y)%26);l.position.set(x+sin(t*.41+x)*.84,p-8,z);l.rotation.z=.15*cos(t*v+x);l.scale.setScalar(smooth(N,.27,.86)*smooth(p,0,3)*(1-smooth(p,22,26)));g.material.opacity=.85+.11*sin(t*3+x)
   }uniforms.hero.value=pos;uniforms.pet.value=pet;uniforms.dawn.value=lit;
   sky.position.copy(camera.position);
   sun.color.copy(c3).lerp(c4,N);sun.intensity=2.7-1.15*N;
   sunset.color.copy(c1).lerp(c2,N);sunset.intensity=1.44-.38*N;front.intensity=.83-.38*N;
   stars.rotation.z=sin(t*.2)*.24;stars.position.y=.1*sin(t*1.6);heart.material.opacity=.74+.21*sin(t*1.94);
   trees.forEach(tr=>tr.update(t,dt));lamps.forEach((s,i)=>s.material.opacity=(.45+.073*sin(t*2+i*3)+.035*sin(t*7+i))*(1+.75*N));
   drops.forEach(([x,y,z,s,v,j],i)=>{tmp.position.set(((x+7+t*.43)%14)-7+cos(t*.73+j)*.49,6.96-((t*v+y)%7),z+sin(t*1.15+j)*.4);
    tmp.rotation.set(t*.84+j,t*1.8+j,j+t*.37);tmp.scale.set(s,s*.57,s*.078);tmp.updateMatrix();petals.setMatrixAt(i,tmp.matrix)});
   petals.instanceMatrix.needsUpdate=true
 }
 return {update,gate,stars,night,clock}
}
