// A separate, one-way window. The teacher's screen and records never travel to the projector.
export function lessonStage(){
 let out=null
 function close(){try{out?.close()}catch{}out=null}
 function send(p,open=false){
  if(!p){close();return false}
  try{
   if((!out||out.closed)&&open){
    out=window.open('','_blank','popup,width=1120,height=780')
    if(!out)return false
    out.opener=null
    const doc=out.document
    doc.documentElement.lang='en';doc.title='SPARKADE · Classroom'
    const css=doc.createElement('style')
    css.textContent=`
      *{box-sizing:border-box} body{margin:0;min-height:100dvh;display:grid;place-items:center;color:#fff;
      background:linear-gradient(150deg,#0d1836ed,#271d51ce),url("${new URL('assets/court-night-v2.webp',location.href).href}") center/cover fixed;
      text-align:center;font:600 clamp(20px,2.5vw,42px)/1.25 system-ui,sans-serif}
      main{width:min(92vw,1480px);padding:3vh 1vw;overflow-wrap:anywhere}
      header,footer{display:flex;flex-wrap:wrap;gap:1em;align-items:center;justify-content:center}
      header{color:#ffde91;letter-spacing:.08em;font-size:.68em}h2{font-size:1em}
      h1{font:700 clamp(32px,4.3vw,86px)/1.22 Georgia,serif;text-wrap:balance;white-space:pre-line;margin:5vh auto}
      strong{color:#ffd87b}span{padding:.55em .8em;border:1px solid #ffffff47;background:#151d46cc;border-radius:.65em}
      .tiles{display:grid;gap:1vh;width:min(87vw,130vh);margin:2vh auto}
      .tiles b{padding:.5vh;border-radius:1.5vh;background:linear-gradient(150deg,#5c4cb1,#35428d);border:2px solid #c5bce7;box-shadow:0 3px 0 #0b1540;font:700 clamp(22px,4.8vh,68px)/1.23 system-ui}
      .tiles .used{background:#111c38;color:#7591c8;border-color:#394674;box-shadow:none}
      .crest{width:min(33vh,35vw);filter:drop-shadow(0 0 20px #ffd55c99);animation:shine 2s ease-in-out infinite alternate}
      @keyframes shine{from{transform:scale(.92)}to{transform:scale(1.03)}}@media(prefers-reduced-motion:reduce){.crest{animation:none}}
    `;doc.head.append(css)
   }
   if(!out||out.closed)return false
   const d=out.document
   const node=(tag,str)=>{const n=d.createElement(tag);n.textContent=String(str??'');return n}
   const main=node('main'),header=node('header','✦  S P A R K A D E  ✦'),scores=node('footer')
   main.append(header,node('h2',p.title))
   if(p.celebrate){const img=node('img');img.className='crest';img.src=new URL('lights-crest.svg',location.href).href;img.alt='Five Lights';main.append(img)}
   else main.append(node('strong',[p.round?'Round '+p.round:'',p.team].filter(Boolean).join('   ·   ')))
   const h=node('h1',p.prompt);if(h.textContent.length>150)h.style.fontSize='clamp(26px,3.4vw,58px)'
   if(Array.isArray(p.tiles)&&p.tiles.length){
    const board=node('div');board.className='tiles'
    board.style.gridTemplateColumns='repeat('+Math.ceil(Math.sqrt(p.tiles.length))+',1fr)'
    for(const n of p.tiles){const b=node('b',n||'✓');if(!n)b.className='used';board.append(b)}
    main.append(board)
   }else main.append(h)
   for(const s of p.scores||[])scores.append(node('span',s.label+'  '+s.score+'%'))
   main.append(scores);d.body.replaceChildren(main)
   return true
  }catch{close();return false}
 }
 window.addEventListener('pagehide',close,{once:true})
 window.addEventListener('hashchange',close,{once:true})
 return send
}
