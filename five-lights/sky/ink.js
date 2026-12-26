/* The original Five Lights animation sheets are anchored at the soles. The court 
   supplies the light, camera, depth, contact shadows, atmosphere and magic. */
async function bringCast(scene,world,camera,fx){
 const names=['Explorer','Stargazer','Blazer','Plaid','Varsity','Aviator'];
 const kinds=['Prism Dragon','Stormwolf','Sunbird','Tide Otter','Groveback'];
 const powers=['Frost','Moonlight','Sunfire','Tides','Leaves'];
 const call=['Lumi',...kinds.slice(1)],tints=[0x7bedff,0xb0b6ff,0xff9c40,0x4feeff,0xbbff67];
 const atlases=['hero','hero-alt','academy','scholar','varsity','sky','pets'];
 const sources=atlases.map(()=>new Image());
 let chosen=1;
 try{const entry=JSON.parse(localStorage.getItem('sparkade.painted.cast.1'));if(Number.isInteger(entry?.[0])&&names[entry[0]]&&Number.isInteger(entry[1])&&kinds[entry[1]])chosen=entry[0]}catch{}
 async function sheet(i){
  let im=sources[i];im.fetchPriority=(i===chosen||i===6)?'high':'low';im.src='../assets/'+atlases[i]+'.webp';await im.decode()
 }
 await Promise.all([sheet(chosen),sheet(6)]);
 const sprites=sources.map(im=>{let t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;t.needsUpdate=im.naturalWidth>0;return t});
 const readyArt=Promise.all(sources.map(async(im,i)=>{
  if(i!==chosen&&i!==6){try{await sheet(i);sprites[i].needsUpdate=true}catch{console.warn('Cast artwork unavailable',i)}}
 }));
 const rows=[0,360,701,1086],pins=[196,196,186,169,195,188,204,174,190,182,180,188],soles=[[350,350,350,343,692,692,674,692,1014,1067,1067],[351,351,351,350,693,693,672,693,1014,1068,1068],[351,351,351,345,692,693,666,694,1015,1069,1069],[354,354,354,351,699,699,675,699,1018,1074,1074],[352,352,352,350,693,693,665,694,1016,1070,1070],[352,352,352,349,694,694,659,694,1017,1070,1070]];
 const boxes=[[[34,12,268,276],[368,4,249,285],[688,5,251,283],[981,25,293,265],[1327,20,267,267]],[[5,333,301,250],[327,332,311,233],[640,340,306,247],[952,357,336,202],[1306,342,300,234]],[[28,638,270,287],[337,631,288,295],[643,642,293,284],[976,654,282,271],[1300,651,288,272]]];
 const VERT=`varying vec2 local;uniform vec4 uvRect;varying vec2 atlas;
 void main(){local=uv;atlas=uvRect.xy+uv*uvRect.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const FRAG=`uniform sampler2D paper;uniform float N,shine,flip;uniform vec3 hue;uniform vec2 texel;
 varying vec2 local;varying vec2 atlas;
 void main(){
 vec4 c=texture2D(paper,atlas);float a=clamp((c.a-.096)*1.14,0.,1.);
 if(a<.05)discard;
 float rim=clamp(1.-texture2D(paper,atlas+texel*vec2(-2.2*flip,2.9)).a,0.,1.);
 float edge=clamp(1.-texture2D(paper,atlas+texel*vec2(1.8*flip,1.)).a,0.,1.);
 vec3 key=mix(vec3(1.,.61,.27),vec3(.49,.64,1.),N);
 float L=local.y; vec3 light=mix(vec3(1.04,1.,.97),vec3(.68,.77,1.03),N);
 c.rgb*=light*(.91+.10*L);
 c.rgb+=key*(.017*L*L+rim*.47*(.31+.69*L));
 c.rgb+=hue*(shine*(.022+.34*edge+.065*(1.-L))+.037*edge);
 gl_FragColor=vec4(c.rgb,a);
 #include <colorspace_fragment>
 }`;
 let id=1,species=0,look=false,react=0,hop=0;
 try{let found=JSON.parse(localStorage.getItem('sparkade.painted.cast.1'));if(Number.isInteger(found?.[0])&&names[found[0]]&&Number.isInteger(found[1])&&kinds[found[1]]){id=+found[0];species=+found[1]}}catch{}
 const $=key=>document.getElementById(key);
 function actor(kid){
   const root=group(scene),sign=group(root),joint=group(root);
   let uniforms={paper:{value:sprites[0]},uvRect:{value:new T.Vector4()},texel:{value:new T.Vector2()},flip:{value:1},N:world.night,hue:{value:C(tints[0])},shine:{value:0}};
   const mat=new T.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthTest:true,depthWrite:true,side:T.DoubleSide,forceSinglePass:true});
   const cel=mesh(sign,new T.PlaneGeometry(1,1),mat);
   const touch=shade(scene,0,0,kid?.93:1.09,kid?.25:.37,.86);
   const radiance=glow(root,0,.44,-.08,1.66,0xffdd81,.02);radiance.renderOrder=-1;
   const s= {root,hideShadow(){touch.visible=false},hand:joint,mouth:joint,update,cel,dir:1,pose:0};
   let step=0,travel=1,pace=0,prior=V(),tail=0;
   function update(t,dt,opt){
     const riding=!!opt.riding,flight=opt.flying||0,player=opt.player,dx=root.position.x-prior.x,dz=root.position.z-prior.z;
     const proj=dx*cos(camera.rotation.y)-dz*sin(camera.rotation.y);
     const inMotion=opt.walk>.20,phase=opt.phase;
     const atlas=kid?id:6,source=sources[atlas],img=sprites[atlas];
     let x,y,w,h,pin,feet,height,scale,k=0,lift=0,angle=0,dir=1;
     root.rotation.set(0,0,0,'YXZ');
     if(kid){
       if(riding){k=11;lift=-.05;angle=opt.bank*.8}
       else if(opt.launch){k=opt.launch<.16?9:8}
       else if(phase==='walking'||phase==='approach'&&dz<-.015&&abs(dx)<.015){
        if(phase==='walking'&&opt.bridgeSide>.25&&inMotion){
          step+=dt*11.6;k=4+Math.floor(step)%4;dir=dz>.001?-1:1;
        }else{k=11;lift=inMotion?.043*abs(sin(t*11.7)):0}
       }
       else if(inMotion){
         if(abs(proj)>.003)travel=proj>0?1:-1;
         if(abs(dx)<abs(dz)*.26&&dz<-.002){k=11;lift=.053*abs(sin(t*10.65))}
         else {step+=dt*10.8;k=4+Math.floor(step)%4;dir=travel}
       }
       else if(phase==='arrival'){k=opt.since>4.75&&opt.since<6?10:11}
       else if(phase==='casting'||phase==='cross'){k=11}
       else if(phase==='meeting'||opt.reach>.12){k=3;dir=opt.side||1}
       else if(hop>0){
         const u=(.84-hop)/.84;k=u<.12?9:u<.78?8:u<.91?9:10;
         if(k===8){let r=(u-.12)/.66;lift=.46*4*r*(1-r)}
       }
       else if(react>.51)k=2;
       else if(react>.19)k=10;
       else {k=(t+.73)%4.62<.15?1:0;dir=opt.side||1}
       const r=Math.floor(k/4);x=(k%4)*362;y=rows[r];w=362;h=rows[r+1]-y;
       feet=k===11?1067-y:soles[id][k]-y;pin=pins[k];height=riding?1.66:2.03;scale=height/348;
       if(k===4||k===6)lift+=.055;
       joint.position.set(dir*(k===3?.8:.51),k===3?.47:1.43,.035);
     }else{
       const v=opt.affection||0;
       let active=flight>.42||riding;
       k=(v>.25||react>.4||hop>.2||opt.breath>.12||phase==='arrival'&&opt.since>4.75&&opt.since<6)?2:active?1:0;
       if(k===1){
         if(riding){dir=player.x<root.position.x?1:-1;angle=opt.bank*.5}
         else if(phase==='walking'){dir=-1}
         else if(phase==='casting'){dir=1}
         else if(abs(proj)>.012)dir=proj<0?1:-1;
         else dir=player&&root.position.x<player.x?-1:1;
         if(phase==='fetch'&&abs(proj)<.011)dir=travel;
         travel=dir;
       }else if(player)dir=root.position.x>=player.x?1:-1;
       [x,y,w,h]=boxes[k][species];x-=1;y-=1;w+=2;h+=2;
       pin=w*.5;feet=h-3;
       scale=min((riding?1.04:1.23)/h,(riding?1.37:k===1?1.72:1.53)/w);
       if(phase==='walking')scale*=.93-.10*clamp((1.14-camera.aspect)*1.6);
       if(k===2)lift=.13*abs(sin(t*5.2));else if(k===1)lift=.04*sin(t*4.85);
       joint.position.set(-dir*.39,.72+lift,.02);
     }
     let d=camera.position.clone().sub(root.position);
     sign.rotation.set(0,riding?0:atan2(d.x,d.z),angle,'YXZ');
     sign.position.y=lift;cel.scale.set(w*scale*dir,h*scale,1);cel.position.set(dir*(w*.5-pin)*scale,(feet-h*.5)*scale,0);
     uniforms.paper.value=img;uniforms.texel.value.set(1/source.width,1/source.height);
     uniforms.hue.value.set(tints[species]);uniforms.flip.value=dir;
     uniforms.uvRect.value.set((x+.6)/source.width,1-(y+h-.6)/source.height,(w-1.2)/source.width,(h-1.2)/source.height);
     uniforms.shine.value=max(opt.breath||0,react*.54,riding?.21:0,opt.reach||0,flight*.4);
     touch.visible=!riding&&!opt.launch&&root.position.y<.82;touch.position.set(root.position.x,.027,root.position.z);
     touch.material.opacity=.86*clamp(1-(lift+root.position.y)*1.6);
     radiance.material.color.set(tints[species]);radiance.material.opacity=(kid?.055:.16)+uniforms.shine.value*.3;
     s.pose=k;s.dir=dir;prior.copy(root.position);
   }
   return s
 }
 let hero=actor(true),lumi=actor(false);// Copy studio cels onto the same calibrated sheet used for motion.
 const clean=sprites.slice();let change=0;
 const wet=new Map();
 function rack(i,canvas){
  if(sprites[i]!==clean[i])sprites[i].dispose();
  if(!canvas){sprites[i]=clean[i];return}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;sprites[i]=tex
 }
 async function restyle({previewLook,petGear}){
  let ver=++change;
  for(let k=0;k<7;k++)if(sprites[k]!==clean[k])rack(k);
  if(!previewLook&&!petGear)return;
  const size=i=>{let c=document.createElement('canvas');c.width=sources[i].width;c.height=sources[i].height;return c};
  if(previewLook){
   const {normalizeLook,kidCell,warmWardrobe}=await import('./costume.js');
   const look=normalizeLook(previewLook);warmWardrobe();
   const c=size(id),g=c.getContext('2d');
   let cells=[];
   for(let attempt=0;attempt<90;attempt++){
     if(change!==ver)return;
     cells=Array.from({length:11},(_,i)=>kidCell(look,i));
     if(cells.every(x=>x.tile))break;
     await new Promise(res=>setTimeout(res,80))
   }
   if(change!==ver)return;
   await readyArt;if(change!==ver)return;const target=look.hair*2+(look.base==='girl'?1:0),rear=sources[target].naturalWidth?target:id;g.drawImage(sources[rear],1086,701,362,385,1086,701,362,385);
   for(let k=0;k<11;k++){
    const r=Math.floor(k/4),x=k%4*362,y=rows[r],h=rows[r+1]-y;
    g.save();g.beginPath();g.rect(x,y,362,h);g.clip();
    const cell=cells[k];if(cell.tile)g.drawImage(cell.tile,x,soles[id][k]-cell.feet);
    else g.drawImage(sources[id],x,y,362,h,x,y,362,h);
    g.restore()
   }
   rack(id,c);
  }
  if(petGear){
   const {dressCompanion}=await import('../companion-art.js?v=13');
   if(change!==ver)return;
   const c=size(6),g=c.getContext('2d');g.drawImage(sources[6],0,0);
   for(let i=0;i<3;i++)dressCompanion(g,species,1,i,petGear);
   rack(6,c)
  }
 }


 const castButtons=[],petButtons=[];
 function portrait(node,person,i){
    if(person&&!sources[i].naturalWidth){node.disabled=true;readyArt.then(()=>{if(sources[i].naturalWidth){node.disabled=false;portrait(node,true,i)}});return}let c=document.createElement('canvas');c.width=c.height=148;let g=c.getContext('2d');g.imageSmoothingQuality='high';
    if(person)g.drawImage(sources[i],91,0,210,210,0,0,148,148);
    else {let [x,y,w,h]=boxes[0][i],d=max(w,h)*1.07;g.drawImage(sources[6],x,y,w,h,74-74*w/d,74-74*h/d,148*w/d,148*h/d)}
    node.replaceChildren(c);
 }
 function update(){
    $('kidTag').textContent=names[id];$('petTag').textContent=kinds[species]+'  ·  '+powers[species];
    castButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===id));
    petButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===species));
    portrait($('medal'),true,id);portrait($('partner'),false,species);
    fx.setPet?.(species);
    try{localStorage.setItem('sparkade.painted.cast.1',JSON.stringify([id,species]))}catch{}
 }
 const api={hero,lumi,pair:()=>[id,species],restyle,get name(){return call[species]},get tint(){return tints[species]},get id(){return species},get choosing(){return look},
  get power(){return powers[species]},refresh:update,
  tick(dt){react=max(0,react-dt);hop=max(0,hop-dt)},
  cheer(){hop=.84;react=.97},
  toggle(v){look=v;$('selector').hidden=!v;$('choosePair').hidden=v;document.body.classList.toggle('choosing',v);if(v)castButtons[id].focus({preventScroll:true})}
 };
 for(let person of [true,false]){
   (person?names:kinds).forEach((title,i)=>{
      let b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);
      portrait(b,person,i);$(person?'students':'companions').appendChild(b);(person?castButtons:petButtons).push(b);
      b.onclick=()=>{if(person)id=i;else species=i;update();react=.98;api.onChange?.(person)}
   })
 }
 update();return api
}

