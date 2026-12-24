// Small software path for the courtyard's vertex-painted, rigid-joint meshes.
// Uses the same poses, view frustum and floor as the hardware renderer.
import { Matrix3, Matrix4, Vector3 } from './three.module.js';

const { floor, ceil, min, max, sqrt } = Math;
const transfer = new Uint8ClampedArray(4097);
for(let i=0;i<transfer.length;i++){
  const c=i/4096;
  transfer[i]=255*(c<.0031308?12.92*c:1.055*c**(1/2.4)-.055);
}
const srgb = c => transfer[min(4096,max(0,c*4096+.5|0))];

export function makeSoftware(canvas){
  const ctx=canvas.getContext('2d',{alpha:true});
  const view=new Matrix4(), normal=new Matrix3(), sun=new Vector3(), target=new Vector3();
  let W,H,w,h,sx,sy,image,rgba,zbuf,mask,temp,vertices=new Float32Array(0);

  function setSize(width,height){
    W=max(1,Math.round(width)); H=max(1,Math.round(height));
    if(canvas.width!==W)canvas.width=W;
    if(canvas.height!==H)canvas.height=H;
    image=ctx.createImageData(W,H);
    rgba=image.data;
    zbuf=new Float32Array(W*H);
    const factor=min(.5,385/max(W,H));
    w=max(2,ceil(W*factor));h=max(2,ceil(H*factor));sx=w/W;sy=h/H;
    mask=new Float32Array(w*h);temp=new Float32Array(w*h);
  }

  // The vertex record is screen xyz, shaded RGB, projected floor xy, and
  // shadow opacity. Reuse a single record pool across all batches and frames.
  function project(mesh){
    const {position,normal:norm,color}=mesh.geometry.attributes;
    const p=position.array,n=norm.array,c=color?.array;
    if(vertices.length<position.count*9)vertices=new Float32Array(position.count*9);
    const v=vertices, m=mesh.matrixWorld.elements;
    const r=normal.getNormalMatrix(mesh.matrixWorld).elements, b=view.elements;
    const mat=mesh.material, lit=!mat.isMeshBasicMaterial;
    const tr=mat.color.r,tg=mat.color.g,tb=mat.color.b;
    const scx=-sun.x/max(.25,sun.y), scz=-sun.z/max(.25,sun.y);
    for(let i=0,j=0;i<p.length;i+=3,j+=9){
      const x=p[i], y=p[i+1], z=p[i+2];
      const X=m[0]*x+m[4]*y+m[8]*z+m[12], Y=m[1]*x+m[5]*y+m[9]*z+m[13], Z=m[2]*x+m[6]*y+m[10]*z+m[14];
      const inv=1/(b[3]*X+b[7]*Y+b[11]*Z+b[15]);
      v[j]=(1+(b[0]*X+b[4]*Y+b[8]*Z+b[12])*inv)*W*.5-.5;
      v[j+1]=(1-(b[1]*X+b[5]*Y+b[9]*Z+b[13])*inv)*H*.5-.5;
      v[j+2]=(b[2]*X+b[6]*Y+b[10]*Z+b[14])*inv;
      let red=c?c[i]*tr:tr, green=c?c[i+1]*tg:tg, blue=c?c[i+2]*tb:tb;
      if(lit){
        const a=n[i], d=n[i+1], f=n[i+2];
        let nx=r[0]*a+r[3]*d+r[6]*f,ny=r[1]*a+r[4]*d+r[7]*f,nz=r[2]*a+r[5]*d+r[8]*f;
        const mag=1/sqrt(nx*nx+ny*ny+nz*nz+1e-12);
        nx*=mag; ny*=mag; nz*=mag;
        // Diffuse sky and reflected sandstone, plus a gold edge on the sun side.
        const key=max(0,nx*sun.x+ny*sun.y+nz*sun.z);
        const fill=max(0,.21*nx+.44*ny+.87*nz);
        const broad=.4+.16*ny+.56*fill;
        const edge=key*key*key*key, glow=.048*key+.26*edge;
        const hl=max(0,-.46*nx+.867*ny+.18*nz), k=hl*hl*hl*hl;
        const sheen=(mat.roughness<.5?.39:.065)*k*k*k;
        red=red*(broad+1.45*key)+glow+sheen;
        green=green*(broad*.965+1.02*key)+glow*.59+sheen*.84;
        blue=blue*(broad*.961+.45*key)+glow*.22+sheen*.61;
      }
      v[j+3]=srgb(red);v[j+4]=srgb(green);v[j+5]=srgb(blue);
      const fx=X+Y*scx,fz=Z+Y*scz,fw=1/(b[3]*fx+b[11]*fz+b[15]);
      v[j+6]=(1+(b[0]*fx+b[8]*fz+b[12])*fw)*w*.5-.5;
      v[j+7]=(1-(b[1]*fx+b[9]*fz+b[13])*fw)*h*.5-.5;
      const lift=1/(1+max(0,Y)*9);
      v[j+8]=88+122*lift*lift;
    }
  }

  // Interpolate screen-space barycentrics at the centre of each sample.
  // Window depth is affine over a projected triangle. The tiny face triangles
  // use affine interpolation of their already lit vertex colours, too.
  function draw(v,a,b,c,twoSided){
    const x=v[a],y=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
    const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,area=dx*ey-dy*ex;
    if(area>=0&&!twoSided||area===0)return;
    const l=max(0,ceil(min(x,bx,cx))), r=min(W-1,floor(max(x,bx,cx)));
    if(r<l)return;
    const t=max(0,ceil(min(y,by,cy))), bottom=min(H-1,floor(max(y,by,cy)));
    if(bottom<t)return;
    const s=1/area,du=ey*s,dv=-dy*s,uu=-ex*s,vv=dx*s;
    let u0=(l-x)*du+(t-y)*uu,v0=(l-x)*dv+(t-y)*vv;
    const za=v[a+2],zb=v[b+2]-za,zc=v[c+2]-za;
    for(let py=t;py<=bottom;py++,u0+=uu,v0+=vv){
      let u=u0,q=v0,i=py*W+l;
      for(let px=l;px<=r;px++,i++,u+=du,q+=dv){
        const o=1-u-q;
        if(u<-.000002||q<-.000002||o<-.000002)continue;
        const z=za+zb*u+zc*q;
        if(z>=zbuf[i]||z< -1||z>1)continue;
        zbuf[i]=z;
        const p=i*4;
        rgba[p]=o*v[a+3]+u*v[b+3]+q*v[c+3];
        rgba[p+1]=o*v[a+4]+u*v[b+4]+q*v[c+4];
        rgba[p+2]=o*v[a+5]+u*v[b+5]+q*v[c+5];
        rgba[p+3]=255;
      }
    }
  }

  function cast(v,a,b,c,twoSided){
    const x=v[a],y=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
    const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,area=dx*ey-dy*ex;
    // Ground contact comes from the underside of the closed meshes.
    if(area<=0&&!twoSided||area===0)return;
    const l=max(0,ceil(min(x,bx,cx))),r=min(w-1,floor(max(x,bx,cx)));
    if(r<l)return;
    const t=max(0,ceil(min(y,by,cy))),bottom=min(h-1,floor(max(y,by,cy)));
    if(bottom<t)return;
    const opacity=(v[a+2]+v[b+2]+v[c+2])/3, s=1/area;
    for(let py=t;py<=bottom;py++){
      let i=py*w+l;
      for(let px=l;px<=r;px++,i++){
        if(mask[i]>=opacity)continue;
        const u=((px-x)*ey-(py-y)*ex)*s,vv=((py-y)*dx-(px-x)*dy)*s;
        if(u>=0&&vv>=0&&u+vv<=1.00001)mask[i]=opacity;
      }
    }
  }

  function shadows(){
    // Separable tent filter at reduced resolution then bilinear expansion.
    for(let i=0;i<mask.length;i++){
      const x=i%w;
      temp[i]=(6*mask[i]+4*(mask[x?i-1:i]+mask[x<w-1?i+1:i])+mask[x>1?i-2:i]+mask[x<w-2?i+2:i])/16;
    }
    for(let i=w*2;i<mask.length-w*2;i++){
      mask[i]=(6*temp[i]+4*(temp[i-w]+temp[i+w])+temp[i-2*w]+temp[i+2*w])/16;
    }
    for(let y=0;y<h-1;y++){
      const top=max(0,ceil((y+.5)/sy-.5)),bottom=min(H,ceil((y+1.5)/sy-.5));
      for(let x=0;x<w-1;x++){
        const i=y*w+x,a=mask[i],b=mask[i+1],c=mask[i+w],d=mask[i+w+1];
        if(a+b+c+d<1)continue;
        const left=max(0,ceil((x+.5)/sx-.5)),right=min(W,ceil((x+1.5)/sx-.5));
        for(let py=top;py<bottom;py++){
          const dy=(py+.5)*sy-.5-y, m=a+(c-a)*dy,n=b+(d-b)*dy;
          let p=(W*py+left)*4;
          for(let px=left;px<right;px++,p+=4){
            if(rgba[p+3])continue;
            const dx=(px+.5)*sx-.5-x;
            rgba[p]=49;rgba[p+1]=20;rgba[p+2]=28;rgba[p+3]=m+(n-m)*dx;
          }
        }
      }
    }
  }

  function render(scene,camera){
    if(!image||canvas.width!==W||canvas.height!==H)setSize(canvas.width,canvas.height);
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    zbuf.fill(Infinity);rgba.fill(0);mask.fill(0);
    sun.set(-4.8,6,-4).normalize();
    scene.traverseVisible(obj=>{
      if(obj.isDirectionalLight&&obj.castShadow){
        sun.setFromMatrixPosition(obj.matrixWorld).sub(obj.target.getWorldPosition(target)).normalize();
      }
    });
    scene.traverseVisible(obj=>{
      if(!obj.isMesh||!obj.material.visible||obj.material.isShadowMaterial||obj.geometry.type==='PlaneGeometry')return;
      const g=obj.geometry;
      if(!g.attributes.normal||!g.attributes.position)return;
      project(obj);
      const idx=g.index?.array,N=idx?idx.length:g.attributes.position.count, both=obj.material.side===2;
      for(let i=0;i<N;i+=3){
        const a=(idx?idx[i]:i)*9,b=(idx?idx[i+1]:i+1)*9,c=(idx?idx[i+2]:i+2)*9;
        draw(vertices,a,b,c,both);
        if(obj.castShadow)cast(vertices,a+6,b+6,c+6,both);
      }
    });
    shadows();
    ctx.putImageData(image,0,0);
  }
  return {render,setSize};
}
