import {fitArtwork} from './density.js?v=1'
import {dressCompanion} from '../companion-art.js?v=13'
export const houses={
 S:{name:'Skyfire',skill:'Speak',trait:'courage',color:'#b4383c',glow:'#ffa98d',pet:0,description:'You help friends find the courage to speak up.',motto:'Our voices light the way.'},
 P:{name:'Pinewatch',skill:'Practice',trait:'persistence',color:'#235ca1',glow:'#8ddfff',pet:1,description:'You keep trying when the path gets steep.',motto:'One more step, together.'},
 A:{name:'Aurora',skill:'Analyze',trait:'curiosity',color:'#7146a5',glow:'#e2baff',pet:2,description:'You spot small clues and ask big questions.',motto:'Every clue has a story.'},
 R:{name:'Riverlight',skill:'Read',trait:'imagination',color:'#087775',glow:'#80f4ed',pet:3,description:'You bring stories to life for your friends.',motto:'A page opens a world.'},
 K:{name:'Kingswood',skill:'Know',trait:'wisdom',color:'#447427',glow:'#c4f578',pet:4,description:'You share what you know so others can grow.',motto:'What we learn, we share.'}
}
export const skills=Object.values(houses).map(h=>h.skill)
export const petNames=['Prism Dragon','Storm Wolf','Sunbird','Tide Otter','Groveback']
export const letters=Object.keys(houses)
const paths={
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 sparkle:'M10 3Q9 13 2 13q7 0 8 9 1-9 8-9-7 0-8-10M19 2v6m-3-3h6',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 11l3 3 5-5',
 home:'M2 11l10-9 10 9m-17-2v12h5v-6h4v6h5V9',book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 pet:'M12 11c-3 0-10 9-5 10 3 1 3-1 5-1s2 2 5 1c5-1-2-10-5-10zM4 8a1.6 2 0 1 0 .1 0M9 3a1.6 2 0 1 0 .1 0M15 3a1.6 2 0 1 0 .1 0M20 8a1.6 2 0 1 0 .1 0',
 egg:'M12 2C5 2-1 22 12 22S19 2 12 2M5 14l4-3 3 3 4-3 3 3',
 check:'M4 12l5 5L20 6',close:'M5 5l14 14M19 5 5 19',left:'M15 4l-8 8 8 8',right:'M9 4l8 8-8 8',
 settings:'M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2M13 4v4M9 10v4M16 16v4',
 sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
 pause:'M7 5v14M17 5v14',award:'M8 15l-2 7 6-3 6 3-2-7M12 2a7 7 0 1 0 .1 0M12 6v6M9 9h6',
 person:'M12 3a4 4 0 1 0 .01 0M4 21v-1a8 6 0 0 1 16 0v1z',play:'M6 3l14 9-14 9z',
 moon:'M20 14A9 9 0 1 1 10 3q-4 12 10 11z',sun:'M12 7a5 5 0 1 0 .1 0M12 2v2M12 20v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 plus:'M12 4v16M4 12h16',undo:'M4 5v7h7M4 12q12-14 17 1 1 7-6 8',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',clock:'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2',
 team:'M9 4a3 3 0 1 0 .1 0M2 20a7 6 0 0 1 14 0zM16 4a3 3 0 0 1 0 6m1 4q5 1 5 6h-3',
 heart:'M12 21C-9 7 7-1 12 7c5-8 21 0 0 14z',light:'M8 16C-1 3 12 1 12 2s13 1 4 14zM9 20h6',
 gift:'M3 10h18v-4H3zM5 10v11h14V10M12 6v15M12 6Q4 6 7 2q3-2 5 4 2-6 5-4 3 4-5 4',
 refresh:'M20 9a8 8 0 1 0 0 7M20 3v6h-6'
}
export function icon(id){return `<svg class="au-icon" aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]||paths.sparkle}"/></svg>`}
const emblems={
 S:'M50 58C13 46 52 27 41 16c17 7 20 18 14 27 10-3 13-10 12-15 16 24-7 28-9 29 5-8 0-13-5-16 2 9-13 7-3 17Z',
 P:'M50 16 31 37l10-2-15 14 15-3-9 10 18-5 18 5-9-10 15 3-15-14 10 2Z',
 A:'M50 15 58 31 76 35 58 41 50 57 42 41 24 35 42 31Z M50 28 45 35 50 43 55 35Z',
 R:'M50 15C45 26 32 35 34 45q1 12 16 12 15 0 16-12c2-10-11-19-16-30ZM39 43q8-8 16 0 5 4 9-1-6 13-16 5-6-6-9-4Z',
 K:'M50 57Q20 50 31 22q20-3 18 24 2-28 24-30 6 30-23 41ZM50 54 37 31l11 15 16-19-12 24Z'
}
let counter=0
export function crest(key,px=52){
 const h=houses[key]||houses.A,code=houses[key]?key:'A',uid='crest'+(++counter)
 return `<svg aria-hidden="true" class="au-crest" width="${px}" height="${Math.round(px*1.17)}" viewBox="0 0 100 117"><defs><linearGradient id="${uid}" x2=".15" y2="1"><stop stop-color="${h.color}"/><stop offset=".98" stop-color="#15182e"/></linearGradient></defs>
 <path fill="#3b2031" stroke="#e6a857" stroke-width="3" d="M50 3Q67 16 94 13l-3 41q-1 36-41 59Q10 90 9 54L6 13Q33 16 50 3Z"/>
 <path fill="url(#${uid})" stroke="#ffdf91" stroke-width="2" d="M50 7Q63 18 89 17l-3 40q-2 28-36 51Q16 85 14 57l-3-40Q37 18 50 7Z"/>
 <path fill="#fff5b0" opacity=".14" d="M50 8v97Q16 85 15 57l-3-39Q36 18 50 8"/>
 <path fill-rule="evenodd" fill="#ffe4a2" d="${emblems[code]}"/>
 <path fill="none" stroke="#f4c479" stroke-width="1.8" d="M17 26q0 39 15 52m51-52q0 39-15 52M32 63l-6-2 1-5m41 7 6-2-1-5"/>
 <path fill="#ffdf8a" d="M20 22l3 4-3 4-3-4m60 0 3-4 3 4-3 4M50 93l3 4-3 4-3-4Z"/>
 <text x="50" y="89" font-family="Georgia,serif" font-weight="bold" font-size="35" fill="#fff1bf" text-anchor="middle">${code}</text></svg>`
}
export function egg(key,px=110){
 const h=houses[key]||houses.A,u='gem'+(++counter)
 return `<svg aria-hidden="true" class="au-egg" viewBox="0 0 100 115" width="${px}" height="${px}"><defs><radialGradient id="${u}" cx=".32" cy=".27" r=".72"><stop stop-color="#fff3c9"/><stop offset=".22" stop-color="${h.glow}"/><stop offset=".64" stop-color="${h.color}"/><stop offset=".94" stop-color="#251539"/><stop offset="1" stop-color="${h.glow}"/></radialGradient></defs><path fill="url(#${u})" stroke="#ffe19a" stroke-width="2" d="M50 4C33 4 10 41 10 74c0 49 80 49 80 0C90 41 67 4 50 4Z"/>
 <g fill="none" stroke="#ffdf90" stroke-width="2"><path d="M11 68Q50 46 89 68M10 74Q50 52 90 74M12 84Q50 121 88 84M27 30Q50 44 73 30M34 18Q50 30 66 18"/>
 <path d="M13 78l8-3 7 12 8-10 14 15 14-15 8 10 7-12 8 3"/></g><path fill="#fff8c6" d="M50 39 Q53 63 73 66 53 68 50 85 47 68 27 66 47 63 50 39"/><path fill="${h.color}" d="M50 56l6 10-6 8-6-8z"/>
 <ellipse fill="#fff" opacity=".7" transform="rotate(27 32 36)" cx="32" cy="36" rx="4" ry="10"/></svg>`
}
export function hero(p,px=136){let i=Number.isInteger(p?.avatar)&&p.avatar>=0&&p.avatar<10?p.avatar:0
 return `<span class="au-hero" aria-hidden="true" style="width:${+px}px;height:${+px}px;background-position:${(i%5)*25}% ${i>4?100:0}%"></span>`}
