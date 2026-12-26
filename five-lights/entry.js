import {drawPetPortrait} from './cast.js?v=18';
import {openShare} from './share.js?v=14';
import {openPlay} from './play-launch.js?v=220';
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const scheduleKey='sparkade-meeting-days-v1';
const patterns={CM1:[0,4], CM2:[0,2], CT1:[1,3], CT2:[1,3], CW1:[2,4]};
const pattern=code=>String(code).toUpperCase().match(/C[MTW][12]$/)?.[0]||'';
const today=()=>days.indexOf(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',weekday:'short'}).format(new Date()));
const mascotIndex=code=>{
 const standard=['CM1','CM2','CT2','CW1','CT1'].indexOf(pattern(code));
 return standard>=0?standard:Array.from(String(code)).reduce((x,c)=>(31*x+c.codePointAt(0))%997,0)%5
};
let meetings=Object.create(null),visit=[];
try{
 const saved=JSON.parse(localStorage.getItem(scheduleKey));
 for(const [code,numbers] of Object.entries(saved||{})){
  if(classCode(code)===code&&Array.isArray(numbers))meetings[code]=days.map((_,i)=>i).filter(i=>numbers.includes(i));
 }
}catch{}
export const times=code=>meetings[classCode(code)]??patterns[pattern(code)]??[];
function saveDays(){
 try{
  if(Object.keys(meetings).length)localStorage.setItem(scheduleKey,JSON.stringify(meetings));
  else localStorage.removeItem(scheduleKey);
  return true
 }catch{return false}
}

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
 if(!pinned.length&&!visit.length)return;
 // Only refresh a device that has already opened or saved class shortcuts.
 const codes=clean(list.map(c=>c.code));
 if(visit.length)visit=clean([...visit.filter(c=>codes.includes(c)),...codes]);
 if(pinned.length)pinClasses([...pinned.filter(c=>codes.includes(c)),...codes]);
}
function make(tag,css,content){
 const el=document.createElement(tag);el.className='cd-'+css;
 if(content!=null)el.textContent=content;
 return el
}
const paths={
 pet:'M5 20C2 18 6 10 12 10s10 8 7 10c-2 2-4 0-7 0s-5 2-7 0ZM5 10a1.5 2 0 1 0-3 0 1.5 2 0 1 0 3 0M10 5a1.6 2 0 1 0-3.2 0 1.6 2 0 1 0 3.2 0M17 5a1.6 2 0 1 0-3.2 0 1.6 2 0 1 0 3.2 0M22 10a1.5 2 0 1 0-3 0 1.5 2 0 1 0 3 0',
 eye:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 edit:'M4 15L16 3l5 5L9 20l-6 1zM13 6l5 5',
 qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h4v4m-7-1v1m7-8v.5',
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
function tile(c,actions,day){
 const {code,name,students}=c,idx=mascotIndex(code),schedule=times(code);
 const tile=make('div','tile'),open=control('open','',actions?()=>actions.open(c):'#open/'+encodeURIComponent(code));
 tile.dataset.pet=idx;
 const foot=make('span','foot'),portrait=art(idx),line=make('span','line');
 const grade=/^([1-9]|1[0-2])-/.exec(code);
 if(grade)line.append(make('span','grade','Grade '+grade[1]));
 if(schedule.includes(day))line.append(make('span','today','Today'));
 if(line.childNodes.length)foot.append(line);
 foot.append(make('strong','code',code));
 if(actions&&name&&classCode(name)!==classCode(code))foot.append(make('span','name',name));
 foot.append(make('span','detail',schedule.length===7?'Every day':schedule.map(i=>days[i]).join(' · ')||'Days unset'));
 open.append(foot,portrait);
 const area=make('div','card-main');area.append(open);tile.append(area);
 if(actions&&!actions.adding){
  const count=Array.isArray(students)?students.filter(s=>s.active!==false).length:students;
  const label=Number.isInteger(count)?count+' student'+(count===1?'':'s'):'Roster';
  const edit=control('roster',label,()=>actions.roster(c),'people');
  edit.setAttribute('aria-label','Edit roster for '+code+' · '+label);
  edit.append(icon('edit'));
  const routes=make('div','routes');
  for(const [key,text,symbol] of [['castle','Castle','castle'],['pets','Pets & eggs','pet'],['preview','Student view','eye']]){
   const b=control(key,text,()=>actions[key](c),symbol);
   b.setAttribute('aria-label',text+' · '+code);routes.append(b)
  }
  area.append(edit);
  if(actions.lessons){
    const daily=control('daily','Open lesson',()=>actions.lessons(c),'teacher')
    daily.setAttribute('aria-label','Open lesson · '+code)
    tile.append(daily)
  }
  tile.append(routes)
 }
 return tile
}
function practicePanel(){
 const panel=make('section','practice'),label=make('div','practice-title');
 panel.setAttribute('aria-label','Practice with sample students');
 label.append(make('strong','practice-heading','Practice'),make('small','sample','Sample students only'));
 panel.append(label,control('trial','Class courtyard','#practice','teacher'),control('trial','Pets & eggs','#pets','pet'),control('trial','Student preview','#practice-student','eye'));
 return panel
}
function roles(){
 const area=make('div','roles');
 for(const [slug,title,subtitle,pet] of [
  ['teacher','Open courtyard','Give points and see your class.',2],
  ['student','Student sign-in','Meet my pet',0]
 ]){
  const choice=control('role','', '#'+slug),copy=make('span','copy');
  choice.dataset.pet=pet;
  copy.append(make('strong','role-title',title),make('span','subtitle',subtitle));
  choice.append(art(pet),copy);area.append(choice)
 }
 return area
}
function editDays(host,items,done){
 const dialog=make('dialog','schedule'),body=make('div','selections'),foot=make('div','actions');
 dialog.setAttribute('aria-label','Class days');
 dialog.append(make('h2','s-title','Class days'),make('p','note','Suggested days follow the class code. Save changes on this browser only. Today follows Seoul time.'),body,foot);
 const lines=[];
 for(const {code} of items){
  if(!classCode(code))continue;
  const group=make('fieldset','weekday'),inputs=[];
  group.append(make('legend','legend',code));
  days.forEach((day,i)=>{
   const input=make('input','check'),label=make('label','date');
   input.type='checkbox';input.checked=times(code).includes(i);inputs.push(input);
   label.append(input,make('span','day',day));group.append(label)
  });
  body.append(group);lines.push({code:classCode(code),inputs})
 }
 const apply=control('primary','Save days',()=>{
  for(const {code,inputs} of lines)meetings[code]=days.map((_,i)=>i).filter(i=>inputs[i].checked);
  const saved=saveDays();
  dialog.close();done(saved?'Class days saved on this device.':'Class days changed for this visit only.')
 });
 foot.append(control('minor','Cancel',()=>dialog.close()),apply);
 host.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
}
export function dashboard(list,actions){
 const live=!!actions,items=[...list],welcome=!live&&!items.length;
 const dashboard=make('section','dashboard'),bar=make('div','bar'),container=make('div','wrap'),row=make('div','heading'),title=make('h1','title','My classes');
 const grid=make('div','grid'),tools=make('div','tools'),footer=make('div','footer'),filters=make('div','filters');
 if(live){
  const order=c=>{const j=pinned.indexOf(classCode(c.code));return j<0?Infinity:j};
  items.sort((a,b)=>order(a)-order(b))
 }
 dashboard.dataset.mode=welcome?'welcome':live?'live':'shortcuts';
 const buttons=make('div','bar-actions');
 buttons.append(control('activities','Word activities',actions?.onPlay||openPlay,'grid'));
 if(!actions?.adding)buttons.append(control('share','Class sign-in QR',()=>openShare({codes:items.map(c=>c.code)}),'qr'));
 bar.append(mark(),buttons,document.createElement('spark-sound'));
 if(live)bar.append(control('link','Refresh',actions.refresh),control('link','Sign out',actions.logout));
 else if(!welcome)bar.append(control('link','Student sign-in','#student','student'),control('primary','Teacher sign-in','#teacher','teacher'));
 const group=make('div','heading-group'),heading=make('div','eyebrow');
 function label(){
  heading.textContent=live?'Teacher workspace':welcome?'SPARK Academy':pinned.length&&items.every(c=>pinned.includes(c.code))?'Saved shortcuts · Sign in to open':'Class shortcuts · Sign in to open'
 }
 label();
 if(welcome)title.textContent='Enter the castle';
 group.append(heading,title);row.append(group,tools);
 if(items.length){
  title.append(make('span','total',String(items.length)));
  tools.append(control('soft',actions?.adding?'Cancel':'Add students',live?actions.addStudents:'#add-students',actions?.adding?null:'add'));
 }
 if(!welcome&&!actions?.adding)tools.append(control('primary','Add a class',live?actions.addClass:'#add-class','plus'));
 const summary=make('span','note');summary.setAttribute('role','status');
 container.append(row);
 if(welcome)container.append(roles());
 if(!live)container.append(practicePanel());
 if(actions?.adding)container.append(make('p','choose','Choose a class to add students.'));
 let onlyToday=!!live&&!actions?.adding&&items.some(c=>times(c.code).includes(today()));
 const find=make('input','search');
 find.type='search';find.placeholder='Find a class';find.setAttribute('aria-label',find.placeholder);find.oninput=()=>draw();
 const all=control('filter','All classes',()=>{onlyToday=false;draw()}),tm=control('filter','Today',()=>{onlyToday=true;draw()});
 if(items.length){
  const edit=control('dates','Class days',()=>editDays(dashboard,items,msg=>draw(msg)));
  filters.append(all,tm,summary);
  if(items.length>6)filters.append(find);
  filters.append(edit);
  container.append(filters)
 }
 let optionsRefresh;
 function draw(msg=''){
  const day=today(),match=items.filter(c=>(!onlyToday||times(c.code).includes(day))&&[c.code,c.name].some(s=>String(s||'').toLowerCase().includes(find.value.trim().toLowerCase())));
  grid.replaceChildren();
  all.setAttribute('aria-pressed',String(!onlyToday));tm.setAttribute('aria-pressed',String(onlyToday));
  tm.lastChild.textContent='Today · '+items.filter(c=>times(c.code).includes(day)).length;
  if(msg&&typeof optionsRefresh==='function')optionsRefresh();
  summary.textContent=msg||(find.value?match.length+' found':onlyToday?'Usual class days · Seoul':'');
  match.forEach(c=>grid.append(tile(c,actions,day)));
  if(items.length&&!match.length){
   const empty=make('div','empty',find.value?'No matching classes.':'No classes scheduled today.');
   empty.append(control('soft','Show all classes',()=>{find.value='';onlyToday=false;draw();all.focus()}));grid.append(empty)
  }
  if(!items.length&&live)grid.append(make('p','empty','Create your first class to start giving Sparkles.'));
  grid.dataset.size=String(Math.min(6,match.length))
 }
 draw();
 if(!live){
  footer.append(control('minor','Castle preview','./castle.html?v=19','castle'));
  if(welcome)footer.append(control('minor','Add a class','#add-class','plus'))
 }
 if(items.length){
  const device=make('div','device');
  function options(){
   device.replaceChildren();
   if(!pinned.length||items.some(c=>!pinned.includes(c.code)))device.append(control('minor','Remember class codes',()=>{
    const ok=pinClasses(items.map(c=>c.code));options();label();summary.textContent=ok?'Class codes saved on this browser.':'Available for this visit only.'
   }));
   if(pinned.length||visit.length||Object.keys(meetings).length)device.append(control('minor','Clear shortcuts',()=>{
    if(!confirm('Clear all class shortcuts and saved class days on this browser? Your school classes will stay unchanged.'))return;
    visit=[];meetings=Object.create(null);const ok=saveDays(),cleared=pinClasses([]);
    if(!ok||!cleared){summary.textContent='Storage unavailable. Check your browser settings.';return}
    if(live){label();options();draw('Device preferences cleared.')}
    else{history.replaceState(null,'',location.pathname+location.search+'#classes');dashboard.replaceWith(classHome('classes'))}
   }))
  }
  optionsRefresh=options;options();footer.append(device);
  const watch=new MutationObserver(()=>{if(!dashboard.isConnected){clearInterval(timer);watch.disconnect()}});
  const timer=setInterval(()=>{if(!dashboard.isConnected){clearInterval(timer);watch.disconnect();return}
   if(last!==today()){last=today();draw()}
  },60000);
  let last=today();
  queueMicrotask(()=>{if(dashboard.parentNode)watch.observe(dashboard.parentNode,{childList:true})})
 }
 container.append(grid,footer);dashboard.append(bar,container);return dashboard
}
export function classHome(hash){
 if(hash.startsWith('classes/')){
  const codes=hash.slice(8).split(',').map(readCode);
  if(codes.length&&codes.length<=100&&codes.every(Boolean)){
   visit=clean(codes.some(c=>pinned.includes(c))?[...codes,...pinned]:codes)
  }
 }
 return dashboard((visit.length?visit:pinned).map(code=>({code})))
}

// Consider only the currently authorized list. An explicit portal selection wins.
export function homeClass(rows){
 let last=''
 try{last=sessionStorage.getItem('sparkade-last-room')}catch{}
 const active=rows.filter(c=>c.students!==0),list=active.length?active:rows
 return list.find(c=>classCode(c.code)===last)||list.find(c=>times(c.code).includes(today()))||list[0]
}
export function rememberClass(code){
 try{sessionStorage.setItem('sparkade-last-room',classCode(code))}catch{}
}
