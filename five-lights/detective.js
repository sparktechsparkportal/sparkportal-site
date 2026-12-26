import {lessonSession} from './lesson-session.js?v=220'
import {schoolLedger,today} from './detective-ledger.js?v=220'
import {decks,challenges,avoid,parseDeck} from './detective-cases.js?v=3'
import {practiceLedger} from './detective-practice.js?v=3'
import {planRound} from './detective-rounds.js?v=3'
import {el,box,line,small,h,text,btn,label,icon,action,primary,picture,teams,scoreboard,celebration,clues,cases,projector,clock} from './detective-view.js?v=4'

const main=document.querySelector('#room'),nav=document.querySelector('#actions')
const modal=document.querySelector('#panel'),banner=document.querySelector('#notice')
const target=/^#((?:[A-Z0-9-]|%20){1,16})\/(20\d\d-\d\d-\d\d)(?:\/\d{1,2})?$/.exec(location.hash)
const code=target?.[1]?.replaceAll('%20',' '),day=target?.[2]
const params=new URLSearchParams(location.search),from=params.get('from')
let classroom=null
function backToClass(){
 if(busy)return
 display.close()
 if(from==='practice'&&window.parent!==window)window.parent.postMessage('vault:back',location.origin)
 else if(from==='lesson'&&context)location.assign('./#open/'+encodeURIComponent(code))
 else if(from==='shelf')location.assign('./play.html?v=20')
 else location.assign('./#classroom')
}
function backButton(){return btn(from==='shelf'?'Back to games':'Back to lesson',backToClass)}
const context=code&&/^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
const when=context?code+'  ·  '+new Date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Word Detective'
const display=projector()
const settings={time:0,level:'normal',sound:false}
const levelNames={easy:'Easy',normal:'Classic',expert:'Expert'}
let owner=false,stop,logout,ledger,state,present,roundStart=0,phase='home',busy=false,t,chosen,reveal=false,help=0
let audio,lastTimer,running=false,seconds=0,deadline=0,ticker,noticeID,modalReturn,wasTiming=false
const preview=()=>owner&&day>today()
const active=()=>state.people.filter(p=>present.has(p.id))
const who=id=>id==='clue'?'Teacher':state.people.find(p=>p.id===id)?.name||'—'
const round=()=>planRound(active(),state.records,roundStart)
const played=()=>state.records.length-roundStart
const success=r=>r.definition==='c'&&r.sentence==='c'
const gameDeck=()=>decks.find(d=>d.id===state.deckId)
const card=()=>state.deck[state.records.length%state.deck.length]
const solo=()=>present.size===1
const canPlay=()=>present.size>=(owner?2:1)
const setState=next=>{state=next;if(!owner){present=new Set(next.here);roundStart=next.roundStart}}
const short=(title,type,fn)=>label(btn(icon(type),fn,'sq'),title)
const link=(title,url)=>Object.assign(el('a','shortcut',title),{href:url})
const select=(title,values,current,change)=>{
  const field=el('select','')
  for(const [id,name] of values)field.add(new Option(name,id,false,id===current))
  field.setAttribute('aria-label',title)
  field.onchange=()=>change(field.value)
  return el('label','select',small(title),field)
}
function toast(s){
  clearTimeout(noticeID);banner.textContent=s;banner.hidden=false
  noticeID=setTimeout(()=>{banner.hidden=true;banner.textContent=''},3200)
}
// Short non-musical effects only. No background soundtrack or audio download.
function sound(kind){
  if(!settings.sound)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    const a=audio.currentTime
    const [from,to,length,type]=({seal:[320,65,.18,'triangle'],turn:[520,270,.095,'sine'],key:[620,1350,.26,'sine'],tick:[380,130,.07,'triangle'],unlock:[210,1550,.52,'triangle']})[kind]
    const tone=audio.createOscillator(),vol=audio.createGain()
    tone.type=type;tone.frequency.setValueAtTime(from,a);tone.frequency.exponentialRampToValueAtTime(to,a+length*.7)
    vol.gain.setValueAtTime(.001,a);vol.gain.linearRampToValueAtTime(.115,a+.012);vol.gain.exponentialRampToValueAtTime(.001,a+length)
    tone.connect(vol).connect(audio.destination);tone.start(a);tone.stop(a+length)
  }catch{settings.sound=false}
}
function tick(){
  if(running)seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000))
  if(lastTimer!==seconds&&running&&seconds<=3)sound('tick')
  lastTimer=seconds
  main.querySelectorAll('[data-clock]').forEach(n=>{n.textContent=seconds+'s';n.classList.toggle('urgent',seconds<=5)})
  display.ticks(seconds)
  if(!seconds&&running){pause();draw();toast('Time! Finish the clue or restart the clock. No penalty.')}
}
function pause(){clearInterval(ticker);running=false}
function resume(){if(!seconds)return;pause();running=true;deadline=Date.now()+seconds*1000;ticker=setInterval(tick,150);tick()}
function timerTools(v){
  const control=seconds===0?'Restart clock':running?'Pause clock':'Resume clock'
  return box('timing',clock(v),short(control,seconds===0?'undo':running?'pause':'play',()=>{
    if(running)pause();else{if(!seconds)seconds=settings.time;resume()}
    draw()
  }))
}
function options(offset){
  const start=(state.records.length*4+offset)%challenges.length
  return challenges[start]
}
// Nothing from the grade book or roster is passed into the public display.
function view(){
  const records=state.records.slice(roundStart),n=records.length,plan=round()
  const points=[0,0]
  for(const [i,r] of records.entries())if(success(r))points[i%2]+=15
  const goal=Math.max(1,Math.min(4,plan.target||4))
  const wins=records.filter(success).length,won=n>0&&success(records[n-1])
  const v={phase,played:n,target:plan.target,active:phase==='finish'?-1:phase==='result'?(n-1)%2:n%2,
    goal,points,shared:plan.target%2===1||solo(),keys:Math.min(wins,goal),won,justOpened:won&&wins===goal,gained:won&&wins<=goal,
    choices:[0,1,2].map(i=>options(i).title)}
  if(phase==='clue'||phase==='guess'||phase==='speak'){
    v.challenge=chosen;v.seconds=seconds;v.timed=settings.time>0;v.starter=help>1
    if(phase==='speak')v.support=help>1?'“I saw ___ when ___.”  /  “I would use ___ to ___.”':help?'Try once more. Give an example.':''
    if((phase==='clue'&&reveal&&!solo())||phase==='speak'){
      v.revealed=true;v.word=card().word;v.chips=avoid(card(),settings.level)
    }
  }
  return v
}
function tools(){
  const speaker=short(settings.sound?'Mute sounds':'Enable sounds',settings.sound?'sound':'mute',()=>{
    settings.sound=!settings.sound;sound('turn');tools();toast(settings.sound?'Sound effects on':'Sound effects off')
  })
  speaker.setAttribute('aria-pressed',String(settings.sound))
  document.querySelector('#context').replaceChildren(el('span','mode',owner?(preview()?'Preview':'School'):'Practice'),el('span','date',when))
  nav.replaceChildren(short('How to play','help',how),speaker,
    projectButton())
  if(from)nav.prepend(backButton())
  if(owner)nav.append(btn('Practice',practice),btn('Sign out',logout))
  else if(context)nav.append(btn('Open school lesson',connect,'schoolLink'))
}
function projectButton(){
  const title=display.connected()?'Close projector':'Open projector'
  return label(btn(line(icon('screen'),el('span','optional',display.connected()?'Close projector':'Projector')),()=>{
    if(display.connected())display.close()
    else if(!display.open())return toast('Allow the class display to open in a second window.')
    tools();display.render(view())
  }),title)
}
function panel(title,...items){
  if(!modal.open){
    modalReturn=document.activeElement
    wasTiming=running;pause()
  }
  modal.replaceChildren(box('panelhead',Object.assign(h(title),{id:'panelTitle'}),short('Close','close',dismiss)),...items)
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function dismiss(){
 if(selectionBefore){present=selectionBefore;selectionBefore=null}
 modal.close()
}
modal.oncancel=e=>{e.preventDefault();dismiss()}
modal.onclose=()=>{if(modal.open)return;if(wasTiming&&phase==='clue')resume();wasTiming=false;modalReturn?.focus?.({preventScroll:true})}
function how(){
  panel('How to play',
    ...[['Pick a case','The team picks a seal. The clue giver sees the word on the teacher screen. Keep the class display facing everyone else.'],
    ['Describe it','Use the challenge to give a clue in a full sentence. Avoid the target and the marked words. The clock is optional.'],
    ['Listen and guess','The detective explains a guess. A listener recalls a detail. Reveal the answer only after hearing them.'],
    ['Make a sentence','The detective uses the word in a new sentence. Allow one retry, then offer a starter. A full answer earns full credit.'],
    ['Free the dragon','Each correct pair earns 15 points and a key until the vault opens. With an odd number of cases, the class shares one score. Everyone gets both speaking roles. In solo practice, the teacher gives the clues.']].map(([title,copy],i)=>box('rule',el('b','num',String(i+1)),box('',el('strong','',title),text(copy)))),
    text('Know and Speak are separate. Each is capped at +1 per activity. Passing is neutral. A wrong sentence can cost 1 Speak XP. No Sparkles change.','muted'),primary('Got it',dismiss))
}
let selectionBefore=null
function attendance(){
  if(owner&&!selectionBefore)selectionBefore=new Set(present)
  const checkboxes=box('attendance'),message=small(''),controls=line()
  const update=()=>{
    message.textContent=present.size+' of '+state.people.length+' present'
    if(!owner)setState(ledger.attendance([...present]))
  }
  for(const p of state.people){
    const c=Object.assign(el('input',''),{type:'checkbox',checked:present.has(p.id)})
    c.onchange=()=>{if(c.checked)present.add(p.id);else present.delete(p.id);update()}
    checkboxes.append(el('label','seat',c,p.name))
  }
  if(!owner&&!state.records.length){
    controls.append(select('Number of players',Array.from({length:60},(_,i)=>[String(i+1),String(i+1)]),String(state.people.length),
      v=>{setState(ledger.resize(Number(v)));attendance()}))
  }
  if(!owner&&state.people.length<60)controls.append(action('plus','Add player',()=>{setState(ledger.add());attendance()}))
  controls.append(btn('Select all',()=>{present=new Set(state.people.map(p=>p.id));update();attendance()}),btn('Clear',()=>{present.clear();update();attendance()}))
  update()
  panel('Who’s here?',text(owner?'Confirm who is present before awarding school XP.':'Uncheck players who leave. Add a fresh seat for a newcomer.'),controls,message,checkboxes,
    primary('Done',()=>{
      selectionBefore=null
      if(owner&&classroom&&!classroom.save(day,state.people,new Set(state.people.filter(p=>!present.has(p.id)).map(p=>p.id))))toast('Attendance applies in this game only.')
      dismiss()
    }))
}
function deckPanel(){
  if(owner||state.records.length)return
  const options=box('decks')
  for(const d of decks){
    const b=btn(box('deckChoice',icon(d.icon),box('',el('strong','',d.title),text(d.description,'muted')),icon(state.deckId===d.id?'check':'right')),
      ()=>{setState(ledger.chooseDeck(d.id));dismiss()})
    options.append(label(b,d.title))
  }
  panel('Choose a deck',options,action('plus','Use my words',wordsPanel),text('Each themed deck has 12 words. Every card appears once before any repeat.','muted'))
}
function wordsPanel(){
  const field=Object.assign(el('textarea',''),{placeholder:'lantern\nforest\npotion | mix, magic, drink, bottle, witch',maxLength:9000,autocomplete:'off',spellcheck:false})
  field.setAttribute('aria-label','Word cards')
  if(state.custom)field.value=state.deck.map(c=>c.word+(c.words.length?' | '+c.words.join(', '):'')).join('\n')
  const message=text('','muted')
  const apply=primary('Use these cards',()=>{try{setState(ledger.chooseDeck('custom',field.value));dismiss()}catch(e){message.textContent=e.message}})
  function check(){
    try{const parsed=parseDeck(field.value),plain=parsed.filter(c=>!c.words.length).length
      message.textContent=parsed.length+' cards ready.'+(plain?' For '+plain+' plain words, avoid the word and its word family.':'')
      apply.disabled=false
    }catch(e){message.textContent=field.value.trim()?e.message:'Add at least one word.';apply.disabled=true}
  }
  field.oninput=check;check()
  panel('Your own mystery words',text('Paste one word per line or separate words with commas. To set your own restrictions, add a bar and five words to avoid.'),field,message,
   text('Custom cards and their practice scores stay in this tab until reload. Leave student details out.','muted'),line(btn('Back',deckPanel),apply))
}
function settingsPanel(){
  const levels=box('levels'),times=line()
  for(const [id,title] of Object.entries(levelNames)){
    const n={easy:2,normal:3,expert:5}[id]
    levels.append(label(btn(box('',el('strong','',title),text(n+' words to avoid')),()=>{settings.level=id;settingsPanel()},settings.level===id?'chosen':''),title))
  }
  for(const n of [0,20,30,45,60])times.append(btn(n?n+'s':'Off',()=>{settings.time=n;settingsPanel()},settings.time===n?'chosen':''))
  panel('Round settings',small('Difficulty'),levels,small('Clue timer'),times,text('Pause any time. Running out of time never removes points.','muted'),primary('Done',dismiss))
}
function reset(){
  panel('Reset practice?',text('This clears the practice scores and turns on this browser. School records stay unchanged.'),
    line(btn('Cancel',dismiss),btn('Reset scores',()=>{setState(ledger.reset());phase='home';dismiss()},'gold')))
}
function record(){
  const plan=round(),table=el('table','',el('thead','',el('tr','',...['Player','Turns','Know','Speak'].map(t=>el('th','',t)))))
  const body=el('tbody','')
  for(const p of state.people){
    const scores=state.scores[p.id]||{}
    const turns=state.records.slice(roundStart).filter(r=>r.k.pupil===p.id||r.s.pupil===p.id).length
    body.append(el('tr','',...[p.name+(present.has(p.id)?'':' · out'),turns,scores.Know||0,scores.Speak||0].map(v=>el('td','',String(v)))))
  }
  table.append(body)
  const copy=plan.complete&&plan.equal&&!solo()?'Everyone has had equal turns.':plan.complete?'Round complete.':plan.remaining+' cases left for this group.'
  const buttons=line(btn('Close record',dismiss))
  if(played()&&!preview()&&!state.requiresNewRound&&!state.partial)buttons.append(btn('Undo last card',()=>{dismiss();perform(null)}))
  panel('XP record',text(copy),text('Turns this round · XP for the full activity · 0 Sparkles','muted'),table,buttons)
}

function status(){
 if(owner&&classroom?.warning(day))return classroom.warning(day)
 if(preview())return 'Preview only · School XP opens on the lesson date in Seoul.'
 if(owner)return 'School XP · Confirm attendance and use one scoring device.'
 if(state.custom)return 'Private practice · Reloading clears custom cards and scores.'
 return ledger.stored()?'Practice saves in this browser. School XP is off.':'Storage unavailable · Keep this tab open.'
}
function home(){
 const plan=round(),remaining=plan.remaining
 const tile=(image,title,name,fn)=>{const b=btn(box('tileContents',icon(image),box('tileText',small(title),el('strong','',name)),icon('right')),fn,'tile')
   return label(b,title+' · '+name)}
 const startTitle=!canPlay()?'Choose players':plan.complete?'See results':played()?'Resume round':'Start round'
 const headline=el('h1','title',el('span','','Word'),el('span','','Detective'))
 const deck=owner?'School deck':state.custom?'My words':gameDeck()?.title||'Classic'
 const players=present.size+(solo()?' player':' players')
 const deckTile=tile(gameDeck()?.icon||'book','Word deck',deck,()=>{
   if(owner)return toast('These cards come from the selected school lesson.')
   if(state.records.length)return panel('Change deck?',text('Finish this game before starting another deck. Resetting clears your practice scores.'),line(btn('Cancel',dismiss),btn('Reset and choose',()=>{setState(ledger.reset());deckPanel()},'gold')))
   deckPanel()
 })
 const stage=box('hero',box('intro',box('eyebrow',icon('star'),'The castle vault',icon('star')),headline,
   text('Give a clue. Guess the word. Free the dragon.','subtitle'),
   primary(startTitle,()=>canPlay()?next():attendance()),
   text(canPlay()?remaining+' cases left  ·  '+state.deck.length+' words in this deck':owner?'Mark at least two students present.':'Choose who’s playing.','homeMeta')),
   picture('vault'))
 const row=box('settings',tile('users','Attendance',players,attendance),deckTile,
   tile('gear','Difficulty & timer',levelNames[settings.level]+'  ·  '+(settings.time?settings.time+'s':'No timer'),settingsPanel))
 const foot=line(text(status(),'muted'),btn('XP record',record,'quiet'))
 if(!owner)foot.append(btn('Reset practice',reset,'quiet'))
 return box('home',stage,row,foot)
}
function switchPlayers(){
 pause();reveal=false;help=0;wasTiming=false
 phase='home';t=chosen=null;draw();attendance()
}
function next(){
 pause();help=0;reveal=false;chosen=null
 if(!canPlay()){phase='home';draw();return}
 const p=round()
 if(p.complete){phase='finish';draw();return}
 phase='pick';t={n:state.records.length,k:p.k,s:p.s,definition:'c',sentence:'c'}
 draw()
}
function again(){
 if(owner)roundStart=state.records.length
 else setState(ledger.rematch())
 sound('turn');next()
}
function chooseCase(i){
 if(phase!=='pick')return
 chosen=options(i);phase='clue';reveal=false;sound('seal')
 seconds=settings.time;if(seconds)resume()
 draw()
}
function roles(plan){
 const role=(title,id)=>box('role',small(title),el('strong','',who(id)))
 const row=box('roles',role('Clue giver',t.k))
 if(!solo()){
   const swap=short('Swap roles','swap',()=>{[t.s,t.k]=[t.k,t.s];draw()})
   swap.disabled=phase!=='pick'||(!plan.canSwap&&t.k===plan.k)
   if(swap.disabled)swap.title='Keep both roles balanced'
   if(phase==='pick')row.append(swap)
 }
 row.append(role('Detective',t.s))
 if(plan.listener)row.append(role('Listener',plan.listener))
 return row
}
const retry=()=>help===2?null:btn(help?'Show starter':'Try again',()=>{
  help++;sound('turn');draw()
})
function chooseScene(v){
 const plan=round()
 return box('play choose',roles(plan),small((v.shared?'Whole class':teams[v.active])+'  /  Case '+(played()+1)+' of '+plan.target),
    h('Which seal will you break?'),cases(v,chooseCase),
    text(plan.listener?who(plan.listener)+', listen for a detail to share.':'Choose a case together.','muted'))
}
function clueScene(v){
 const avoidWords=avoid(card(),settings.level)
 const msg=help>1?text(chosen.starter,'starter'):help?text('Try another clue. Say it in a full sentence.','starter'):null
 const side=box('secretBox',small('For '+who(t.k)+' only'),el('strong','secret',card().word),small(avoidWords.length?'Avoid these words':'Avoid the word and its word family'),clues(avoidWords))
 const steps=box('clueText',line(small(chosen.title),settings.time?timerTools(v):null),h(chosen.prompt),
    text(who(t.s)+', listen for a clue.','muted'),msg)
 const nextButton=primary('Hear the guess',()=>{phase='guess';pause();help=0;reveal=false;sound('turn');draw()})
 const controls=line(retry(),nextButton)
 if(display.connected()&&!solo())controls.prepend(btn(reveal?'Hide word':'Show word on projector',()=>{
   if(reveal){reveal=false;draw();return}
   panel('Is the detective looking away?',text('The class display will show the word and restrictions. Hide them before the detective turns around.'),
     line(btn('Cancel',dismiss),btn('Show to clue giver',()=>{reveal=true;dismiss()},'gold')))
 }))
 return box('play',roles(round()),box('split',side,steps),controls)
}
function guessScene(){
 const plan=round(),person=plan.listener?who(plan.listener):who(t.s)
 return box('play ask',roles(plan),small('Before the reveal'),h('“I think it’s ___ because I heard ___.”'),
   box('listen',small(person+' · Recall a detail'),text(chosen.listen,'lead')),
   line(btn('One more clue',()=>{phase='clue';draw()}),
    primary('Reveal answer',()=>{phase='speak';help=0;sound('key');draw()})))
}
const scoreButtons=()=>{
 const title=owner?'Both correct · Save XP':'Both correct +15'
 return line(retry(),btn('Other result',otherResult),action('check',solo()?'Correct +15':title,()=>perform({...t}),'gold'))
}
function sentenceScene(v){
 return box('play answer',roles(round()),small(who(t.s)+'  /  Use the word in a new sentence'),
   el('strong','secret reveal',card().word),text(v.support||'Make the meaning clear.','lead'),
   preview()?box('hold',text(status()),btn('Return to practice',()=>location.reload())):scoreButtons())
}
function otherResult(){
 const proposed={...t,definition:solo()?'c':'p',sentence:'p'}
 const fields=box('fields')
 if(!solo())fields.append(select(who(t.k)+' · Definition',[['c','Correct · Know'],['p','Pass · no XP']],proposed.definition,v=>proposed.definition=v))
 fields.append(select(who(t.s)+' · Sentence',[['c','Correct · Speak'],['p','Pass · no XP'],['w','Wrong · −1 Speak']],proposed.sentence,v=>proposed.sentence=v))
 panel('Score this pair',text('Allow one retry, then offer a sentence starter. A pass earns no XP.'),fields,
  line(btn('Cancel',dismiss),primary(owner?'Save school XP':'Confirm turn',()=>{dismiss();perform(proposed)})))
}
function endScene(v){
 const plan=round(),finished=phase==='finish'
 const move=finished?primary('Play again',again):primary(plan.complete?'Finish round':'Next case',next)
 const footer=finished?line(text('Check the XP record for individual turns.','muted'),move):line(text(plan.remaining?plan.remaining+' more to finish the rotation.':'Everyone has finished this rotation.','muted'),move)
 return box('play end',celebration(v),footer)
}
function draw(){
 if(busy||!state||phase==='error'||phase==='gate')return
 tools()
 const v=view()
 const activeStage=phase!=='home'
 main.className=activeStage?'playing':''
 if(!activeStage)main.replaceChildren(home())
 else{
    const ui={pick:chooseScene,clue:clueScene,guess:guessScene,speak:sentenceScene,result:endScene,finish:endScene}
    const controls=box('tray',action('users','Attendance',switchPlayers),btn('XP record',record))
    if(played()&&!preview())controls.append(action('undo','Undo last card',()=>perform(null)))
    controls.append(btn('Back to setup',()=>{phase='home';reveal=false;pause();draw()},'quiet'))
    main.replaceChildren(scoreboard(v),ui[phase](v),controls)
 }
 display.render(v)
}
function recover(turn,isUndo,msg){
 phase='error';pause();display.render({phase:'hold'})
 const row=state.partial,choices=line()
 if(turn&&ledger.pending)choices.append(primary('Check and retry',()=>perform(turn)))
 if(isUndo&&ledger.undoing)choices.append(primary('Retry undo',()=>perform(null)))
 if(row&&!state.requiresNewRound&&!preview()&&!isUndo)choices.append(btn('Undo incomplete card',()=>perform(null)))
 if(state.canStartNewRound&&!preview()&&!isUndo)choices.append(btn('Keep XP and start new round',async()=>{
   if(busy)return
   busy=true;main.inert=true
   try{
     state=await ledger.newRound();roundStart=0;present.clear();phase='home'
     toast('XP kept. Confirm attendance for the new round.')
   }catch(e){recover(null,false,e.message)}
   finally{busy=false;main.inert=false;if(phase==='home')draw()}
 }))
 const heading=state.requiresNewRound?'Review the register':row?'Incomplete card':'Check this turn'
 const summary=state.requiresNewRound?'The register or earlier round changed. Earlier XP stays on the original activity.':row?who((row.k||row.s).pupil)+' has a saved '+(row.k?'definition':'sentence')+' record. The other role is unconfirmed.':'Check the saved receipts before continuing.'
 choices.append(btn('XP record',record),btn('Reopen lesson',()=>location.reload()))
 main.replaceChildren(box('play',h(heading),text(summary),text(msg||'','warn'),choices))
}
async function perform(turn){
 if(busy||preview())return
 busy=true;pause();reveal=false
 main.inert=nav.inert=true
 main.setAttribute('aria-busy','true')
 const priorPhase=phase
 try{
   if(owner){
     display.render({phase:'hold'})
     main.replaceChildren(box('play',h('Checking school XP…'),text('Waiting for the saved lesson record.')))
   }
   setState(await(turn?ledger.save(turn,present):ledger.undo()))
   if(state.requiresNewRound||state.partial)return recover(null,false)
   if(!turn){
     toast('Last card undone.');phase='home'
   }else{
     phase='result'
     const v=view()
     sound(v.justOpened?'unlock':v.won?'key':'turn')
     if(owner)toast('School XP verified.')
   }
 }catch(e){
   if(owner){
     try{state=await ledger.refresh()}catch{state=ledger.current()}
     recover(ledger.pending?turn:null,ledger.undoing,e.message)
   }else{toast(e.message);phase=priorPhase}
 }finally{
   busy=false;main.inert=nav.inert=false;main.removeAttribute('aria-busy')
   if(phase!=='error'){
     if(!turn&&phase==='home'&&canPlay())next()
     else draw()
   }
 }
}
function practice(){
 const dest=new URL(location.href)
 dest.searchParams.delete('from');location.replace(dest.href)
}
async function connect(){
 if(!context||owner||busy)return
 pause();display.close();owner=true;state=ledger=null;present=new Set();phase='gate';roundStart=0;t=chosen=null
 const back=practice
 nav.replaceChildren(...(from?[backButton()]:[]),btn('Practice',back))
 main.replaceChildren(box('play',text('Checking school access…')))
 try{
   const {signInTeacher}=await import('./school-access.js?v=220')
   stop=signInTeacher(main,async auth=>{
     logout=auth.logout
     nav.replaceChildren(...(from?[backButton()]:[]),btn('Practice',back),btn('Sign out',logout))
     main.replaceChildren(box('play',text('Checking class, lesson and saved XP…')))
     try{
       ledger=await schoolLedger(auth.run,code,day);state=ledger.current()
       classroom=lessonSession({code,classId:ledger.classId},false)
       await classroom.prepare(state.people)
       const away=classroom.restore(day,state.people)
       if(classroom.confirmed(day,state.people)){
         present=new Set(state.people.filter(p=>!away.has(p.id)).map(p=>p.id))
       }
       if(state.partial||state.requiresNewRound)return recover(null,false)
       phase='home';draw()
     }catch(e){
       main.replaceChildren(box('play',h('Lesson unavailable'),text(e.message,'warn'),
         text('Practice uses fictional players and keeps school records separate.'),line(primary('Return to practice',back),link('My classes','./#teacher'))))
     }
   },code,undefined,false,false,undefined,true)
 }catch{main.replaceChildren(box('play',text('Could not open the school sign-in. Please reload.')))}
}
modal.addEventListener('close',()=>{if(!modal.open&&!busy)draw()})
window.addEventListener('pagehide',()=>{pause();display.close();stop?.();main.replaceChildren();nav.replaceChildren();modal.replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('hashchange',()=>location.reload())
window.addEventListener('beforeunload',e=>{if(owner&&busy){e.preventDefault();e.returnValue=true}})
if(context&&from==='lesson')connect()
else{
 const size=Number(params.get('players')),team=from==='practice'&&Number.isInteger(size)&&size>=1&&size<=60
 ledger=practiceLedger(team?'classroom-'+size:context?code+'.'+day:'sample')
 setState(ledger.current())
 if(team&&!state.records.length&&state.people.length!==size)setState(ledger.resize(size))
 draw()
}
