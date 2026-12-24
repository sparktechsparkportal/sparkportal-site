import * as T from './three.module.js';
import {makeChild} from './children.js';
import {makeCompanion} from './companions.js';
const {sin,cos,abs,PI,min,max,hypot,atan2}=Math, turn=PI*2;
export const clip=x=>min(1,max(0,x)),mix=(a,b,w)=>a+(b-a)*w;
export const smooth=(a,b,t)=>{const x=clip((t-a)/(b-a));return x*x*(3-2*x)};
const span=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
const V=(...v)=>new T.Vector3(...v);

// Every step has a planted phase. Ease into and out of a walk, then turn
// while stopped. The tiny animals have much shorter strides than their keepers.
function journey(s,start,end,metres,stride){
  const u=clip((s-start)/(end-start)),r=.19;
  const d=(u<r?u*u/(2*r):u>1-r?1-r-(1-u)*(1-u)/(2*r):u-r/2)/(1-r);
  return {d,step:(d*metres/stride)*turn,w:smooth(0,r,u)*(1-smooth(1-r,1,u))};
}
export function createStory(){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(22,16/9,.1,60);
  const pairs=[0,1].map(i=>{
    const kid=makeChild(i?'girl':'boy'),pet=makeCompanion(i?'wolf':'dragon');
    pet.root.scale.setScalar(i?.88:.85);
    kid.root.traverse(m=>{if(m.isMesh)m.receiveShadow=true});
    scene.add(kid.root,pet.root);
    return {kid,pet,index:i,polarity:i?-1:1};
  });
  const sun=new T.DirectionalLight(0xffdc9d,3.45);
  sun.position.set(-4.8,6,-4);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.4,far:18});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.00028;sun.shadow.normalBias=.012;sun.shadow.radius=3.1;sun.shadow.blurSamples=8;
  const fill=new T.HemisphereLight(0xfff2da,0xffc698,1.63);
  const key=new T.DirectionalLight(0xfff7ed,2.02);key.position.set(1,2,4);
  const edge=new T.DirectionalLight(0xffce87,1.03);edge.position.set(-3,2,-1);
  const floor=new T.Mesh(new T.PlaneGeometry(25,25),new T.ShadowMaterial({opacity:.36,color:0x421916,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.receiveShadow=true;
  scene.add(floor,fill,sun,key,edge);
  let width,height,narrow,stretch,near,dist,aspect;
  const project=(v)=>{let p=v.clone().project(cam);return [(p.x+1)*width/2,(1-p.y)*height/2]};
  function size(w,h){
    width=w;height=h;aspect=w/h;
    narrow=aspect<1.09?1:0;
    stretch=mix(clip((aspect-.95)/.82),0,narrow);
    near=mix(1.58+stretch*.07,.817+.38*smooth(.51,.95,aspect),narrow);
    dist=max(narrow?6.08:4.68,5.65/aspect*(1-.435*narrow),aspect>2.07?4.8:0);
    cam.aspect=aspect;
    cam.fov=2*180/PI*Math.atan(dist/26);
    cam.updateProjectionMatrix();
    const angle=mix(.454,.536,narrow);
    cam.position.set(0,13*sin(angle)+.53,13*cos(angle));
    cam.lookAt(0,.53,0);cam.updateMatrixWorld(true);
  }
  size(1600,900);
  function pose(t,request=null){
    for(const pair of pairs){
      const {index:i,kid,pet,polarity:q}=pair;
      const cycle=i?19.8:18.4;
      const s=((t+(i?8.08:4.16))%cycle);
      const atHome=(i?-.02:.70)+narrow*(i?1.78:-1.85);
      const depth=mix(1.27,.73,narrow);
      const left=mix(.20+stretch*.41,.03,narrow);
      const len=hypot(depth,left),toward=atan2(left,depth);
      const arrival=journey(s,0,1.98,len,.82);
      const retreat=journey(s,12.44,14.52,len,.82);
      const back=1-arrival.d+retreat.d;
      const move=arrival.w+retreat.w;
      const turnIn=smooth(1.65,2.40,s)-smooth(11.23,11.80,s);
      const turnAway=span(11.64,12.57,14.42,15.49,s);
      const angle=q*(mix(toward,.55,turnIn)+.041*sin(t*1.67+i)+turnAway*(PI+.02));
      const crouch=span(3.05,3.92,5.53,6.52,s);
      const touch=span(3.48,4.12,5.42,5.99,s);
      const excitement=span(6.14,6.64,7.02,7.57,s)+span(15.68,16.29,16.69,17.30,s);
      const lookToViewer=span(6.13,7.58,8.46,9.34,s)+span(14.92,15.7,17.38,18.38,s);
      const timeSince=request?t-request.when:99;
      const active=timeSince<2.65&&request&&(request.pair===i||request.pair===-1);
      const calling=active?span(0,.36,1.5,2.25,timeSince):0;
      const astonished=active?span(.43,.85,1.4,2.12,timeSince):0;
      const respond=active?calling:span(.30,.68,1.18,1.6,timeSince)*.55;
      const joy=max(excitement,astonished);
      const x=-q*(near+back*left),z=atHome-back*depth;
      kid.root.position.set(x,0,z);kid.root.rotation.y=angle;
      const greeting=lookToViewer*(1-move);
      kid.update(t,{walk:move,stride:arrival.step+retreat.step,crouch,pet:touch,
        lookX:mix(q*mix(.49-.35*move-.24*crouch,-.84,greeting),q*-.68,respond),
        lookY:mix(mix(-.27+.48*crouch+.44*move,.8,greeting),.95,respond),delight:joy});
      // A planted palm and the pet's crown share an exact point in world space.
      const pk=pet.root.scale.x, crown=i?.226:.154;
      const reach=V(q*.41,i?.73:.77,.47).applyAxisAngle(V(0,1,0),.55*q);
      const nuzzleYaw=q*-1.22;
      const snuggleX=abs(reach.x)-sin(-1.22)*crown*pk;
      const snuggleZ=reach.z-cos(-1.22)*crown*pk;
      const follow=journey(s,.52,2.27,len,.54),out=journey(s,12.91,14.81,len,.54);
      const petBack=1-follow.d+out.d;
      const close=span(2.37,3.86,5.76,6.79,s);
      const play=span(7.65,9.28,10.12,11.73,s);
      const wag=span(8.75,9.26,10.28,11.2,s);
      
      const bounce=active?span(.25,.55,1.30,1.97,timeSince):0;
      const fly=(!i?max(bounce,excitement*.69):0)*(1-close);
      const bound=phase=>{const p=clip(phase);return 4*p*(1-p)};
      const leap=i?(1-close)*max(.19*bound((s-15.84)/.53),
        active?.24*bound((timeSince-.44)/.55)+.12*bound((timeSince-1.08)/.38):0):0;
      const pupTravel=sin(play*PI);
      const petX=-q*(near+petBack*left-mix(mix(.99,.88,narrow),snuggleX,close)-(narrow?-.053:.095)*play+.13*pupTravel);
      const petZ=atHome-depth*petBack+mix(.55,snuggleZ,close)+play*mix(.54,.23,narrow);
      let petAngle=-q*mix(.53,1.22,close)+q*.11*sin(t*1.68);
      petAngle=mix(petAngle,q*toward,1-smooth(2.08,2.54,s));
      petAngle=mix(petAngle,q*(toward-PI),span(12.15,12.99,14.76,15.76,s));
      petAngle=mix(petAngle,q*toward,smooth(cycle-.5,cycle,s));
      petAngle+=q*(1.08*play-.89*wag-2.50*span(9.93,10.45,11.43,12.04,s));
      petAngle=mix(petAngle,nuzzleYaw,touch);
      const lift=fly*(.36+.058*sin(t*8))+leap;
      pet.root.position.set(petX,lift,petZ);pet.root.rotation.y=petAngle;
      pet.update(t,{walk:min(1,follow.w+out.w+.82*pupTravel+.33*close*(1-close)*4),
        stride:follow.step+out.step+turn*(play*1.56+(s>10.11?2*(1-play)*1.56:0)+close*.7),pet:touch,
        delight:max(joy,fly,wag*.27),lookX:-q*mix(.60,.04,max(lookToViewer,play,respond,touch)),lookY:mix(.72,.18,close)});
      Object.assign(pair,{s,crouch,touch,move,joy,lift,active,calling});
    }
    scene.updateMatrixWorld(true);
    for(const p of pairs){
      p.face=project(p.kid.root.localToWorld(V(0,1.41-p.crouch*.37,0)));
      p.chest=project(p.kid.root.localToWorld(V(0,.95-p.crouch*.33,0)));
      p.paws=project(V(p.pet.root.position.x,0,p.pet.root.position.z));
      p.glow=project(p.pet.head.getWorldPosition(V()));
      p.toe=project(p.kid.root.position);
      p.unit=abs(project(p.kid.root.position.clone().add(V(1,0,0)))[0]-p.toe[0]);
      p.palm=project(p.kid.hand.getWorldPosition(V()));
      p.feet=p.kid.shoes.concat(p.pet.pads).map(b=>{const v=b.getWorldPosition(V());return {xy:project(V(v.x,0,v.z)),height:v.y}});
    }
  }
  return {scene,cam,pairs,size,pose,project,sun};
}
