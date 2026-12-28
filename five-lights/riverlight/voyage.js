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
const scenes=['lake','stowaway','bridge','library','bell','stars'].map(name=>
 new URL('./journey-'+name+'.webp',import.meta.url).href)
function landscape(step){
 return `<div class="v-picture" style="--col:${step%3*50}%;--row:${step>2?100:0}%"><img src="${scenes[step]}" alt="" fetchpriority="high"></div>`
}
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
// The child's first wish shapes the rest of the trip without deciding the House.
const paths={
 S:['Stormsong','A shivering bird knows half your song. How would you help it?',
 'Your song wakes the bridge, but one stone is missing. How would you cross?',
 'Your song becomes a book. What true thing does it say about you?',
 '{name}, the bell sings your tune. What would you wish for your class?',
 'The bird carries your song into the storm. For the first time, the thunder falls asleep.'],
 P:['First flight','The boat can fly, but a little bird is afraid to try. How would you help?',
 'Your wings are tired and a stone is missing. How would you cross?',
 'A book shows the day you learned to fly. Which line sounds like you?',
 '{name}, you fly high enough to touch the bell. What would you wish for your class?',
 'The bird glides beside you. This time, you both fly all the way home.'],
 A:['The hidden door','A bird slips through the door only you can see. How would you welcome it?',
 'The door reappears across a broken bridge. How would you reach it?',
 'A secret book behind the door knows your story. What does it say?',
 '{name}, a tiny door opens inside the bell. What would you wish for your class?',
 'The last hidden door opens onto the sky. Your friends can see it now, too.'],
 R:['Beyond the page','A bird from your favorite book lands beside you. What would you do?',
 'The last stone falls off the page. How would you cross the bridge?',
 'You find a page about yourself in your favorite book. What does it say?',
 '{name}, the last page becomes a wishing bell. What would you wish for your class?',
 'A golden feather marks your page. The next chapter begins with you.'],
 K:['The first spell','A bird wants to learn magic from you. How would your first lesson begin?',
 'The bird’s spell made a stone vanish. How would you cross the gap?',
 'Your little student writes a book about you. What does it say?',
 '{name}, your student makes the bell ring. What would you wish for your class?',
 'The bird teaches your spell to the whole flock. Every wingtip lights up.']
}
// Each spoken turn follows the answer, even if the child changes direction.
const replies=[
 [
  ['What would the storm hear in your song?', 'I would sing about…'],
  ['Where would you fly first?', 'I would fly to… because…'],
  ['What would you hope to find behind the door?', 'I hope I would find…'],
  ['Which book would you step into?', 'I would enter… because…'],
  ['Who would you teach first?', 'I would teach… because…']
 ],[
  ['What would you sing together?', 'We would sing…'],
  ['What would you say if the bird fell?', 'I would tell the bird…'],
  ['What do you see on its ring?', 'I see… so I think…'],
  ['How does your brave bird story end?', 'In the end, the bird…'],
  ['How could the bird find its way home?', 'I would show it…']
 ],[
  ['Who might hear you across the valley?', 'I think… would hear me because…'],
  ['How would you make the bridge strong?', 'First, I would…'],
  ['How could you test the step safely?', 'Before I stepped out, I would…'],
  ['What words were carved in the stone?', 'The message said…'],
  ['What would you tell the bird to do first?', 'I would ask the bird to…']
 ],[
  ['What could you say to help a friend speak up?', 'I could say…'],
  ['What did you learn by trying again?', 'I learned that…'],
  ['What small detail did you notice?', 'I noticed…'],
  ['Which part of your story made them laugh?', 'They laughed when…'],
  ['What would you love to teach our class?', 'I could teach you how to…']
 ],[
  ['How can we help someone feel safe speaking?', 'We can listen by…'],
  ['How can we help when a friend feels stuck?', 'We could help by…'],
  ['What mystery could we solve together?', 'We could find out why…'],
  ['Which story should we bring to life?', 'We could act out…'],
  ['What could we share with each other today?', 'We could share…']
 ]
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
export function voyage(root,{people,ids,mirror,portrait=mirror?.portrait,sound=true,leave,setSound=()=>{},save,preview=false,practice,projecting=false}){
 let index=ids[0],phase=practice?'ask':'guests',choice=null,stored=true,gone=false,guard=0
 const drafts=new Map()
 let curtain=false,closing=false,wish=0,memory=0
 const waiting=new Map()
 // No typed questions, personal labels or raw records travel into projection.
 function theater(){
  people=people.map(({pet,stage,house},i)=>({name:preview?people[i].name:'Traveler '+(i+1),pet,stage,house}))
  drafts.clear();waiting.clear();projecting=true;index=ids[0];phase='guests';choice=null;stored=true
 }
 if(projecting)theater()
 // Open directly on the first unassigned seat. Teachers can change the
 // traveler before dressing them. A badge holder can start a new journey.
 if(mirror){
  const first=ids.find(i=>!people[i].house)
  if(first!==undefined){index=first;phase='mirror'}
 }
 const travelerOnStage=()=>mirror?`<div class="v-traveler">${portrait(index,230)}</div>`:''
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
  if(gone||curtain||!sound||document.hidden)return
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
   // A soft gust follows the page turn. No additional audio downloads.
   if(cue==='page'){
    const frames=Math.floor(fx.sampleRate*.82),buf=fx.createBuffer(1,frames,fx.sampleRate)
    const samples=buf.getChannelData(0)
    for(let i=0;i<frames;i++)samples[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/frames)**2
    const wind=fx.createBufferSource(),filter=fx.createBiquadFilter()
    wind.buffer=buf;filter.type='bandpass';filter.Q.value=.9
    filter.frequency.setValueAtTime(320,fx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(2180,fx.currentTime+.65)
    wind.connect(filter);filter.connect(volume);wind.start()
    return
   }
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
 function visibility(){if(document.hidden){hush();if(projecting&&!curtain){curtain=true;render()}}else if(music&&sound&&!curtain)soundscape()}
 const chapter=()=>phase==='mirror'||phase==='guests'||phase==='intro'?0:phase==='ask'||phase==='edit'||phase==='echo'?draft().answers.length:5
 function wishes(){
  const selected=ids.map(i=>drafts.get(i)?.finished?drafts.get(i).answers[4]:null).filter(k=>letters.includes(k))
  return selected.length?[...new Set(selected)]:letters
 }
 function night(header){
  const up=phase==='sky',all=wishes(),k=all[wish%all.length]
  const quote=story[4][1][letters.indexOf(k)].replace(/^I wish/,'We wish')
  const lights=ids.map((id,i)=>{
   const house=people[id].house
   return `<div class="v-lamp" style="--house:${houses[house].color};--shine:${houses[house].glow};--wait:${(i%10)*.12}s;--height:${Math.round(8*Math.sin(i*2.34))}px"><div>${crest(house,52)}</div></div>`
  }).join('')
  return `<section class="v-stage v-night ${up?'v-risen':''}">
   ${header}<article tabindex="-1">
    <div class="v-night-title">${tag('The Five Lights · '+(up?'Welcome home':'One last wish'))}
     <h1>${up?'The sky remembers us.':'Say it together.'}</h1>
     <p>“${esc(quote)}”</p>
    </div>
    <div class="v-fleet" aria-label="${ids.length} House lanterns" style="--lamps:${Math.min(ids.length,10)}">${lights}</div>
    <footer>${up?action('guests','All travelers','v-link')+action('leave','Finish ceremony','au-primary')+action('night','Light again','v-link'):
    action('guests','Go back','v-link')+action('launch','Release '+(ids.length===1?'the lantern':'the lanterns'),'au-primary')+(all.length>1?action('wish','Another wish','v-link'):'')}</footer>
   </article><div class="v-fire" aria-hidden="true">${lightTrail()}</div></section>`
 }
 function memories(header,answers){
  const key=answers[memory],i=letters.indexOf(key),route=paths[answers[0]]
  const line=story[memory][1][i]
  return `<section class="v-stage v-projecting v-memory">
   ${header}
   <div class="v-scene">${landscape(memory)}
    <div class="v-fire">${lightTrail()}</div>
    ${travelerOnStage()}
    <div class="v-caption">${tag(chapters[memory])}<p>${esc(echo[memory][i])}</p></div>
   </div>
   <article tabindex="-1">
    ${tag(esc(traveler().name)+' · '+route[0]+' · '+(memory+1)+' of 5')}
    <h1>“${esc(line)}”</h1>
    <div class="v-thread" role="group" aria-label="My five choices">${answers.map((k,j)=>action('recall'+j,
      icon('sparkle'),'','style="--ray:'+houses[k].glow+'" aria-label="'+chapters[j]+'" aria-pressed="'+(j===memory)+'"')).join('')}</div>
    <div class="v-explain">${tag('Tell it in your own words')}<h2>${replies[memory][i][0]}</h2><p>${replies[memory][i][1]}</p></div>
    ${action('turn',memory===4?'Return to my House':'Next memory '+icon('right'),'au-primary')}
    ${action('return','Back to my House','v-link')}
   </article>
  </section>`
 }
 function view(){
  if(curtain)return `<section class="v-shade"><article tabindex="-1">${icon('moon')}${tag('The House Ceremony')}
   <h1>${closing?'Close the curtain?':'The stars will wait.'}</h1>
   <p>${closing&&!preview?'Stop sharing your screen before opening the courtyard.':'The story is paused.'}</p>
   ${action('resume','Resume story','au-primary')}
   ${!closing&&['mirror','intro','ask','echo','houses','welcome','memory'].includes(phase)&&ids.length>1?action('switch','Call another traveler','v-link'):''}
   ${closing?action('exit',preview?'Leave rehearsal':'Sharing is off · Return to class','v-link'):action('leave','End ceremony','v-link')}</article></section>`
  const p=traveler(),{answers,custom}=draft(),step=chapter()
  const path=!custom[0]&&paths[answers[0]]
  const prev=step?custom[step-1]?'Your answer wakes another light.':echo[step-1][letters.indexOf(answers[step-1])]:''
  const buddy=p.stage>0?'Your '+petNames[p.pet]+' hears a whisper on the lake.':p.stage===0?'Your egg glows in the moonlight.':'A golden letter floats across the lake.'
  const name=esc(p.name)
  const options=custom[step]||(path&&step>0&&step<5?[path[step],story[step][1]]:story[step])
  const line=phase==='echo'?'':phase==='intro'?buddy:phase==='guests'?'':phase==='welcome'?(answers.length===5?(path?path[5]:'Five answers. One new star in the sky.'):'The castle remembers your light.'):projecting&&phase==='ask'&&path?path[0]:prev||buddy
  const narrative=`<div class="v-scene">${landscape(step)}<div class="v-fire">${lightTrail()}</div>
   ${['ask','echo','houses'].includes(phase)?travelerOnStage():''}
   ${phase==='welcome'?`<div class="v-sigil" style="--glow:${houses[p.house].glow}">${sky(answers,p.house)}${crest(p.house,195)}</div>`:''}
   <div class="v-caption">${tag(chapters[step])}<p>${esc(line)}</p></div></div>`
  const header=`<header>${projecting?action('pause',icon('pause')+' Pause'):action('leave',icon('left')+(preview?'Practice':practice?'Travelers':'Courtyard'))}${action('audio',icon(sound?'sound':'mute')+' Sound '+(sound?'on':'off'),'','aria-pressed="'+sound+'"')}</header>`
  if(phase==='mirror')return mirror.panel(index,header,name,lightTrail())
  if(phase==='night'||phase==='sky')return night(header)
  if(phase==='memory')return memories(header,answers)
  let panel=''
  if(phase==='guests'){
   panel=tag((preview?'Practice · ':'')+'The Five Lights')+`<h1>The House<br><em>Ceremony</em></h1>
    <p>Whose turn is it?</p><div class="v-names">${ids.map(i=>action('call'+i,portrait(i,54)+esc(people[i].name)+(waiting.has(i)?'<small>Resume</small>':people[i].house?mark(people[i].house):icon('right')),'v-guest')).join('')}</div>
    ${projecting&&ids.every(i=>people[i].house)?action('night','Light our sky','au-primary'):''}
    ${projecting?'<small>Choose a traveler. Press 1–5 to answer, → to continue or Space to pause.</small>'+action('leave','End ceremony','v-link')+(preview?'<a class="v-link" href="riverlight/celebrate.html?story=0">Practice custom questions</a>':''):
    action('project',icon('play')+' Projector mode','v-link')+'<small>'+(preview?'Fictional travelers · Try any invitation.':'Numbered travelers and spoken turns. Badges stay on this browser.')+'</small>'}`
  }else if(phase==='intro'){
   panel=tag('A letter for '+name)+`<h1>Dear ${name},</h1>
    <p>The castle has been waiting for you. A star is missing from its sky. You can bring it back with five answers that only you can give.</p>
    <div class="v-person">${portrait(index,165)}</div>
    ${action('open',answers.length?'Continue the journey':'Break the seal','au-primary')}
    <footer>${mirror?action('changeLook','Change my look','v-link'):''}${action('guests','Call another traveler','v-link')}</footer>`
  }else if(phase==='echo'){
   const [prompt,starter]=replies[step-1][letters.indexOf(answers[step-1])]
   panel=tag(path[0]+' · '+step+' of 5')+`<h1>${esc(prev)}</h1>
    <div class="v-remember"><span>${icon('sparkle')}</span><p>“${esc(story[step-1][1][letters.indexOf(answers[step-1])])}”</p></div>
    <div class="v-explain">${tag(step===5?'Everyone together':'Your turn')}<h2>${prompt}</h2><p>${starter}</p></div>
    ${action('forward',step===5?'Reveal the Houses':'Continue '+icon('right'),'au-primary')}
    ${action('prev',icon('left')+' Change answer','v-link')}`
  }else if(phase==='ask'){
   const [q,a]=options
   panel=`<div class="v-path">${tag(name+' · '+(step+1)+' of 5')}<span>${letters.map((_,i)=>`<b class="${i<step?'on':i===step?'now':''}"></b>`).join('')}</span></div>
    <h1>${esc(q.replaceAll('{name}',()=>p.name))}</h1>
    <div class="v-options">${order(step,index).map((k,i)=>action('answer'+k,`<span>${i+1}</span>${esc(a[letters.indexOf(k)])}`,'v-answer','data-act="answer" data-val="'+k+'"')).join('')}</div>
    <p class="v-speak">${projecting?'Say the whole sentence aloud.':custom[step]?'Tell us why.':spoken[step]}</p>
    <footer>${action('prev',icon('left')+' Back','v-link')}${projecting?'<small>Choose 1–5</small>':action('edit',icon('edit')+' Personalize','v-link')}</footer>`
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
   const best=answers.includes(p.house)?answers.indexOf(p.house):answers.length-1
   const phrase=best<0?null:(custom[best]||story[best])[1][letters.indexOf(answers[best])]
   panel=tag('House '+p.house+' · '+h.trait)+`<h1>Welcome to <em>${h.name}</em>, ${name}.</h1>
    ${phrase?`<p class="v-quote">“${esc(phrase)}”</p>`:''}
    <div class="v-person">${portrait(index,163)}</div>
    <p>Everyone together</p><h2>“${esc(h.motto)}”</h2>
    ${typeof next==='number'?action('call'+next,(mirror?'Next up · ':'Next letter · ')+esc(people[next].name),'au-primary'):projecting?action('night','Light our sky','au-primary'):action('leave',preview?'Finish practice':'Back to class','au-primary')}
    <footer>${action('guests','All travelers','v-link')}${projecting&&draft().finished?action('remember','My five choices','v-link'):''}${action('restart','New journey','v-link')}</footer>
    ${stored?'':'<small>This badge lasts until you close the class.</small>'}`
  }
  return `<section class="v-stage v-${phase}${projecting?' v-projecting':''}">${header}${narrative}<article tabindex="-1">${panel}</article></section>`
 }
 function render(focus=true){
  if(gone)return
  root.innerHTML=view()
  const image=root.querySelector('.v-picture img')
  if(image){
   const fallback=()=>{image.parentElement?.classList.add('v-fallback');image.remove()}
   image.onerror=fallback
   if(image.complete&&!image.naturalWidth)fallback()
  }
  // Only warm the next illustration. The mirror leads to the lake.
  const next=phase==='mirror'?0:phase==='ask'?chapter()+1:-1
  if(!curtain&&scenes[next]&&!navigator.connection?.saveData){
   const ahead=new Image()
   ahead.fetchPriority='low';ahead.src=scenes[next]
  }
  mirror?.paint()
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
  const option=e.target.closest('button[data-glass]')
  if(option&&mirror&&phase==='mirror'&&!curtain&&!gone&&!document.hidden&&!root.closest('[inert],.room-hidden')&&root.contains(option)){
   mirror.change(option,index)
   if(!music)soundscape('tap')
   return
  }
  const b=e.target.closest('button[data-voyage]')
  if(!b||!root.contains(b)||gone||b.disabled||document.hidden||root.closest('[inert],.room-hidden'))return
  const id=b.dataset.voyage,d=draft(),a=d.answers,p=traveler()
  if(e.detail>1&&id!=='audio')return
  if(id==='project'&&!practice&&phase==='guests'&&!projecting){theater();hush();return render()}
  if(projecting){
   if(id==='leave'||id==='pause'){
    closing=id==='leave';curtain=true;hush();return render()
   }
   if(id==='exit'&&curtain&&closing)return leave()
   if(id==='resume'&&curtain){curtain=closing=false;if(music)soundscape();return render()}
   if(id==='switch'&&curtain&&!closing){
    if(phase!=='welcome')waiting.set(index,{phase,choice,memory,stored})
    curtain=false;phase='guests';return render()
   }
   if(curtain||id==='edit')return
   if(id==='remember'&&phase==='welcome'&&d.finished){
    memory=0;phase='memory';soundscape('page');return render()
   }
   if(phase==='memory'){
    if(id==='return'||id==='turn'&&memory===4)phase='welcome'
    else if(id==='turn')memory++
    else if(/^recall[0-4]$/.test(id))memory=+id.slice(-1)
    else if(id!=='audio')return
    if(id!=='audio'){soundscape('page');return render()}
   }
   if(id==='night'&&ids.every(i=>people[i].house)){
    if(phase!=='sky')wish=0
    phase='night';soundscape('page');return render()
   }
   if(id==='wish'&&phase==='night'){wish=(wish+1)%wishes().length;soundscape('tap');return render()}
   if(id==='launch'&&phase==='night'){phase='sky';soundscape('welcome');return render()}
   if(id==='forward'&&phase==='echo'){
    phase=a.length===5?'houses':'ask'
    if(a.length===5)choice=score().suggest
    soundscape(a.length===5?'bell':'page');return render()
   }
  }
  if(id==='leave')return leave()
  if(id==='audio'){
   sound=!sound;setSound(sound)
   if(sound)soundscape('tap');else hush()
   b.innerHTML=icon(sound?'sound':'mute')+' Sound '+(sound?'on':'off')
   b.setAttribute('aria-pressed',String(sound));return
  }
  if(id==='ready'&&phase==='mirror'){
   mirror.confirm(index);d.dressed=true;phase='intro'
   soundscape('bell');return render()
  }
  if(id==='changeLook'&&phase==='intro'&&mirror){phase='mirror';return render()}
  if(id.startsWith('call')){
   const i=Number(id.slice(4))
   if(!ids.includes(i))return
   index=i;stored=true;choice=null
   const saved=waiting.get(i)
   if(saved){
    phase=saved.phase;choice=saved.choice;memory=saved.memory;stored=saved.stored
    waiting.delete(i)
   }else{
    phase=traveler().house?'welcome':mirror&&!draft().dressed?'mirror':'intro'
    stored=draft().stored!==false
   }
   soundscape(phase==='welcome'?'welcome':'bell')
  }else if(id==='guests'){
   if(mirror&&(phase==='mirror'||phase==='intro'))waiting.set(index,{phase,choice,memory,stored})
   phase='guests'
  }
  else if(id==='restart'){drafts.delete(index);phase=mirror?'mirror':'intro';choice=null}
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
   if(projecting)phase='echo'
   else if(a.length===5){choice=score().suggest;phase='houses'}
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
   stored=save(index,choice);p.house=choice
   d.finished=true;d.stored=stored
   phase='welcome';soundscape('welcome')
  }else return
  update()
 }
 function keys(e){
  if(!projecting||gone||document.hidden||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||root.closest('[inert],.room-hidden')||!root.getClientRects().length||getComputedStyle(root).visibility==='hidden')return
  let which
  if(e.key===' '||e.key==='Escape')which=curtain?'resume':'pause'
  else if(!curtain&&phase==='memory'&&e.key==='ArrowRight')which='turn'
  else if(!curtain&&phase==='memory'&&e.key==='ArrowLeft')which='recall'+Math.max(0,memory-1)
  else if(!curtain&&phase==='ask'&&/^[1-5]$/.test(e.key))which='answer'+order(chapter(),index)[+e.key-1]
  else if(!curtain&&e.key==='ArrowRight')which=phase==='intro'?'open':phase==='echo'?'forward':null
  else if(!curtain&&e.key==='ArrowLeft'&&['ask','echo','houses'].includes(phase))which='prev'
  if(!which)return
  e.preventDefault()
  if(!e.repeat)root.querySelector('[data-voyage="'+which+'"]')?.click()
 }
 document.addEventListener('keydown',keys)
 root.addEventListener('click',click);root.addEventListener('submit',apply)
 document.addEventListener('visibilitychange',visibility)
 render()
 return ()=>{
  gone=true;mirror?.dispose();document.removeEventListener('keydown',keys);hush();fx?.close().catch(()=>{});drafts.clear();waiting.clear()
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
