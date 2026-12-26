/* SPARKADE · sculpted flowering cherry. Each seed grows independently. */
window.makeBlossom=function(seed=1){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),root=new T.Group(),PI=Math.PI,{cos,sin}=Math;
  let rand=seed|0;const R=()=>{rand=(1664525*rand+1013904223)>>>0;return rand/4294967296},rr=(a,b)=>a+(b-a)*R(),polar=(a,h,r)=>V(cos(a)*r,h,sin(a)*r);
  const batch=()=>({p:[],n:[],c:[],u:[],ix:[]}),wood=batch(),flowers=batch(),clock={value:0};
  // Subtle warm ridges and cool furrows run along each taper.
  function branch(path,r0,r1,steps,n=7){
    const spline=new T.CatmullRomCurve3(path),frames=spline.computeFrenetFrames(steps,false);
    let start=wood.p.length/3,phase=R()*6;
    for(let j=0;j<=steps;j++){
      const q=j/steps,c=spline.getPointAt(q);
      for(let i=0;i<n;i++){
        const ang=i*PI*2/n+q*.57,wave=cos(ang*5+phase+2*q)+.35*sin(ang*3+6*q),r=(r1+(r0-r1)*(1-q)**1.25)*(1+.095*wave);
        const normal=frames.normals[j].clone().multiplyScalar(cos(ang)).addScaledVector(frames.binormals[j],sin(ang)),v=c.clone().addScaledVector(normal,r);
        const tint=new T.Color(0x3c2231).lerp(new T.Color(0x94503d),Math.max(0,.21+.23*wave+.10*sin(q*14)+.2*normal.y));
        wood.p.push(...v.toArray());wood.n.push(...normal.toArray());wood.c.push(...tint.toArray());
        if(j){const a=start+j*n+i,b=start+j*n+(i+1)%n;wood.ix.push(a-n,b-n,a,a,b-n,b)}
      }
    }
    return spline
  }
  // Several original hand-painted-looking clusters with broken edges and split petals.
  const tex=document.createElement('canvas');tex.width=tex.height=512;const ctx=tex.getContext('2d');
  for(let k=0;k<4;k++){
    ctx.save();ctx.translate((k%2)*256+128,Math.floor(k/2)*256+128);
    const phase=R()*6.28;
    for(let i=0;i<206;i++){
      const a=R()*6.28,r=(89+sin(5*a+phase)*8+cos(3*a-phase)*10)*Math.sqrt(R()),x=r*cos(a),y=r*sin(a);
      ctx.save();ctx.translate(x,y);ctx.rotate(R()*3.14);
      let value=Math.min(100,Math.round(rr(68,91)+8*r/90-7*y/90));
      ctx.fillStyle='hsl(26 65% '+value+'%)';
      const size=rr(6,14);
      for(let j=0;j<5;j++){ctx.rotate(1.2566);ctx.beginPath();ctx.ellipse(0,size*.65,size*.51,size*.69,0,0,6.284);ctx.fill()}
      ctx.fillStyle='#c1776f';ctx.beginPath();ctx.arc(0,0,size*.31,0,6.29);ctx.fill();ctx.restore()
    }
    ctx.restore()
  }
  const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
  const shade=new T.Color(0xa92758),mid=new T.Color(0xfb6290),sun=new T.Color(0xffcaad),wash=v=>v<=.5?shade.clone().lerp(mid,Math.max(0,v*2)):mid.clone().lerp(sun,Math.min(1,v*2-1));
  function bloom(p,size,amount=1){
    const color=rr(.26,.66)+.18*(p.y-3.6);
    for(let i=0;i<Math.round(14*amount);i++){
      const a=R()*6.28,q=Math.sqrt(R()),b=rr(-1,1),l=size*q*Math.sqrt(1-b*b);
      const pos=p.clone().add(polar(a,size*.67*q*b,l)),d=size*rr(.42,.79),c=wash(color+.28*q*b+rr(-.10,.12)+.08*cos(a));
      // Cross each rosette with others at staggered angles, with tilted normals.
      for(let m=0;m<3;m++){
        let ang=a+m*2.094+rr(-.36,.36),up=rr(-.25,.91),u=polar(ang,0,d),v=polar(ang+PI*.5,Math.sqrt(1-up*up)*d*.86,d*up);
        const base=flowers.p.length/3,norm=polar(a,.86+b*.7,1).normalize(),slot=(R()*4)|0;
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const end=pos.clone().addScaledVector(u,x).addScaledVector(v,y);
          const normal=norm.clone().addScaledVector(u,x*1.2).addScaledVector(v,y*.8).normalize();
          flowers.p.push(...end.toArray());flowers.n.push(...normal.toArray());flowers.c.push(...c.clone().multiplyScalar(1+y*.23).toArray());flowers.u.push(.5*(slot%2)+(x+1)*.25,.5*Math.floor(slot/2)+(y+1)*.25)
        }
        flowers.ix.push(base,base+1,base+2,base,base+2,base+3)
      }
    }
  }
  const lean=R()*6.28,trunk=branch([V(0,-.08,0),polar(lean,.22,.05),polar(lean,.62,.14),polar(lean+.4,1.05,.10),polar(lean+2,1.52,.14),polar(lean+2.65,1.87,.20),polar(lean+3.39,2.31,.34),polar(lean+2.5,2.92,.35),V(0,3.66,0)],.39,.081,22,16);
  for(let i=0;i<9;i++){
    let a=lean+i*6.283/9;
    branch([trunk.getPointAt(rr(.13,.25)),polar(a,.15,.32),polar(a+.16,.04,.49),polar(a+.4,-.04,rr(.68,.94))],rr(.105,.168),.01,7)
  }
  for(let i=0;i<9;i++){
    const a=lean+i*2.3999,f=i/8,b=trunk.getPointAt(.424+f*.475),r=rr(2.41,2.68)*Math.sqrt(1-f*.98),h=3.45+f*1.17+rr(-.16,.16),dest=polar(a,h,r),
      limb=branch([b,b.clone().lerp(dest,.26).add(V(.06,.11,0)),b.clone().lerp(dest,.54).add(polar(a+1.57,-.14,.188)),polar(a+.08,h-.35,r*.83),dest],.145-.06*f,.019,9,9);
    for(let j=0;j<5;j++){
      const off=j===4?.96:.38+j*.146,top=limb.getPointAt(off),ang=a+(j===4?0:(j%2?1:-1)*rr(.81,1.62)),
        end=top.clone().add(polar(ang,j===4?.16:rr(.32,.85),j===4?.18:rr(.38,.94)));
      const sub=branch([top,top.clone().lerp(end,.36).add(polar(ang+.6,.16,.02)),top.clone().lerp(end,.7).add(polar(ang-.13,-.01,.138)),end],.057*(1.18-off*.41),.008,6,6);
      bloom(end,rr(.30,.46));
      for(let k=0;k<3;k++){
        const knot=sub.getPointAt(.26+k*.23),tip=knot.clone().add(polar(ang+(k%2?-1:1)*rr(.73,2.0),rr(-.043,.37),rr(.18,.56)));
        const elbow=knot.clone().lerp(tip,.6).add(polar(ang,.004,.09));
        branch([knot,elbow,tip],.026,.004,4,5);bloom(tip,rr(.18,.34),.71);
        if(R()<.54){let shoot=elbow.clone().add(polar(ang+.34,rr(.12,.32),.18));branch([elbow,shoot],.012,.001,2,4);bloom(shoot,.105,.34)}
      }
    }
  }
  function mesh(b,mat){
    const geo=new T.BufferGeometry();
    for(const [key,a,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.u,2]])if(a.length)geo.setAttribute(key,new T.Float32BufferAttribute(a,size));
    geo.setIndex(b.ix);geo.scale(1.115,.98,1.115);
    mat.onBeforeCompile=s=>{
      s.uniforms.treeTime=clock;
      if(mat.map)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;');
      s.vertexShader='uniform float treeTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float waveWeight = smoothstep(1.25,4.5,position.y);
        transformed.x += waveWeight*(.052*sin(treeTime*1.2+position.z*1.22+position.y*.81)+.015*cos(2.7*treeTime+position.x*2.4));
        transformed.y += waveWeight*.014*cos(treeTime*1.62+position.x*1.09+position.z);
      `)
    };
    const m=new T.Mesh(geo,mat);root.add(m)
  }
  mesh(wood,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh(flowers,new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.45,side:T.DoubleSide,emissive:0x3a0719}));
  return {root,update(t){clock.value=t+lean}}
};


