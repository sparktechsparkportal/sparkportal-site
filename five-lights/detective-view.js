// Shared presentation. The projector never receives the register, results per
// pupil, teacher controls or the hidden answer. Only public stage fields enter.
import {art} from './detective-art.js?v=3'
export const el=(tag,cls,...kids)=>{const e=document.createElement(tag);e.className=cls;e.append(...kids.filter(k=>k!=null));return e}
export const box=(cls,...kids)=>el('div',cls,...kids)
export const line=(...kids)=>box('line',...kids)
export const small=s=>el('span','kicker',s)
export const h=(s,cl='')=>el('h2',cl,s)
export const text=(s,cl='')=>el('p',cl,s)
export const btn=(s,fn,cl='')=>Object.assign(el('button',cl,s),{type:'button',onclick:fn})
export const label=(b,name)=>{b.title=name;b.setAttribute('aria-label',name);return b}
export const picture=name=>box('art '+name,art(name))
const paths={
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q8 8 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m-6 0 6-6',
 users:'M11 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M1 20v-2a6.5 5 0 0 1 13 0v2 M15 4a3.5 3.5 0 0 1 0 7 M17 14q5 0 5 6',
 book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 clock:'M4 14a8 8 0 1 0 16 0 8 8 0 0 0-16 0 M10 2h4 M12 6V2 M12 10v4l3 2 M18 7l2-2',
 screen:'M2 4h20v13H2z M12 17v4 M8 21h8',
 gear:'M3 7h7m5 0h6 M3 17h3m5 0h10 M15 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 arrow:'M4 12h16 M14 5l7 7-7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',
 swap:'M3 7h18l-4-4 M21 17H3l4 4',check:'M4 12l5 5L20 6',
 undo:'M3 10l5-5M3 10l5 5M3 10h11q7 0 7 5t-7 5h-3',
 down:'M5 9l7 7 7-7',plus:'M5 12h14 M12 5v14',help:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0 M9 9c0-5 8-4 6 0-1 2-3 2-3 5 M12 17v.2',
 pause:'M8 5v14 M16 5v14',play:'M6 4l13 8-13 8z',star:'M12 2l2.7 6.6L22 10l-5.5 4.8 1.7 7.2-6.2-4-6.2 4 1.7-7.2L2 10l7.3-1.4z',
 tower:'M3 21V4h4v4h3V4h4v4h3V4h4v17H3 M10 21v-5a2 2 0 1 1 4 0v5',
 compass:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0 M17 7l-3 7-7 3 3-7z',
 forest:'M12 2l-7 9h4l-6 7h18l-6-7h4z M12 18v4',
 satchel:'M3 7h18v13H3z M9 7V4h6v3M3 12q9 4 18 0 M12 12v4',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
 eye:'M2 12Q12-4 22 12 12 28 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 more:'M5 12h.2M12 12h.2M19 12h.2',list:'M3 5h.5M8 5h13M3 12h.5M8 12h13M3 19h.5M8 19h13'
}
export function icon(name){
 const n=document.createElementNS('http://www.w3.org/2000/svg','svg')
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':name==='more'?4:2,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true,class:'icon'}))n.setAttribute(k,v)
 const p=document.createElementNS(n.namespaceURI,'path')
 p.setAttribute('d',paths[name]||paths.star);n.append(p);return n
}
export function action(name,title,click,cls=''){return label(btn(line(icon(name),title),click,cls),title)}
export function primary(title,click){return label(btn(line(title,icon('arrow')),click,'gold'),title)}
export const teams=['Dragons','Sunbirds']
export function scoreboard(v){
 const badge=i=>box('badge b'+i+(v.active===i?' active':''),picture(i?'bird':'dragon'),box('team',small(teams[i]),el('b','points',String(v.points[i]))))
 const keys=box('slots',...Array.from({length:v.goal},(_,i)=>box('slot'+(i<v.keys?' lit':''),picture('key'))))
 const bar=box('vaultbar',keys,small(v.keys>=v.goal?'Vault unlocked':v.keys+' / '+v.goal+' keys'))
 if(v.shared)return box('scoreboard shared',box('badge b0 active',picture('dragon'),box('team',small('Class score'),el('b','points',String(v.points[0]+v.points[1]))),picture('bird')),bar)
 return box('scoreboard',badge(0),bar,badge(1))
}
export const seals=['ruby','aqua','violet']
export function cases(v,onChoose){
 const grid=box('cases')
 for(const [index,title] of v.choices.entries()){
   const inside=box('caseInner',small('Case 0'+(index+1)),picture(seals[index]),el('strong','',title))
   const tile=onChoose?label(btn(inside,()=>onChoose(index),'case'),'Case '+(index+1)+' · '+title):box('case',inside)
   tile.classList.add('tone'+index);grid.append(tile)
 }
 return grid
}
export function clock(v,doc=document){
 const chip=doc.createElement('span');chip.className='clock';chip.dataset.clock=''
 chip.textContent=v.seconds+'s';return chip
}
export function clues(chips){
 return box('clues',...chips.map(word=>el('span','chip',word)))
}
export function burst(){
 const b=box('burst')
 b.setAttribute('aria-hidden','true')
 for(let i=0;i<24;i++){
   const part=el('i','spark')
   part.style.setProperty('--a',i*15+'deg')
   part.style.setProperty('--r',13+i%5*4+'vmin')
   part.style.setProperty('--d',(i%7)*.04+'s')
   b.append(part)
 }
 return b
}
export function celebration(v){
 const final=v.phase==='finish',opened=v.keys>=v.goal
 const heading=final?(opened?'Vault unlocked!':'Case closed!'):(v.won?(v.shared?'Class':teams[v.active])+'  +15':'Good effort!')
 const detail=final?(opened?'You freed the castle dragon.':v.keys+' keys found. Try another round to free the dragon.'):(v.won?(v.justOpened?'The vault is open!':v.gained?'You found a key!':'Another case solved!'):'A new mystery awaits.')
 return box('celebrate',v.won||final?burst():null,
    picture(opened?'open':'vault'),box('victoryText',small(final?v.played+' cases played':'Case '+v.played),h(heading,'headline'),text(detail,'lead')))
}
function displayContents(v){
 const wrap=box('projection')
 if(v.phase==='home'||v.phase==='hold'){
   wrap.append(picture('vault'),h('Word Detective','headline'),text(v.phase==='hold'?'Get ready for the next case.':'Find the words. Collect the keys. Free the dragon.','lead'))
   return wrap
 }
 wrap.append(scoreboard(v))
 const content=box('stageContent')
 if(v.phase==='result'||v.phase==='finish')content.append(celebration(v))
 if(v.phase==='pick')content.append(small((v.shared?'Whole class':teams[v.active])+' · Case '+(v.played+1)+' of '+v.target),h('Which seal will you break?'),cases(v))
 if(v.phase==='clue'){
   content.append(line(small(v.challenge.title),v.timed?clock(v):null),h(v.challenge.prompt))
   if(v.revealed)content.append(el('strong','secret',v.word),small(v.chips.length?'Do not say':'Avoid the word and its word family'),clues(v.chips))
   else content.append(text('Detective, listen for a clue.','lead'))
   if(v.starter)content.append(text(v.challenge.starter,'starter'))
 }
 if(v.phase==='guess')content.append(small('Make your guess'),h('“I think it’s ___ because I heard ___.”'),box('listen',small('Listener'),text(v.challenge.listen,'lead')))
 if(v.phase==='speak'){
   content.append(small('Use the word in a new sentence'),el('strong','secret',v.word),text(v.support||'Make the meaning clear.','lead'))
 }
 wrap.append(content)
 return wrap
}
export function projector(){
 let win,root
 function connected(){try{return !!win&&!win.closed&&root?.isConnected&&win.document===root.ownerDocument}catch{return false}}
 function close(){try{if(connected())win.close()}catch{}win=null;root=null}
 function open(){
   if(!connected()){
     win=window.open('about:blank','_blank','popup,width=1180,height=720')
     if(!win)return false
     win.opener=null
     const d=win.document
     d.title='Word Detective · Class display';d.documentElement.lang='en';d.body.className='audience'
     // Apply the game's already-loaded, same-origin rules before mounting any
     // illustrations. A slow second download would expose unstyled full-size SVGs.
     const base=d.createElement('base');base.href=new URL('./',location.href).href;d.head.append(base)
     for(const name of ['detective.css','detective-art.css']){
       const link=document.querySelector('link[href^="'+name+'?"]')
       if(!link)continue
       try{
         const style=d.createElement('style')
         style.textContent=Array.from(link.sheet.cssRules,rule=>rule.cssText).join('\n')
         d.head.append(style)
       }catch{
         const style=d.createElement('link');style.rel='stylesheet';style.href=link.href;d.head.append(style)
       }
     }
     root=d.createElement('main');d.body.append(root)
     const expand=d.createElement('button');expand.textContent='Full screen';expand.className='expand'
     expand.onclick=()=>d.documentElement.requestFullscreen?.().catch(()=>{})
     d.body.append(expand)
   }
   return true
 }
 return {open,close,connected,render(v){if(connected())root.replaceChildren(displayContents(v))},
   ticks(left){if(connected())root.querySelectorAll('[data-clock]').forEach(n=>n.textContent=left+'s')}}
}
