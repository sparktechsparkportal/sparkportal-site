import {letters,houses,petNames,icon,crest,hero} from './art.js'
import {ranking,order} from './ceremony.js?court=3'

// Local house badges are unrelated to rewards, balances and school access.
// A membership key follows a child across edits to a name or other seats.
export async function houseBook(cls,kids){
 const keys=await Promise.all(kids.map(async s=>{
  const bytes=new TextEncoder().encode(JSON.stringify(['riverlight:house:1',cls.classId,s.studentId]))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return 'riverlight.house.'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 }))
 return {
  read:i=>{try{const v=localStorage.getItem(keys[i]);return letters.includes(v)?v:null}catch{return null}},
  write:(i,v)=>{if(!keys[i]||!letters.includes(v))return false
    try{localStorage.setItem(keys[i],v);return localStorage.getItem(keys[i])===v}catch{return false}}
 }
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const chapters=['A letter on the lake','The little stowaway','The sky bridge','The living library','The bell above the clouds','The chamber of stars']
const story=[
 ['{name}, what do you wish you could do?',[
  'I’d sing a storm to sleep.','I’d learn to fly, even if I fell.','I’d find doors nobody else can see.','I’d step inside my favorite book.','I’d teach someone my best spell.']],
 ['A little bird won’t leave your boat. What would you do?',[
  'I’d ask it to sing with me.','I’d help it practice flapping its wings.','I’d look for a clue on its tiny ring.','I’d tell it a story about a brave bird.','I’d show it how to follow the stars.']],
 ['The last stone is gone. How would you cross?',[
  'I’d call for help across the valley.','I’d try building a bridge of vines.','I’d test for an invisible step.','I’d read the words on the last stone.','I’d show the bird how to tie a rope.']],
 ['A book opens to a page about you. What does it say?',[
  'I spoke up for a friend.','I tried again when it was hard.','I saw something everyone missed.','I made someone laugh with a story.','I taught a friend something new.']],
 ['{name}, the bell grants one wish. What would you wish for your class?',[
  'I wish everyone could speak without fear.','I wish we never gave up on each other.','I wish we could solve any mystery.','I wish our stories could come to life.','I wish we could share everything we know.']]
]
const echo=[
 ['The water hums your tune. A tiny voice sings back.','The boat lifts into the air. A passenger tumbles in.','You spot a hidden door in a tree. A bird flies out.','A feather slips out of your book. Its owner follows.','A tiny student lands on the boat for its first lesson.'],
 ['Your duet lifts the boat all the way to the clouds.','One flap. Two. The bird soars up to a broken bridge.','The map on its ring leads you high above the lake.','The little bird leads you to the bridge in your story.','The bird follows your star to a path in the sky.'],
 ['A giant oak bends down and carries you across.','The last vine turns into a root. You climb inside a tree.','The air holds your weight. Hidden stairs wind into a tree.','The last word opens a doorway inside an old oak.','The bird ties a perfect knot. You swing into a library.'],
 ['Your friend’s voice calls from a tower in the clouds.','At last, the ink turns into a silver staircase.','Between two letters you find a tiny silver bell.','Your laughter lifts the pages into the night sky.','Your friend teaches you a spell that turns pages into wings.'],
 ['A hundred quiet voices rise into the sky.','Five sparks keep glowing in the wind.','Five lights fit together like pieces of a puzzle.','The last page turns into a sky full of stars.','One star gives its light to four more.']
]
const spoken=['Tell us why you chose that power.','What would you say to the bird?','How would your idea work?','Tell us about a time you did that.','How could we make your wish come true?']
const action=(id,label,style='',extra='')=>`<button type="button" class="${style}" data-voyage="${id}" ${extra}>${label}</button>`
const tag=t=>`<div class="v-label">${t}</div>`
const lightTrail=()=>Array.from({length:30},(_,i)=>`<i style="--x:${(i*37+7)%99}%;--y:${(i*51+17)%95}%;--delay:${-(i%11)*.51}s;--glint:${2+i%4}px"></i>`).join('')
// Five points, one from each choice. The order gives every journey its own sky.
function sky(answers,k){
 if(answers.length!==5)return ''
 const pos=answers.map((letter,i)=>{
  const r=74+letters.indexOf(letter)*6,theta=Math.PI*(i*.4-.5)
  return [105+r*Math.cos(theta),105+r*Math.sin(theta)].map(x=>Math.round(x))
 })
 return `<svg class="v-constellation" viewBox="0 0 210 210" aria-hidden="true">
  <polygon points="${[0,2,4,1,3].map(i=>pos[i].join(',')).join(' ')}" fill="none" stroke="${houses[k].glow}" stroke-width="1" pathLength="100"/>
  ${pos.map(([x,y],i)=>`<g transform="translate(${x} ${y})" fill="${houses[answers[i]].glow}"><circle r="6" opacity=".36"/><path d="M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9" /></g>`).join('')}</svg>`
}
const mark=k=>`<span class="v-stone" style="--glow:${houses[k].glow}">${crest(k,36)}</span>`
export function voyage(root,{people,ids,portrait,sound=true,leave,setSound=()=>{},save,preview=false,practice}){
 let index=ids[0],phase=practice?'ask':'guests',choice=null,stored=true,gone=false,guard=0
 const drafts=new Map()
 let music,fx,volume
 function traveler(){return people[index]}
 function draft(){
  if(!drafts.has(index))drafts.set(index,{answers:[],custom:{}})
  return drafts.get(index)
 }
 if(practice){
  draft().answers=(traveler().answers||[]).slice(0,traveler().step||0).filter(k=>letters.includes(k)).slice(0,5)
  if(draft().answers.length===5){phase='houses';choice=letters.includes(traveler().pickHouse)?traveler().pickHouse:score().suggest}
 }
 function score(){
  const winners=ranking(draft().answers)
  return {winners,suggest:winners.length===1?winners[0]:null}
 }
 function soundscape(cue){
  if(gone||!sound||document.hidden)return
  if(practice){practice.tone(cue);return}
  try{
   if(!music){music=new Audio(new URL('riverlight.mp3',import.meta.url));music.loop=true}
   music.volume=cue==='welcome'?.54:.30
   if(cue==='welcome')music.currentTime=29
   music.play().catch(()=>{})
   if(!cue)return
   // Short glass and wind effects. Riverlight supplies the music.
   if(!fx){fx=new AudioContext();volume=fx.createGain();volume.gain.value=.11;volume.connect(fx.destination)}
   fx.resume().catch(()=>{})
   const len=cue==='welcome'?2.9:1.5
   for(const [n,ratio] of [1,2.43,4.28].entries()){
    const o=fx.createOscillator(),g=fx.createGain(),t=fx.currentTime+.025*n
    o.type='sine';o.frequency.value=(cue==='bell'?298:cue==='welcome'?391:729)*ratio
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.46/(n+1),t+.014)
    g.gain.exponentialRampToValueAtTime(.0001,t+len/(1+n*.33))
    o.connect(g);g.connect(volume);o.start(t);o.stop(t+len+.02)
   }
  }catch{}
 }
 function hush(){music?.pause();fx?.suspend().catch(()=>{})}
 function visibility(){if(document.hidden)hush();else if(music&&sound)soundscape()}
 const chapter=()=>phase==='guests'||phase==='intro'?0:phase==='ask'||phase==='edit'?draft().answers.length:5
 function view(){
  const p=traveler(),{answers,custom}=draft(),step=chapter()
  const prev=step?custom[step-1]?'Your answer wakes another light.':echo[step-1][letters.indexOf(answers[step-1])]:''
  const buddy=p.stage>0?'Your '+petNames[p.pet]+' hears a whisper on the lake.':p.stage===0?'Your egg glows in the moonlight.':'A golden letter floats across the lake.'
  const name=esc(p.name)
  const options=custom[step]||story[step]
  const line=phase==='intro'?buddy:phase==='guests'?'':phase==='welcome'?(answers.length===5?'Five answers. One new star in the sky.':'The castle remembers your light.'):prev||buddy
  const narrative=`<div class="v-scene"><div class="v-picture" style="--col:${step%3*50}%;--row:${step>2?100:0}%"></div><div class="v-fire">${lightTrail()}</div>
   ${phase==='welcome'?`<div class="v-sigil" style="--glow:${houses[p.house].glow}">${sky(answers,p.house)}${crest(p.house,195)}</div>`:''}
   <div class="v-caption">${tag(chapters[step])}<p>${esc(line)}</p></div></div>`
  const header=`<header>${action('leave',icon('left')+(preview?'Practice':practice?'Travelers':'Courtyard'))}${action('audio',icon(sound?'sound':'mute')+' Sound '+(sound?'on':'off'),'','aria-pressed="'+sound+'"')}</header>`
  let panel=''
  if(phase==='guests'){
   panel=tag((preview?'Practice · ':'')+'The Five Lights')+`<h1>The House<br><em>Ceremony</em></h1>
    <p>Whose letter shall we open?</p><div class="v-names">${ids.map(i=>action('call'+i,portrait(i,54)+esc(people[i].name)+(people[i].house?mark(people[i].house):icon('right')),'v-guest')).join('')}</div>
    <small>${preview?'Fictional travelers · Try any invitation.':'House badges stay on this browser. No awards are given.'}</small>`
  }else if(phase==='intro'){
   panel=tag('A letter for '+name)+`<h1>Dear ${name},</h1>
    <p>The castle has been waiting for you. A star is missing from its sky. You can bring it back with five answers that only you can give.</p>
    <div class="v-person">${portrait(index,165)}</div>
    ${action('open',answers.length?'Continue the journey':'Break the seal','au-primary')}
    ${action('guests','Call another traveler','v-link')}`
  }else if(phase==='ask'){
   const [q,a]=options
   panel=`<div class="v-path">${tag(name+' · '+(step+1)+' of 5')}<span>${letters.map((_,i)=>`<b class="${i<step?'on':i===step?'now':''}"></b>`).join('')}</span></div>
    <h1>${esc(q.replaceAll('{name}',()=>p.name))}</h1>
    <div class="v-options">${order(step,index).map((k,i)=>action('answer'+k,`<span>${i+1}</span>${esc(a[letters.indexOf(k)])}`,'v-answer','data-act="answer" data-val="'+k+'"')).join('')}</div>
    <p class="v-speak">${custom[step]?'Tell us why.':spoken[step]}</p>
    <footer>${action('prev',icon('left')+' Back','v-link')}${action('edit',icon('edit')+' Personalize','v-link')}</footer>`
  }else if(phase==='edit'){
   panel=tag('Teacher · '+name+' · '+(step+1)+' of 5')+`<h1>Ask your own question</h1>
    <form class="v-edit" autocomplete="off"><label>Question<input type="text" name="question" required maxlength="130" value="${esc(options[0].replaceAll('{name}',()=>p.name))}"></label>
    ${letters.map((k,i)=>`<label>${houses[k].name} · ${houses[k].trait}<input required maxlength="80" name="answer${i}" value="${esc(options[1][i])}"></label>`).join('')}
    <small>These words are for this traveler and this ceremony only.</small>
    <footer>${action('cancel','Cancel','v-link')}${action('restore','Original','v-link')}<button class="au-primary" type="submit">Use question</button></footer></form>`
  }else if(phase==='houses'){
   const {winners,suggest}=score(),h=houses[choice]
   panel=tag(name+' · The fifth light')+`<h1>${suggest?houses[suggest].name+' calls to you':'The stars are yours to choose'}</h1>
    <p>${suggest?houses[suggest].description:'Several houses saw their light in you.'} You can choose any house.</p>
    <div class="v-houses">${letters.map(k=>action('pick'+k,crest(k,72)+'<strong>'+houses[k].name+'</strong>'+(winners.includes(k)?'<small>Match</small>':''),'','data-act="choose" data-val="'+k+'" aria-pressed="'+(choice===k)+'"')).join('')}</div>
    <p class="v-motto">${h?h.motto:'Which crest feels like home?'}</p>
    ${action('join',h?'Join '+h.name:'Choose a crest','au-primary','data-act="join" '+(h?'':'disabled'))}
    ${action('prev',icon('left')+' Back','v-link')}`
  }else{
   const h=houses[p.house],next=ids.find(i=>i!==index&&!people[i].house)
   const best=answers.findIndex(k=>k===p.house)
   const phrase=best<0?null:(custom[best]||story[best])[1][letters.indexOf(p.house)]
   panel=tag('House '+p.house+' · '+h.trait)+`<h1>Welcome to <em>${h.name}</em>, ${name}.</h1>
    ${phrase?`<p class="v-quote">“${esc(phrase)}”</p>`:''}
    <div class="v-person">${portrait(index,163)}</div>
    <p>Everyone together</p><h2>“${esc(h.motto)}”</h2>
    ${typeof next==='number'?action('call'+next,'Next letter · '+esc(people[next].name),'au-primary'):action('leave',preview?'Finish practice':'Back to class','au-primary')}
    <footer>${action('guests','All travelers','v-link')}${action('restart','New journey','v-link')}</footer>
    ${stored?'':'<small>This badge lasts until you close the class.</small>'}`
  }
  return `<section class="v-stage v-${phase}">${header}${narrative}<article tabindex="-1">${panel}</article></section>`
 }
 function render(focus=true){
  if(gone)return
  root.innerHTML=view()
  if(focus){
   root.querySelector('article').focus({preventScroll:true})
   window.scrollTo(0,0)
  }
 }
 function update(){
  if(practice)practice.update(draft().answers.slice(),choice)
  render()
 }
 function apply(e){
  if(!e.target.matches('.v-edit'))return
  e.preventDefault()
  if(gone||phase!=='edit'||document.hidden)return
  const values=[...e.target.querySelectorAll('input')].map(i=>i.value.trim())
  if(values.some(v=>!v))return e.target.querySelectorAll('input')[values.findIndex(v=>!v)].focus()
  draft().custom[chapter()]=[values[0],values.slice(1)]
  phase='ask';render()
 }
 function click(e){
  const b=e.target.closest('button[data-voyage]')
  if(!b||!root.contains(b)||gone||b.disabled||document.hidden)return
  const id=b.dataset.voyage,d=draft(),a=d.answers,p=traveler()
  if(id==='leave')return leave()
  if(e.detail>1&&id!=='audio')return
  if(id==='audio'){
   sound=!sound;setSound(sound)
   if(sound)soundscape('tap');else hush()
   b.innerHTML=icon(sound?'sound':'mute')+' Sound '+(sound?'on':'off')
   b.setAttribute('aria-pressed',String(sound));return
  }
  if(id.startsWith('call')){
   const i=Number(id.slice(4))
   if(!ids.includes(i))return
   index=i;stored=true;choice=null
   phase=traveler().house?'welcome':'intro'
   soundscape(phase==='welcome'?'welcome':'bell')
  }else if(id==='guests')phase='guests'
  else if(id==='restart'){drafts.delete(index);phase='intro';choice=null}
  else if(id==='open'){phase=a.length===5?'houses':'ask';if(a.length===5)choice=score().suggest;soundscape('tap')}
  else if(id==='prev'){
   if(a.length){a.pop();choice=null;phase='ask'}
   else if(practice)return leave()
   else phase='intro'
  }else if(id==='edit')phase='edit'
  else if(id==='cancel'||id==='restore'){
   if(id==='restore')delete d.custom[chapter()]
   phase='ask'
  }else if(id.startsWith('answer')&&phase==='ask'){
   const k=id.slice(6)
   if(e.detail>1||performance.now()<guard||!letters.includes(k)||a.length>=5)return
   guard=performance.now()+290;a.push(k)
   if(a.length===5){choice=score().suggest;phase='houses'}
   soundscape(a.length>=4?'bell':'tap')
  }else if(id.startsWith('pick')&&phase==='houses'){
   const k=id.slice(4);if(!letters.includes(k))return
   choice=k;soundscape('tap')
   root.querySelectorAll('[data-act=choose]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===choice)))
   root.querySelector('.v-motto').textContent=houses[choice].motto
   const join=root.querySelector('[data-act=join]');join.disabled=false;join.textContent='Join '+houses[choice].name
   if(practice)practice.update(a.slice(),choice)
   return
  }else if(id==='join'&&phase==='houses'&&a.length===5&&letters.includes(choice)){
   if(practice)return save(index,choice)
   stored=save(index,choice);phase='welcome';soundscape('welcome')
  }else return
  update()
 }
 root.addEventListener('click',click);root.addEventListener('submit',apply)
 document.addEventListener('visibilitychange',visibility)
 render()
 return ()=>{
  gone=true;hush();fx?.close().catch(()=>{});drafts.clear()
  root.removeEventListener('click',click);root.removeEventListener('submit',apply)
  document.removeEventListener('visibilitychange',visibility)
 }
}

// Use the same five chapters in the numbered-seat rehearsal. The original
// rehearsal keeps its practice-only pet, egg, memory and onboarding sequence.
export function practiceJourney(root,api,view){
 const p=api.player(),s=api.state
 if(!api.present().includes(p.id))return api.go('trail',true)
 api.immersive(true)
 return voyage(root,{ids:[p.id],people:s.players,sound:s.sound,
  portrait:(i,px)=>hero(s.players[i],px),leave:()=>api.go('boarding'),
  setSound:on=>{s.sound=on;api.music(s,on?'resume':'mute');api.save()},
  save:(i,k)=>{
   if(p.house||p.stage>=0||p.answers?.length!==5||!letters.includes(k))return
   const h=houses[k];p.house=k;p.pet=h.pet;p.stage=0
   delete p.answers;delete p.step;delete p.pickHouse
   api.memory(p,'Joined '+h.name+' and received a '+petNames[p.pet]+' egg.')
   p.arrival=Date.now();api.music(s,'egg');api.save();api.chime('magic');api.go('reveal',true)
  },
  practice:{
   update:(a,k)=>{p.answers=a;p.step=a.length;p.pickHouse=k;api.save()},
   tone:cue=>{if(cue==='bell')api.music(s,'crest');api.chime(cue==='bell'?'magic':'tap')}
  }
 })
}
