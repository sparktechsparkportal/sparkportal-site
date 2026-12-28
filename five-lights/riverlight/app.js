import * as art from './art.js?rooms=4'
import {decks} from '../aurora/decks.js'
import {mount as world,weather} from './lands.js'
import {practiceJourney} from './voyage.js?story=5'
import {ceremony} from './ceremony.js?court=3'
import {journey,music} from './trail.js?court=4'
import {showPass} from './courtyard.js?rooms=3'
import {isSolved,resetMission} from './mission.js'
const $=id=>document.getElementById(id)
const {icon,hero,pet,skills,houses,letters}=art
const student=new URLSearchParams(location.search).has('student')
if(student&&!location.hash)location.replace(new URL('./phone.html',location.href))
const storageKey='sparkade.riverlight.v1.'+(student?'pupil':'class')
const modes=['rally','comet','heist','dragon','bolt','mystery'].map((id,i)=>({id,name:['Skyway Rally','Comet Drop','Crown Heist','Dragon’s Dare','Bolt Clash','The Silent Bell'][i]}))
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fresh=()=>{
 const players=Array.from({length:10},(_,id)=>{
  const stage=-1,peak=0,house=null
  return {id,name:'Seat '+(id+1),house,avatar:id,pet:id%5,stage,balance:peak,peak,lights:Object.fromEntries(skills.map((s,i)=>[s,stage>0?1+((id*2+i)%7):0])),
   memories:stage<0?[]:[{text:'Joined '+houses[house].name+' and received a companion egg.',at:Date.now()}],style:{},care:{},notes:{},discoveries:[]}
 })
 return {version:1,serial:0,selected:0,size:5,present:players.map(p=>p.id<5),teams:[[0,1,2,3,4]],classCode:'5-3CM2',date:'2027-01-11',deck:0,players,mode:'rally',round:null,teacher:{},turns:players.map(()=>0),coverage:[],receipts:{},daily:{},view:student?'home':'trail',sound:true,time:'auto',season:'auto',light:false}
}
let state=fresh(),locked=false,volatile=false,frameId=0,snapshot=''
const valid=s=>s&&s.version===1&&s.players?.length===10&&s.players.every((p,i)=>p.id===i&&p.name===('Seat '+(i+1))&&(!p.house||letters.includes(p.house))&&Number.isInteger(p.stage)&&p.stage>=-1&&p.stage<=5&&Array.isArray(p.memories))&&s.players[s.selected]&&s.size>=1&&s.size<=10&&Array.isArray(s.teams)&&Array.isArray(s.present)&&decks[s.deck]
function warn(text){$('saveState').textContent=text;$('saveState').hidden=!text}
try{
 const data=localStorage.getItem(storageKey)
 if(data){let old=JSON.parse(data);if(!valid(old))throw Error();state=old;snapshot=data}
}catch{locked=true;warn('Temporary practice · Progress is only available in this tab.')}
function conflict(){
 if(locked)return
 locked=true;frameId++
 const stop=cleanup;cleanup=null;stop?.()
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 warn('Progress changed in another tab. Reload before continuing.')
 $('screen').inert=true;$('dock').inert=true;$('crown').inert=true
 const button=document.createElement('button');button.textContent='Reload';button.onclick=()=>location.reload();$('saveState').append(button);button.focus()
}
function save(){
 if(locked||view==='finale-preview')return false
 try{
  const other=localStorage.getItem(storageKey)
  if((other||'')!==snapshot){conflict();return false}
  if(snapshot===JSON.stringify(state))return true
  state.serial++;try{const data=JSON.stringify(state);localStorage.setItem(storageKey,data);snapshot=data}catch(e){state.serial--;throw e}
  if(volatile){warn('');volatile=false}
  return true
 }catch{volatile=true;warn('Temporary practice · Changes could not be saved on this device.');return false}
}
addEventListener('storage',e=>{if((e.key===storageKey||e.key===null)&&e.newValue!==snapshot)conflict()})
addEventListener('pageshow',e=>{if(e.persisted&&!locked)save()})
const player=()=>state.players[state.selected]
function memory(p,text){p.memories.unshift({text:String(text),at:Date.now()});p.memories.length=Math.min(100,p.memories.length)}
function xp(i,skill,source='vocabulary',amount=1){
 const p=state.players[i]
 if(!p||!skills.includes(skill)||![-1,1].includes(amount)||!state.present[i])return false
 const key=[state.classCode,state.date,source,i,skill].join('|')
 const row=state.receipts[key]??={earned:false,repair:false,used:false}
 if(amount<0){
  if(row.used||skill!=='Speak'||p.lights.Speak<=0)return false
  row.repair=true;row.used=true;p.lights[skill]--
 }else{
  if(row.repair){row.repair=false;p.lights[skill]++;memory(p,'A complete sentence restored your Speak point.')}
  if(!row.earned){row.earned=true;p.lights[skill]++;memory(p,'+1 '+skill+' XP · '+(source==='vocabulary'?'Speaking Activities':source))}
  else {save();return false}
 }
 save();return true
}
let aCtx
function chime(cue='tap'){
 if(!state.sound)return
 try{
  const c=aCtx??=new AudioContext()
  if(c.state==='suspended')c.resume()
  const t=c.currentTime,len=cue==='tap'?.09:.38
  for(let i=0;i<(len<.1?1:2);i++){
   let o=c.createOscillator(),g=c.createGain()
   o.frequency.value=({magic:820,good:590,egg:860,undo:350,tap:490}[cue]||550)*(i?2.004:1)
   o.frequency.exponentialRampToValueAtTime(o.frequency.value*(cue==='undo'?.6:1.09),t+len)
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.048/(1+i*2),t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+len)
   o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+len+.03)
  }
 }catch{}
}
const daily=()=>state.daily[state.date]??={dojo:0,solved:[],attempts:[],caseIndex:0,checkpoints:[]}
let timer,cleanup,view='home',stack=[]
function toast(text){$('toast').textContent=text;$('toast').classList.add('shown');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('shown'),2800)}
function immersive(on){document.body.classList.toggle('immersive',!!on)}
function pick(i){if(Number.isInteger(i)&&i>=0&&i<state.size){state.selected=i;save();chrome()}}
const present=()=>state.players.map(x=>x.id).filter(i=>i<state.size&&state.present[i])
async function printLetters(week,roster){
 if(student)return
 const n=frameId
 try{
  const letters=await import('./letters.js')
  if(n===frameId)await letters.printLetters(api,week,roster)
 }catch{toast('Could not open the printer. Please try again.')}
}
function resetEvents(){
 resetMission()
 try{sessionStorage.removeItem('sparkade.riverlight.cup.runaway.v1')}catch{}
}
const api={...art,state,resetMission:resetEvents,printLetters,showPass:(...args)=>showPass(api,...args),student,daily,fresh,music,modes,decks,escape,player,pick,save,chime,memory,xp,toast,go,present,immersive,settings:()=>choose('settings'),refresh:()=>go(view,true),back}
function chrome(){
 const p=player(),home=view==='home'
 $('crown').innerHTML=`<div class="au-brand">${home?'':`<button class="au-round" data-top="back" aria-label="Back">${icon('left')}</button>`}<button data-top="home" aria-label="SPARKADE home"><img src="../aurora/wordmark.webp" alt="SPARKADE"></button></div>
 <div class="au-console"><span class="au-demo">5-3CM2 · Practice<span class="au-long"> · ${locked||volatile?'This tab':'This device'}</span></span>
 ${student?'':`<button data-top="seats" aria-label="Choose a practice seat">${hero(p,34)}${p.name}</button>`}
 <button class="au-round" data-top="settings" aria-label="Sound, scenery and practice settings">${icon('settings')}</button></div>`
 const links=[...(!student?[['trail','Courtyard','team']]:[]),['home','Traveler','home'],['map','World','map'],['pet','Pet','pet'],['activities','Activities','play'],student?['journal','Journal','book']:['teacher','Class','award']]
 const aim=['pet','room','wardrobe','market','hatch','journal'].includes(view)?view==='journal'&&student?'journal':'pet':['library','garden','observatory','hall','crossing'].includes(view)?'map':view
 $('dock').innerHTML=links.map(([id,label,art])=>`<button data-nav="${id}" ${id===aim?'aria-current="page"':''}>${icon(art)}<span>${label}</span></button>`).join('')
}
function choose(which){
 const p=player(),d=$('choice')
 d.innerHTML=`<div class="au-dialog"><div class="au-dialog-head"><h2 id="au-dialog-title">${which==='seats'?'Choose a seat':'Practice settings'}</h2><button class="au-round" data-tool="close" aria-label="Close">${icon('close')}</button></div>`+
 (which==='seats'?`<p>Each seat has its own house, egg and journal on this device.</p><div class="au-seats">${state.players.slice(0,state.size).map(x=>`<button data-seat="${x.id}" aria-pressed="${x.id===p.id}">${hero(x,50)}<span>${x.name}<small>${x.house?houses[x.house].name:'Choose a house'}</small></span>${x.house?pet(x,49):icon('right')}</button>`).join('')}</div>`:
 `<p>This is a sample classroom. Your school account and records stay separate.</p>
 <button class="au-row" data-tool="sound">${icon(state.sound?'sound':'mute')} Music &amp; effects <strong>${state.sound?'On':'Off'}</strong></button>
 <button class="au-row" data-tool="light">${icon('sparkle')} Light mode · Less motion <strong>${state.light?'On':'Off'}</strong></button>
 <label class="au-row">${icon('sun')} Sky<select data-env="time">${['auto','morning','day','sunset','night'].map(x=>`<option value="${x}" ${x===state.time?'selected':''}>${x==='auto'?'Seoul time':x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>
 <label class="au-row">${icon('moon')} Season<select data-env="season">${['auto','spring','summer','autumn','winter'].map(x=>`<option value="${x}" ${x===state.season?'selected':''}>${x==='auto'?'Seoul season':x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>
 <p>Practice progress stays in this browser while site data is available. A shared device is visible to everyone who uses it. Use numbered seats only.</p>
 ${student?'':'<a class="au-mini" href="./my.html" target="_blank" rel="noopener">Student school sign-in</a>'}`)+`</div>`
 d.setAttribute('aria-labelledby','au-dialog-title');if(!d.open)d.showModal()
}
$('choice').onclick=e=>{
 const b=e.target.closest('button')
 if(e.target===$('choice')||b?.dataset.tool==='close')return $('choice').close()
 if(!b)return
 if(b.dataset.seat!=null){$('choice').close();pick(+b.dataset.seat);stack=[];go(view==='trail'?'trail':'home',true);return}
 if(['sound','light'].includes(b.dataset.tool)){
  state[b.dataset.tool]=!state[b.dataset.tool];if(b.dataset.tool==='sound')music(state,state.sound?'resume':'mute');save();chime();weather(api);choose('settings')
 }
}
$('choice').onchange=e=>{if(['season','time'].includes(e.target.dataset.env)){state[e.target.dataset.env]=e.target.value;save();weather(api)}}
$('choice').addEventListener('close',()=>{if(['home','map','sort','reveal','garden','crossing'].includes(view))go(view,true)})
$('crown').onclick=e=>{const k=e.target.closest('button')?.dataset.top;if(k==='back')back();else if(k==='home')go(student?'home':'trail');else if(k)choose(k)}
$('dock').onclick=e=>{const k=e.target.closest('button')?.dataset.nav;if(k)go(k)}
function back(){go(stack.pop()||(student?'home':'trail'),true)}
const petViews=['pet','hatch','market','room','journal','wardrobe']
const core=['welcome','ceremony','portrait','flight','trail','recap','boarding','guide','vault','return']
const routes=[...core,'mission','finale-preview','starlight','cup','home','sort','reveal','map','library','garden','observatory','hall','crossing','activities','teacher',...petViews]
async function go(next='home',replace=false,fromBrowser=false){
 if($('screen').inert)return
 if(!routes.includes(next)||student&&(next==='teacher'||['mission','starlight','finale-preview','cup'].includes(next)||core.includes(next)))next='home'
 if(next==='starlight'&&!isSolved())next='mission'
 if(next==='welcome')next='trail'
 const advance=!replace&&view!==next
 if(advance){if(next==='home'||next==='trail')stack=[];else stack.push(view);if(stack.length>24)stack.shift()}
 if(!fromBrowser)try{
  const target=location.pathname+location.search+'#'+next
  history[advance?'pushState':'replaceState']({aurora:next},'',target)
 }catch{}
 const id=++frameId
 if(['activities','vault','trail','guide','teacher','ceremony','mission','cup','finale-preview','starlight'].includes(next))music(state,'fade');if(view!==next){clearTimeout(timer);$('toast').classList.remove('shown')}
 if(cleanup)cleanup()
 cleanup=null;immersive(false)
 if($('choice').open)$('choice').close()
 view=next;document.body.dataset.page=view
 if(view!=='finale-preview'){state.view=view;save()}
 if(id!==frameId)return
 chrome();weather(api)
 const root=$('screen')
 root.replaceChildren();window.scrollTo(0,0)
 try{
  const part=view==='finale-preview'?'starlight':petViews.includes(view)?'pet':['teacher','activities','vault','mission','starlight','cup'].includes(view)?view:''
  let render=view==='sort'&&!api.student&&!player().house&&player().stage<0?practiceJourney:core.includes(view)?journey:['sort','reveal'].includes(view)?ceremony:world
  if(part){
   root.innerHTML='<div class="au-loading">Opening…</div>'
   if(!document.getElementById('css-'+part)){const link=document.createElement('link');link.id='css-'+part;link.rel='stylesheet';link.href=(['vault','mission','starlight','cup'].includes(part)?'./':'../aurora/')+part+'.css'+(part==='vault'?'?rooms=4':'');document.head.append(link)}
   render=(await import((part==='teacher'?'../aurora/':'./')+part+'.js'+(part==='pet'?'?court=3':['vault','starlight'].includes(part)?'?rooms=4':''))).mount
  }
  if(id!==frameId)return
  root.replaceChildren();cleanup=render(root,api,view)
  document.title=({ceremony:'House ceremony',mission:'The Missing Star',starlight:'The Clock Room',cup:'House Cup',portrait:'My traveler',flight:'First flight',trail:'5-3CM2 · Courtyard',vault:'Word Detective',recap:'Flight journal',sort:'House ceremony',reveal:'Your house',home:'The Five Houses'}[view]||view[0].toUpperCase()+view.slice(1))+' · SPARKADE'
 }catch(err){
  console.error(err)
  root.innerHTML='<div class="au-loading"><p>This room could not load. Your seat is still here.</p><button class="au-primary">Try again</button><a href="./">Courtyard</a></div>'
  root.querySelector('button').onclick=()=>go(view,true)
 }
}
art.watchArt()
document.addEventListener('visibilitychange',()=>{if(document.hidden)music(state,'pause')})
window.addEventListener('pagehide',()=>music(state,'pause'))
document.addEventListener('pointerdown',()=>{if(state.sound)music(state,'wake')},{capture:true})

const start=location.hash.slice(1)
if(!student||start)go(routes.includes(start)?start:student?'home':daily().closed?'return':'trail',true)
window.addEventListener('popstate',e=>{
 const target=e.state?.aurora||location.hash.slice(1)||(student?'home':'trail')
 if(stack.at(-1)===target)stack.pop();else stack=[]
 go(target,true,true)
})
window.addEventListener('pagehide',()=>{if(!locked)save()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)weather(api)})
setInterval(()=>{if(!document.hidden)weather(api)},60000)
