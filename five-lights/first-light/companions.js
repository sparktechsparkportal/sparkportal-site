import * as T from './three.module.js';

// The small forms on the head, breast and paws are baked into their moving
// part. Each independently posed bone takes one draw call per surface finish.
const { sin, cos, PI, max, min, abs, pow } = Math;
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const C = c => c?.isColor ? c.clone() : new T.Color(c);
const mix = (a,b,k) => C(a).lerp(C(b),T.MathUtils.clamp(k,0,1));
const satin = new T.MeshStandardMaterial({roughness:.73, metalness:0,vertexColors:true});
const brilliant = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const glazed = new T.MeshStandardMaterial({roughness:.30,metalness:.03,vertexColors:true});
const silk = new T.MeshStandardMaterial({roughness:.58,side:T.DoubleSide,vertexColors:true});
function joint(parent,name,x=0,y=0,z=0){
  const part=new T.Group(); part.name=name; part.position.set(x,y,z);parent.add(part);return part;
}
class Surface {
  constructor(parent,finish=satin){this.parent=parent;this.finish=finish;this.xyz=[];this.rgb=[];this.idx=[]}
  vertex(p,color){
    this.xyz.push(p.x,p.y,p.z);
    const c=C(color); this.rgb.push(c.r,c.g,c.b);
  }
  // Seamless closed rings, or an open grid for the membrane of a wing.
  grid(rows,cols,fn,open=false){
    const base=this.xyz.length/3,w=cols+(open?1:0);
    for(let i=0;i<=rows;i++)for(let j=0;j<w;j++){
      fn(i/rows,j/cols);
      if(i<rows&&j<cols){
        const a=base+w*i+j,b=base+w*i+(j+1)%w;
        this.idx.push(a,b,a+w,b,b+w,a+w);
      }
    }
  }
  ball(x,y,z,w,h,d,color,rot=[0,0,0],n=12){
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
    const center=V(x,y,z);
    this.grid(Math.ceil(n*.66),n,(u,v)=>{
      const a=PI*(.001+.998*u), b=PI*2*v;
      const i=sin(a)*cos(b),j=cos(a),k=sin(a)*sin(b);
      this.vertex(V(i*w,j*h,k*d).applyQuaternion(q).add(center),typeof color==='function'?color(i,j,k):color);
    });
    return this;
  }
  // A profile of varying thickness swept over a smooth spine. The frame
  // is parallel transported along the spine to keep thin locks from twisting.
  lock(points,radii,colors,flat=1,up=[1,0,0],steps=7,sides=7){
    const spine=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const row=(list,t,isColor)=>{
      const k=(list.length-1)*t,i=Math.floor(k);
      return i===list.length-1?list[i]:isColor?mix(list[i],list[i+1],k-i):T.MathUtils.lerp(list[i],list[i+1],k-i);
    };
    let side=V(...up).normalize(),across,center,r,col;
    this.grid(steps,sides,(t,u)=>{
      if(!u) {
        const tangent=spine.getTangent(t);
        side.addScaledVector(tangent,-side.dot(tangent));
        if(side.lengthSq()<1e-5)side=V(0,1,0).cross(tangent);
        if(side.lengthSq()<1e-5)side=V(1,0,0).cross(tangent);
        side.normalize();across=V().crossVectors(tangent,side);
        center=spine.getPoint(t); r=max(.0002,row(radii,t)); col=Array.isArray(colors)?row(colors,t,true):colors;
      }
      this.vertex(center.clone().addScaledVector(side,r*cos(2*PI*u)).addScaledVector(across,r*flat*sin(2*PI*u)),col);
    });
    return this;
  }
  star(x,y,z,r,color,points=4,angle=0){
    const k=this.xyz.length/3;
    this.vertex(V(x,y,z+r*.1),color);
    for(let i=0;i<points*2;i++){
      const a=angle+i*PI/points,s=(i%2?.29:1)*r;
      this.vertex(V(x+s*sin(a),y+s*cos(a),z),color);
      this.idx.push(k,k+1+(i+1)%(points*2),k+1+i);
    }
  }
  finishMesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.idx);g.computeVertexNormals();
    const m=new T.Mesh(g,this.finish);
    m.castShadow=m.receiveShadow=this.finish!==brilliant;
    this.parent.add(m);return m;
  }
}

