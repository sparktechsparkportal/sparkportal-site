/* The return route. The rider banks with the guardian; the wind and the lanterns track the same path. */
function makeReturnFlight(scene,camera,world,giant,hero,lumi,fx,sound){
 const islands=makeFlight(scene);islands.root.visible=false;
 const route=group(scene),fog=new T.Fog(0xf4bec1,9,77);
 route.visible=false;
 const path=s=>7.7+2.32*sin(PI*s)+1.36*sin(s*PI*3.5+.27);
 const hues=[0xffc560,0x83edff,0xc3aaff,0xffa4c0,0xffdc84];
 const glyph=canvasTexture(128,(g,w)=>{g.fillStyle='#fff';g.beginPath();g.moveTo(64,2);g.bezierCurveTo(58,49,52,56,1,64);g.bezierCurveTo(53,70,57,80,64,126);g.bezierCurveTo(71,77,80,70,127,64);g.bezierCurveTo(76,57,71,48,64,2);g.fill()});
 const rings=[0,-2.4,2.5,-1.97,1.94].map((x,i)=>{
    let u=.174+.17*i,root=group(route,x,path(u)+.63,-18-u*134);
    const neon=new T.MeshBasicMaterial({color:hues[i]}),gold=new T.MeshPhongMaterial({color:0xeaa15a,emissive:0x673413,specular:0xfbdc80,shininess:30});
    let ring=mesh(root,new T.TorusGeometry(2.3,.051,8,72),neon),r2=mesh(root,new T.TorusGeometry(2.47,.049,8,72),gold);
    let gems=batch(root,new T.MeshBasicMaterial({vertexColors:true}));
    for(let j=0;j<16;j++){let a=tau*j/16;gems.add(new T.OctahedronGeometry(1),j%4?0xffe3ad:hues[i],sin(a)*2.4,cos(a)*2.4,0,j%4?.052:.14,j%4?.11:.43,.12,0,-a)}gems.finish();
    const l=glow(root,0,0,.02,3.38,hues[i],.92),m=glow(root,0,0,.01,1.65,0xffffe0,1,glyph);
    return {root,u,x,l,m,ring}
 });
 let orb=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:halo,size:.44,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffddae}));
 let points=[];for(let j=0;j<1600;j++)points.push(rnd(-14,14),rnd(2,17),rnd(-167,-17));orb.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));route.add(orb);
 const speed=15,home=V(),goal=V(),look=V(),lamp=new T.PointLight(0xf9dabb,1.9,4,1.7);
 let tgt=0,dir=0,lean=0,x=0,hits=0,ticks=0,shown=0,ready=false,best=0,done=false;
 let cam0=V(),position=V(),pet0=V();
 const key='sparkade.skytrail.best';
 try{best=Number(localStorage.getItem(key))||0}catch{}
 const fade=document.createElement('div');fade.id='mist';document.body.append(fade);
 route.add(lamp);
 const flash=(k)=>{fade.style.opacity=clamp(k)};
 function dots(){
  document.getElementById('count').textContent=hits+' / 5';
  document.getElementById('lights').innerHTML=rings.map(o=>'<i class="'+(o.hit?'lit':'')+'"></i>').join('');
 }
 function begin(){
   dir=tgt=x=lean=hits=ticks=shown=0;ready=done=false;cam0.copy(camera.position);position.copy(hero.root.position);pet0.copy(lumi.root.position);
   rings.forEach(o=>{o.hit=o.checked=false;o.root.visible=true;o.root.scale.setScalar(1)});dots();
   flash(0);sound.cue('wing')
 }
 function clear(){
   scene.fog=null;islands.root.visible=route.visible=false;world.gate.visible=true;flash(0);giant.root.visible=false;
   hero.root.rotation.set(0,PI,0);lumi.root.rotation.set(0,PI,0);camera.rotation.z=0
 }
 function point(v){tgt=clamp(v*3.8,-3.25,3.25)}
 function update(t,dt,age,key,night){
   if(age<.95){
    let l=smooth(age,0,.95);flash(smooth(age,.22,.92));camera.position.copy(cam0);camera.position.y+=l*.5;camera.position.z-=l*.77;
    hero.update(t,dt,{launch:l});lumi.update(t,dt,{flying:l,launch:l,player:position});giant.update(t,dt);
    pet0.y+=dt*.7;lumi.root.position.copy(pet0);hero.root.position.y=position.y+pow(l,3)*1.32;return false
   }
   if(!ready){ready=true;route.visible=islands.root.visible=giant.root.visible=true;world.gate.visible=false;scene.fog=fog;fx.marker.visible=false}
   let u=clamp((age-.95)/speed);if(age<2.42)flash(1-smooth(age,1,2.42));else if(u>.965)flash(smooth(u,.965,1));else flash(0);
   scene.fog.color.set(0xf4b6b6).lerp(C(0x484575),night);islands.update(t,dt);
   if(key)tgt=clamp(tgt+dt*key*5.63,-3.26,3.26);
   let before=x;x=follow(x,tgt,4.7,dt);let vx=(x-before)/max(.002,dt);lean=follow(lean,clamp(-vx*.087,-.43,.43),5.05,dt);
   let z=-18-134*u,y=path(u)+.064*sin(t*2),slope=(path(u+.025)-path(u-.025))/6.7;
   let small=clamp((1-camera.aspect)*1.66);
   const scale=mix(.715,.56,small);giant.root.scale.setScalar(scale);giant.root.position.set(x,y,z);
   giant.root.rotation.set(-slope,PI+lean*.29,lean+.023*sin(t*1.67),'ZXY');giant.update(t,dt);
   hero.root.position.set(x-.26*lean,y+scale*(.384+.113*sin(t*1.99-1.038)),z);
   hero.root.rotation.set(-slope-.12,PI+lean*.3,lean+.023*sin(t*1.67),'ZXY');hero.update(t,dt,{riding:true,bank:lean});
   const side=x>1.54?-1:1;
   dir=follow(dir,side*(1.89-.64*small),1.94,dt);
   lumi.root.position.set(x+dir,y+1.01+.29*sin(t*2.86),z-.65+.52*sin(t*1.71));lumi.root.rotation.set(-slope+.074,PI+lean*.43+.17*sin(t*1.47),lean+.17*sin(t*2.8),'ZXY');lumi.update(t,dt,{flying:1,riding:true,player:hero.root.position,bank:lean});
   goal.set(x*.82+lean*1.07,y+3.08+.40*small,z+5.47+small*1.24);
   camera.position.copy(goal);look.set(x*.61,y+1.21+slope*1.56,z-4.28);camera.lookAt(look);camera.rotateZ(lean*.28);
   lamp.position.set(x,y+2,z+.65);if(rnd()<dt*12)fx.pop(lumi.root.position,0xffebb0,1,.35,.55);
   if(rnd()<dt*1.28)sound.cue('wing',.15*dir);
   for(let [i,o] of rings.entries()){
     let d=(o.u-u)*134;
     o.root.rotation.z=.22*t+i*.28;o.m.material.rotation=sin(t)*.37;o.m.scale.setScalar(1.23+.35*sin(t*4));o.l.material.opacity=.69+.18*cos(t*2);
     if(!o.checked&&d<.8){
        o.checked=true;ticks++;
        if(abs(x-o.x)<1.66){
         o.hit=true;hits++;sound.cue('spark',o.x*.2);
         fx.pop(o.root.position,hues[i],50,2.75,1.27);
         o.root.visible=false;dots();
        }
     }
     if(d<-.65)o.root.visible=false;
   }
   if(u>.938&&!done){
      done=true;best=max(best,hits);try{localStorage.setItem(keyName(),String(best))}catch{}
      sound.cue(hits===5?'discover':'pet')
   }
   return u>=1
 }
 function keyName(){return key}
 return {update,point,begin,clear,best:()=>best,hits:()=>hits,fade:flash}
}
