import {drawPetPortrait} from './cast.js?v=5';

// Shortcuts contain display codes only, never session tokens, class keys, counts or students.
const localKey='sparkade-class-shortcuts-v1';
export function classCode(code){
 const c=String(code??'').trim().replace(/\s+/g,' ').toUpperCase();
 return /^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(c)?c:''
}
export function readCode(raw){
 try{return classCode(decodeURIComponent(raw))}catch{return ''}
}
function clean(items){
 return Array.isArray(items)?[...new Set(items.filter(v=>typeof v==='string').map(classCode).filter(Boolean))].slice(0,100):[]
}
let pinned=[];
try{pinned=clean(JSON.parse(localStorage.getItem(localKey)))}catch{}
export function pinClasses(codes){
 pinned=clean(codes);
 try{
  if(pinned.length)localStorage.setItem(localKey,JSON.stringify(pinned));
  else localStorage.removeItem(localKey);
  return true
 }catch{return false}
}
export function syncShortcuts(list){
 if(!pinned.length)return;
 // Only refresh a device that has already opened or saved class shortcuts.
 const codes=clean(list.map(c=>c.code));
 pinClasses([...pinned.filter(c=>codes.includes(c)),...codes]);
}
function make(tag,css,content){
 const el=document.createElement(tag);el.className='cd-'+css;
 if(content!=null)el.textContent=content;
 return el
}
const paths={
 plus:'M12 5v14M5 12h14',
 add:'M15 20v-1.5A4.5 4.5 0 0 0 10.5 14h-4A4.5 4.5 0 0 0 2 18.5V20M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M19 8v6m-3-3h6',
 people:'M15 20v-1.5A4.5 4.5 0 0 0 10.5 14h-4A4.5 4.5 0 0 0 2 18.5V20M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M16 4a3.5 3.5 0 0 1 0 7M17.5 14a5.5 5.5 0 0 1 4.5 5.4V20',
 castle:'M2 21V7h3v3h3V5h3v3h2V5h3v5h3V7h3v14h-8v-5a2 2 0 0 0-4 0v5z',
 student:'M2 8l10-5 10 5-10 5zM6 10v6q6 5 12 0v-6M22 8v8',
 teacher:'M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2z',
 image:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M3 17l7-7 5 5 3-3 3 3M16 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
function icon(id){
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
 el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');
 const path=document.createElementNS(el.namespaceURI,'path');path.setAttribute('d',paths[id]);el.append(path);return el
}
function control(style,label,act,symbol){
 const b=make(typeof act==='string'?'a':'button',style);
 if(typeof act==='string')b.href=act;else{b.type='button';b.onclick=act}
 if(symbol)b.append(icon(symbol));
 if(label)b.append(make('span','label',label));
 return b
}
function mark(){
 const img=make('img','logo');img.src='assets/wordmark.webp';img.alt='SPARKADE';return img
}
function art(i){
 const picture=make('span','picture');picture.setAttribute('aria-hidden','true');
 const mascot=make('canvas','mascot');mascot.width=392;mascot.height=332;
 const glow=make('span','glow');
 picture.append(glow,make('span','sparkles'),mascot);
 drawPetPortrait(mascot,i%5,1);
 return picture
}
function tile(c,i,actions){
 const {code,name,students}=c,live=!!actions;
 const tile=make('div','tile'),open=control('open','',live?()=>actions.open(c):'#open/'+encodeURIComponent(code));
 tile.dataset.pet=i%5;
 const id=make('span','code',code),foot=make('span','foot'),portrait=art(i);
 const grade=/^([1-9]|1[0-2])-/.exec(code);
 if(grade)portrait.append(make('span','grade','Grade '+grade[1]));
 const detail=make('span','detail');
 if(live){
  detail.append(icon('people'),document.createTextNode(students+' student'+(students===1?'':'s')));
  if(name&&classCode(name)!==classCode(code))detail.append(document.createTextNode(' · '+name))
 }else detail.textContent='Open class';
 foot.append(id,detail);open.append(portrait,foot);tile.append(open);
 if(live&&!actions.adding){
  const castle=control('castle','Castle',()=>actions.castle(c),'castle');
  castle.setAttribute('aria-label','Open castle for '+code);tile.append(castle);
 }
 return tile
}
export function dashboard(list,actions){
 const live=!!actions;
 const dashboard=make('section','dashboard'),bar=make('div','bar'),container=make('div','wrap'),row=make('div','heading'),title=make('h1','title','My classes');
 const grid=make('div','grid'),tools=make('div','tools'),footer=make('div','footer');
 const items=[...list];
 if(live){
  const order=c=>{const j=pinned.indexOf(classCode(c.code));return j<0?Infinity:j};
  items.sort((a,b)=>order(a)-order(b))
 }
 bar.append(mark());
 if(!live){
  bar.append(control('link','Castle preview','./castle.html','castle'),control('link','Student sign-in','#student','student'),control('primary','Teacher sign-in','#teacher','teacher'));
 }else bar.append(control('link','Refresh',actions.refresh),control('link','Sign out',actions.logout));
 row.append(title);
 if(items.length){
  title.append(make('span','total',String(items.length)));
  tools.append(control('soft',actions?.adding?'Cancel':'Add students',live?actions.addStudents:'#add-students',actions?.adding?null:'add'));
 }
 row.append(tools);container.append(row);
 if(actions?.adding)container.append(make('p','choose','Choose a class to add students.'));
 items.forEach((c,i)=>grid.append(tile(c,i,actions)));
 if(!items.length&&!live){
  const start=control('load','', '#teacher');
  const copy=make('span','copy');
  copy.append(make('strong','start-title','Open my classes'),make('span','subtitle','Sign in to see all your class cards.'));
  start.append(art(0),copy);grid.append(start)
 }
 grid.append(control('new','Add a class',live?actions.addClass:'#add-class','plus'));
 if(!items.length&&!live)grid.append(control('student','Student sign-in','#student','student'));
 if(!items.length&&live)grid.prepend(make('p','empty','Create your first class to start giving Sparkles.'));
 if(!live){
  footer.append(control('minor','Avatar demo','#avatar','image'));
  if(items.length)footer.append(control('minor','Forget shortcuts on this device',()=>{
    pinClasses([]);history.replaceState(null,'',location.pathname+location.search+'#classes');
    dashboard.replaceWith(classHome('classes'))
  }))
 }else if(items.length){
  const key=control('minor',pinned.length?'Forget shortcuts on this device':'Remember class codes on this device',()=>{
   if(pinned.length){pinClasses([]);key.textContent='Remember class codes on this device'}
   else key.textContent=pinClasses(items.map(c=>c.code))?'Forget shortcuts on this device':'Shortcuts available for this visit only'
  });footer.append(key)
 }
 container.append(grid,footer);dashboard.append(bar,container);return dashboard
}
export function classHome(hash){
 if(hash.startsWith('classes/')){
  const codes=hash.slice(8).split(',').map(readCode);
  if(codes.length&&codes.length<=100&&codes.every(Boolean)){
   // Reopening an older bookmark must keep newly enrolled class shortcuts.
   const sameList=codes.some(code=>pinned.includes(code))
   pinClasses(sameList?[...codes,...pinned]:codes)
  }
 }
 return dashboard(pinned.map(code=>({code})))
}