const ivory=0xfff2d9, pearl=0xeaf8ff, gold=0xffb53d, honey=0xffdf87, ink=0x15142a;
const prism={dark:0x04495b,main:0x079f97,lit:0x4ae2c7,bib:0xffedc9,deep:0x033847,iris:0xff8b10,shine:0xffd16b,tip:0xff8d47};
const gale={dark:0x263252,main:0x435f93,lit:0x88b9e7,bib:0xf5fbff,deep:0x161f37,iris:0x00bff1,shine:0x83fffa,tip:0x36fbda};

function wing(spine,s){
  const pivot=joint(spine,'wing fan',s*.112,.427,-.064);
  const arm=new Surface(pivot),cloth=new Surface(pivot,silk);
  const shoulder=[0,0,0], elbow=[s*.117,.112,-.065], knuckle=[s*.182,.236,-.073];
  const ends=[[s*.025,-.053,-.117],[s*.166,-.099,-.140],[s*.323,-.107,-.133],[s*.432,-.045,-.108]];
  const edges=ends.map((e,i)=>new T.QuadraticBezierCurve3(V(...knuckle),
    V(s*(.135+i*.106),.057+i*.039,-.081-i*.019),V(...e)));
  for(let i=0;i<3;i++){
    cloth.grid(9,6,(t,u)=>{
      const p=edges[i].getPoint(t).lerp(edges[i+1].getPoint(t),u);
      p.y+=.068*sin(u*PI)*pow(t,3);
      p.z-=.031*sin(u*PI)*sin(t*PI);
      const a=mix(0x008981,0xff964d,min(1,t*1.32));const b=mix(a,0xffefac,pow(t,3));
      cloth.vertex(p,b);
    },true);
    const edge=[];
    for(let j=0;j<=6;j++){
      const p=V(...ends[i]).lerp(V(...ends[i+1]),j/6);
      p.y+=.068*sin(j/6*PI);edge.push(p.toArray());
    }
    arm.lock(edge,[.005,.004,.005],honey,1,[0,0,1],7,5);
  }
  arm.lock([shoulder,elbow,knuckle],[.035,.028,.021],[prism.dark,prism.main,prism.lit],1,[0,0,1]);
  edges.forEach((curve,i)=>arm.lock(curve.getPoints(4).map(p=>p.toArray()),i===3?[.020,.014,.002]:[.011,.007,.002],
    [prism.main,prism.dark,gold],1,[0,0,1]));
  arm.ball(...knuckle,.026,.028,.026,honey);
  arm.lock([knuckle,[s*.191,.273,-.082],[s*.175,.289,-.1]],[.015,.009,0],[gold,ivory]);
  arm.finishMesh();cloth.finishMesh();
  return pivot;
}

function makeTail(body,dragon,p){
  const tail=joint(body,'tail',0,dragon?.200:.264,dragon?-.179:-.185);
  const brush=new Surface(tail);
  if(dragon){
    brush.lock([[0,.09,.075],[.032,.004,-.055],[.088,-.097,-.202],[.214,-.088,-.36],[.306,.038,-.37],[.294,.138,-.325]],
      [.025,.105,.082,.055,.038,.001],[p.dark,p.main,p.dark,p.lit],1,[1,0,0],21,12);
    for(let i=0;i<4;i++){
      const u=i/4,a=.072+i*.061,b=-.058+.035*sin(3*u),c=-.16-i*.06;
      brush.lock([[a,b,c],[a,b+.055,c-.028],[a+.03,b+.096-i*.008,c-.07]],[.025,.022,0],[p.main,honey,gold],.56,[0,0,1],5,6)
    }
    brush.lock([[.294,.078,-.34],[.309,.148,-.304],[.335,.207,-.333]],[.006,.046,0],[gold,honey,ivory],.74);
  }else{
    brush.lock([[0,0,0],[.015,.060,-.104],[.087,.152,-.254],[.073,.193,-.390],[-.033,.114,-.538],[-.106,.137,-.638]],
      [.028,.10,.143,.15,.123,.078,0],[p.deep,p.main,p.lit,pearl],1,[1,0,0],16,12);
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const y=.030+i*.066, x=s*(.07+.017*sin(i*.93));
      brush.lock([[x*.42,.096,-.123],[x+.045,y,-.245],[x*1.22+.055,y+.018,-.39],[x-.02,y-.012,-.512],[x-.052,y+.032,-.577]],
        [.011,.051,.07,.045,0],[p.deep,i%2?p.main:p.lit,i===2?p.tip:p.lit,pearl],.74,[0,1,0],10,7);
      if(i===2)brush.lock([[.043+s*.072,.213,-.148],[.091+s*.116,.255,-.297],[.032+s*.148,.201,-.432],[-.046+s*.123,.192,-.535],[-.112+s*.089,.218,-.632]],
        [.008,.021,.029,.021,0],[p.main,p.lit,p.tip,pearl],.55,[0,1,0],11,7);
    }
  }
  brush.finishMesh();return tail;
}

