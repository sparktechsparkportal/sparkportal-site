// SPARKADE • Speaking activities. Pure rotation and scoring rules first.
export const modes = [
 ['Skyway Rally','Outrun Blaze. Block his boost with a detail from the clue.','m'],
 ['Comet Drop','Catch a comet, then choose which star gate to enter.','stars'],
 ['Crown Heist','Guard the vault or risk a raid on the palace.','gems'],
 ['Dragon’s Dare','Bank the gold or open the sleeping dragon’s chest.','gold'],
 ['Bolt Clash','Strike the center of the lightning ring.','bolts'],
 ['The Silent Bell','Rebuild the events of a moonlit theft with your crew.','clues']
]
// Each witness contributes one piece of evidence. The thief and the other
// visitors change between cases, but the statements still have one solution.
const choices = ['The fox','The owl','The otter']
const stories = [
 ['A trail of red fur led into a tunnel.', 'The bell was hidden near the fox’s den.', 'A muddy pawprint matched the one under the rug.', 'The fox slipped through the tunnel to hide the bell before the storm.'],
 ['A pale feather caught on a high window.', 'Gold glittered in a nest on the tallest pine.', 'A shadow swept silently over the lake.', 'The owl flew through the window to keep the bell safe from the storm.'],
 ['A wet pawprint lay under the empty hook.', 'Gold glittered inside a dam beside the river.', 'There were fresh ripples in the flooded cellar.', 'The otter swam through the cellar to hide the bell before the storm.']
]
function evidence(index){
 const first=choices[(index+1)%3], second=choices[(index+2)%3]
 const story=stories[index]
 return [
  'A storm was coming. At six the bell still rang.',
  'A fox, an owl and an otter each passed the tower.',
  'Someone moved the bell between six and seven.',
  'The bridge was raised. No one crossed it.',
  first+' had a brass key when the sun rose.',
  'The keeper found the tower door still locked.',
  story[0],
  second+' was seen carrying a heavy bag.',
  'The bag held only sand for the riverbank.',
  'The keeper saw '+first.toLowerCase()+' on the far island from six until eight.',
  story[2],
  second+' spent the entire hour building a wall by the river.',
  'The tower had a high window, a tunnel and a flooded cellar.',
  story[1],
  'The storm broke the bell tower that night. Was the bell really stolen?'
 ]
}
const art = path => new URL('../sky/activities/'+path+'.webp',import.meta.url).href
const hero = id => '<div class="ar-art ar-m'+id+'" aria-hidden="true">'+(id===0?'<img src="'+art('mint')+'" alt="">':'')+'</div>'
const escape = x => String(x).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const pad = n => String(n).padStart(2,'0')
const clock = time => pad(Math.floor(Math.ceil(time/1000)/60))+':'+pad(Math.ceil(time/1000)%60)
const pick = (x,i) => x[(i%x.length+x.length)%x.length]
const shuffle = xs => {
 for(let i=xs.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]
 }
 return xs
}
// Assign at most two roles per new card. Reserve short solo recaps to
// make the final number of speaking turns equal for every present seat.
export function planTurn(ids, turns, solved, last, clues=[], total=15) {
 if(!ids.length)return null
 const count=id=>turns[id]||0, min=Math.min(...ids.map(count)), max=Math.max(...ids.map(count))
 if(solved>=total && min===max)return null
 const choose=(pool,kind)=>pool.slice().sort((a,b)=>count(a)-count(b)||kind*((clues[a]||0)-(clues[b]||0))||Number(a===last)-Number(b===last))[0]
 const first=choose(ids,1)
 if(ids.length===1 || solved>=total)return {clue:null,reply:first}
 const second=choose(ids.filter(id=>id!==first),-1)
 return {clue:first,reply:second}
}
export function speechScore(tries,detail){
 return tries>1?1:Math.max(1,(detail?4:2)/(tries?2:1))
}