const boxes=[
 [[34,12,268,276],[368,4,249,285],[688,5,251,283],[981,25,293,265],[1327,20,267,267]],
 [[5,333,301,250],[327,332,311,233],[640,340,306,247],[952,357,336,202],[1306,342,300,234]],
 [[28,638,270,287],[337,631,288,295],[643,642,293,284],[976,654,282,271],[1300,651,288,272]],
 [[31,13,223,222],[331,12,201,223],[604,12,190,222],[878,34,220,200],[1156,18,203,218]],[[31,262,234,236],[321,263,221,235],[591,263,220,234],[855,282,257,214],[1149,263,226,235]],[[25,525,247,242],[314,529,224,239],[568,528,240,240],[858,546,252,220],[1143,527,242,240]],[[21,796,256,293],[307,807,236,283],[556,794,257,295],[839,816,268,271],[1124,797,269,293]]]
const images={}
export function pet(p,px=95,pose=0){
 if(!(p.stage>=0))return `<span class="au-empty" style="width:${+px}px;height:${+px}px">${icon('egg')}</span>`
 if(p.stage===0)return egg(p.house,px)
 const style=p.style||{},id=Number.isInteger(p.pet)&&p.pet>=0&&p.pet<=4?p.pet:0
 const safe=[style.head,style.frames,style.collar,style.color].map(s=>String(s||'').replace(/[^a-zA-Z0-9#]/g,''))
 return `<canvas class="au-pet" aria-hidden="true" width="360" height="360" data-gear="${[id,Math.min(5,+p.stage),+pose,...safe].join(',')}" style="width:${+px}px;height:${+px}px"></canvas>`
}
function paint(n){
 if(n.dataset.painted)return
 n.dataset.painted=1
 const [i,s,t,head,frames,collar,color]=n.dataset.gear.split(','),id=+i,stage=+s,pose=+t%3
 const slot=stage===1?'companions':'elders'
 if(!images[slot]){let im=images[slot]=new Image();im.src=new URL('../aurora/'+slot+'.webp',import.meta.url).href}
 const im=images[slot]
 const draw=()=>{
  if(!n.isConnected)return
  const [x,y,w,h]=boxes[stage===1?pose:stage+1][id],g=n.getContext('2d')
  const k=Math.min(n.width,n.height)*(294/360)/Math.max(w,h)
  g.clearRect(0,0,n.width,n.height)
  g.imageSmoothingQuality='high'
  g.save();g.translate(n.width/2-w*k/2,n.height*(338/360)-h*k);g.scale(k,k)
  g.drawImage(im,x,y,w,h,0,0,w,h)
  g.translate(-x,-y)
  dressCompanion(g,id,stage,pose,{head,frames,collar,color});g.restore()
 }
 const ready=()=>fitArtwork(n,draw)
 if(im.complete&&im.naturalWidth)ready()
 else im.addEventListener('load',ready,{once:true})
}
export function watchArt(){new MutationObserver(changes=>{for(const change of changes) for(const el of change.addedNodes){if(el.nodeType!==1)continue;if(el.matches('canvas.au-pet'))paint(el);else el.querySelectorAll('canvas.au-pet').forEach(paint)}}).observe(document.body,{childList:true,subtree:true})}