function makeEar(head,s,dragon,p){
  const ear=joint(head,dragon?'crest':'ear',s*.140,.107,-.042);
  const mesh=new Surface(ear);
  if(dragon){
    // Gilded, recurved coral horns and smaller translucent-looking scales.
    mesh.lock([[0,-.056,.031],[s*.019,.037,-.004],[s*.070,.106,-.087],[s*.096,.160,-.168],[s*.089,.2,-.192]],
      [.028,.056,.04,.021,0],[0xb95439,0xff9437,honey,ivory],.91,[1,0,0],12,10);
    mesh.lock([[s*.027,-.04,0],[s*.112,.006,-.112],[s*.171,.032,-.234],[s*.191,.081,-.283]],
      [.006,.049,.034,0],[p.dark,p.main,p.lit,ivory],.65,[0,1,0]);
    mesh.lock([[s*.023,-.035,0],[s*.064,.033,-.096],[s*.152,.096,-.234]],
      [.032,.033,0],[p.main,p.lit,honey],.67,[0,1,0]);
  }else{
    const peak=[s*.119,.213,-.047];
    mesh.lock([[0,-.084,-.002],[s*.029,.014,0],[s*.063,.108,-.015],peak],
      [.04,.115,.092,.048,.003],[p.dark,p.main,p.dark,p.deep],.66,[1,0,0],12,10);
    mesh.lock([[s*.015,-.005,.04],[s*.043,.048,.059],[s*.078,.133,.025],[s*.114,.191,-.014]],
      [.015,.072,.044,0],[0xe6ced2,0xbd92a1,0x67547a,p.deep],.34,[1,0,0],10,8);
    mesh.lock([[s*.016,.003,.065],[s*.066,.05,.079],[s*.097,.092,.051]],[.019,.041,0],[p.lit,pearl,ivory],.45);
    mesh.lock([[s*.042,.019,.064],[s*.08,.048,.070],[s*.127,.062,.054]],[.02,.022,0],[p.lit,pearl,ivory],.4);
  }
  mesh.finishMesh();return ear;
}
function eyePair(head,s,p,dragon){
  const socket=joint(head,'eye',s*.120,.006,.168);
  socket.rotation.y=.484*s;
  const eye=joint(socket,'lid');
  const gloss=new Surface(eye,glazed),iris=new Surface(eye,brilliant);
  gloss.ball(0,.006,0,.075,.088,.031,ink,[0,0,-s*.12],18);
  gloss.ball(0,.001,.004,.072,.080,.031,ivory,[0,0,-s*.12],16);
  gloss.lock([[s*.034,.071,.009],[s*.066,.049,.006],[s*.083,.033,-.003]],[.009,.008,0],ink,.75,[0,1,0]);
  gloss.finishMesh();
  iris.ball(-s*.004,.004,.018,.064,.078,.034,(x,y)=>{
    const base=mix(p.iris,dragon?0x762514:0x1c275f,min(1,.71+y*.86));
    return mix(base,ink,.76*pow(abs(x),2.5));
  },[],22);
  iris.ball(-s*.008,.015,.026,.051,.060,.034,(x,y)=>mix(0x0b0a16,0x263555,.61*max(0,y)),[],18);
  iris.ball(-.019,.044,.054,.018,.019,.006,0xffffff);
  iris.ball(.013,-.027,.049,.006,.006,.003,0xfffafa);
  iris.ball(.032,-.039,.039,.009,.008,.004,p.shine);
  iris.lock([[-.039,-.051,.034],[-.01,-.059,.04],[.02,-.056,.038],[.036,-.048,.034]],
    [.001,.003,.003,.001],p.shine,.6,[0,1,0],6,5);
  iris.finishMesh();
  const closed=joint(socket,'closed');
  new Surface(closed).lock([[-.057,.002,.005],[-.022,.021,.022],[.027,.02,.020],[.063,.002,.005]],
    [.003,.009,.009,.003],p.deep,1,[0,1,0]).finishMesh();
  return {eye,closed};
}

