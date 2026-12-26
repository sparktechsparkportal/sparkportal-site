import {ceremony} from './ceremony.js'
import {letters,houses,skills,crest,hero,egg,pet,icon,petNames} from './art.js'
const $=id=>document.getElementById(id)
export function seoul(date=new Date()){
 const d=new Date(date.getTime()+9*3600000),h=d.getUTCHours(),m=d.getUTCMonth()+1
 return {h,day:d.toISOString().slice(0,10),time:h<6||h>=19?'night':h<10?'morning':h<17?'day':'sunset',
 season:m<3||m===12?'winter':m<6?'spring':m<9?'summer':'autumn',greeting:h<12?'Good morning':h<18?'Good afternoon':'Good evening'}
}
const labels={winter:'Snow lanterns',summer:'Firefly night',spring:'Blossom festival',autumn:'Golden leaves'}
export function weather({state:s}){
 const clock=seoul(),sky=s.time==='auto'?clock.time:s.time,season=s.season==='auto'?clock.season:s.season
 const light=s.light||matchMedia('(prefers-reduced-motion:reduce)').matches
 const body=document.body
 body.dataset.sky=sky;body.dataset.season=season;body.classList.toggle('au-lite',light)
 const active=['home','reveal','crossing','garden','map'].includes(body.dataset.page)
 const el=$('skyfall'),sig=[season,sky,light,active].join()
 if(sig===el.dataset.key)return
 el.dataset.key=sig
 el.innerHTML=active&&!light?Array.from({length:season==='summer'?23:34},(_,i)=>`<i style="left:${(13+i*43.7)%100}%;--speed:${9+(i*7)%13}s;--delay:-${(i*5.63)%19}s;--sz:${(i%4)+2}px"></i>`).join('')+'<div class="au-stars"></div>':''
}
const way=(key,text,cls='au-primary',symbol='right')=>`<button class="${cls}" data-way="${key}">${text} ${symbol?icon(symbol):''}</button>`
const over=t=>`<div class="au-kicker">${t}</div>`
const digs=['Find my house','Continue ceremony']
const windows=[
 ['home','Sky Courtyard','Your house','home'],['hatch','The Hatchery','Eggs and growth','egg'],
 ['activities','Grand Arena','Speaking Activities','play'],['library','Whispering Library','Read and retell','book'],
 ['mystery','Detective Society','The Silent Bell','light'],['garden','Floating Gardens','Meet a companion','pet'],
 ['wardrobe','Royal Atelier','Dress up','person'],['market','Starlight Market','Decorate your room','gift'],
 ['hall','Hall of Legends','Class milestones','award'],['observatory','Observatory','Five Lights','star']
]
const lessons=[
  {title:'The missing lantern',hint:'Which way did the wind blow?',story:'A red lantern hung in the courtyard. By morning it was gone. The gardener found red paper in the pine trees east of the gate. Every flag was pointing that way, too.',ask:'Where would you look next? Use two clues.'},
  {title:'The quiet bell',hint:'Why could nobody hear the bell?',story:'The tower shook at sunrise. Down below, nobody heard a sound. A sunbird flew out of the bell, leaving a white feather behind. Inside, a thick nest covered the little hammer.',ask:'Explain why the bell was silent. What could you do without hurting the nest?'},
  {title:'The second moon',hint:'Look for a reflection.',story:'Two moons shone above the garden path. A small otter dropped a stone. One moon broke into a hundred silver pieces. The other stayed perfectly still.',ask:'Where was each moon? Explain what the stone changed.'},
  {title:'A very small guide',hint:'Who really led the way?',story:'A wolf tried to lead us through the mist. We lost the path twice. Then a line of ants marched past with crumbs from the bakery. The wolf followed them all the way home.',ask:'Who deserves the credit for getting everyone home? Give a reason.'}
]
const acts=['Make a sound like your pet. Explain how it calls a friend.','Repeat a hard word in two different sentences.','Pick two clues. What do they tell you?','Read a library story aloud and retell it.','Teach a friend the meaning of one word.']
const tricks=['Bubble rings','Petal storm','Star chart','Flying pages','Sun sparks']
const trials=[
 [2,'The night sky has no paths. Which trick will show us the way?'],
 [0,'Our path dips under the lake. How can we carry air with us?'],
 [3,'The library is across the valley. How can we send it a story?'],
 [1,'The bees are lost. What could fill the air with the scent of flowers?'],
 [4,'Only sunlight can wake the gate. Which trick will you use?']
]
const landmarks=['Lantern bridge','Star pavilion','Moon arch','Wind tower','Sun gate']
const unlocked=p=>[p.house!=null,p.stage>0,p.readCount>0,p.crossed,skills.every(k=>p.lights[k]>0)]
export function mount(root,api,view){
 if(['sort','reveal'].includes(view))return ceremony(root,api,view)
 const {state:s,go,escape:esc,save,chime,player,memory,student}=api
 const p=player(),h=houses[p.house],clock=seoul(),season=document.body.dataset.season
 const companion=()=>esc(p.nickname||petNames[p.pet])
 let theTimer,route='start',readIndex=p.story??0,playing=false,star=letters.indexOf(p.house),guest=0,clue=false
 if(star<0)star=0
 let isGone=false,step=0,missed=false
 function log(label){memory(p,label);save();chime('magic')}
 function home(){
  const first=!h
  const resume=!!s.round&&!student
  const link=resume?'activities':first?'sort':p.stage===0?'hatch':p.crossed?'map':'crossing'
  const cta=resume?'Resume Activity':first?digs[+(p.step>0)]:p.stage===0?'Visit the Hatchery':p.crossed?'Explore the world':'Cross the lantern bridge'
  const intro=first?'Five houses. One companion waiting for you.':h.motto
  return `<section class="au-home">
    <div class="au-stagehead">
     ${over(clock.greeting+', '+p.name)}
     <h1>${first?'The Five Houses':h.name}</h1>
     <p>${intro}</p>
    </div>
    ${first?`<div class="au-flags" aria-label="S P A R K">${letters.map((k,i)=>`<button data-do="banner" data-x="${i}" aria-label="Meet ${houses[k].name}" style="--tilt:${(i-2)*5}deg;--shift:${Math.abs(i-2)*7}px">${crest(k,72)}</button>`).join('')}</div>`:''}
    <div class="au-actors">
     <button class="au-kid" data-do="outfit" aria-label="Choose your avatar">${hero(p,296)}</button>
     <button class="au-friend ${p.stage<1?'au-first-egg':''} ${p.sunFlight?'au-lit':''}" ${p.stage<0?'data-way="sort"':'data-way="pet"'} aria-label="${first?'Start the house ceremony':'Visit your companion'}"><span class="au-halo"></span>${first?egg('A',139):pet(p,192)}</button>
    </div>
    <div class="au-plinth">
      ${!first?`<div class="au-bannerline">${crest(p.house,40)}<span>${companion()}${p.stage===0?' egg':''} · ${p.balance} Sparkles</span></div>`:''}
      ${way(link,cta)}
      <button class="au-link" data-do="outfit">${icon('person')} Change avatar</button>
    </div>
    <button class="au-season" data-way="garden" aria-label="Floating Gardens, ${labels[season]}">${icon('sparkle')} <span>${labels[season]}</span></button>
    <button class="au-day" data-do="sky" aria-label="Change sky">${icon(document.body.dataset.sky==='night'?'sun':'moon')}</button>
   </section>`
 }
 function banner(){
  const k=letters[star],h=houses[k]
  return `<div class="au-center"><section class="au-paper au-book au-join">${over('Meet the houses')}
  <div class="au-book-art"><button class="au-round" data-do="last" aria-label="Previous house">${icon('left')}</button>${crest(k,94)}${pet({stage:1,pet:h.pet},125)}<button class="au-round" data-do="next" aria-label="Next house">${icon('right')}</button></div>
  <h1>${h.name}</h1><p>${h.description}</p><strong>${h.skill} · ${petNames[h.pet]}</strong>
  ${way('sort',digs[+(p.step>0)])}<button class="au-link" data-do="back">Courtyard</button></section></div>`
 }
 function outfit(){
  return `<div class="au-center"><section class="au-paper au-book">${over('Royal Atelier')}<h1>Choose your explorer</h1>
   <div class="au-cast">${Array.from({length:10},(_,i)=>`<button aria-label="Explorer ${i+1}" aria-pressed="${i===p.avatar}" data-do="pick" data-x="${i}">${hero({avatar:i},93)}</button>`).join('')}</div>
   <button data-do="back" class="au-primary">Done</button></section></div>`
 }
 function map(){
  return `<section class="au-tour"><div class="au-map-head">${over('The floating isles')}<h1>World map</h1>${way('crossing',p.crossed?'Fly across the bridge':'The first crossing','au-primary')}</div>
   <div class="au-places">${windows.map(([id,name,note,im],i)=>`<button data-way="${id}"><span class="au-tile tile-${i}">${icon(im)}</span><span>${name}<small>${note}</small></span></button>`).join('')}</div></section>`
 }
 function library(){
  const l=lessons[readIndex]
  return `<div class="au-center"><section class="au-paper au-book">
   ${over('Whispering Library · '+(readIndex+1)+' of '+lessons.length)}
   <h1>${l.title}</h1>
   <p class="au-excerpt">${l.story}</p>
   <h2>${l.ask}</h2>
   ${clue?`<p>${l.hint}</p>`:'<button class="au-link" data-do="hint">I need a clue</button>'}
   ${p.reads?.includes(readIndex)?'<strong>Retold · in your journal</strong>':'<button class="au-primary" data-do="read">I told my story aloud</button>'}
   <div class="au-fold"><button class="au-link" data-do="prior">${icon('left')} Previous</button><button class="au-link" data-do="another">Next story ${icon('right')}</button></div>
   </section></div>`
 }
 function garden(){
  const friend=([1,2,3,4].map(n=>(Math.max(0,p.pet)+n)%5))[guest]
  const tags=['flies above the peaks','can hear a falling leaf','leaves a trail of light','dives beneath the ice','can grow a tiny forest']
  const discoveries=p.discoveries||[]
  return `<div class="au-center"><section class="au-paper au-book au-meadow">
    ${over('Floating Gardens · '+labels[season])}
    <h1>${petNames[friend]}</h1>
    <div class="au-companions ${playing?'playful':''}">${p.stage>0?pet(p,152,playing?2:0):hero(p,135)}${pet({pet:friend,stage:1},148,playing?2:0)}</div>
    <p>The ${petNames[friend]} ${tags[friend]}. ${playing?'Tell a friend what you discovered.':'What could you do together?'}</p>
    <button data-do="befriend" class="au-primary">${playing?'Play together again':'Play together'}</button>
    <div class="au-fold"><span>${discoveries.length} / 4 friends met</span><button class="au-link" data-do="visitor">Next friend ${icon('right')}</button></div>
    </section></div>`
 }
 function observatory(){
  const unlockedAll=skills.every(k=>p.lights[k]>0)
  return `<div class="au-center"><section class="au-paper au-book">${over('The Observatory')}<h1>Five Lights</h1><p>${unlockedAll?'All five lights shine. The Sun Gate is open.':'Light all five to open the Sun Gate.'}</p>
   <div class="au-skill">${letters.map((k,i)=>`<button data-do="skill" data-x="${i}" aria-pressed="${star===i}">${crest(k,49)}<span>${skills[i]}</span><b>${p.lights[skills[i]]} XP</b></button>`).join('')}</div>
   <div class="au-excerpt"><strong>${tricks[star]} · ${p.lights[skills[star]]?'Unlocked':'Earn '+skills[star]+' XP'}</strong><p>${acts[star]}</p></div>
   ${way(p.stage>0?'pet':p.house?'hatch':'sort',p.stage>0?'Visit my companion':p.house?'Visit the Hatchery':'Find my house')}
   ${unlockedAll?way('crossing','Visit the Sun Gate','au-link'):''}</section></div>`
 }
 function hall(){
  const trophies=unlocked(p),classSet=student?[p]:s.players.slice(0,s.size)
  const total=classSet.filter(x=>x.house).length,progress=classSet.filter(x=>x.crossed).length
  return `<div class="au-center"><section class="au-paper au-book">${over('Hall of Legends')}<h1>${student?'Your milestones':'Our class story'}</h1><div class="au-trophies">${letters.map((k,j)=>`<div>${crest(k,45)}<strong>${classSet.filter(x=>x.house===k).length}</strong></div>`).join('')}</div>
    <p>${total} / ${classSet.length} joined a house · ${progress} / ${classSet.length} crossed the bridge</p>
    ${progress===classSet.length?'<div class="au-shine">The class lantern shines for all of you.</div>':''}
    <div class="au-honours">${['Join a house','Hatch a companion','Retell a story','Cross the bridge','Earn all Five Lights'].map((name,i)=>`<div>${icon(trophies[i]?'award':'lock')} ${name}<b>${trophies[i]?landmarks[i]:'Waiting'}</b></div>`).join('')}</div>
    ${p.sunFlight?'<div class="au-shine">Sun Gate · Guardian flight</div>':''}
    ${way('journal','Open my journal')}</section></div>`
 }
 function gate(){
  if(step===trials.length)return `<section class="au-reveal" style="--glow:#ffcc57">
   ${over('The Sun Gate')}<h1>Guardian flight</h1><p>Five Lights, one sky.</p>
   <div class="au-wonder au-lit"><div class="au-summon">${pet({...p,stage:5},235)}</div></div>
   <div class="au-reveal-note"><p>Your companion now shines with sunlight in the courtyard.</p>
   ${way('home','See my companion')}${way('hall','Hall of Legends','au-link')}</div></section>`
  return `<div class="au-center"><section class="au-paper au-book">${over('The Sun Gate · '+(step+1)+' of 5')}
    <div class="au-trophies">${trials.map(([n],i)=>`<div>${i<step?crest(letters[n],43):icon('star')}</div>`).join('')}</div>
    <h2>${trials[step][1]}</h2>
    <p>${missed?'Try a different trick. Think about what it can do.':'Say “I would use … because …” and pick a trick.'}</p>
    <div class="au-skill">${letters.map((k,i)=>`<button data-do="spell" data-x="${i}">${crest(k,45)}<span>${tricks[i]}</span></button>`).join('')}</div>
    ${way('map','Back to the islands','au-link')}</section></div>`
 }
 function crossing(){
  const all=skills.every(k=>p.lights[k]>0)
  const done=p.crossed&&route!=='replay'
  const ready=p.stage>0
  return `<div class="au-cross"><div class="au-stagehead">${over(all?'Sun Gate':'The first crossing')}<h1>${done?'Across the sky':ready?'A bridge of light':'Bring a companion'}</h1></div>
   <div class="au-bridge ${done?'fly':''}"><div class="au-stepsky">${Array.from({length:7},(_,i)=>`<i style="--n:${i}"></i>`).join('')}</div>
    <div class="au-traveller">${hero(p,155)}${ready?pet(p,128,done?2:0):egg(p.house||'A',95)}</div>
   ${done?`<div class="au-guardian">${pet({...p,stage:5},165)}</div>`:''}</div>
   <div class="au-bridge-card"><p>${done?all?'The Sun Gate opens for all five lights. Your guardian has arrived.':'A guardian has appeared. Its wings will light the way home.':ready?'How could your '+companion()+' help you cross the gap? Say how and why in one sentence.':'Your egg needs to hatch before you fly across.'}</p>
   ${clue&&!done?'<p>“My companion could … because …”</p>':''}
   ${!ready?way(h?'hatch':'sort',h?'Visit the Hatchery':'Find my house'):done?all?'<button class="au-primary" data-do="gate">Fly through the Sun Gate</button>':way('map','Explore the islands'):`<button class="au-primary" data-do="cross">${student?'I said my full sentence':'Teacher · Accept sentence'}</button>`}
   ${ready?`<button data-do="${done?'replay':'hint'}" class="au-link">${done?'Cross again':'Start again with a hint'}</button>`:''}</div></div>`
 }
 function render(){
  const panels={home,map,garden,crossing,hall,observatory,library}
  root.innerHTML=route==='outfit'?outfit():route==='banner'?banner():route==='gate'?gate():panels[view]()
 }
 function act(e){
  const b=e.target.closest('button')
  if(!b||!root.contains(b)||isGone)return
  const {way:w,do:what,x}=b.dataset
  if(w){
   if(w==='mystery'){
    if(!s.round){s.mode='mystery';s.arcLaunch=true}
    else api.toast('Your paused Activity comes first.')
    return go('activities')
   }
   if(['market','wardrobe','hatch'].includes(w)&&!h)return go('sort')
   return go(w)
  }
  switch(what){
   case 'banner':star=+x;route='banner';break
   case 'outfit':route='outfit';break
   case 'pick':p.avatar=+x;save();break
   case 'prev':case 'last':star=(star+4)%5;break
   case 'next':star=(star+1)%5;break
   case 'back':return api.refresh()
   case 'sky':s.time=document.body.dataset.sky==='night'?'day':'night';weather(api);save();break
   case 'hint':clue=true;break
   case 'read':p.reads??=[];if(!p.reads.includes(readIndex)){p.reads.push(readIndex);p.readCount=p.reads.length;log('Retold “'+lessons[readIndex].title+'” in the library.');api.toast('Story added to your journal.')}break
   case 'prior':case 'another':readIndex=(readIndex+(what==='prior'?lessons.length-1:1))%lessons.length;p.story=readIndex;clue=false;save();break
   case 'visitor':guest=(guest+1)%4;playing=false;break
   case 'befriend':{
    const friend=(p.pet+guest+1)%5
    playing=true;clearTimeout(theTimer)
    if(!p.discoveries.includes(friend)){p.discoveries.push(friend);log('Met a '+petNames[friend]+' in the Floating Gardens.')}
    theTimer=setTimeout(()=>{if(!isGone){playing=false;render()}},2300);break
   }
   case 'skill':star=+x;break
   case 'gate':if(!p.crossed||!unlocked(p)[4])return
    route='gate';step=0;missed=false;window.scrollTo(0,0);break
   case 'spell':
    if(route!=='gate'||step>=trials.length)return
    missed=+x!==trials[step][0]
    if(!missed){
     step++;chime('good')
     if(step===trials.length&&!p.sunFlight){
      p.sunFlight=true;log('Flew through the Sun Gate using all five companion tricks.')
     }
    }
    render();return
   case 'cross':if(p.stage>0&&!p.crossed){p.crossed=true;log('Built the lantern bridge with a full sentence.')}route='start';break
   case 'replay':route='replay';clue=false;break
   default:return
  }
  chime(['banner','next','last','befriend','cross'].includes(what)?'magic':'tap')
  render()
 }
 root.addEventListener('click',act);render()
 return()=>{isGone=true;clearTimeout(theTimer);root.removeEventListener('click',act)}
}

