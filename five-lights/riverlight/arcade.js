// The arcade has no school client and never reads a session or a real roster.
// For school changes, open the separate, verified My Classes page.
import {icon,pet,egg,crest,letters,petNames,hero,watchArt} from './art.js'
import {decks} from '../aurora/decks.js'
import {modes} from './activities.js?rooms=5'
import {openEvent} from './events.js?rooms=6'
import {bonusForm} from './bonus-form.js'
import {lanterns} from './spells.js'

const root=document.getElementById('screen'),desk=document.getElementById('desk')
const offline=!!window.SPARKADE_OFFLINE
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(id,title,style='rl-btn')=>`<button type="button" class="${style}" data-play="${id}">${title}</button>`
const kids=Array.from({length:10},(_,i)=>({name:'Seat '+(i+1),pet:i%5,stage:-1,balance:0}))
const qp=new URLSearchParams(location.search)
let size=/^(?:[1-9]|10)$/.test(qp.get('seats'))?+qp.get('seats'):5
let deck=0,sound=true,active=null,view='arcade',selected=0,example=0
const seats=()=>kids.slice(0,size)
const players=()=>seats().map((p,i)=>i)
const label=i=>'Seat '+(i+1)
const opts=()=>kids.map((_,i)=>`<option value="${i+1}" ${size===i+1?'selected':''}>${i+1} player${i?'s':''}</option>`).join('')
const count=()=>`<label class="play-select">${icon('team')}<select aria-label="Players" data-size>${opts()}</select></label>`
function popup(title,html){
 desk.innerHTML=`<section class="au-dialog"><header class="au-dialog-head"><h2 id="play-title">${escape(title)}</h2>${btn('close',icon('close')+'<span>Close</span>','play-x')}</header>${html}</section>`
 if(!desk.open)desk.showModal()
 desk.scrollTop=0
}
function close(){if(desk.open)desk.close();desk.replaceChildren()}
function reset(page){
 close();active?.();active=null;view=page
 document.body.dataset.page=page;document.body.className='immersive'
 window.scrollTo(0,0)
}
function header(){
 return `<header class="play-bar">${btn('home','<img src="assets/wordmark.webp" alt="SPARKADE">','play-logo')}
 <nav aria-label="Main">${btn('home','Arcade',view==='arcade'?'is-here':'')}
 ${offline?btn('yard','Practice class',view==='yard'?'is-here':''):'<a href="riverlight/classes.html">My classes</a><a href="riverlight/classes.html?lesson=1">Lessons</a>'}</nav>
 <div class="play-settings">${count()}<button type="button" class="play-audio" aria-label="Sound" aria-pressed="${sound}" data-play="sound">${icon(sound?'sound':'mute')}</button></div></header>`
}
function home(){
 reset('arcade')
 const games=modes.map(([title,sub],i)=>btn('mode'+i,`<div class="ar-art ar-m${i}" aria-hidden="true">${i?'':'<img src="sky/activities/mint.webp" alt="">'}</div><strong>${escape(title)}</strong>`,'play-card')).join('')
 root.innerHTML=`<div class="play-shell">${header()}
 <section class="play-feature">
 <div class="play-copy"><div class="play-kicker">${icon('sparkle')} Speaking game</div>
 <h1>Word Detective</h1>
 <p>Give five clues without saying the forbidden words. Can your detective solve the case?</p>
 <div class="play-row">${btn('vault',icon('play')+' Play now','au-primary')}${btn('rules',icon('book')+' How to play','play-guide')}</div></div>
 <div class="play-mascot" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i>${pet({pet:0,stage:1},360,1)}</div>
 </section>
 <section class="play-library"><div class="play-heading"><h2>Vocabulary games</h2>
 <label class="play-select">${icon('book')}<select aria-label="Vocabulary deck" data-deck>${decks.map((v,i)=>`<option value="${i}" ${i===deck?'selected':''}>${escape(v.name)}</option>`).join('')}</select></label></div>
 <div class="play-grid auArc">${games}</div></section>
 <footer class="play-bottom">
 ${offline?btn('bonus',icon('sparkle')+' Give Sparkles','play-fast'): `<a class="play-fast" href="riverlight/classes.html?manage=1&open=bonus">${icon('sparkle')} Give Sparkles</a>
 <a class="play-fast" href="riverlight/classes.html?manage=1&open=pets">${icon('egg')} Pets &amp; eggs</a>`}
 ${btn('yard',icon('pet')+' Practice courtyard','play-fast')}
 ${offline?'':`<details class="play-more play-fast"><summary>More ${icon('plus')}</summary><div>
 <a href="./#student">Student sign-in</a><a href="./#teacher">Teacher courtyard</a><a href="./#classes">Class shortcuts</a><a href="riverlight/">Riverlight story</a></div></details>`}
 <small>${offline?'Practice only · Changes reset on reload':'Arcade scores stay in this tab.'}</small></footer></div>`
}
function launch(index){
 reset('arcade')
 const detective=index===-1
 // Separate a paused round from other games, decks and group sizes.
 const scope=size.toString(16).padStart(64,'0')
 try{
  active=openEvent(root,{mode:detective?'vault':'activities',code:'ARCADE',players:seats(),present:players(),scope,sound,
   portrait:(i,px)=>crest(letters[i%5],px),arcade:{index:Math.max(0,index),deck,offline},
   onLeave:home,onAttendance:()=>{
    home()
    popup('Players',`<p>Number the players from 1. Choose how many are here.</p>${count()}${btn('restart'+(index+1),'Return to game','au-primary')}`)
   }})
 }catch{home();popup('Game unavailable','<p>Reopen the arcade to try again.</p>')}
}
function courtyard(note=''){
 reset('yard')
 root.innerHTML=`<div class="play-shell play-yard">${header()}
 <section class="play-welcome"><div class="play-kicker">Practice only · No school records</div><h1>Practice courtyard</h1>
 <p role="status">${escape(note||'Give everyone 10 Sparkles, then choose an egg for each player.')}</p></section>
 <div class="play-seats" style="--cols:${size<=5?size:Math.ceil(size/2)}">${seats().map((p,i)=>btn('seat'+i,`<span class="play-pair">${hero({avatar:i},144)}${p.stage>=0?pet(p,98):''}</span>
 <span class="play-tag">${p.name} · ${icon('sparkle')} ${p.balance}</span><span class="play-label">${p.stage>0?petNames[p.pet]:p.stage===0?'Hatch egg':p.balance>=10?'Choose egg':'No egg yet'}</span>`,'play-seat')).join('')}</div>
 <div class="play-row">${btn('bonus',icon('sparkle')+' Give Sparkles','au-primary')}${btn('pets',icon('egg')+' Pets & eggs')}${btn('peek',icon('pet')+' Meet all pets')}</div>
 <div class="play-bottom">${btn('home',icon('left')+' Arcade','play-fast')}${btn('reset','Reset practice','play-fast')}<small>Changes last until you reload.</small></div></div>`
}
function award(){
 if(view!=='yard')courtyard()
 bonusForm({popup,title:'Courtyard',names:seats().map(p=>p.name),reasons:[],practice:true,send:(ids,n)=>{
  for(const i of ids)kids[i].balance+=n
  courtyard('+'+n+' for '+(ids.length===size?'everyone':ids.map(label).join(', '))+'.')
  lanterns()
  if(ids.some(i=>kids[i].balance>=10&&kids[i].stage<0))nursery(ids.find(i=>kids[i].balance>=10&&kids[i].stage<0))
 }})
}
function nursery(i){
 selected=i??seats().findIndex(p=>p.stage===0||p.balance>=10&&p.stage<0)
 if(selected<0)selected=0
 const p=kids[selected]
 const gallery=letters.map((key,k)=>btn('egg'+k,egg(key,64)+'<span>'+petNames[k]+'</span>','play-egg')).join('')
 popup('Pets & eggs',`<div class="play-nest"><label>Practice player <select data-seat>${seats().map((s,j)=>`<option value="${j}" ${j===selected?'selected':''}>${s.name} · ${s.balance} Sparkles</option>`).join('')}</select></label>
 ${p.stage>0?pet(p,182,2)+'<h3>'+petNames[p.pet]+'</h3>'+btn('close','Back to courtyard','au-primary'):
 p.stage===0?egg(letters[p.pet],150)+'<h3>'+petNames[p.pet]+'</h3>'+btn('hatch','Hatch egg','au-primary'):
 p.balance<10?'<p>Earn '+(10-p.balance)+' more Sparkles to unlock a free egg.</p>'+btn('bonus','Give Sparkles','au-primary'):
 '<p>Choose a free egg. You keep all your Sparkles.</p><div class="play-eggs">'+gallery+'</div>'}
 ${btn('peek','Meet all five pets','au-mini')}</div>`)
}
function preview(i=0,stage=1){
 example=i
 popup('Meet the pets',`<div class="play-nest">${pet({stage,pet:i,house:letters[i]},200,stage===1?1:0)}<h3>${petNames[i]}</h3>
 <div class="play-stages">${['Egg','Hatch','25','50','75','100'].map((v,k)=>btn('stage'+k,v,stage===k?'chosen':'')).join('')}</div>
 <p>See how each companion grows with Sparkles.</p><div class="play-eggs">${letters.map((k,j)=>btn('see'+j,pet({pet:j,stage:1},70)+'<span>'+petNames[j]+'</span>','play-egg')).join('')}</div>${btn('close','Back to courtyard','au-mini')}</div>`)
}
function action(e){
 const b=e.target.closest('[data-play]')
 if(!b||!b.isConnected||b.disabled)return
 const id=b.dataset.play,n=Number(id.match(/\d+$/)?.[0])
 if(id==='close')return close()
 if(id==='sound'){sound=!sound;b.setAttribute('aria-pressed',sound);b.innerHTML=icon(sound?'sound':'mute');return}
 if(id==='home')return home()
 if(id==='vault')return launch(-1)
 if(id.startsWith('mode'))return launch(n)
 if(id.startsWith('restart'))return launch(n-1)
 if(id==='rules')return popup('Word Detective',`<ol class="play-rules"><li>Choose a detective. Have them turn away from the screen.</li><li>Take turns describing the highlighted word in a full sentence. No spelling, pointing or saying the word. With one player, the teacher gives clues.</li><li>The detective answers in a full sentence. The teacher checks each of the five answers.</li><li>Use all five words in one sentence for 5 game XP, or try a sixth word for double XP.</li></ol>${btn('vault','Play now','au-primary')}`)
 if(id==='yard')return courtyard()
 if(id==='bonus')return award()
 if(id==='pets')return nursery()
 if(id==='peek')return preview()
 if(id.startsWith('see'))return preview(n)
 if(id.startsWith('stage'))return preview(example,n)
 if(id.startsWith('seat'))return nursery(n)
 if(id.startsWith('egg')&&kids[selected].balance>=10&&kids[selected].stage<0){
  kids[selected].stage=0;kids[selected].pet=n;courtyard();return nursery(selected)
 }
 if(id==='hatch'&&kids[selected].stage===0){
  kids[selected].stage=1;courtyard(label(selected)+' hatched a '+petNames[kids[selected].pet]+'!')
  lanterns();return nursery(selected)
 }
 if(id==='reset')return popup('Reset practice?',`<p>This clears practice pets and Sparkles for every seat. Arcade games stay where you left them.</p>${btn('clear','Reset practice','au-primary')}`)
 if(id==='clear'){kids.forEach((p,i)=>Object.assign(p,{stage:-1,pet:i%5,balance:0}));courtyard()}
}
document.addEventListener('click',action)
document.addEventListener('change',e=>{
 const p=e.target
 if(p.matches('[data-size]')){
  size=Number(p.value)
  if(!desk.open)view==='yard'?courtyard():home()
  else document.querySelectorAll('[data-size]').forEach(x=>x.value=size)
 }else if(p.matches('[data-deck]'))deck=Number(p.value)
 else if(p.matches('[data-seat]'))nursery(Number(p.value))
})
watchArt()
if(qp.get('play')==='detective')launch(-1)
else if(qp.get('play')==='pets'){courtyard();preview()}
else if(qp.get('play')==='practice')courtyard()
else home()
