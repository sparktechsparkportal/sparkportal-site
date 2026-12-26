import {drawPetPortrait} from './cast.js?v=18';
// Examples use the same plain-text format as a teacher's pasted list.
const examples = [
  {"title": "Pet Talk · Castle Adventures", "mode": "quiz", "text": "A star is missing from the castle. Ask your pet for help. | Example — Can you help me find the star?\nYour pet finds a feather. What color is it? Say a full sentence. | Example — The feather is blue and gold.\nThere are tiny tracks by the river. Who made them? Why do you think so? | Example — I think it was an otter because it likes water.\nYour pet is too small to see over the wall. Tell it what to do. | Example — Climb on my shoulders!\nYou hear a noise in a dark room. Tell your partner what it sounds like. | Example — It sounds like little bells.\nYour pet sees two doors, one green and one red. Pick one and say why. | Example — I choose the green door because I see light under it.\nA dragon is asleep on the bridge. How can you get past it? | Example — We can tiptoe past it.\nYour pet is thirsty. Offer it something to drink. | Example — Would you like some water?\nAn owl says a lost star is under something soft. Where will you look? | Example — I will look under the pillow.\nA star is stuck in a tree. How can you and your pet work together? | Example — My pet can shake the tree, and I can catch the star.\nYou found a star together. Thank your pet for one thing it did. | Example — Thank you for helping me cross the river.\nYou and your pet lit up the castle. Tell a friend how you did it using first and then. | Example — First we found a star. Then we put it back.", "level": "Speaking"},
  {
    title: 'Animal riddles', level: 'Grade 1', mode: 'clues',
    text: `elephant | My nose is a long trunk. I use it to spray water.
zebra | I look like a horse in black and white stripes.
penguin | I am a bird. I swim in the sea and slide on my belly on the ice.
giraffe | My long neck helps me eat leaves high up in trees.
spider | I have eight legs. I spin a web to catch flies.
frog | I start as a tadpole. Then I grow legs and hop.
kangaroo | I hop on two big feet. My baby rides in my pouch.
snail | I slide along on one foot. I carry a shell on my back.
octopus | I live in the sea. I have eight arms and can squirt ink.
bee | I buzz from flower to flower. My friends and I make honey.
bat | I am a furry animal. I fly at night and sleep upside down.
butterfly | I was a caterpillar. Now I fly on four colorful wings.`
  },
  {
    title: 'Forbidden words · Classic teams', level: 'Grade 5', mode: 'detective',
    text: `hibernate | winter, sleep, bear, cold, cave
survive | live, die, danger, safe, escape
enormous | big, large, huge, giant, size
complain | unhappy, problem, angry, say, bad
predict | guess, future, happen, next, think
protect | safe, guard, danger, help, shield
explore | discover, travel, new, adventure, find
agile | quick, move, fast, jump, flexible
rescue | save, danger, help, hero, trapped
whisper | quiet, soft, voice, secret, speak
disappear | vanish, gone, see, hide, magic
persuade | convince, agree, change, mind, talk`
  },
  {
    title: 'Fix the sentence', level: 'Grade 5', mode: 'quiz',
    text: `Yesterday, I catch a frog by the pond. | Yesterday, I caught a frog by the pond.
My little brother brush his teeth twice a day. | My little brother brushes his teeth twice a day.
There is three eggs in the nest. | There are three eggs in the nest.
Can you show I the way to the library? | Can you show me the way to the library?
Did you saw the rainbow this morning? | Did you see the rainbow this morning?
We have never rode a horse before. | We have never ridden a horse before.
Our dog is more faster than our cat. | Our dog is faster than our cat.
I found two leafs in my shoe. | I found two leaves in my shoe.
Mina and I was waiting for the bus. | Mina and I were waiting for the bus.
My sister wants learn how to skate. | My sister wants to learn how to skate.
We saw a owl in the tree. | We saw an owl in the tree.
The children made the cake by themself. | The children made the cake by themselves.`
  },
  {
    title: 'Story words', level: 'Grade 1', mode: 'scramble',
    text: `moon | It shines in the night sky.
frog | It hops and says "ribbit."
boat | You can row it across a lake.
king | He wears a crown.
star | It twinkles at night.
wish | Make one before you blow out the candles.
magic | A wizard uses it to cast a spell.
giant | A very big person in a fairy tale.
apple | A crunchy fruit that can be red or green.
cloud | A fluffy white shape in the sky.
dragon | A story animal that can breathe fire.
castle | A king and queen can live here.`
  }
];

