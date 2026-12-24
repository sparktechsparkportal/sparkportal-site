// The children are built in metres, looking towards +Z. Each moving joint gets
// one vertex-coloured mesh, including its trim. No per-frame geometry changes.
import * as T from './three.module.js';

const V=(...args)=>new T.Vector3(...args), {sin,cos,sqrt,PI,exp,max,min,abs}=Math;
const satin=new T.MeshStandardMaterial({vertexColors:true, roughness:.68});
const TAU=PI*2, down=V(0,-1,0);
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();
  if(parent) parent.add(g);
  g.position.set(x,y,z);
  return g;
};
function rigBuilder(){
  const bundles=new Map();
  function piece(g,geo,color,paint){
    if(!bundles.has(g))bundles.set(g,{p:[],c:[],i:[],n:[]});
    const {p,c,i,n}=bundles.get(g), base=p.length/3;
    const pt=geo.attributes.position, nm=geo.attributes.normal, col=new T.Color(color);
    for(let k=0;k<pt.count;k++){
      const a=V().fromBufferAttribute(pt,k), b=V().fromBufferAttribute(nm,k), tint=col.clone();
      tint.multiplyScalar(.87+.13*b.y);
      if(paint)paint(tint,a,b);
      p.push(a.x,a.y,a.z);n.push(b.x,b.y,b.z);c.push(tint.r,tint.g,tint.b);
    }
    if(geo.index) for(const idx of geo.index.array)i.push(idx+base);
    else for(let j=0;j<pt.count;j++)i.push(j+base);
    geo.dispose();
  }
  function orb(g,color,x,y,z,w,h,d,angle=0,steps=10,paint){
    const m=new T.SphereGeometry(1,steps,Math.ceil(steps*.69)).scale(w,h,d);
    if(Array.isArray(angle))m.rotateX(angle[0]).rotateY(angle[1]).rotateZ(angle[2]);
    else if(angle)m.rotateZ(angle);
    piece(g,m.translate(x,y,z),color,paint);
  }
  // Triangulate a sequence of closed cross sections, winding in +Z from +X
  // at the base of a vertical strand. Keep normals smooth across the seam.
  function sweep(g,color,L,N,point,paint){
    const p=[],i=[];
    for(let k=0;k<=L;k++) for(let j=0;j<N;j++){
      p.push(...point(k,TAU*j/N));
      if(k<L){const a=k*N+j, b=k*N+(j+1)%N; i.push(a,a+N,b,b,a+N,b+N)}
    }
    const m=new T.BufferGeometry();
    m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setIndex(i);
    m.computeVertexNormals();
    piece(g,m,color,paint);
  }
  function lathe(g,color,rows,N=16,pleat=0,paint){
    sweep(g,color,rows.length-1,N,(k,a)=>{
      const [y,w,d,z=0]=rows[k], r=1+pleat*(1-k/rows.length)*cos(12*a);
      return [w*cos(a)*r,y,d*sin(a)*r+z];
    },paint);
  }
  function lock(g,color,points,radii,flat=1,guide=[0,0,1],N=7){
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a))), parts=N>9?3:2, K=(points.length-1)*parts;
    let p,u,w,d;
    sweep(g,color,K,N,(k,a)=>{
      if(!a){
        const f=k/K, tangent=curve.getTangent(f);
        p=curve.getPoint(f);
        u=V().crossVectors(tangent,V(...guide));
        if(u.lengthSq()<.000001)u.crossVectors(tangent,V(0,1,0));
        u.normalize();w=V().crossVectors(u,tangent);
        const i=Math.floor(k/parts), h=(k%parts)/parts;
        d=Array.isArray(radii)?(radii[i]*(1-h)+radii[Math.ceil(k/parts)]*h):radii;
      }
      return p.clone().addScaledVector(u,cos(a)*d).addScaledVector(w,sin(a)*d*flat).toArray();
    });
  }
  function star(g,x,y,z,r){
    const s=new T.Shape();
    for(let j=0;j<8;j++){
      const a=j*PI/4,b=j%2?.32:1;
      s[j?'lineTo':'moveTo'](cos(a)*r*b,sin(a)*r*b*1.23);
    }
    s.closePath();
    piece(g,new T.ExtrudeGeometry(s,{depth:.004, bevelSegments:1, bevelSize:.002,bevelThickness:.002}).translate(x,y,z),0xffcc58);
  }
  function finish(){
    for(const [g,{p,c,n,i}] of bundles){
      const m=new T.BufferGeometry();
      m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      m.setAttribute('color',new T.Float32BufferAttribute(c,3));m.setIndex(i);
      const mesh=new T.Mesh(m,satin);
      mesh.castShadow=true;
      g.add(mesh);
    }
    bundles.clear();
  }
  return {piece,orb,sweep,lathe,lock,star,finish};
}
export function makeChild(kind){
  const girl=kind==='girl', reachSide=girl?-1:1;
  const {piece,orb,sweep,lathe,lock,star,finish}=rigBuilder();
  const skin=girl?0xffce9e:0xf6b780, blush=new T.Color(girl?0xff836f:0xe57758);
  const hair=girl?0x261a23:0x251719, brown=girl?0x3a2427:0x38211b, glint=girl?0x5b3532:0x573023;
  const navy=0x193157,ink=0x21131b,blue=0x2a4f83,cream=0xfff2ce,gold=0xe9a33b;
  const shirt=girl?cream:navy, cuff=girl?0xe4c797:blue;
  const root=group(),body=group(root),head=group(body,0,.786,.018),pony=group(head,0,.264,-.139);
  const eyes=[],limbs=[];
  root.name=girl?'Yun':'Jun';
  const W=girl?.304:.313;
  const cheek=(x,y)=>exp(-(((abs(x)-.18)/.081)**2+((y+.111)/.049)**2));
  const profile=[
    [-.306,.025,.028,.039],[-.29,.112,.122,.047],[-.26,.17,.18,.046],
    [-.216,.237,.216,.036],[-.164,W*.9,.24,.026],[-.118,W*.957,.25,.021],
    [-.074,W*.984,.253,.018],[-.025,W,.257,.012],[.035,W,.266,.008],
    [.09,W,.273,0],[.16,.289,.255,0],[.214,.25,.23,0],[.27,.195,.169,0],
    [.294,.126,.122,0],[.315,0,0,0]
  ];
  lathe(head,skin,profile,36,0,(color,p)=>{
    if(p.z>.1)color.lerp(blush,.67*cheek(p.x,p.y));
    if(p.y>.085)color.multiplyScalar(max(.76,1-2.9*(p.y-.085)));
  });
  // Rounded ears and nose. Freckles only on the boy.
  orb(head,skin,0,-.116,.27,.036,.025,.031);
  for(const s of [-1,1]){
    orb(head,skin,W*s,-.071,0,.063,.084,.043,-s*.26);
    orb(head,0xd97758,(W+.014)*s,-.071,.029,.033,.049,.018,-s*.26);
    orb(head,0xab523a,s*.016,-.128,.292,.005,.003,.004,0,7);
    if(!girl)for(let i=0;i<3;i++){
      const x=.167+.018*i;
      orb(head,0xb45e3f,s*x,-.126+.012*(i%2),.021+.25*sqrt(1-(x/.299)**2),.0041,.004,.0041,0,7);
    }
    const seat=group(head,s*(girl?.127:.121),girl?-.046:-.038,.246);
    seat.rotation.y=s*.37;
    const eye=group(seat),iris=group(eye),brow=group(seat),happy=group(seat);
    eyes.push({eye,iris,brow,happy,s});
    // Upper socket rim and lashes wrap around an ivory eyeball.
    const h=girl?.063:.058;
    orb(eye,0x462227,0,.007,-.004,.079,h+.005,.032,0,18);
    orb(eye,0xfff8ee,0,0,.001,.077,h,.032,0,18);
    orb(iris,ink,0,.002,.025,.052,h-.002,.018,0,18);
    orb(iris,girl?0xa45625:0x8f461d,0,-.006,.029,.047,h-.012,.017,0,16,(c,p)=>c.multiplyScalar(1-.7*(p.y+.028)*18));
    orb(iris,0x1b0e18,0,.003,.035,.035,.041,.015,0,16);
    orb(iris,0xffffff,-.017,.023,.049,.0145,.015,.005,0,9,(c)=>c.multiplyScalar(2.4));
    orb(iris,0xffd88c,.022,-.024,.046,.007,.007,.003,0,7,(c)=>c.multiplyScalar(1.9));
    lock(eye,ink,[[-s*.073,0,.01],[-s*.048,h*.83,.024],[0,h+.003,.024],[s*.054,h*.82,.022],[s*(girl?.098:.075),girl?.041:.012,.005]],[.001,.007,.009,.009,.0004]);
    lock(brow,brown,[[-s*.067,.111,.014],[-s*.022,girl?.129:.124,.015],[s*.028,.12,.008],[s*.074,.088,-.003]],[.005,.014,.012,.001],.48);
    lock(happy,ink,[[-s*.055,-.013,.008],[0,.012,.021],[s*.068,-.008,.003]],[.003,.009,.003],.55);
  }
  if(!girl){
    // Narrow tortoiseshell frames with a tiny gold hinge.
    for(const s of [-1,1]){
      const rim=new T.TorusGeometry(.097,.009,6,28);
      rim.scale(1,.91,1).rotateY(s*.34).translate(s*.139,-.041,.303);
      piece(head,rim,0x402021);
      orb(head,gold,.235*s,-.033,.27,.013,.012,.012,0,7);
      lock(head,0x3e2520,[[s*.23,-.034,.27],[s*.289,-.04,.147],[s*.321,-.044,.065],[s*.329,-.042,.017]],[.009,.01,.01,.008]);
    }
    lock(head,0x643821,[[-.05,-.023,.334],[0,-.009,.344],[.05,-.023,.334]],[.009,.010,.009]);
  }
  const grin=group(head,0,-.181,.264);
  lock(grin,0x883730,[[-.093,.026,-.009],[-.059,.006,-.003],[0,0,0],[.053,.004,-.002],[.092,girl?.025:.031,-.009]],[.004,.007,.007,.007,.003]);
  const smile=group(grin,0,-.004,.009);
  orb(smile,0x75302d,0,0,0,.061,.032,.007);
  orb(smile,0xf88a76,0,-.018,.005,.036,.011,.004);
  orb(smile,cream,0,.015,.005,.05,.011,.004);

  // Variable hairline follows the temples and neck, with sculpted bangs.
  sweep(head,hair,12,36,(k,a)=>{
    const q=sin(a), phi=(1-k/12)*(2.53-1.43*(.5+.5*Math.tanh(3*(q-.43))));
    return [.334*sin(phi)*cos(a),.02+.342*cos(phi),-.029+.326*sin(phi)*sin(a)];
  });
  for(const s of [-1,1]){
    orb(head,hair,.301*s,.052,-.022,.037,.136,.141,s*.16);
    const part=girl?-.014:-.101;
    for(let i=0;i<5;i++){
      const f=i/4;
      const a=part+s*.025;
      const points=[[part,.266,.139],[a+.069*s,.294-f*.039,.181+f*.025],
        [s*(.193+f*.016),.196-f*.042,.195+f*.04],
        [s*(.292-.032*f),.081-f*.015,.089+f*.074],
        [s*(.301-.017*f),-.041+f*.013,.072+f*.035]];
      if(!girl&&s===1){
        points[1]=[.01+.076*(1-f),.324-f*.077,.134+f*.129];
        points[2]=[.236-.128*f,.236-.03*f,.169+f*.133];
        points[3]=[.327-.15*f,.14-.009*f,.079+f*.175];
        points[4]=[.333-.125*f,.02+.079*f,.051+f*.17];
      }
      lock(head,i===1||i===4?brown:hair,points,[.003,.081-.029*f,.078-.027*f,.04,.001],girl?.55:.72,[0,.19,1],10);
      if(i===4){
        const line=points.map(([x,y,z],j)=>[x,y+.006,z+[0,.027,.032,.025,0][j]]);
        lock(head,glint,line,[0,.002,.002,.001,0],.6,[0,0,1],10);
      }
    }
  }
  if(girl){
    // Ponytail tied high, with an ink-blue ribbon and little gold North Star.
    orb(head,gold,0,.283,-.171,.097,.091,.092);
    for(const s of [-1,1]){
      orb(head,blue,s*.086,.301,-.163,.089,.061,.042,s*.39);
      lock(pony,navy,[[.052*s,.01,-.051],[.133*s,-.082,-.136],[.132*s,-.204,-.169]],[.015,.035,.024],.22);
      lock(head,brown,[[.261*s,.115,.124],[.294*s,-.003,.112],[.286*s,-.141,.121],[.251*s,-.211,.159]],[.019,.018,.012,0]);
    }
    for(let i=-1;i<=1;i++)lock(pony,i?hair:brown,
      [[0,.02,-.008],[.046*i,.067,-.119],[.062*i,-.035,-.229],[.086*i,-.263,-.238],[.041*i+.047,-.479,-.208],[.038*i+.14,-.579+.028*i,-.248]],
      [.04,.084,.093,.098,.081,.002],.93,[1,0,0],11);
    star(head,.216,.157,.265,.049);
    star(head,.258,.091,.219,.024);
  }else{
    for(let j=0;j<7;j++){
      const a=-1.45+.5*j;
      lock(head,j%3?hair:brown,[[.04,.298,.028],
        [.198*sin(a),.303,-.167*cos(a)],
        [.311*sin(a),.17,-.309*cos(a)],
        [.329*sin(a),.021,-.357*cos(a)],
        [.28*sin(a+.12),-.124,-.305*cos(a+.12)]],
        [.005,.046,.072,.043,.001],.5,[sin(a),.15,-cos(a)],10);
    }
    lock(head,brown,[[-.101,.269,.117],[.006,.347,.073],[.149,.343,.038],[.237,.317,-.006]],[.015,.029,.023,0]);
    lock(head,hair,[[-.139,.266,.184],[-.174,.325,.1],[-.219,.33,.113],[-.255,.306,.113]],[.012,.022,.014,.0001]);
    lock(head,brown,[[-.091,.282,.158],[-.043,.251,.273],[.003,.176,.309],[.126,.084,.27]],[.016,.044,.039,0],.54);
  }
  // School clothes. The lower garment has its own pivot for sitting.
  const lap=group(root);
  orb(body,skin,0,.47,0,.082,.115,.081);
  lathe(body,shirt,[[.005,.178,.123],[.035,.215,.148],[.111,.219,.144],[.252,.188,.124],[.334,.211,.132],[.39,.209,.132],[.44,.155,.113],[.46,.083,.086],[.46,0,0]],20);
  lathe(body,cuff,[[.008,.193,.128],[.012,.219,.148],[.052,.22,.149],[.065,.215,.146]],20);
  if(girl){
    lathe(lap,navy,[[-.206,0,0],[-.204,.289,.214],[-.186,.293,.214],[-.094,.247,.179],[.02,.202,.136],[.063,.18,.12]],48,.061);
    lathe(lap,gold,[[-.186,.295,.217],[-.177,.292,.215]],48,.058);
    for(const s of [-1,1]){
      orb(body,navy,.075*s,.421,.086,.031,.104,.045,-s*.95);
      orb(body,0xa4323a,.042*s,.346,.139,.054,.033,.021,s*.35);
    }
    star(body,0,.342,.161,.024);
    for(let i=0;i<3;i++)orb(body,gold,0,.099+i*.077,.142,.012,.012,.007,0,7);
  }else{
    orb(body,blue,0,.395,-.098,.234,.124,.163);
    orb(lap,0xc58a53,0,-.007,0,.205,.117,.137);
    for(const s of [-1,1]){
      orb(body,blue,.113*s,.424,.067,.061,.129,.05,-s*1.08);
      lock(body,cream,[[.078*s,.412,.118],[.072*s,.348,.145],[.081*s,.234,.139]],.006);
      orb(body,gold,.081*s,.231,.139,.009,.016,.009,0,7);
    }
    lock(body,blue,[[0,.021,.146],[0,.151,.144],[0,.266,.126],[0,.415,.133]],.007);
    star(body,.133,.313,.109,.042);
  }
  for(const s of [-1,1]){
    const thigh=group(root),shin=group(root),shoe=group(root),arm=group(root),sleeve=group(root),palm=group(root);
    limbs.push({s,thigh,shin,shoe,arm,sleeve,palm});
    orb(thigh,girl?0x243860:skin,0,-.166,0,.081,.184,.081);
    orb(shin,girl?0x243860:skin,0,-.118,0,.069,.194,.068);
    if(!girl)lathe(thigh,0xc8915d,[[-.226,.003,.003],[-.224,.106,.107],[-.196,.111,.113],[-.177,.103,.104],[-.07,.111,.122],[.022,.106,.115],[.065,0,0]]);
    lathe(shin,cream,[[-.294,.058,.061],[-.236,.061,.063],[-.14,.072,.07],[-.123,.073,.073],[-.119,.069,.069]]);
    lathe(shin,gold,[[-.16,.073,.072],[-.147,.074,.073]]);
    lathe(shoe,cream,[[-.089,.065,.115,.047],[-.08,.091,.143,.049],[-.044,.096,.147,.05],[-.026,.094,.141,.049]]);
    lathe(shoe,girl?0x773d31:navy,[[-.044,.096,.152,.049],[-.009,.093,.146,.05],[.011,.09,.14,.046],[.035,.081,.106,.019],[.057,.071,.082,0],[.058,.003,.003]]);
    for(let i=0;i<2;i++)orb(shoe,girl?gold:cream,0,.036-i*.014,.096+i*.025,.057,.008,.009,0,8);
    orb(arm,shirt,0,-.092,0,.087,.193,.089);
    orb(sleeve,shirt,0,-.082,0,.082,.16,.082);
    lathe(sleeve,cuff,[[-.228,.054,.053],[-.218,.067,.066],[-.168,.069,.07]]);
    orb(palm,skin,0,-.015,0,.055,.073,.057);
    orb(palm,skin,-s*.039,-.013,.034,.025,.046,.026,s*.33,9);
    for(let i=-1;i<=1;i++)orb(palm,skin,0,-.058+.009*abs(i),i*.027,.04,.044,.022,0,8);
  }
  finish();
  const hand=limbs.find(l=>l.s===reachSide).palm;
  function solve(a,b,start,end,bend,half){
    const axis=V().subVectors(end,start), length=axis.length();
    axis.normalize();bend.addScaledVector(axis,-axis.dot(bend)).normalize();
    const elbow=start.clone().lerp(end,.5).addScaledVector(bend,sqrt(max(0,half*half-.25*length*length)));
    a.position.copy(start);b.position.copy(elbow);
    a.quaternion.setFromUnitVectors(down,V().subVectors(elbow,start).normalize());
    b.quaternion.setFromUnitVectors(down,V().subVectors(end,elbow).normalize());
    a.scale.y=b.scale.y=max(1,length/(2*half));
  }
  function update(time,state={}){
    const {walk:w=0,stride:p=0,crouch:c=0,pet:r=0,delight:d=0,lookX:x=0,lookY:y=0,timeOffset=0}=state;
    const t=time+timeOffset+(girl?1.71:0),b=sin(t*(girl?2.21:2.66));
    // Transfer weight away from the lifted foot. Knees compress as the heel lands.
    const hop=.029*w*(.5+.5*cos(p*2))-.014*w+.027*d;
    body.position.set(-.029*w*cos(p)+.014*sin(t*.92)*(1-w)+c*.045*reachSide,.65-.347*c+hop,-.162*c);
    body.rotation.set(.032+.315*c+.06*w-.056*d+.011*b, .119*w*sin(p)+.12*reachSide*r, -.042*sin(p)*w+.024*sin(t*.74)*(1-w),'YXZ');
    body.scale.y=1+.009*b;
    lap.position.copy(body.position);lap.rotation.x=-c*(girl?.63:.15);lap.rotation.y=-w*.12*sin(p);
    if(girl){lap.scale.z=1+.29*c;lap.scale.x=1+.14*c;lap.scale.y=1-.34*c;lap.position.z+=.029*c; lap.position.y-=.012*c}
    head.rotation.set(-.121-.39*y-.087*c-.083*d+.029*sin(t*1.49)-.045*w*cos(2*p),
      .49*x+.047*sin(t*.89)-body.rotation.y*.73,.048*sin(t*1.43)+reachSide*(.068*r+.116*d),'YXZ');
    pony.rotation.set(-.062*b+.19*w*cos(p*2-.7)+c*.24, .163*sin(t*1.83)+w*.23*sin(p),-.186*x+.165*sin(t*1.48));
    const phase=t%(girl?4.47:3.71), blink=exp(-(((phase-1)/.071)**2))+.82*exp(-(((phase-1.31)/.057)**2))*(girl?.1:1);
    const close=max(blink,min(1,max(0,(d-.62)*3.2)));
    for(const {eye,iris,brow,happy,s} of eyes){
      iris.position.set(.012*x-.006*s+.0025*sin(t*2.1),.009*y,0);
      eye.scale.y=max(.008,1-close*.998-.13*r);
      eye.visible=close<.88;happy.visible=!eye.visible;
      brow.position.y=.019*d+.003*b+.008*x*s;
    }
    smile.visible=d>.1;smile.scale.y=.05+.94*d;grin.scale.x=.89+.18*d+.06*r;
    body.updateMatrix();
    for(const {s,thigh,shin,shoe,arm,sleeve,palm} of limbs){
      const wave=s*sin(p),air=max(0,s*cos(p));
      const plant=.16*wave+.84*Math.asin(wave)*(2/PI);
      const pace=air>0?wave:plant;
      const hip=body.position.clone().add(V(s*.104,0,sin(p)*.024*w*s));
      const ankle=V(s*(.126+c*.053),.089+w*.105*air*air,.205*pace*w+.032*c*s);
      solve(thigh,shin,hip,ankle,V(s*(.071+.39*c),0,1),.291);
      shoe.position.copy(ankle);shoe.rotation.set(w*air*(.061-.29*wave),s*(.115+.29*c),0);
      const shoulder=V(s*.199,.365,0).applyMatrix4(body.matrix);
      const rest=V(s*(.284+.017*b+.027*d)+body.position.x,.58-.231*c+.041*w*wave*wave+hop,.076+.197*c-.188*wave*w);
      if(s===reachSide){
        const stretch=V(s*(.39+.02*c+.028*sin(t*3.6)),.81-(girl?.08:.04)*c+.016*cos(t*7.2),.43+.04*c+.045*sin(t*3.6));
        rest.lerp(stretch,r);
      }else{
        rest.y+=.118*d;
        rest.z+=.108*d;
      }
      // Jun opens his arms. Yun cradles the arriving light near her heart.
      const cheer=d*(1-c)*(1-w);
      const embrace=girl?V(s*(.068+.055*(1-d)),.955+.037*sin(t*7),.336):
        V(s*(.489+.016*b),.99+.095*s+.042*sin(t*5),.294);
      rest.lerp(embrace,cheer);
      solve(arm,sleeve,shoulder,rest,V(.38*s,-.82,-.7),.227);
      palm.position.copy(rest);
      palm.rotation.set(-.16-c*.31-(s===reachSide?.97*r:0)-cheer*1.43,s*.14,s*.09);
    }
  }
  update(0);
  return {root,hand,update,shoes:limbs.map(l=>l.shoe)};
}