function makeFace(head,dragon,p){
  const face=new Surface(head), gleam=new Surface(head,brilliant);
  face.ball(0,0,0,.255,.220,.207,(x,y,z)=>{
    const top=mix(p.main,p.dark,.26-.35*y-.21*z);
    const line=-.245+.17*abs(x)+.124*cos(3*x)*z;
    return mix(top,p.bib,(line-y)*8 + .58);
  },[],30);
  const n=dragon?.23:.256;
  if(dragon){
    face.ball(0,-.055,.173,.133,.062,.078,(x,y)=>mix(p.bib,p.lit,.2+y*.68),[],17);
    face.ball(0,-.093,.162,.12,.052,.071,p.bib);
  }else{
    face.ball(0,-.070,.196,.099,.061,.079,p.bib);
    face.ball(0,-.038,.264,.045,.031,.028,ink,[],15);
    gleam.ball(-.013,-.025,.288,.013,.005,.003,0xb2d9f4);
  }
  for(const s of [-1,1]){
    if(dragon)face.ball(s*.036,-.032,.247,.0085,.005,.005,p.deep,[0,s*.11,s*.18],8);
    else face.ball(s*.036,-.069,.215,.059,.045,.059,p.bib);
    face.lock([[0,dragon?-.079:-.078,n+.016],[s*.035,-.085,n+(dragon?.011:.016)],[s*.073,-.080,n+(dragon?-.002:.005)],[s*.094,-.070,n-.02]],
      [.004,.005,.004,0],ink,1,[0,1,0],12);
    face.lock([[s*.056,.102,.164],[s*.113,.117,.14],[s*.172,.106,.095]],[.005,.012,.001],dragon?p.deep:p.bib,.71,[0,1,0]);
    // Layered swept cheek feathers and constellations.
    for(let i=0;i<3;i++){
      const y=.037-i*.061, x=.315-i*.014;
      face.lock([[s*.118,y+.005,.063],[s*.206,y-.018,.038],[s*(x-.03),y-.030-i*.017,-.026],[s*x,y-.003-i*.037,-.1]],
        [.019,.069,.032,0],dragon?[p.dark,p.main,i===1?honey:p.lit,i===1?p.tip:honey]:
          [p.dark,i?p.bib:p.main,i?p.bib:p.lit,i===1?p.tip:pearl],.84,[0,1,0],8,8);
    }
    for(let j=0;j<3;j++) {
      const x=.172+j*.018,y=-.078+j*.017;
      face.ball(s*x,y,.131-j*.014,.008,.007,.009,dragon?gold:p.tip,[],7);
    }
  }
  // Wind-brushed crown with an asymmetrical forelock.
  for(let i=-1;i<=1;i++){
    const k=dragon?.032:0;
    face.lock([[.06*i,.127,.114],[.061*i,.19,.048],[.066*i+.031,.233+k-.027*abs(i),-.058],[.108*i+.066,.26+k-.03*abs(i),-.15],[.132*i+.066,.303+k-.047*abs(i),-.206]],
      [.021,.055,.04,.02,0],[p.main,i===0?p.lit:p.main,i===1?p.tip:dragon?p.lit:p.tip,pearl],.64,[1,0,0],9,8);
  }
  face.lock([[-.036,.205,.039],[.001,.173,.118],[.026,.139,.157],[.002,.094,.191]],[.003,.042,.029,0],
    [p.main,p.lit,dragon?honey:p.tip,ivory],.41,[1,0,0]);
  gleam.star(0,.09,.196,.022,dragon?honey:p.tip);
  face.finishMesh();gleam.finishMesh();
  return {eyes:[-1,1].map(s=>eyePair(head,s,p,dragon)),ears:[-1,1].map(s=>makeEar(head,s,dragon,p))};
}

