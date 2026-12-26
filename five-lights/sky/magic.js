function createMagic(scene,world){
 const iceGroup=group(scene),stones=[],sparkles=[],wisps=[],spots=[[-2.21,-1.98],[2.19,-2.4],[0,-4.67]],colors=[0xffb556,0xdd80ff,0x71faff];
 const theme={value:0};
 const hues=[0x7bfcff,0xc3a8ff,0xffac3d,0x50ffd6,0xb9ff61],edges=[0xaafaff,0xffe3b9,0xffe580,0x96fffa,0xffeda0];
 let material=new T.ShaderMaterial({uniforms:{theme,t:world.clock,N:world.night},
 vertexShader:`varying vec3 pt;varying vec3 n;void main(){pt=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,
 fragmentShader:`varying vec3 pt;varying vec3 n;uniform float t,N,theme;
 float hash(vec2 p){return fract(sin(dot(p,vec2(53.52,241.15)))*53291.59);}
 float trace(float d,float width){return 1.-smoothstep(width,width+.018,abs(d));}
 vec3 tale(float mode) {
  float x=pt.x, z=pt.z+5.73, edge=abs(x), pulse=.5+.5*sin(3.*z+2.4*t);
  float v=mod(z+1.106,2.212)-1.106;
  vec2 p=vec2(x,v);
  float r=length(p);
  float bevel=.2+.8*max(0.,normalize(n).y);
  float etch=trace(edge-.94,.006)+trace(edge-.90,.003)*.45;
  float gleam=pow(1.-clamp(abs(dot(normalize(cameraPosition-pt),normalize(n))),0.,1.),3.);
  vec3 c,accent;
  float line=0.;
  if(mode<1.5){
   // Silver crescents, tiny stars and a slow-moving violet aurora.
   float haze=sin(3.7*x+2.*sin(z*1.37+t)+sin(2.*z-.4*t))*.5+.5;
   c=mix(vec3(.117,.084,.37),vec3(.55,.45,.95),haze*.72+.23*pulse);
   accent=vec3(1.,.91,.71);
   float crescent=(1.-smoothstep(.326,.352,r))*smoothstep(.302,.336,length(p-vec2(.14,.076)));
   vec2 star=abs(p-vec2(.2,.07));
   float diamond=1.-smoothstep(.39,.48,sqrt(star.x)+sqrt(star.y*.72));
   float dots=trace(r-.52,.002)*(.56+.44*cos(16.*atan(v,x)+t));
   line=crescent+.96*diamond+dots+trace(r-.63,.008)*.53;
  }else if(mode<2.5){
   // Radiating solar discs bordered with flickering feather tips.
   float f=sin(7.*edge+sin(3.*z+2.2*t)+3.5*z+t)*.5+.5;
   c=mix(vec3(.58,.083,.22),vec3(1.,.61,.08),f*.51+.48*pulse);
   accent=vec3(1.,.94,.46);
   float rays=pow(.5+.5*cos(16.*atan(v,x)+t*1.2),3.);
   line=(1.-smoothstep(.21,.242,r))+.86*trace(r-.31,.009);
   line+=smoothstep(.335,.39,r)*(1.-smoothstep(.4,.72,r))*rays;
   line+=.6*trace(edge-.81-.053*sin(11.*z+2.*t),.006);
  }else if(mode<3.5){
   // Water with rings propagating across a drifting current.
   float waves=sin(3.7*z+sin(x*6.+t)*.93+2.3*t)+.51*sin(9.*z+4.*x-t);
   c=mix(vec3(.015,.16,.57),vec3(.06,.81,.72),.54+.29*waves);
   accent=vec3(.68,1.,.97);
   float ring=length(p-vec2(.14*sin(t+pt.z),0.));
   float a=fract(t*.55);
   line=(1.-a)*trace(ring-.83*a,.015);
   line+=.61*trace(sin(14.*ring-3.4*t),.14)*(1.-smoothstep(.2,.88,ring));
   line+=.32*trace(waves-1.03,.14)+.76*trace(edge-.78-.05*sin(5.6*z+t),.009);
  }else{
   // Trailing golden stems, branching leaf pairs and a travelling sap glow.
   float sway=.11*sin(z*2.84+t*.6);
   c=mix(vec3(.012,.21,.22),vec3(.34,.77,.31),.45+.23*sin(5.*x+z)+.29*pulse);
   accent=vec3(.98,.97,.42);
   float stem=x-sway;
   vec2 leaf=vec2(abs(stem)-.306,mod(z+.553+.19*sign(stem),1.106)-.553);
   float u=dot(leaf,vec2(.75,-.66)),w=dot(leaf,vec2(.66,.75));
   float outline=abs(w)+u*u*1.14;
   line=.87*trace(stem,.018)+.85*trace(outline-.141,.014);
   line+=.52*trace(w,.011)*(1.-smoothstep(.29,.34,abs(u)));
   line+=.68*trace(edge-.757-.071*sin(5.68*z+.76*t),.012);
  }
  c*=.62+.38*bevel;
  c=mix(c,accent,clamp(.57*etch+line,0.,1.)*bevel);
  return c+gleam*accent*.25+.17*accent*pow(pulse,7.);
 }
 void main(){if(theme>.5){gl_FragColor=vec4(tale(theme)*(1.-.11*N),1.);return;}vec2 p=pt.xz*2.6;vec2 f=fract(p),i=floor(p);
 float s=2.,m=2.;for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
 vec2 a=vec2(float(k),float(j));vec2 o=a+.84*vec2(hash(i+a),hash(i+a+3.62))-f;
 float d=dot(o,o);s=min(s,max(d,m));m=min(d,m);}
 float vein=1.-smoothstep(.0,.048,s-m);
 float glint=pow(.5+.5*sin(pt.z*3.1+pt.x*2.-t*2.9+3.*m),6.)*.54;
 float rim=pow(1.-clamp(abs(dot(normalize(cameraPosition-pt),normalize(n))),0.,1.),4.);
 vec3 c=mix(vec3(.07,.32,.66),vec3(.26,.92,1.),.56+.22*sin(pt.x*3.+pt.z)+glint);
 c+=vec3(.23,.29,.24)*(vein+.42*m+glint)+rim*vec3(.32,.37,.38);c*=1.-N*.21;gl_FragColor=vec4(c,1.);
 }`});
 const railMat=new T.MeshBasicMaterial({color:0xaafaff}),pieces=16;
 for(let k=0;k<pieces;k++){
  let s=group(iceGroup,0,-.25,-5.73-k*.553),top=mesh(s,new T.BoxGeometry(2.86,.3,.532),material,0,.105,0);
  let crystal=mesh(s,new T.OctahedronGeometry(1),material,0,-.87,0);crystal.scale.set(1.58,rnd(.71,1.02),.45);
  let sides=new T.BoxGeometry(.044,.029,.545);let chips=batch(s,material),rim=batch(s,railMat),ic=new T.OctahedronGeometry(1);
  for(let sign of [-1,1]){rim.add(sides,0xffffff,1.1*sign,.266,0);
   for(let i=0;i<3;i++){chips.add(ic,0xffffff,sign*rnd(1.34,1.52),rnd(-.15,.14),rnd(-.15,.15),rnd(.11,.28),rnd(.36,k%3?.88:1.29),rnd(.13,.27),rnd(-.2,.2),-sign*rnd(.15,.52))}}
  chips.finish();rim.finish();let shine=glow(s,0,.33,0,3,0x67dfff);
  stones.push({s,shine,k});s.visible=false;
 }
 function setPet(id){
  const j=theme.value=Number.isInteger(id)&&id>=0&&id<5?id:0;
  railMat.color.setHex(edges[j]);
  for(const slab of stones)slab.shine.material.color.setHex(j?hues[j]:0x67dfff);
 }
 const runeTexture=canvasTexture(256,(g,w)=>{g.translate(128,128);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-127);for(let i=0;i<4;i++){g.quadraticCurveTo(16,-15,119,0);g.rotate(PI/2);g.lineTo(0,-127)}g.fill()});
 function lightMote(x,z,i){
  let g=group(scene,x,1.1,z),a=group(g),c=colors[i];
  let core=mesh(a,new T.OctahedronGeometry(.145),new T.MeshBasicMaterial({color:0xfff9de}));core.scale.set(.87,1.7,.87);
  let rim=mesh(a,new T.OctahedronGeometry(.2),new T.MeshBasicMaterial({wireframe:true,color:c}));rim.scale.set(.9,1.7,.9);
  let star=glow(g,0,0,.04,.85,0xffecc8,.97,runeTexture),flame=glow(g,0,0,0,1.84,c,.96);
  let hoops=group(g);for(let j=0;j<2;j++){let ring=mesh(hoops,new T.TorusGeometry(.305+j*.06,.009,4,52),new T.MeshBasicMaterial({color:j===0?0xfff9c4:c}));ring.rotation.set(j?-.56:1.27,j?.32:.47,.4)}
  let floor=mesh(scene,new T.RingGeometry(.45,.47,40),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.91,side:T.DoubleSide}),x,.025,z);floor.rotation.x=-PI/2;
  let light=mesh(scene,new T.PlaneGeometry(1.77,1.77),new T.MeshBasicMaterial({map:soft,color:c,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false}),x,.023,z);light.rotation.x=-PI/2;
  const w={x,z,a,g,hoops,floor,light,flame,star,c,got:false};wisps.push(w)
 }
 spots.forEach(([x,z],i)=>lightMote(x,z,i));
 const marker=mesh(scene,new T.RingGeometry(.21,.234,38),new T.MeshBasicMaterial({color:0xffebac,transparent:true,side:T.DoubleSide}));marker.rotation.x=-PI/2;marker.visible=false;
 const sparkTex=canvasTexture(128,(g,s)=>{g.drawImage(halo.image,0,0);g.drawImage(runeTexture.image,0,0,s,s)});
 const cap=270,positions=new Float32Array(cap*3),tints=new Float32Array(cap*3),sizes=new Float32Array(cap),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('size',new T.BufferAttribute(sizes,1));geo.setAttribute('tint',new T.BufferAttribute(tints,3));
 const sparks=new T.Points(geo,new T.ShaderMaterial({uniforms:{tex:{value:sparkTex},viewport:{value:innerHeight}},vertexShader:`attribute vec3 tint;varying vec3 c;attribute float size;uniform float viewport;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(size*viewport/(-p.z),.1,136.);gl_Position=projectionMatrix*p;c=tint;}`,fragmentShader:`uniform sampler2D tex;varying vec3 c;void main(){vec4 v=texture2D(tex,gl_PointCoord);gl_FragColor=vec4(c*v.rgb,v.a);}`,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(sparks);sparks.frustumCulled=false;sparks.renderOrder=6;
 let cursor=0;
 const pop=(p,col,n=26,power=1,sc=1)=>{for(let i=0;i<n;i++){const j=cursor++%cap;let life=rnd(.42,1.32);sparkles[j]={p:p.clone(),v:V(rnd(-1,1),rnd(-.25,1.35),rnd(-1,1)).multiplyScalar(power),c:C(col),life,max:life,s:rnd(.048,.24)*sc}}};
 function update(t,dt,show,bridge,breath,target,from){
  sparks.material.uniforms.viewport.value=document.querySelector('canvas').height;
  if(Math.random()<5*dt)pop(V(rnd(-5,5),rnd(0,2.82),rnd(-5,1)),0xffcb71,1,.17,.55);
  for(let i=0;i<wisps.length;i++){
   let w=wisps[i];w.g.visible=w.floor.visible=w.light.visible=show&&!w.got;
   if(!w.g.visible)continue;
   w.g.position.y=1.02+.16*sin(t*2.12+i*3);
   w.a.rotation.y=t*1.45;w.hoops.rotation.set(.55*t,.86*t,cos(t+i)*.55);
   w.floor.scale.setScalar(.96+.09*sin(2.5*t));w.star.material.rotation=t*.53;w.flame.material.opacity=.82+.13*cos(t*2.77+i);
   if(rnd()<dt*5)pop(w.g.position,w.c,1,.38,.72)
  }
  const skin=theme.value,plume=hues[skin];
  if(breath)for(let i=0;i<8;i++){
    const u=rnd(),pos=from.clone().lerp(target,u);pos.x+=rnd(-.11,.11)*u;pos.y+=sin(PI*u)*.65+rnd(-.085,.085);pop(pos,i%3?plume:edges[skin],1,.34,1.2)
  }
  stones.forEach(({s,k,shine})=>{let q=clamp(bridge*(pieces+1.15)-k);s.visible=q>0;if(!q)return;
   const a=smooth(q);s.position.y=-.25-1.45*(1-a);s.scale.set(.1+.9*a,.51+.49*a,.3+.7*a);
   s.rotation.z=(k%2?.59:-.59)*(1-a);shine.material.opacity=(1-a)+.12;shine.visible=a<1||k%4===0;
   if(a>.15&&a<.92&&rnd()<dt*31)pop(V(rnd(-1.45,1.45),.17,s.position.z),skin?plume:0x97faff,5,1.25,1.5);
   if(skin&&a>.99&&rnd()<dt*.99){const x=(k%2?1:-1)*(1.1+.11*sin(2*t+k));pop(V(x,.14,s.position.z),k%3?plume:edges[skin],1,.43,.91);
    const speck=sparkles[(cursor-1)%cap];speck.v.y=[0,.58,1.22,.68,.84][skin];speck.v.x+=skin===4?.4*sin(t+k):0;}
  });
  sparkles.forEach((s,j)=>{let k=j*3;if(s.life<=0){sizes[j]=0;tints[k]=tints[k+1]=tints[k+2]=0;return}
   s.life-=dt;s.p.addScaledVector(s.v,dt);s.v.y-=dt*.42;s.p.toArray(positions,k);let f=sin(PI*clamp(s.life/s.max));sizes[j]=s.s*f;tints[k]=s.c.r*f;tints[k+1]=s.c.g*f;tints[k+2]=s.c.b*f
  });for(let name in geo.attributes)geo.attributes[name].needsUpdate=true
 }
 return {update,wisps,marker,pop,setPet}
}