const zeros=()=>Array(10).fill(0)
const duration=18*60*1000
function fresh(s,ids,length) {
 return {mode:s.mode,deck:s.deck,phase:'ready',remaining:duration,turns:zeros(),clues:zeros(),offset:zeros(),points:zeros(),coverage:[],present:ids.slice(),order:shuffle(Array.from({length},(_,i)=>i)),last:-1,blaze:0,checks:[],repeats:0,culprit:Math.floor(Math.random()*3)}
}
function syncSeats(r,ids){
 const continuing=ids.filter(i=>r.present.includes(i)),base=continuing.length?Math.min(...continuing.map(i=>r.turns[i]+r.offset[i])):0
 for(const id of ids)if(!r.present.includes(id))r.offset[id]=Math.max(0,base-r.turns[id])
 r.present=ids.slice()
}
function schedule(r,ids){
 const next=planTurn(ids,r.turns.map((n,i)=>n+r.offset[i]),r.coverage.length,r.last,r.clues,r.order.length)
 if(!next){r.phase=r.mode==='mystery'?'case':'done';return}
 const recap=r.coverage.length>=r.order.length
 r.turn={...next,card:recap?pick(r.order,r.repeats):r.order[r.coverage.length],recap,clueTry:0,replyTry:0,hint:0}
 r.phase=next.clue==null?'reply':'clue'
}
const delay=3500
const cut=(r,n)=>Math.max(0,r.remaining-n)
const b=(action,label,extra='',attrs='')=>'<button type="button" class="'+extra+'" data-arc="'+action+'" '+attrs+'>'+label+'</button>'
const section=(label,body)=>'<section class="ar-sheet"><p class="ar-tag">'+label+'</p>'+body+'</section>'
const piece=(txt,head=false)=>'<span class="'+(head?'ar-tag':'ar-meta')+'">'+txt+'</span>'
const groupNames=['Amber','Sapphire','Jade','Ruby','Opal','Pearl','Cobalt','Topaz','Silver','Gold']
export function mount(root,api){
 const s=api.state, soloView=!!api.student
 const lesson=api.lesson?api.decks[0]:null, novel=lesson?.kind==='novel'
 const inEvent=!!(api.eventScope||lesson), unit=novel?'questions':'words'
 const canPlay=i=>i!==5||!lesson||(lesson.kind==='words'&&lesson.words.length===15)
 // A resumed card index belongs to one lesson only. Never use it in a new deck.
 if(lesson){
   s.deck=0
   if(s.round&&(s.round.lesson!==lesson.name||s.round.kind!==lesson.kind||
      s.round.order.length!==lesson.words.length||(!canPlay(5)&&s.round.mode==='mystery')))s.round=null
 }
 let r=s.round,active=!!r,paused=!!r,sheet='',display=null,dead=false,now=performance.now(),saveAt=now,guard=-1
 const ids=()=>soloView?[s.selected]:api.present()
 const deck=()=>lesson||api.decks[r?.deck??s.deck]
 const mode=()=>Math.max(0,api.modes.findIndex(m=>m.id===(r?.mode||s.mode)))
 const findings=()=>evidence(r.culprit)
 const name=i=>lesson?'Seat '+(i+1):soloView?'You':escape(s.players[i]?.name||('Seat '+(i+1)))
 const icon=api.icon
 const label=()=>deck().words.length+' '+unit
 const word=()=>deck().words[r.turn.card]
 const rounds=()=>r.coverage.length
 const teams=()=>soloView?[ids()]:s.teams.map(t=>t.filter(i=>ids().includes(i))).filter(t=>t.length)
 const points=t=>Math.round(t.reduce((sum,i)=>sum+r.points[i],0)/t.length*10)/10
 function scores(){
   const list=teams().map((t,i)=>[t.length===1?name(t[0]):(teams().length===1?'Class':groupNames[i]),points(t)])
   if(mode()===5)return [['Evidence',rounds()],['Goal',15]]
   if(list.length===1)list.push(['Blaze',Math.round(r.blaze/ids().length*10)/10])
   return list
 }
 function raceBoard(){
   if(mode()!==0 || !ids().length)return ''
   const total=scores().slice().sort((a,b)=>b[1]-a[1]).slice(0,2)
   const max=Math.max(8,...total.map(row=>row[1]+2))
   return '<div class="ar-track" aria-label="Race leaders">'+total.map(([team,n],i)=>
     '<div class="ar-lane"><strong>'+team+'</strong><span><img alt="" src="'+art(team==='Blaze'?'blaze':'mint')+'" style="left:'+(n/max*100)+'%"></span><b>'+n+' m</b></div>').join('')+'</div>'
 }
 const scoreline=()=>mode()===0&&teams().length<=2?raceBoard():'<div class="ar-scores">'+scores().map(([team,n])=>'<span>'+team+' <b>'+n+'</b></span>').join('')+'</div>'
 function save(){
   s.round=r
   if(r){s.coverage=r.coverage.slice();s.turns=r.turns.slice()}
   return api.save()
 }
 function lobby(){
   const tiles='<div class="ar-lanes">'+modes.map(([title,subtitle],i)=>{
     if(!canPlay(i))return ''
     if(novel&&i===0)subtitle='Outrun Blaze. Block his boost with evidence from the book.'
     return b('start'+i,hero(i)+'<span class="ar-copy"><strong>'+title+'</strong><span>'+subtitle+'</span></span>'+icon('play'),'ar-tile'+(mode()===i?' ar-picked':''))
   }).join('')+'</div>'
   if(lesson)return '<div class="ar-lobby"><div class="ar-topline"><div><p class="ar-tag">'+label()+' · '+ids().length+' present</p><h1>'+(novel?'Novel review':'Vocabulary review')+'</h1></div>'+
     '<div class="rl-activity-actions">'+b('teacher',icon('team')+' Attendance')+b('exit','Back to lesson')+'</div></div>'+
     '<p class="ar-deck">'+escape(lesson.name)+'</p>'+tiles+
     '<p class="ar-meta">Choose a game · 18 min · Game points only</p></div>'
   return '<div class="ar-lobby"><div class="ar-topline"><div><p class="ar-tag">'+(soloView?'Solo practice':(api.classLabel||'Speaking practice')+' · '+ids().length+' present')+'</p><h1>Activities</h1></div>'+(soloView?'':'<div class="rl-activity-actions">'+b('vault','Word Detective')+b('teacher',icon('team')+(inEvent?' Attendance':' Class setup'))+(inEvent?b('exit','Back to class'):'')+'</div>')+'</div>'+
   '<div class="ar-deck"><label for="arc-deck">15 words</label><select id="arc-deck">'+api.decks.map((d,i)=>'<option '+(i===s.deck?'selected':'')+' value="'+i+'">'+escape(d.name)+'</option>').join('')+'</select></div>'+
   tiles+
   '<p class="ar-meta">Choose an Activity to begin · 18 min · '+(inEvent?'Game points only':'Practice only')+'</p></div>'
 }
 function start(i){
   if(!ids().length){api.toast('Mark a seat present first.');return}
   if(!canPlay(i)){draw();return}
   s.mode=api.modes[i].id
   r=fresh(s,ids(),deck().words.length)
   if(lesson){r.lesson=lesson.name;r.kind=lesson.kind}
   active=true;paused=false;sheet='';now=performance.now()
   schedule(r,ids());save();api.immersive(true);draw()
 }
 const controls=()=>'<header class="ar-bar">'+b('pause',icon('pause')+' Pause','ar-pause','aria-keyshortcuts="Space"')+'<div class="ar-timing"><strong>'+modes[mode()][0]+'</strong><time>'+clock(r.remaining)+'</time></div>'+ (soloView||inEvent?'':b('screen',icon('sun')+' '+(display&&!display.closed?'Close view':'Project'),'ar-view'))+'</header>'
 const progress=()=>'<div class="ar-progress"><b>'+rounds()+' / '+label()+'</b><div aria-hidden="true">'+r.order.map((_,i)=>'<i class="'+(i<rounds()?'on':'')+'"></i>').join('')+'</div></div>'
 const showRetry=()=>r.phase==='clue'?r.turn.clueTry:r.turn.replyTry
 const current=()=>r.phase==='clue'?r.turn.clue:r.turn.reply
 const detail=()=>pick(['Explain what happened next.','Give a real example.','Compare it to something else.','Explain what might go wrong.','Connect it to a memory.'],r.turn.card)
 function hint(){
   const [w,m,sentence]=word()
   if(lesson){
     if(!r.turn.hint)return ''
     if(novel)return '“I think … because in the book …”'
     return sentence?.includes('____')?escape(sentence):'“My word is … . Here’s an example …”'
   }
   const distractors=[r.turn.card,(r.turn.card+4)%15,(r.turn.card+11)%15].sort((a,b)=>a-b)
   if(r.turn.replyTry>1||r.turn.hint>1)return '“I think it’s '+escape(w)+' because …” Then use '+escape(w)+' in a new sentence.'
   if(r.turn.hint)return distractors.map(i=>escape(deck().words[i][0])).join(' · ')
   return ''
 }
 const prompt=()=>r.phase==='clue'?'Give a full-sentence clue without saying the word.':r.turn.recap?'Use the word in a new sentence and give a reason.':r.turn.clue==null?'Which word fits? Use it in a sentence with a reason.':'Use the word and a detail you heard. Explain why.'
 // On one shared screen, everyone sees the prompt. Only grading reveals the
 // answer. Hints give a sentence frame or a blank, including after retries.
 function lessonSpeech(){
   const asking=r.phase==='clue', [question,meaning]=word()
   const title=novel?question:meaning
   const task=asking?(novel?'Read the question aloud.':'Ask “Which word means …?” using this clue.'):
     novel?'Answer in a full sentence. Add evidence from the book.':'Name the word and use it in a full sentence. Add a detail.'
   return '<div class="ar-oral">'+piece(name(current())+' · '+(asking?'Ask':r.turn.recap?'Recap':'Answer'),true)+
     '<h2 style="font-size:clamp(24px,2.6vw,36px)">'+escape(title)+'</h2><p>'+task+'</p>'+
     (showRetry()?'<p class="ar-meta">Try the whole sentence again.</p>':'')+
     (!asking&&hint()?'<p class="ar-guidance">'+hint()+'</p>':'')+
     (mode()===5&&!asking&&rounds()?'<p class="ar-meta">Last clue · '+findings()[rounds()-1]+'</p>':'')+'</div>'
 }
 function speech(projected=false){
   if(lesson)return lessonSpeech()
   const clue=r.phase==='clue',solo=r.turn.clue==null,attempt=showRetry()
   const [w,m]=word()
   const title=clue?(projected?'Listen closely':escape(w)):solo?(r.turn.recap?escape(w):escape(m)):'What was the word?'
   return '<div class="ar-oral">'+piece(name(current())+' · '+(clue?'Give a clue':r.turn.recap?'Bonus turn':'Reply'),true)+
     '<h2>'+title+'</h2>'+(clue&&!projected?'<p class="ar-def">'+escape(m)+'</p>':'')+
     '<p>'+(clue&&projected?'Remember one detail for your reply.':prompt())+'</p>'+
     (attempt?'<p class="ar-guidance">Start again from the first word.</p>':'')+
     (!clue&&hint()?'<p class="ar-guidance">'+hint()+'</p>':'')+
     (!clue?'<p class="ar-boost"><b>Go further</b> '+detail()+'</p>':'')+
     (mode()===5&&r.phase==='reply'?'<p class="ar-meta">Story clue '+Math.min(15,rounds()+1)+' · '+(rounds()?findings()[rounds()-1]:'A bell vanished from the tower. Use your word to describe what might have happened.')+'</p>':'')+
     (soloView?'<p class="ar-meta">Say it aloud. Check your answer yourself or ask a grown-up.</p>':'')+
     (clue?'<p class="ar-meta">Next up · '+name(r.turn.reply)+'</p>':'')+'</div>'
 }
 function marking(){
   const clue=r.phase==='clue',n=showRetry()
   if(lesson){
     const extra=novel?'With evidence':'With detail'
     const marks=clue?b('hide',name(r.turn.reply)+' answers '+icon('right'),'ar-main'):
       b('reason','Full sentence +'+speechScore(n,false),'ar-sub')+b('expand',extra+' +'+speechScore(n,true),'ar-main')
     return '<div class="ar-marks">'+marks+'</div><div class="ar-lower">'+b('retry','Try again')+
       (!clue&&!r.turn.hint?b('hint','Sentence hint'):'')+
       (!clue&&r.turn.replyTry&&!r.turn.recap?b('wrong','Retry later'):'')+
       (!clue&&r.turn.clue!=null?b('redo',icon('undo')+' Ask again'):'')+'</div>'
   }
   if(soloView && !r.turn.check){
    return '<div class="ar-marks">'+b('self','Check my sentence','ar-main')+'</div><div class="ar-lower">'+b('hint',r.turn.hint?'Sentence help':'Show choices','',r.turn.hint>1?'disabled':'')+'</div>'
   }
   const check=soloView?'<div class="ar-guidance"><b>'+escape(word()[0])+'</b> · Did you use this word correctly?</div>':''
   return check+'<div class="ar-marks">'+(clue?b('hide','Hide clue & pass '+icon('right'),'ar-main'):b('reason',(soloView?'I gave a reason +':'Reason +')+speechScore(n,false),'ar-sub')+b('expand',(soloView?'I added a detail +':'Expanded +')+speechScore(n,true),'ar-main'))+
    '</div><div class="ar-lower">'+b('retry','Start again')+
    (!clue?b('hint',r.turn.hint?'Sentence help':'Show choices','',''+(r.turn.hint>1||r.turn.replyTry>1?'disabled':'')):'')+
    (!soloView&&!clue&&r.turn.replyTry&&!r.turn.recap?b('wrong','Wrong · retry later'):'')+
    (!clue&&r.turn.clue!=null?b('redo',icon('undo')+' Clue'):'')+'</div>'
 }
 function chooseGrade(expanded){
   const t=r.turn
   r.gain=speechScore(t.replyTry,expanded);r.bonus=0;r.detail=expanded
   r.clueGain=t.clue==null?0:speechScore(t.clueTry,false)
   r.roll=Math.random();r.chosen=false
   r.phase='bonus';r.wait=delay;r.caption=''
 }
 function bonus(action){
   if(r.chosen)return
   let good=r.roll>=0.5
   switch(mode()){
    case 0:r.bonus=r.detail?3:0;r.caption=r.detail?'Speed boost!':teams().length>1?'Steady pace.':'Blaze boosts ahead.';break
    case 1:r.bonus=(good===(action==='left'))?3:1;r.caption=r.bonus===3?'Caught the comet!':'A trail of stardust.';break
    case 2:r.bonus=action==='risk'?(good?4:0):2;r.caption=action==='risk'?(good?'The raid worked!':'The guards saw you.'):'Vault secured.';break
    case 3:r.bonus=action==='risk'?(r.roll>.35?3:-1):1;r.caption=action==='risk'?(r.bonus===3?'A chest of gold!':'The dragon woke up.'):'Gold kept safe.';break
    case 4:r.bonus=action==='strike'?Math.max(0,4-Math.round(Math.abs(needle()-50)/9)):1;r.caption=r.bonus>=3?'Bullseye!':'Charge collected.';break
    case 5:r.caption=findings()[rounds()];break
   }
   if(r.turn.recap){r.caption='Every voice counts.';r.bonus=0}
   r.chosen=true;r.wait=mode()===5?5000:3200
 }
 function needle(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || s.light)return 50
    return 50-50*Math.cos((delay-r.wait)/320)
 }
 // Prepare the whole turn before writing XP. If the tab closes between
 // credits, the capped receipts can safely be replayed after reopening.
 function flush(){
  if(!r.pending?.length)return
  if(!soloView&&!inEvent){
   save()
   for(const [id,skill,amount] of r.pending)api.xp(id,skill,'vocabulary',amount)
  }
  delete r.pending
 }
 function settle(){
   const t=r.turn
   r.pending=[]
   const credit=(id,n,skill)=>{
    if(id==null)return
    r.turns[id]++;r.points[id]+=n
    if(skill==='Know')r.clues[id]++
    r.pending.push([id,skill,1])
   }
   credit(t.clue,r.clueGain,'Know')
   if(t.clue==null&&!t.recap)r.pending.push([t.reply,'Know',1])
   credit(t.reply,r.gain+r.bonus,'Speak')
   if(mode()===5&&r.detail&&!t.recap)r.pending.push([t.reply,'Analyze',1])
   r.blaze+=t.recap?2:(t.clue==null?3:6)-(mode()===0&&r.detail?1:0)
   r.last=t.reply
   if(!t.recap){r.coverage.push(t.card);r.checks.push({card:t.card,clue:t.clue,reply:t.reply})}
   else r.repeats++
   syncSeats(r,ids());schedule(r,ids());flush()
 }
 function feedback(projection=false){
   const options=[
     '',b('left','Left gate')+b('right','Right gate'),
     b('bank','Guard +2')+b('risk','Raid for 4'),
     b('bank','Bank +1')+b('risk','Risk for 3'),
     '<div class="ar-bolt"><i style="left:'+needle()+'%"></i></div>'+b('strike','Strike now','ar-main'), ''
   ]
   const total=r.gain+r.bonus
   const mark=lesson?(novel?'Book check':'Word check'):(r.detail?'Expanded':'Reason')
   return '<div class="ar-reveal">'+piece(name(r.turn.reply)+' · '+mark,true)+
    (novel?'':'<h2>'+escape(word()[0])+'</h2>')+'<p>'+escape(word()[1])+'</p>'+
    (r.chosen?'<p class="ar-boost">'+escape(r.caption)+'</p>':'<div class="ar-choices">'+options[mode()]+'</div>')+
    (mode()===5?'':'<p class="ar-meta">'+(r.turn.clue!=null?name(r.turn.clue)+' +'+r.clueGain+' · ':'')+name(r.turn.reply)+' +'+total+' '+modes[mode()][2]+'</p>')+
    (!projection?'<div class="ar-lower">'+b('undo',icon('undo')+' Undo')+b('next',r.chosen?'Next':'Auto pick',lesson?'ar-main':'')+'</div>'+(lesson&&r.chosen?'':countdown()):'')+'</div>'
 }
 const countdown=()=>'<div class="ar-count" aria-hidden="true"><i></i></div>'
 function endView(projected=false){
   const best=Math.max(...scores().map(x=>x[1]))
   const winners=scores().filter(x=>x[1]===best).map(x=>x[0])
   return '<div class="ar-finish">'+piece('All '+label()+(novel?' answered':' used')+' · '+r.turns.reduce((x,y)=>x+y,0)+' speaking turns',true)+
   '<h2>'+(mode()===5?'The bell rings again!':winners.length>1?'A shared victory':winners[0]+(winners[0]==='You'?' win!':' wins!'))+'</h2>'+
   (mode()===5?'<p>'+stories[r.culprit][3]+'</p>':scoreline())+
   (projected?'':inEvent?'<p>Points count for this game only.</p><div class="ar-marks">'+b(lesson?'exit':'finish',lesson?'Back to lesson':'Back to class','ar-main')+b('menu','More Activities')+'</div>':soloView?'<p>Great practice! Your school record stays unchanged.</p>'+b('menu','More Activities','ar-main'):'<p>Practice XP · One credit per skill per seat across vocabulary rematches.</p><div class="ar-marks">'+b('finish',mode()===0&&r.deck===0?'See my rewards':'See class','ar-main')+b('menu','More Activities')+'</div>')+'</div>'
 }
 function caseView(projection=false){
   return '<div class="ar-case">'+piece('15 clues · The Silent Bell',true)+'<h2>Who took the bell?</h2>'+
   '<p>Use the clues to explain who moved the bell, how and why. Give one reason per detective before choosing.</p>'+
   (r.tryCase?'<p class="ar-guidance">Look at the times. Whose location is still unknown?</p>':'')+
   '<div class="ar-choices">'+choices.map((t,i)=>projection?piece(t):b('case'+i,t)).join('')+'</div>'+
   '<details><summary>Review evidence</summary><ol>'+findings().map(t=>'<li>'+t+'</li>').join('')+'</ol></details></div>'
 }
 function hold(){
   const expired=r.remaining<=0
   if(sheet==='stop')return section('End practice','<h2>Close this round?</h2><p>'+(inEvent?'The class will lose this round’s progress.':'Completed turns stay in the practice record. This round cannot be resumed.')+'</p><div class="ar-marks">'+b('back','Keep round','ar-main')+b('menu','End round')+'</div>')
   const nobody=!ids().length
   return section('Practice · '+clock(r.remaining),'<h2>'+(nobody?'No one is present':expired?'Time is up':'Paused')+'</h2><p>'+
     (expired?'Keep your progress and add time to finish.':nobody?'Choose at least one seat in Class.':inEvent?'Resume in this tab when everyone is ready.':'Your place is saved. Resume when everyone is ready.')+'</p>'+progress()+
     '<div class="ar-marks">'+ (nobody?'':b('resume',expired?'Add 2 min & resume':'Resume','ar-main'))+(soloView?'':b('teacher',inEvent?'Attendance':'Class & teams'))+'</div>'+
     '<div class="ar-lower">'+b('exit',lesson?'Back to lesson':inEvent?'Leave for now':'Save & leave')+b('stop','End round')+'</div>'+
     (mode()===5&&r.phase==='reply'?'<p class="ar-meta">Story clue '+Math.min(15,rounds()+1)+' · '+(rounds()?findings()[rounds()-1]:'A bell vanished from the tower. Use your word to describe what might have happened.')+'</p>':'')+
     (lesson?'<details><summary>How to play</summary><p>'+(novel?'Read the question aloud. Answer it in a full sentence and support your idea with evidence.':'Read the meaning aloud. Name the word, use it in a full sentence and add a detail.')+'</p><p>Mark the response to reveal the answer. Use Undo to try again or Next to continue. Recaps give everyone equal turns.</p></details>':soloView?'<p>Say each word in a sentence. Give a reason and add a detail for extra points.</p>':'<details><summary>How to play</summary><p>Show the clue only to the first speaker. Everyone else looks away'+(inEvent?'':' or watches the projector')+'. Let the speaker hide it. The listener gives a full sentence with a reason. Add an example or consequence to earn more.</p><p>Missing a word? Repeat the whole sentence. A retry lowers only that speaker’s points. Wrong after a retry returns the word later.'+(inEvent?'':' A correct answer restores lost practice XP.')+'</p><p>'+modes[mode()][1]+' Team score is the average per present seat. Recap turns keep speaking opportunities fair.</p><p>Space pauses. Use C to hide a clue, R to retry, 1 or 2 to mark, Z to undo the latest uncommitted mark.</p></details>'))
 }
 function content(projected=false){
   if(r.phase==='done')return endView(projected)
   if(paused)return projected?'<div class="ar-finish"><h2>Paused</h2><p>Hold your thought.</p></div>':hold()
   if(r.phase==='case')return caseView(projected)
   if(r.phase==='wrong')return '<div class="ar-finish"><h2>Another try later</h2><p>We’ll come back to this '+(novel?'question':'word')+'.</p>'+(projected?'':b('undo',icon('undo')+' Undo')+countdown())+'</div>'
   if(r.phase==='bonus')return feedback(projected)
   return speech(projected)+(projected?'':marking())
 }
 function closeProjection(){
  if(display&&!display.closed)display.close()
  display=null
 }
 function project(){
  if(!display||display.closed)return
  try{
   const d=display.document
   d.body.innerHTML='<main class="ar-project auArc"><p class="ar-tag">SPARKADE · '+modes[mode()][0]+'</p><div class="ar-panel">'+hero(mode())+'<section class="ar-inner">'+content(true)+'</section></div>'+progress()+(paused||r.phase==='done'?'':scoreline())+'</main>'
  }catch{display=null;api.toast('The class display disconnected.')}
 }
 function screen(){
   if(display&&!display.closed){closeProjection();return}
   display=window.open('','_blank','popup,width=1180,height=760')
   if(!display){api.toast('Allow pop-ups for the class display.');return}
   try{
    display.opener=null
    const d=display.document
    d.title='SPARKADE · Student view'
    const style=d.createElement('link')
    style.rel='stylesheet';style.href=new URL('../aurora/activities.css',import.meta.url).href
    d.head.append(style);d.body.style.margin='0';d.body.style.background='#112749';d.body.style.color='#fff8e7'
   }catch{closeProjection();api.toast('Try opening the display again.')}
 }
 function draw(){
   if(dead)return
   if(active&&!soloView&&!inEvent&&r.phase==='done'&&mode()===0&&r.deck===0&&!r.logged){
    r.logged=true
    const day=api.daily()
    day.rally={seats:r.turns.slice(),words:r.coverage.slice(),scores:scores(),at:Date.now()}
    for(const id of ids())if(r.turns[id])api.memory(s.players[id],'Flew the Skyway in '+r.turns[id]+' turns. We used all 15 words from Camping with the President.')
    api.music(s,'hatch');save()
   }
   let body
   if(active){
    body='<div class="ar-game">'+(r.phase!=='done'&&!paused?controls():'')+
     (paused&&r.phase!=='done'?hold():'<div class="ar-panel">'+hero(mode())+'<div class="ar-inner">'+content()+'</div></div>'+
      (r.phase==='done'?'':progress()+scoreline()))+'</div>'
   }else body=lobby()
   root.innerHTML='<div class="auArc">'+body+'</div>'
   if(active){project();window.scrollTo(0,0)}
 }
 function complete(){
   if(r.phase==='wrong'){
     r.pending=[[r.turn.reply,'Speak',-1]]
     const [card]=r.order.splice(rounds(),1);r.order.push(card)
     r.last=r.turn.reply
     schedule(r,ids());flush()
   }else if(r.phase==='bonus'){
     if(!r.chosen)bonus('bank')
     else {settle();if(r.phase==='done')api.chime('magic')}
   }
 }
 function suspend(){
   if(!active||r.phase==='done')return
   paused=true;sheet='';save();draw()
 }
 function action(a){
   if(!a||dead||root.inert)return
   if(soloView&&['teacher','screen','wrong','finish'].includes(a))return
   if(a==='vault'&&!lesson&&!soloView&&!active){api.go('vault');return}
   if(a==='teacher'||a==='exit'){
    if(lesson&&r?.phase==='done')r=null
    s.arcLaunch=false;save();api.go(a==='teacher'?'teacher':soloView?'home':'trail');return
   }
   if(!active){
    if(/^start[0-5]$/.test(a))start(+a.slice(-1))
    return
   }
   const stamp=performance.now()
   if(a==='screen'){if(inEvent)return;screen();draw();return}
   if(a==='pause'){suspend();return}
   if(a==='stop'||a==='back'){sheet=a==='stop'?'stop':'';draw();return}
   if(a==='menu'||a==='finish'){
     const rewards=r?.logged&&a==='finish'
     s.arcLaunch=false;s.round=r=null;active=false;api.save();api.go(rewards?'recap':a==='finish'?inEvent?'trail':'teacher':a==='menu'&&sheet==='stop'&&!soloView?'trail':'activities');return
   }
   if(a==='resume'){
    if(!ids().length)return
    if(!r.remaining)r.remaining=120000
    paused=false;sheet='';now=stamp;guard=stamp+160;save();draw();return
   }
   if(paused||stamp<guard)return
   if(r.phase==='case'&&/^case[0-2]$/.test(a)){
     if(a==='case'+r.culprit){r.phase='done';api.chime('magic')}
     else r.tryCase=true
   }else if(a==='undo'&&['bonus','wrong'].includes(r.phase)){r.phase='reply';api.chime('undo')}
   else if(a==='next'&&r.phase==='bonus')complete()
   else if(r.phase==='bonus'&&!r.chosen&&['bank','risk','left','right','strike'].includes(a))bonus(a)
   else if(r.phase==='clue'&&a==='hide')r.phase='reply'
   else if(r.phase==='reply'&&a==='redo'&&r.turn.clue!=null)r.phase='clue'
   else if(r.phase==='reply'&&a==='self')r.turn.check=true
   else if(r.phase==='reply'&&a==='hint')r.turn.hint=Math.min(2,r.turn.hint+1)
   else if(a==='retry'&&['clue','reply'].includes(r.phase)){r.turn[r.phase+'Try']++;r.turn.check=false}
   else if(a==='wrong'&&r.phase==='reply'&&r.turn.replyTry>0&&!r.turn.recap){r.phase='wrong';r.wait=3200}
   else if(r.phase==='reply'&&(!soloView||r.turn.check)&&['reason','expand'].includes(a)){
     chooseGrade(a==='expand')
     if([0,5].includes(mode())||r.turn.recap)bonus('bank')
     api.chime('good')
   }else return
   guard=stamp+170;now=stamp;save();draw()
 }
 function tick(){
   const stamp=performance.now(),elapsed=Math.max(0,stamp-now)
   now=stamp
   if(dead||paused||!active||r.phase==='done'||root.inert)return
   if(display&&display.closed){display=null;draw()}
   if(lesson&&r.phase==='bonus'&&r.chosen)return // Leave the answer up until the teacher advances.
   if(r.phase==='wrong'||r.phase==='bonus'){
     r.wait-=elapsed
     const bar=root.querySelector('.ar-count i')
     if(bar)bar.style.transform='scaleX('+Math.max(0,r.wait/(r.phase==='wrong'?3200:r.chosen?(mode()===5?5000:3200):delay))+')'
     if(r.wait<=0){complete();guard=stamp+160;save();draw();return}
     if(mode()===4&&!r.chosen){
      try{for(const d of [root,display?.document]){const pin=d?.querySelector('.ar-bolt i');if(pin)pin.style.left=needle()+'%'}}catch{display=null}
     }
   }
   r.remaining=cut(r,elapsed)
   if(r.remaining<=0){suspend();return}
   if(stamp-saveAt>=2500){saveAt=stamp;save()}
   const time=root.querySelector('time'),label=clock(r.remaining)
   if(time&&time.textContent!==label)time.textContent=label
 }
 function click(e){const btn=e.target.closest('button[data-arc]');if(btn&&root.contains(btn))action(btn.dataset.arc)}
 function change(e){if(!lesson&&!active&&e.target.id==='arc-deck'){s.deck=+e.target.value;s.coverage=[];s.turns=zeros();save();draw()}}
 function key(e){
   if(!active||e.ctrlKey||e.altKey||e.metaKey||e.repeat||r.phase==='done'||root.inert)return
   const a=e.code==='Space'?paused?'resume':'pause':({r:'retry',c:'hide','1':'reason','2':'expand',z:'undo',Escape:'pause'})[e.key]
   if(a){e.preventDefault();action(a)}
 }
 const visibility=()=>{if(document.hidden)suspend()}
 const leave=()=>{closeProjection();if(active)save()}
 root.addEventListener('click',click)
 root.addEventListener('change',change)
 document.addEventListener('keydown',key)
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',leave)
 const ticker=setInterval(tick,65)
 const launch=s.arcLaunch;s.arcLaunch=false
 if(r){
   flush()
   const present=ids()
   if(present.length){
    syncSeats(r,present)
    if(!['done','case'].includes(r.phase)&&(!present.includes(r.turn.reply)||(r.turn.clue!=null&&!present.includes(r.turn.clue))))schedule(r,present)
    paused=r.phase!=='done'&&(!r.remaining||!launch)
   }
   api.immersive(true);save();draw()
 }else if(launch&&ids().length)start(mode())
 else draw()
 return ()=>{
   dead=true;clearInterval(ticker)
   root.removeEventListener('click',click);root.removeEventListener('change',change)
   document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',leave)
   closeProjection()
   if(active&&s.round===r)save()
 }
}