function makeTorso(body,dragon,p){
  const fur=new Surface(body);
  if(dragon){
    fur.ball(0,.246,-.028,.196,.207,.213,(x,y,z)=>mix(p.main,p.dark,.4-.44*z-.32*y),[],20);
    fur.lock([[0,.172,-.017],[0,.265,.014],[0,.39,.041],[0,.513,.07],[0,.644,.117]],
      [.093,.186,.155,.119,.128],[p.dark,p.main,p.main,p.dark],.96,[1,0,0],13,20);
    fur.lock([[0,.064,.042],[0,.176,.11],[0,.267,.134],[0,.365,.14],[0,.47,.157],[0,.571,.173]],
      [.025,.108,.13,.101,.089,.087],[0xd58044,0xffde99,ivory,p.bib],.62,[1,0,0],14,18);
    for(let i=0;i<4;i++){
      const y=.172+i*.043,z=.175+i*.009;
      fur.lock([[-.093,y+.004,z-.023],[0,y-.02,z],[.093,y+.004,z-.023]],[.001,.004,.001],0xe7ad65,1,[0,1,0]);
    }
    for(let i=0;i<5;i++){
      const y=.525-i*.061,z=-.058-i*.043;
      fur.lock([[0,y,z+.025],[0,y+.042,z-.029],[0,y+.052,z-.089]],
        [.012,.034,0],[p.dark,p.main,gold],1.18,[1,0,0]);
    }
  }else{
    fur.ball(0,.302,-.016,.176,.174,.31,(x,y,z)=>mix(p.main,p.deep,.23*y+.21-.15*z),[],20);
    fur.ball(0,.346,.125,.199,.214,.167,p.main,[.26,0,0],18);
    fur.ball(0,.337,.209,.159,.172,.115,(x,y,z)=>mix(p.bib,p.lit,.26-.23*z),[.26,0,0],18);
    fur.lock([[0,.403,.245],[0,.295,.316],[0,.22,.314],[0,.139,.264]],
      [.059,.095,.061,0],[p.lit,p.bib,pearl],.56,[1,0,0],8,9);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const y=.441-i*.054,z=.196-i*.032;
        fur.lock([[s*.072,y,z-.017],[s*.151,y-.033,z+.02],[s*.178,y-.096,z+.008],[s*.164,y-.167,z-.045]],
          [.038,.065,.049,0],i===0?[p.lit,p.bib,pearl]:i===1?[p.main,p.lit,p.tip]:[p.dark,p.main,p.lit],.61,[1,0,0]);
      }
      for(let i=0;i<3;i++){
        const y=.377-i*.036,z=.044-i*.079;
        fur.lock([[s*.091,y,z],[s*.176,y-.029,z-.021],[s*.196,y-.021,z-.123]],
          [.015,.039,0],[p.deep,p.main,p.lit],.57,[0,1,0]);
      }
      fur.lock([[s*.14,.473,.115],[s*.192,.406,.085],[s*.188,.368,.043],[s*.172,.399,-.055],[s*.131,.408,-.146]],
        [.004,.024,.023,.014,0],[p.main,p.tip,p.tip,p.lit,pearl],.62,[0,1,0],11);
      fur.lock([[s*.106,.426,.182],[s*.199,.336,.15],[s*.197,.286,.133],[s*.202,.233,.05]],
        [.003,.018,.021,0],[p.lit,p.tip,p.tip,pearl],.6,[0,1,0],9);
    }
  }
  fur.finishMesh();
  const crest=joint(body,'heartlight',0,dragon?.392:.331,dragon?.218:.362);
  const emblem=new Surface(crest,brilliant);
  const r=dragon?.095:.06;
  emblem.star(0,0,0,r,dragon?gold:0x087ca2,6);
  emblem.star(0,0,.004,r*.71,dragon?0xfff4bc:p.shine,6);
  emblem.ball(0,0,.006,.012,.012,.012,0xffffff);
  emblem.finishMesh();return crest;
}