// Keep punctuation, spaces and capitalization in place. Never retry at random
// until a different spelling appears, since a word can repeat a single letter.
function scramble(word, fail) {
  const letter = /\p{L}\p{M}*/gu;
  const letters = word.match(letter) || [];
  const mixed = letters.map(c => c.toLowerCase());
  const other = mixed.findIndex(c => c !== mixed[0]);
  if (other < 0) fail('Use a word with at least two different letters.');
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  if (letters.every((c, i) => c.toLowerCase() === mixed[i])) {
    [mixed[0], mixed[other]] = [mixed[other], mixed[0]];
  }
  let index = 0;
  return word.replace(letter, c => {
    const value = mixed[index++];
    return c === c.toLowerCase() ? value : value.toUpperCase();
  });
}

function buildCards(text, mode) {
  if (!['clues', 'quiz', 'detective', 'scramble'].includes(mode)) {
    throw new Error('Choose an activity before making cards.');
  }
  const cards = [];
  const lines = String(text ?? '').normalize('NFC').split(/\r\n?|\n/);
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const fail = message => { throw new Error('Line ' + (i + 1) + '. ' + message); };
    if (cards.length >= 36) fail('Keep up to 36 cards in one activity.');
    const parts = line.split(/[|\t]/).map(s => s.trim());
    const [first, second] = parts;
    if (parts.length > 2) fail('Use just one | or tab between the two fields.');
    if (!first) fail(mode === 'quiz' ? 'Add a question before the separator.' : 'Add a word before the separator.');
    if (mode !== 'scramble' && !second) {
      if (mode === 'quiz') fail('Use question | answer.');
      if (mode === 'detective') fail('Use word | five words to avoid, separated by commas.');
      fail('Use word | clue.');
    }
    if (parts.some(s => s.length > 190)) fail('Keep each field to 190 characters or fewer.');
    if (mode !== 'quiz' && first.length > 40) fail('Keep the target word or phrase to 40 characters or fewer.');
    if (mode === 'detective') {
      const avoid = second.split(',').map(s => s.trim());
      if (avoid.length !== 5 || avoid.some(s => !s)) fail('List exactly five words to avoid, separated by commas.');
      if (avoid.some(s => s.length > 28)) fail('Keep each word to avoid to 28 characters or fewer.');
      const unique = new Set(avoid.map(s => s.toLowerCase()));
      if (unique.size !== 5) fail('Choose five different words to avoid.');
      if (unique.has(first.toLowerCase())) fail('Leave the target word out of the five words to avoid.');
      cards.push({prompt: first, answer: first, detail: avoid.join(', ')});
    } else if (mode === 'scramble') {
      const card = {prompt: scramble(first, fail), answer: first};
      if (second) card.detail = second;
      cards.push(card);
    } else if (mode === 'clues') {
      cards.push({prompt: second, answer: first});
    } else {
      cards.push({prompt: first, answer: second});
    }
  });
  if (!cards.length) throw new Error('Line 1. Add at least one card to start an activity.');
  return cards;
}

