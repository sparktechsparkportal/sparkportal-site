import {kidCell} from './avatar.js?v=18'

// Render one still cel per child. The same sheets and cache serve the class board.
function portrait(node,main,p,win){
 const hero=p.focus,items=p.looks.map((look,i)=>{
  const panel=node('div'),canvas=node('canvas')
  panel.className=i===hero?'friend featured':'friend'
  canvas.width=282;canvas.height=394
  canvas.setAttribute('aria-hidden','true')
  panel.append(canvas)
  return {panel,canvas,look,star:i===hero}
 })
 const lineup=node('section')
 lineup.className='lineup'
 lineup.setAttribute('aria-label','Class portrait')
 main.className='ceremony'
 main.append(lineup)
 let stop=false,timer
 const arrange=()=>{
  const w=win.innerWidth||1120,h=win.innerHeight||780,n=items.length
  const rows=Math.max(1,Math.min(n,Math.ceil(Math.sqrt(n*h/w*.45)-.5)))
  const cols=Math.ceil(n/rows),count=Math.ceil(n/cols),last=n-(count-1)*cols
  const sorted=items.slice()
  if(hero>=0&&hero<n)sorted.splice(n-last+Math.floor(last/2),0,sorted.splice(hero,1)[0])
  const layers=[]
  for(let k=0;k<count;k++){
   const row=node('div'),group=sorted.slice(k*cols,(k+1)*cols)
   row.className='rank'
   row.style.height=100/count+'%'
   for(let j=0;j<group.length;j++){
    const {canvas,panel}=group[j]
    panel.style.width='min('+100/cols+'%, '+(42/count)+'dvh)'
    canvas.style.transform=j>=Math.ceil(group.length/2)?'scaleX(-1)':''
    row.append(panel)
   }
   layers.push(row)
  }
  lineup.replaceChildren(...layers)
 }
 arrange()
 win.addEventListener?.('resize',arrange)
 const pending=items.slice()
 const start=Date.now()
 function paint(){
  if(stop||win.closed||!lineup.isConnected)return
  let count=0
  for(let i=pending.length-1;i>=0&&count<3;i--){
   const {canvas,look,star}=pending[i]
   if(!canvas.getContext)continue
   const {tile,pin,feet}=kidCell(look)
   if(!tile)continue
   const g=canvas.getContext('2d')
   const factor=star?1:.94
   g.translate(141,369)
   g.scale(factor,factor)
   g.drawImage(tile,-pin,-feet)
   pending.splice(i,1);count++
  }
  if(pending.length&&Date.now()-start<20000)timer=setTimeout(paint,count?18:120)
  else if(pending.length){
   const error=node('aside','Some outfits could not load. Reopen the portrait to try again.')
   main.append(error)
  }
 }
 // Start when the popup has mounted. Cancel stale draws on a scene change.
 if(items[0]?.canvas.getContext)timer=setTimeout(paint,0)
 return ()=>{stop=true;clearTimeout(timer);try{win.removeEventListener?.('resize',arrange)}catch{}}
}
// A separate, one-way window. The teacher's screen and records never travel to the projector.
export function lessonStage(){
 let out=null,clearPortrait=()=>{}
 function close(){clearPortrait();clearPortrait=()=>{};try{out?.close()}catch{}out=null}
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
      body:has(.ceremony){background:linear-gradient(#05183dbf,#0619414d 42%,#18245114 76%,#39140675),url("${new URL('assets/court-night-v2.webp',location.href).href}") center 58%/cover fixed}
      .ceremony{width:100vw;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:3dvh 1vw 0;text-shadow:0 3px 13px #03143c,0 2px 4px #06183b}
      .ceremony header{font-size:min(3vw,2.4dvh);color:#ffe8ab;text-shadow:0 2px 9px #04132a}
      .ceremony .crest{width:11dvh;max-width:17vw;margin:.7dvh 0 0}
      .ceremony h1{margin:.4dvh 0 .8dvh;font-size:clamp(20px,min(7.2vw,7dvh),94px);line-height:1.05;letter-spacing:-.025em;color:#fff9e9}
      .ceremony h2{margin:0;font-size:min(4.5vw,3dvh);color:#ffde8b;padding:.22em 1.14em;border-radius:1em;background:#102552e8;border:1px solid #f9d785ac}
      .ceremony aside{font-size:16px;padding:8px;background:#102552}
      .lineup{display:block;width:97%;height:59dvh;margin:auto 0 5dvh}
      .rank{display:flex;align-items:end;justify-content:center}
      .friend{aspect-ratio:282/394;display:grid;place-items:end center;position:relative;isolation:isolate}
      .friend canvas{position:absolute;bottom:0;object-fit:contain;object-position:center bottom;width:104%;height:100%;filter:drop-shadow(0 .7dvh .6dvh #1f0a1660)}
      .friend::before{content:"";position:absolute;bottom:1%;width:90%;height:11%;background:radial-gradient(ellipse,#260c1299,transparent 70%);border-radius:50%}
      .friend.featured::before{box-shadow:0 0 14px #ffd778,inset 0 0 11px #ffdb7e;outline:2px solid #fff5b6;background:#ffb53370}
      .friend.featured canvas{filter:drop-shadow(0 0 8px #ffe88a)}
      .featured::after{position:absolute;content:'✦';z-index:2;top:-5%;font-size:min(4vw,5vh);color:#fff6b0;text-shadow:0 0 10px #ffba22,0 2px 3px #623215}
    `;doc.head.append(css)
   }
   if(!out||out.closed)return false
   clearPortrait();clearPortrait=()=>{}
   const d=out.document
   const node=(tag,str)=>{const n=d.createElement(tag);n.textContent=String(str??'');return n}
   const main=node('main'),header=node('header','✦  S P A R K A D E  ✦'),scores=node('footer')
   main.append(header)
   if(p.celebrate){
    const img=node('img')
    img.className='crest';img.src=new URL('lights-crest.svg',location.href).href;img.alt='Five Lights'
    main.append(img,node('h1',p.prompt),node('h2',p.title))
    if(p.looks?.length)clearPortrait=portrait(node,main,p,out)
    d.body.replaceChildren(main)
    return true
   }
   main.append(node('h2',p.title),node('strong',[p.round?'Round '+p.round:'',p.team].filter(Boolean).join('   ·   ')))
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