function makeLeg(body,s,front,dragon,p){
  const x=s*(dragon?(front?.131:.158):.119);
  const y=front?(dragon?.315:.322):dragon?.211:.288;
  const z=front?(dragon?.091:.126):dragon?-.102:-.19;
  const hip=joint(body,front?'foreleg':'haunch',x,y,z);
  const leg=new Surface(hip);
  const ankle=front?(dragon?.104:.064):dragon?.101:.026;
  const knee=front?-.033:.066;
  if(!front)leg.ball(0,-.031,dragon?0:.032,dragon?.112:.091,dragon?.14:.127,.128,
    (a,b,c)=>mix(p.dark,p.main,.49+b*.42+c*.16),[.25,0,0],15);
  if(!front&&dragon){
    for(const [a,b,c,r,color] of [[.109,-.02,.009,.012,p.lit],[.103,.004,-.018,.008,gold],
        [.101,-.038,-.042,.006,honey],[.096,.018,.039,.01,p.lit],[.10,-.011,.055,.007,honey]]){
      leg.ball(s*a,b,c,r*.51,r,r,color,[],6);
    }
  }
  leg.lock([[0,.059,0],[0,-.039,0],[s*.007,-y*.46,knee],[0,-y*.77,ankle*.74],[0,-y+.047,ankle]],
    [0,front?.077:.083,front?.063:.067,.055,.037],dragon?[p.dark,p.main,p.dark,p.main]:[p.dark,p.main,p.main,p.lit,pearl],1,[1,0,0],9,10);
  if(dragon&&front){
    for(let i=0;i<4;i++)leg.ball(s*.056,-.092-i*.026,[-.008,-.003,.001,.025][i],.008,.011,.012,i===2?gold:p.lit,[],7);
  }
  leg.finishMesh();
  const foot=joint(hip,'paw',0,-y+.047,ankle);
  const toes=new Surface(foot);
  toes.ball(0,.001,.022,.069,.048,.085,dragon?p.main:pearl,[],11);
  for(let j=-1;j<=1;j++){
    const c=.092-abs(j)*.012;
    toes.ball(j*.039,-.014,c,.029,.034,.039,dragon?p.main:pearl,[],9);
    if(dragon)toes.ball(j*.039,-.019,c+.025,.016,.023,.024,ivory,[.32,0,0],8);
  }
  toes.finishMesh();
  return {s,front,hip,foot,y,z};
}

function makeMotes(body,p){
  const sparkle=new Surface(body,brilliant);
  for(let i=0;i<7;i++){
    const a=i*2*PI/7;
    const y=.019*sin(a*3);
    const x=.348*cos(a),z=.278*sin(a);
    sparkle.star(x,y,z,i%2?.014:.025,i%2?p.shine:ivory);
    sparkle.ball(x,y,z,.006,.008,.006,i%2?p.shine:ivory,[],6);
  }
  return sparkle.finishMesh();
}