const species=['dragon','sunbird','wolf','grove'],names=['Dragons','Sunbirds','Wolves','Turtles'];
const modes={clues:['Guess the word','word | clue','moon | It shines in the night sky.'],detective:['Forbidden words','word | five words to avoid','moon | night, sky, stars, round, light'],quiz:['Question & answer','question | answer','What is the past tense of fly? | flew'],scramble:['Word scramble','word or word | hint','castle | A king and queen live here.']};
const get=id=>document.getElementById(id),box=get('box'),content=get('content');
const key='sparkade-wordquest-sets-1';
let saved=[],memoryOnly=false;
function el(tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function btn(label,action,cls){const b=el('button',label,cls);b.type='button';b.onclick=action;return b}
function img(i,cls){
 const canvas=el('canvas',undefined,cls);canvas.width=canvas.height=264;
 canvas.setAttribute('aria-hidden','true');drawPetPortrait(canvas,species[i]);return canvas
}
function actions(...items){const row=el('div',undefined,'actions');row.append(...items);content.append(row)}
let alertId;
function notify(text){get('alert').textContent=text;clearTimeout(alertId);alertId=setTimeout(()=>get('alert').textContent='',3000)}
function mix(cards){const a=cards.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let game,runningDeck;
function makeGame(cards,n){return {cards:mix(cards),scores:Array(n).fill(0),history:[]}}
function nextTeam(){return game.history.length%game.scores.length}
function finished(){return game.history.length===game.cards.length}
function move(index,correct){
 if(finished()||!game.cards[index]||game.history.some(m=>m.index===index))return false;
 const team=nextTeam();game.history.push({index,correct,team});if(correct)game.scores[team]+=10;return true
}
function back(){const last=game.history.pop();if(!last)return false;if(last.correct)game.scores[last.team]-=10;return true}
function paint(){
 const {cards,scores,history}=game,total=cards.length,played=history.length,n=scores.length,turn=nextTeam();
 get('title').textContent=runningDeck.title;
 get('turn').textContent=finished()?'Round complete':names[turn]+', pick a number!';
 get('progress').textContent=played+' of '+total+' played';
 get('fill').style.width=played/total*100+'%';
 const last=history.at(-1);get('message').textContent=last?(last.correct?names[last.team]+' earned 10 team points':names[last.team]+' passed'):modes[runningDeck.mode][0];
 const teams=get('teams');teams.replaceChildren();teams.style.setProperty('--n',n);teams.className=n===3?'three':n===4?'four':'';
 scores.forEach((score,i)=>{const t=el('div',undefined,'team'+(i===turn&&!finished()?' on':''));t.append(img(i),el('b',names[i]),el('strong',score));teams.append(t)});
 const grid=get('grid');grid.replaceChildren();grid.style.setProperty('--cols',Math.min(total,total<=6?3:total<=12?4:total<=20?5:6));grid.style.setProperty('--sm',Math.min(total,total<=12?3:4));
 const used=new Map(history.map(m=>[m.index,m]));
 cards.forEach((card,i)=>{
  const m=used.get(i),b=btn(String(i+1),()=>ask(i),'tile');b.dataset.t=(i+Math.floor(i/4))%4;
  if(m){b.disabled=true;b.classList.add('used');b.replaceChildren(img(m.team),el('span',m.correct?'+10':'Pass'));b.setAttribute('aria-label','Card '+(i+1)+', '+names[m.team]+(m.correct?' got 10 team points':' passed'))}
  else b.setAttribute('aria-label','Choose card '+(i+1));
  grid.append(b)
 });
 get('undo').disabled=!played;get('setup').textContent=finished()?'Results':'Teams & setup'
}
function ask(index){
 const {prompt,answer,detail}=game.cards[index],mode=runningDeck.mode,team=nextTeam(),isD=mode==='detective';
 const head=names[team]+' · Card '+(index+1);
 if(isD){
  modal(head,'question');content.append(img(team,'pet'),el('h3','Guesser, turn around!'),el('p','Face your teammates. They will describe the mystery word.'));
  actions(btn('Show teammates',()=>show(false),'blue'))
 }else show(false);
 function show(revealed){
  modal(head,'question');
  content.append(el('div',isD?(revealed?'The mystery word':'Describe this word'):modes[mode][0],'roundhead'));
  content.append(el('h3',prompt,prompt.length>70?'long':''));
  if(isD&&!revealed){
   const chips=el('div',undefined,'chips');detail.split(', ').forEach(t=>chips.append(el('span',t)));
   content.append(el('p','Do not say the answer or these five words.'),chips)
  }else if(!isD&&detail)content.append(el('p',detail));
  if(!revealed){if(duration)countdown(duration);actions(btn(isD?'Finish guessing':'Show answer',()=>show(true),'blue'));return}
  if(!isD)content.append(el('div',answer,'answer'));
  else content.append(el('p','Guesser, turn back and use the word in a sentence.'));
  actions(btn('Pass',()=>grade(false)),btn('Correct  +10',()=>grade(true),'blue'))
 }
 function grade(correct){
  if(!move(index,correct))return;closeBox();paint();if(finished())results()
 }
}
function choose(label,options,value){const l=el('label',label),s=el('select');for(const [v,t] of options)s.add(new Option(t,v));s.value=String(value);l.append(s);return [l,s]}
function results(){
 const {cards,scores,history}=game;
 const high=Math.max(...scores),leaders=names.slice(0,scores.length).filter((_,i)=>scores[i]===high),missed=history.filter(m=>!m.correct).map(m=>cards[m.index]);
 modal('Round complete','finish');
 content.append(img(scores.indexOf(high),'pet'),el('h3',high===0?'Let’s practice together!':leaders.length===1?leaders[0]+' win!':'It’s a tie!'));
 content.append(el('p',cards.length-missed.length+' of '+cards.length+' correct as a class.'));
 const list=el('div',undefined,'list');scores.forEach((s,i)=>{const r=el('div',undefined,'stat');r.append(img(i),el('b',names[i]),el('strong',s));list.append(r)});content.append(list);
 if(missed.length){
  const practice=missed.map(c=>cardLine(c,runningDeck.mode)).join('\n');
  const summary=missed.map((card,i)=>[String(i+1)+'. '+promptFor(card,runningDeck.mode),'Answer · '+card.answer].join('\n')).join('\n\n');
  actions(btn('Retry missed ('+missed.length+')',()=>begin(runningDeck,scores.length,missed,duration),'blue'),
    btn('Save for next class',()=>editor({...copySet(runningDeck,'Review',practice),review:runningDeck.review||''},'Save missed cards')),
    btn('Download review',()=>download('sparkade-review.txt','text/plain;charset=utf-8',
      [runningDeck.title,'Word activities · '+(cards.length-missed.length)+' of '+cards.length+' correct','Practice these cards',summary].join('\n\n'))));
  content.append(el('h4','Cards to practice'),cardList(missed,runningDeck.mode))
 }
 actions(btn('Activities',shelf),btn('Run again',()=>begin(runningDeck,scores.length,undefined,duration),missed.length?'':'blue'))
}
function promptFor(card,mode){
 if(mode==='detective')return 'Words to avoid · '+card.detail;
 return card.prompt+(card.detail?' · '+card.detail:'')
}
function cardLine(c,mode){
 const parts=mode==='quiz'?[c.prompt,c.answer]:[c.answer,mode==='clues'?c.prompt:c.detail];
 return parts.filter(Boolean).join(' | ')
}
function cardList(cards,mode){
 const list=el('ol',undefined,'cards');
 for(const c of cards){
  const li=el('li');li.append(el('p',promptFor(c,mode)),el('strong',c.answer));list.append(li)
 }
 return list
}
function download(name,type,data){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function exportSet(d){
 const name=d.title.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,45);
 download('word-activity-'+name+'.json','application/json',JSON.stringify({format:'word-quest/1',title:d.title,mode:d.mode,text:d.text},null,2))
}
function reviewClass(value){
 const code=String(value||'').trim().toUpperCase().replace(/ +/g,' ');
 if(code&&!/^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code))throw Error('Use a class code up to 16 letters, digits, spaces or hyphens.');
 return code
}
function validateDeck(data){
 if(!data||typeof data.title!=='string'||!data.title.trim()||data.title.length>55||typeof data.mode!=='string'||!Object.hasOwn(modes,data.mode)||typeof data.text!=='string'||data.text.length>24000)throw Error('Check the activity name, format and cards.');
 buildCards(data.text,data.mode);
 return {title:data.title.trim(),mode:data.mode,text:data.text,review:reviewClass(data.review)}
}
function existing(title){return saved.some(s=>s.title.toLowerCase()===title.toLowerCase())}
function copySet(d,suffix='Copy',text=d.text){
 let i=1,title;
 do{
  const end=' · '+suffix+(i>1?' '+i:'');title=d.title.slice(0,55-end.length).trimEnd()+end;i++
 }while(existing(title));
 return {title,mode:d.mode,text}
}
function packActivities(){
 const decks=saved.map(({title,mode,text})=>({title,mode,text}));
 const payload=JSON.stringify({format:'sparkade-library/1',decks},null,2);
 if(new Blob([payload]).size>4*1024*1024||saved.length>100)return notify('Export individual activities from their setup screens. This collection is too large.');
 confirmAction('Export '+decks.length+' saved activities?','This copy includes activity names, questions and answers. Class reminders and scores stay here.','Export file',()=>download('SPARKADE-activities.json','application/json',payload))
}
function loadPack(data){
 if(!Array.isArray(data.decks)||!data.decks.length||data.decks.length>100)throw Error('Choose an activity collection with 1–100 sets.');
 const accepted=[],used=new Set(saved.map(d=>d.title.toLowerCase()));
 for(const item of data.decks){
  const d=validateDeck({...item,review:''});
  if(used.has(d.title.toLowerCase()))continue;
  accepted.push(d);used.add(d.title.toLowerCase())
 }
 if(!accepted.length)return notify('All activity names already exist. No changes made.');
 const kept=data.decks.length-accepted.length;
 confirmAction('Add '+accepted.length+' activities?','Saved sets will stay unchanged. '+kept+' duplicate names skipped. No school records are changed.','Add to this browser',()=>{
  saved.unshift(...accepted);persist();shelf();
  notify(memoryOnly?'Available for this visit only. Keep your export file.':accepted.length+' activities added.')
 })
}
function importSet(file){
 if(!file)return;
 let note='Choose a SPARKADE activity JSON file or a collection up to 4 MB.';
 if(file.size>4*1024*1024){notify(note);return}
 file.text().then(raw=>{
  let data;
  try{data=JSON.parse(raw)}catch{throw Error(note)}
  if(data?.format==='sparkade-library/1')return loadPack(data);
  if(data?.format!=='word-quest/1'||file.size>128*1024)throw Error(note);
  const d=validateDeck({...data,review:''});
  editor(existing(d.title)?copySet(d):d,'Import activity')
 }).catch(error=>notify(error.message||note))
}
function loadSaved(){
 try{
  const data=JSON.parse(localStorage.getItem(key)||'[]');
  if(!Array.isArray(data))throw Error('Invalid saved activities');
  for(const d of data){try{saved.push(validateDeck(d))}catch{storageLocked=true}}
 }catch{storageLocked=true}
 memoryOnly=storageLocked
}
let storageLocked=false,clock,pauseQuestion,duration=0,dirty=()=>false;
function modal(t,cls=''){
 clearInterval(clock);pauseQuestion=null;dirty=()=>false;
 get('close').setAttribute('aria-label',document.body.classList.contains('home')?'Back to activities':'Back to board');box.className=cls;get('heading').textContent=t;content.replaceChildren();
 if(!box.open)box.showModal();box.scrollTop=0;get('close').focus({preventScroll:true})
}
function closeBox(){
 clearInterval(clock);pauseQuestion=null;dirty=()=>false;
 if(box.open)box.close()
}
function confirmAction(heading,message,label,proceed){
 const prompt=el('dialog');prompt.setAttribute('aria-labelledby','confirm-title');
 const h=el('h2',heading);h.id='confirm-title';
 const row=el('div',undefined,'actions');
 row.append(btn('Cancel',()=>prompt.close()),btn(label,()=>{prompt.close();proceed()},'blue'));
 prompt.append(h,el('p',message),row);prompt.onclose=()=>prompt.remove();
 document.body.append(prompt);prompt.showModal()
}
function dismiss(){
 if(dirty())confirmAction('Discard this draft?','Your unsaved edits will be lost.','Discard',closeBox);
 else closeBox()
}
get('close').onclick=dismiss;
box.oncancel=e=>{e.preventDefault();dismiss()};
function inProgress(){return Boolean(game?.history.length&&!finished())}
function guard(action,label){
 if(!inProgress()){action();return}
 confirmAction('End this round?',runningDeck.title+' has '+game.history.length+' of '+game.cards.length+' cards played. Leaving clears these scores.',label,action)
}
const embedded=window.parent!==window;
if(embedded){
 let trigger,resumeTimer;
 function points(){
  if(trigger)return;
  trigger=this;
  resumeTimer=pauseQuestion?.();
  window.parent.postMessage({type:'sparkade:open-points'},location.origin)
 }
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.origin!==location.origin)return;
  if(event.data?.type==='sparkade:points-available'){
   for(const button of document.querySelectorAll('.student-points')){
    button.hidden=false;button.onclick=points
   }
  }
  if(event.data?.type==='sparkade:resume-activities'&&trigger){
   resumeTimer?.();resumeTimer=null;
   trigger.focus({preventScroll:true});trigger=null
  }
 })
}
get('leave').textContent=embedded?'Close activities':'My classes';
get('leave').onclick=()=>guard(()=>{
 if(embedded)window.parent.postMessage({type:'sparkade:close-play'},location.origin);
 else location.href='./?v=16#classes'
},get('leave').textContent);
function countdown(seconds){
 const timer=el('div',undefined,'timer'),readout=el('strong');
 readout.setAttribute('role','timer');
 let remaining=seconds*1000,deadline=performance.now()+remaining,paused=false;
 const toggle=btn('Pause',togglePause);
 function togglePause(){
  if(!paused)remaining=Math.max(0,deadline-performance.now());
  else deadline=performance.now()+remaining;
  paused=!paused;toggle.textContent=paused?'Resume':'Pause';render()
 }
 pauseQuestion=()=>{
  if(paused||deadline<=performance.now())return;
  togglePause();
  return ()=>{if(timer.isConnected&&paused)togglePause()}
 };
 const extend=btn('+10 sec',()=>{
  if(paused)remaining+=10000;else deadline=Math.max(deadline,performance.now())+10000;
  render()
 });
 const render=()=>{
  if(!paused)remaining=Math.max(0,deadline-performance.now());
  readout.textContent=remaining?Math.ceil(remaining/1000)+' sec':'Time’s up';
  toggle.disabled=!remaining;timer.classList.toggle('urgent',remaining<=5000)
 };
 timer.append(readout,toggle,extend);content.append(timer);render();clock=setInterval(render,200)
}
function begin(deck,n=3,cards,seconds=0){
 duration=seconds;runningDeck=deck;game=makeGame(cards||buildCards(deck.text,deck.mode),n);
 document.body.classList.remove('home');closeBox();paint();window.scrollTo(0,0);
 get('grid').firstElementChild?.focus({preventScroll:true})
}
function cardCount(d){
 const size=d.text.split(/\r\n?|\n/).filter(t=>t.trim()).length;
 return size+(size===1?' card':' cards')
}
function shelf(){
 closeBox();document.body.classList.add('home');
 
 const library=get('library');library.replaceChildren();
 const top=el('div',undefined,'libtop'),title=el('h1','Word activities');title.id='library-title';
 const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
 file.onchange=()=>{importSet(file.files[0]);file.value=''};
 top.append(title,file,btn('Import activity',()=>file.click(),'dark'));library.append(top);
 if(saved.length){top.style.flexWrap='wrap';top.append(btn('Export all',packActivities,'dark'))}
 library.append(el('p','Practice only · Open a scheduled lesson to save school XP.','intro'));
 const vault=btn('Word Detective · Castle vault  ›',()=>location.assign('./detective.html?v=5&from=shelf'),'gold')
 vault.style.cssText='font-size:1.05em;min-height:48px;padding:10px 18px;margin:0 0 10px'
 library.append(vault)
 if(game){
  const row=el('div',undefined,'resume');
  row.append(el('b',runningDeck.title+' · '+game.history.length+' of '+game.cards.length+' played'),
   btn(finished()?'View results':'Back to board',()=>{
    document.body.classList.remove('home');paint();if(finished())results()
   },'gold'));library.append(row)
 }
 function group(label,sets){
  const group=el('div',undefined,'shelf');library.append(el('h2',label),group);
  sets.forEach((d,i)=>{
   const pick=btn('',()=>setup(d),'pick');
   pick.dataset.t=i%4;const info=el('span');
   info.append(el('small',[d.review||d.level,cardCount(d)].filter(Boolean).join(' · ')),el('b',d.title),el('small',d.title===modes[d.mode][0]&&d.mode==='detective'?'Give clues without using five key words':modes[d.mode][0]));
   pick.append(img(i%4),info,el('em','›'));group.append(pick)
  })
 }
 if(memoryOnly)library.append(el('p','Browser storage unavailable. Export new sets to keep them after this visit.','warning'));
 const next=saved.filter(d=>d.review),rest=saved.filter(d=>!d.review);
 if(next.length)group(memoryOnly?'Next lesson · this visit only':'Next lesson · this browser',next);
 if(rest.length)group(memoryOnly?'Available this visit':'Saved on this browser',rest);
 group('Ready to use',examples);
 library.append(el('p','Team scores last one round and do not affect student Sparkles.','foot'));
 window.scrollTo(0,0)
}
function teamChoice(){return choose('Teams',[[2,'2 teams'],[3,'3 teams'],[4,'4 teams']],game?.scores.length||3)}
function timerChoice(){return choose('Turn timer',[[0,'Off'],[15,'15 seconds'],[30,'30 seconds'],[45,'45 seconds'],[60,'60 seconds'],[90,'90 seconds']],duration)}
function setup(deck=runningDeck){
 modal('Activity setup');
 const [label,sel]=teamChoice(),[timeLabel,time]=timerChoice(),cards=buildCards(deck.text,deck.mode);
 const fields=el('div',undefined,'fields setup');fields.append(label,timeLabel);
 content.append(el('h3',deck.title),el('p',(deck.mode==='detective'?'Give clues, then use the word in a sentence':modes[deck.mode][0])+' · '+cardCount(deck)),fields);
 if(deck.title===examples[0].title)content.append(el('p','Weekly pet challenge · Pick one card and give your pet a voice. Try a full sentence, then switch speakers. Accept any answer that fits. The examples are just ideas.'));
 if(saved.includes(deck)&&deck.review){
   actions(btn('Clear '+deck.review+' reminder',()=>{
    deck.review='';persist();shelf();notify(memoryOnly?'Cleared for this visit only.':'Activity kept in saved sets.')
   }))
 }
 content.append(el('p','You score each answer, even when time runs out. Team points never change student Sparkles.'));
 actions(btn('Activities',shelf),btn('Start activity',()=>guard(()=>begin(deck,Number(sel.value),cards,Number(time.value)),'Start activity'),'blue'));
 const preview=el('details');preview.append(el('summary','Teacher preview · Show answers'),cardList(cards,deck.mode));content.append(preview);
 actions(...(saved.includes(deck)?[btn('Edit cards',()=>editor(deck))]:[]),btn('Edit a copy',()=>editor(copySet(deck),'Edit a copy')),btn('Export set',()=>exportSet(deck)))
}
function editor(deck,heading){
 modal(heading||(saved.includes(deck)?'Edit cards':deck?'Practice set':'Create activity'));
 const form=el('form'),titleLabel=el('label','Activity name'),title=el('input');title.required=true;title.maxLength=55;title.placeholder='Friday word review';title.value=deck?.title||'';titleLabel.append(title);
 const fields=el('div',undefined,'fields');
 const [modeLabel,mode]=choose('Activity type',Object.entries(modes).map(([v,[t]])=>[v,t]),deck?.mode||'clues');
 const [numLabel,num]=teamChoice(),[timerLabel,timer]=timerChoice();
 fields.append(modeLabel,numLabel,timerLabel);
 const label=el('label'),format=el('span'),text=el('textarea');text.rows=5;text.spellcheck=false;text.required=true;text.maxLength=24000;text.value=deck?.text||'';text.wrap='off';
 function tip(){format.textContent='One card per line · '+modes[mode.value][1];text.placeholder=modes[mode.value][2]}
 mode.onchange=tip;tip();label.append(format,text);
 const pinLabel=el('label','Next lesson · Optional class code'),pin=el('input');
 pin.autocomplete='off';pin.maxLength=16;pin.placeholder='e.g. 1-3CM1';pin.value=deck?.review||'';pinLabel.append(pin);
 const info=el('p','Enter a class code to pin this set at the top on this browser. Leave it blank to unpin. Paste up to 36 lines from a sheet or use | between fields. Do not include student details.');
 const issue=el('p');issue.id='issue';issue.setAttribute('role','alert');
 const count=el('p');function update(){count.textContent=text.value.split(/\r\n?|\n/).filter(t=>t.trim()).length+' / 36 cards';issue.textContent=''}
 text.oninput=update;update();
 const buttons=el('div',undefined,'row');buttons.style.flexWrap='wrap';buttons.style.justifyContent='center';buttons.style.marginBottom='4px';
 const old=saved.indexOf(deck);
 const initial=[title.value,mode.value,text.value,pin.value];
 dirty=()=>title.value!==initial[0]||mode.value!==initial[1]||text.value!==initial[2]||pin.value!==initial[3];
 const play=btn('Save & start',null,'blue');play.type='submit';
 const save=btn('Save only',null);save.type='submit';
 if(old>=0)buttons.append(btn('Delete',()=>remove(deck)));
 buttons.append(save,play);
 form.append(titleLabel,fields,label,count,pinLabel,info,issue,buttons);content.append(form);
 form.onsubmit=e=>{
   e.preventDefault();
   try{
    if(!title.value.trim())throw Error('Enter an activity name.');
    const d=validateDeck({title:title.value.trim(),mode:mode.value,text:text.value,review:pin.value});
    const cards=buildCards(d.text,d.mode);
    if(saved.some((s,i)=>i!==old&&s.title.toLowerCase()===d.title.toLowerCase()))throw Error('That name is already saved. Choose a different activity name.');
    const playNow=e.submitter===play;
    const commit=()=>{
     if(old>=0)saved.splice(old,1);saved.unshift(d);persist();
     const start=()=>playNow?begin(d,Number(num.value),cards,Number(timer.value)):shelf();
     if(memoryOnly){modal('Saved for this visit');content.append(el('p','Browser storage unavailable. Export this set to keep a copy.'));actions(btn('Export set',()=>exportSet(d)),btn('Continue',start,'blue'))}
     else start()
    };
    if(playNow)guard(commit,'Save & start');else commit()
   }catch(error){issue.textContent=error.message;issue.scrollIntoView({block:'nearest'})}
 };
 if(heading==='Save missed cards')pin.focus();else title.focus()
}
function persist(){if(storageLocked)return;try{localStorage.setItem(key,JSON.stringify(saved));memoryOnly=false}catch{memoryOnly=true}}
function remove(deck){
 confirmAction('Delete this saved set?',deck.title+' and any unsaved edits will be removed.','Delete set',()=>{
  saved=saved.filter(s=>s!==deck);persist();shelf();if(memoryOnly)notify('This change only applies to this visit.')
 })
}
function help(){
 modal('How it works');const h=el('div',undefined,'help');content.append(h);
 for(const [lead,msg] of [['Make teams. ','Choose an activity, then select two to four teams. Share the activity window with the class. Keep the answer preview private.'],['Pick a number. ','The highlighted team picks a card and answers aloud. In Word Detective, one guesser faces away before the word appears.'],['Check the answer. ','Give 10 team points for a correct answer or pass for zero. The next team goes automatically. Use Undo to fix a score.'],['Practice again. ','At the end, review missed cards, save them for class or retry them together. Team points never change a student’s Sparkles.']]){
 const p=el('p');p.append(el('b',lead),msg);h.append(p)}
 if(!document.querySelector('.student-points').hidden)h.append(el('p','Choose Points to give or take away student Sparkles. The turn timer pauses while you make the change.'));
 actions(btn('Activities',shelf),btn('Done',closeBox,'blue'))
}
get('new').onclick=()=>editor();
get('help').onclick=help;get('activities').onclick=shelf;
get('setup').onclick=()=>finished()?results():setup();
get('undo').onclick=()=>{if(back())paint()};
get('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Full screen is unavailable in this window.')}};
if(!document.fullscreenEnabled)get('full').style.display='none';
document.addEventListener('fullscreenchange',()=>{const label=document.fullscreenElement?'Exit full screen':'Full screen';get('full').title=label;get('full').setAttribute('aria-label',label)});
loadSaved();shelf();
if(embedded)window.parent.postMessage({type:'sparkade:activities-ready'},location.origin);
