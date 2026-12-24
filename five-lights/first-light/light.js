// The gate and stonework are a painted backdrop. All light locations refer to
// the original illustration, so a change in aspect ratio moves them with it.
import {clip,smooth,mix} from './story.js';
const {cos,sin,PI,max,min,pow,exp,abs}=Math;
const wrap=x=>x-Math.floor(x);
const seed=n=>wrap(sin(n*242.714+14.24)*618.257);
const tau=2*PI;
function glow(g,x,y,r,color,alpha=1){
  if(alpha<.004||r<.05)return;
  const d=g.createRadialGradient(x,y,0,x,y,r);
  d.addColorStop(0,color+'ff');d.addColorStop(.32,color+'70');d.addColorStop(1,color+'00');
  g.globalAlpha=clip(alpha);g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r);
}
function ellipse(g,x,y,rx,ry,strength,color='#3b180e'){
  g.save();g.translate(x,y);g.scale(rx,ry);glow(g,0,0,1,color,strength);g.restore();
}
function gleam(g,x,y,r,color,power,angle=0){
  if(power<=.01||r<=.15)return;
  g.save();g.translate(x,y);g.rotate(angle);
  glow(g,0,0,r*2,color,power*.66);
  g.globalAlpha=clip(power);g.fillStyle='#fffbe1';
  g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(.11*r,-r*.1,.76*r,0);
  g.quadraticCurveTo(.11*r,.1*r,0,r);g.quadraticCurveTo(-.11*r,.1*r,-.76*r,0);
  g.quadraticCurveTo(-.11*r,-.1*r,0,-r);g.fill();g.restore();
}
const sources=[[.041,.519,1],[.223,.275,1],[.792,.328,1],[.917,.539,1],[.66,.165,0],[.436,.109,0],[.883,.263,0],[.052,.682,0]];
export function back(g,w,h,t,pairs){
  g.save();
  const sw=max(w,h*1672/941),sh=sw*941/1672,base=min(w,h);
  g.globalCompositeOperation='lighter';
  for(const [u,v,flame] of sources){
    const x=(w-sw)/2+u*sw,y=(h-sh)/2+v*sh,k=t*8+u*19;
    const flicker=.68+.19*sin(k)+.09*sin(k*1.93)+.04*cos(3.7*k);
    if(x<-.1*sw||x>w+.1*sw)continue;
    glow(g,x,y,.045*sw,'#ff9d32',.36*flicker);
    glow(g,x,y,.016*sw,'#ffdb7d',.46*flicker);
    if(!flame)continue;
    for(let a=1;a<6;a++){
      const f=wrap(t*(.56+seed(a)*.49)+a*.221+u);
      glow(g,x+sw*(.007*sin(a*8+f*5)+.003*f),y-f*sw*.038,sw*.0026,'#ffbb41',.81*(1-f));
    }
  }
  glow(g,w*.11,0,h*.54,'#ffb655',.094+.031*sin(.56*t));
  for(let i=1;i<80;i++){
    const fx=seed(i)*1.13-.085+.046*sin(t*.36+i);
    const fy=wrap(seed(-i)-t*(.016+.022*seed(i+190)));
    const s=(1+sin(t*(1+seed(i+25)*1.3)+i*2.36))*.5,brightness=pow(s,2)*sin(fy*PI);
    const x=w*fx,y=fy*h;
    if(i%8)glow(g,x,y,base*(.0017+.0037*seed(i+50)),'#ffde80',brightness);
    else gleam(g,x,y,base*.0067,'#ffcc59',brightness,.05);
  }
  g.restore();
  g.save();
  for(const p of pairs){
    const u=p.unit;
    const [x,y]=p.toe,[a,b]=p.paws;
    ellipse(g,x,y,u*(.51+.035*p.crouch),u*.167,.45);
    ellipse(g,a,b,u*.46,u*.2,.48-.6*p.lift);
    p.feet.forEach(({xy:[px,py],height},i)=>{
      const step=i<2?clip((.21-height)*8):clip((.142-height)*9);
      ellipse(g,px,py+.022*u,u*(i<2?.151:.113),u*(i<2?.076:.055),step*.81,'#280d12');
    });
  }
  g.restore();
}
function pointAt(x,y,endX,endY,f,h){
  const q=1-(1-f)**2;
  return [mix(x,endX,q),mix(y,endY,q)-sin(q*PI)*h*.165];
}
function magic(g,p,t,request,w,h){
  const age=t-request.when;
  if(age<0||age>2.6)return;
  const u=p.unit, col=p.index?'#91eaff':'#ffcf57';
  const [x,y]=p.glow,hx=x-p.polarity*u*.06,hy=y-u*.42;
  const ax=request.x*w,ay=request.y*h;
  for(let i=22;i>=0;i--){
    const f=clip((age-.013*i)/.69);
    const [px,py]=pointAt(ax,ay,hx,hy,f,h);
    const power=(1-i/24)*(1-smooth(.61,.98,age))*smooth(0,.1,age);
    if(i===0)gleam(g,px,py,u*.167,col,power,age*3);
    else glow(g,px,py,u*(.13-i*.0048),col,power*.72);
  }
  let phase=clip((age-.54)/1.72);
  let aura=sin(phase*PI);
  glow(g,hx,hy,u*.6,col,aura*.37);
  for(let i=1;i<=25;i++){
    const f=clip(phase*1.56-.49*seed(i)),a=i*2.396+f*1.02;
    const radius=u*(.19+.54*seed(i+222))*sin(f*1.9);
    const px=hx+cos(a)*radius,py=hy+sin(a)*radius*.84-u*f*.25;
    gleam(g,px,py,u*(i%4?.031:.076),col,sin(PI*f),f*.99+i);
  }
  if(p.index){
    g.save();g.globalAlpha=aura*.64;g.strokeStyle='#c3f6ff';g.lineWidth=u*.012;
    g.beginPath();g.ellipse(p.paws[0],p.paws[1],u*(.37+.44*phase),u*(.12+.17*phase),0,0,tau);g.stroke();g.restore();
  }
}
export function front(g,w,h,t,pairs,request){
  const unit=min(w,h);
  g.save();g.globalCompositeOperation='lighter';
  for(const p of pairs){
    if(p.touch>.1){
      const [px,py]=p.palm;
      glow(g,px,py,p.unit*.2,'#ffcf66',p.touch*.45);
      for(let k=0;k<6;k++){
        const v=wrap(.87*t+k*.1667);
        gleam(g,px+sin(k*4.42)*p.unit*(.05+.15*v),py-v*p.unit*.32,p.unit*.044,'#ffde74',sin(v*PI)*p.touch*.94);
      }
    }
    if(p.active&&request)magic(g,p,t,request,w,h);
  }
  for(let k=1;k<19;k++){
    const m=wrap(seed(k*37)+t*(.016+.01*seed(k)));
    const x=(seed(-k)+.06*sin(t*.68+k))*w;
    const y=(1-m)*h;
    glow(g,x,y,unit*(.005+.007*seed(k*51)),'#ffd295',sin(m*PI)*(.18+.13*sin(t*1.02+k)));
  }
  g.restore();
  // A few drifting petals rotate about their own stems as they fall.
  g.save();
  for(let k=1;k<=6;k++){
    const f=wrap(t*(.047+.021*seed(k))+seed(k*37));
    const x=w*(seed(k*2)*1.22-.26+f*.31+.047*sin(f*13+k));
    const y=h*f, r=unit*(.003+.005*seed(k*5));
    g.fillStyle=k%2?'#ffdbb1':'#ffc2ab';g.globalAlpha=.68*sin(f*PI);
    g.beginPath();g.ellipse(x,y,r,r*(.08+.47*abs(sin(t*1.93+k))),sin(t*2+k),0,tau);g.fill();
  }
  g.restore();
}