export function makeCompanion(kind){
  const dragon=kind==='dragon';
  const p=dragon?prism:gale;
  const root=new T.Group();
  root.name=dragon?'Prism Dragon':'Stormwolf';
  const body=joint(root,'spine');
  const crest=makeTorso(body,dragon,p);
  const tail=makeTail(body,dragon,p);
  const head=joint(body,'head');
  const {eyes,ears}=makeFace(head,dragon,p);
  const wings=dragon?[-1,1].map(s=>wing(body,s)):[];
  const legs=[-1,1].flatMap(s=>[true,false].map(front=>makeLeg(body,s,front,dragon,p)));
  const motes=makeMotes(body,p);
  const offset=dragon?.63:4.27;
  function update(t,state={}){
    const {walk=0,stride=0,pet=0,delight=0,lookX=0,lookY=0}=state;
    const a=t+offset, breath=sin(a*(dragon?2.48:2.84)), swish=sin(a*1.71);
    const cadence=sin(stride),bounce=abs(cadence)*walk;
    const lift=delight*(dragon?.092+.072*sin(t*6):.045+.043*sin(t*9.3));
    const bob=.008*breath+.021*bounce-.013*pet;
    body.position.y=bob+lift;
    body.rotation.z=walk*.038*cadence+.014*sin(a*2.1)*(1-walk);
    body.rotation.x=.032*walk*cos(stride*2)-.056*delight;
    body.scale.y=1+.010*breath;
    crest.scale.setScalar(1+.07*breath+.36*delight);
    head.position.set(.014*swish+.018*pet*sin(4*a),(dragon?.664:.582)+.009*breath+.029*pet,
      (dragon?.137:.220)+.009*walk+.018*pet);
    const yaw=.45*lookX*(1-pet*.72)+.078*sin(a*.96)+.045*swish;
    const pitch=-.15-.36*lookY-.037*sin(2.05*a)-.035*walk*cos(stride*2)+.24*pet-.16*delight;
    const tilt=.051*sin(a*1.46)+.124*pow(max(0,sin(.91*a)),4)*(1-walk)+.09*pet*sin(a*4.6);
    head.rotation.set(pitch,yaw,tilt,'YXZ');

    // Pauses between blinks differ by creature. A stroked pet leans into the palm.
    const tick=a%(dragon?4.36:3.87);
    const blink=max(0,1-abs(tick-.122)/.108,1-abs(tick-3.01)/.079);
    const shut=min(1,max(blink,pet*1.42,delight*max(0,sin(a*4))*1.14));
    for(let i=0;i<2;i++){
      const s=i*2-1;
      eyes[i].eye.scale.y=max(.016,1-shut);
      eyes[i].eye.visible=shut<.78;
      eyes[i].closed.visible=shut>=.78;
      const twitch=pow(max(0,cos(2.34*a+s)),16);
      ears[i].rotation.z=-s*(twitch*.18+pet*(dragon?.21:.53)+delight*.095+.025*breath);
      ears[i].rotation.x=-.12*walk*cadence-.18*pet-.061*sin(a*1.69+s);
      if(dragon){
        const flap=sin(a*13.3-.1*s);
        wings[i].rotation.z=s*(.044*breath-.095+.43*delight*flap-.176*pet+.038*walk*cadence);
        wings[i].rotation.y=s*(.48+.074*sin(2.2*a)-.34*delight+.23*pet-.16*delight*flap);
        wings[i].rotation.x=-.107+.11*delight*flap;
      }
    }
    if(dragon){
      tail.rotation.y=.17*sin(2.17*a)+.17*walk*cadence+.33*delight*sin(8.1*a)+.138*pet*swish;
      tail.rotation.x=.046+.026*breath+.17*walk+.26*delight+.105*pet;
    }else{
      tail.rotation.y=.41*sin(3.13*a)+(.48*pet+.33*delight)*sin(12.43*a)+walk*.23*cadence;
      tail.rotation.x=.19+.104*sin(3.96*a)+.33*pet+.17*delight;
      tail.rotation.z=.21*swish;
    }
    for(const {s,front,hip,foot,y,z} of legs){
      // Diagonal pairs plant and release in turn. Extend the stance leg
      // against the spine's breath and transfer weight to the other paw.
      const phase=stride+(s===(front?1:-1)?0:PI);
      const swing=sin(phase)*walk,step=cos(phase)*walk;
      const offer=front&&s===(dragon?-1:1)?max(0,.91*pet,.77*delight):0;
      const pawLift=.77*offer+.16*delight;
      const angle=-swing*.41-pawLift;
      hip.rotation.x=angle;
      hip.rotation.z=-s*(.078*offer+.11*delight);
      const height=y-.047;
      const legLift=max(0,step)*.062+.012*delight;
      hip.position.y=y-bob+legLift+.043*offer
        -body.rotation.z*hip.position.x+body.rotation.x*(z+foot.position.z)
        -(1-cos(angle))*height*(1-offer)+sin(angle)*foot.position.z*(1-offer);
      hip.position.z=z+.015*swing+.024*offer;
      foot.rotation.x=-angle+.20*step+.36*offer;
    }
    const magic=max(delight,pet*.52);
    motes.visible=magic>.05;
    motes.rotation.y=t*(dragon?1.03:-1.47);
    motes.position.y=.35+magic*.46+.044*swish;
    motes.scale.setScalar(.55+.53*magic+.096*breath);
  }
  update(0);return {root,update,head,pads:legs.map(l=>l.foot)};
}
