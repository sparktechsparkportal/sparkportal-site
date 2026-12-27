import {getCase} from './clues.js'

const key = 'sparkade.riverlight.jan27.mission.v1'
const questions = ['Who carried the star?', 'Where is the star?', 'What will wake it?', 'Tell the whole story']
const names = ['The carrier','The hiding place','The charm','The final hearing']
const suspects = [
 ['Prism Dragon','Storm Wolf','Sunbird','Tide Otter'],
 ['Library','Glasshouse','Clock Room','Great Hall'],
 ['Whisper a wish','Read a poem','Ring a bell','Hum a tune']
]
const answers = [3,2,0]
const hints = [
 'Which two companions wore the right bell? Which two took the right path? Find the one who did both.',
 'Use the lock to narrow it to two rooms. Which one also has the right windows?',
 'First decide if the charm uses words. Then work out where it came from.'
]
const newRoster = api => Array.from({length:api.state.size},(_,i)=>i)
const fresh = api => ({week:1,roster:newRoster(api),heard:[0,0,0,0],theory:[-1,-1,-1],solved:false})
function order(roster,week){
 const copies = roster.flatMap(id=>getCase(roster,id,week).clues.filter(c=>c.week===week).map((c,index)=>({...c,id,index})))
 return copies.sort((a,b)=>a.index-b.index)
}
// The monthly case lasts across different lesson dates. Only anonymous
// evidence counts and theories belong in this book, never the class list.
const temporaryCases=new Map()
const bookKey=api=>api?.eventScope?key+'.class.'+api.eventScope:key
function read(api){
 const scope=bookKey(api)
 if(temporaryCases.has(scope))return temporaryCases.get(scope)
 const data=localStorage.getItem(scope)
 if(!data)return null
 const s=JSON.parse(data)
 if(!s||!Array.isArray(s.roster)||s.roster.length<1||s.roster.length>10||s.roster.some((n,i)=>n!==i)||
    ![1,2,3,4].includes(s.week)||typeof s.solved!=='boolean'||!Array.isArray(s.heard)||s.heard.length!==4||
    !Array.isArray(s.theory)||s.theory.length!==3||s.theory.some(v=>![-1,0,1,2,3].includes(v)))throw Error()
 for(let i=0;i<4;i++){
  const n=s.heard[i], max=order(s.roster,i+1).length
  if(!Number.isInteger(n)||n<0||n>max||i>=s.week&&n!==0||i<s.week-1&&n!==max||
     i<3&&(i<s.week-1&&s.theory[i]<0||n<max&&s.theory[i]>=0)||
     s.solved&&(n!==max||i<3&&s.theory[i]!==answers[i]))throw Error()
 }
 if(api?.eventScope&&s.roster.length!==api.state.size)throw Error()
 return {week:s.week,roster:s.roster,heard:s.heard,theory:s.theory,solved:s.solved}
}
export function currentMission(api){
 let s
 try{s=read(api)}catch{}
 return {week:s?.week??1,roster:s?.roster??newRoster(api)}
}
export function isSolved(api){try{return read(api)?.solved===true}catch{return false}}
export function resetMission(api){
 const scope=bookKey(api)
 temporaryCases.delete(scope)
 try{localStorage.removeItem(scope)}catch{temporaryCases.set(scope,null)}
}

export function mount(root,api){
 const {icon,pet,hero,state,go,chime,showPass}=api
 const scope=bookKey(api)
 const seat=id=>api.roleName?api.roleName(id):'Seat '+(id+1)
 let s,failed=false,temporary=temporaryCases.has(scope),blocked=false,guardUntil=0
 try{s=read(api)}catch(error){if(error.name==='SecurityError')temporary=true;else failed=true}
 let page='current',look=0,open=false,hint=false,wrong=false
 const b=(cmd,txt,style='rl-btn',extra='')=>'<button class="'+style+'" data-mm="'+cmd+'" '+extra+'>'+txt+'</button>'
 const primary=(cmd,txt)=>b(cmd,txt,'au-primary')
 const link=(cmd,txt)=>b(cmd,txt,'mm-link')
 const meta=txt=>'<div class="mm-meta">'+txt+'</div>'
 const row=txt=>'<div class="mm-actions">'+txt+'</div>'
 const star=i=>'<div class="mm-orbit">'+pet({pet:i,stage:1},156,1)+icon('star')+'</div>'
 const caseInfo=getCase([],0,1)
 const heading=(txt,side)=>'<header>'+meta('January mission &nbsp; / &nbsp; '+txt)+side+'</header>'
 function intro(){
  return heading(api.classLabel||'5-3CM2',link('leave',api.eventScope?'Back to class':'Back to lesson'))+
  '<section class="mm-cover">'+star(4)+'<h1>'+caseInfo.title+'</h1><p>'+caseInfo.brief+'</p>'+
  row(primary('start','Begin in class '+icon('right'))+link('passes','Home clues'))+
  '<small>'+state.size+' '+(state.size===1?'seat':'seats')+' · Four weeks · '+link('size','Check class size')+'</small></section>'
 }
 const undo=()=>link('undo','Undo last turn')
 function witness(letters){
  const i=s.heard[s.week-1], c=letters[i], hearing=s.week===4
  const present=api.present(),guest=!present.includes(c.id)
  const speaker=guest?present[(i+s.week-1)%present.length]:c.id
  const listener=present[(present.indexOf(speaker)+1)%present.length]
  const name=speaker==null?'A volunteer':seat(speaker)
  const which=letters.length>s.roster.length?' '+(c.index+1):''
  const turn=guest?name+', share '+(api.eventScope?'the missing':seat(c.id)+'’s')+' '+(hearing?'argument.':'clue'+which+'.'):name+', '+(hearing?'make your case.':'tell us your clue'+which+'.')
  const phrase=listener==null||listener===speaker?'Explain what this means in one full sentence.':seat(listener)+', retell it in one full sentence.'
  return '<section class="mm-slip">'+meta((hearing?'Speaker ':'Letter ')+(i+1)+' of '+letters.length)+
   '<h2>'+turn+'</h2>'+
   (open||hearing?'<blockquote>'+c.text+'</blockquote><p class="mm-starter">“'+c.starter+'”</p>':
    '<p class="mm-note">'+(api.eventScope?(guest?'Your teacher can reveal this clue.':'Tell the class what was inside your clue egg.'):guest?'Use the spare letter or ask your teacher for the clue.':'Use your memory or your paper letter.')+'</p>'+link('read','Reveal for the class'))+
   '<p class="mm-listen">'+phrase+'</p>'+
   row(primary('heard',icon('check')+' '+(present.length>1?'Both spoke':'Full sentence heard')))+
   '</section>'
 }
 function evidence(w){
  const spoken=order(s.roster,w).slice(0,s.heard[w-1])
  if(!spoken.length)return '<p class="mm-note">Spoken clues will appear here.</p>'
  return '<ol class="mm-letters">'+spoken.map(c=>'<li><b>'+(api.eventScope&&!api.present().includes(c.id)?'Spare':seat(c.id))+'</b><span>'+c.text+'</span></li>').join('')+'</ol>'
 }
 function theory(w){
  const i=w-1,locked=s.solved
  return '<h2>'+questions[i]+'</h2><div class="mm-options">'+
   suspects[i].map((t,j)=>b('guess'+j,(i===0?pet({pet:j,stage:1},72):'')+'<span>'+t+'</span>','mm-option','aria-pressed="'+(s.theory[i]===j)+'"'+(locked?' disabled':''))).join('')+
   '</div>'
 }
 function review(w,archived){
  const chosen=s.theory[w-1]>=0
  return '<section class="mm-slip mm-review">'+meta('Week '+w+' · Class theory')+
   theory(w)+
   (!s.solved?'<p class="mm-note">“I think it’s … because …” &nbsp; Give two pieces of evidence.</p>':'')+
   row((archived?primary('current','Back to the case'):chosen?primary('next','Open week '+(w+1)+' '+icon('right')):'')+
       (chosen&&!archived&&!api.eventScope?link('leave','Save and leave'):'')+
       (hint||s.solved?'':link('hint','Need a hint?'))+(archived?'':undo()))+
   (hint?'<p class="mm-note">'+hints[w-1]+'</p>':'')+
   evidence(w)+'</section>'
 }
 function archive(){
  return '<section class="mm-slip"><h2>Our casebook</h2><p class="mm-note">Each week opens when the class shares its clues and agrees on a theory.</p>'+
   '<div class="mm-chapters">'+names.map((n,i)=>b('week'+(i+1),'<b>Week '+(i+1)+'</b> '+n+' '+(s.theory[i]>=0?'<em>'+suspects[i][s.theory[i]]+'</em>':i>=s.week?'<em>Sealed</em>':icon('right')),'mm-chapter',i>=s.week?'disabled':'')).join('')+'</div>'+
   row(primary('current','Continue')+link('passes',api.eventScope?'Home clues':'Take-home letters')+link('restart','Restart case'))+'</section>'
 }
 function passes(){
  if(api.eventScope)return '<section class="mm-slip"><h2>Home clues · Week '+s.week+'</h2><p class="mm-note">At home, sign in and open your clue egg. Practice your clue in a full sentence. Leave your phone at home.</p>'+
   '<p>Check your seat number on the sign-in list. New clues arrive on January 11, 18 and 25.</p>'+
   row('<a href="'+api.studentLink+'" target="_blank" rel="noopener noreferrer" class="rl-btn">Student sign-in</a>'+primary('current','Back to the case'))+'</section>'
  return '<section class="mm-slip"><h2>Home clues · Week '+s.week+'</h2><p class="mm-note">Ask students to open their clue egg at home. Their seat number follows the sign-in list. Use the full class size, even with absences.</p><p><a href="./my.html" target="_blank" rel="noopener">Student sign-in</a> · New clues on January 11, 18 and 25</p><p class="mm-note">Need paper copies? Pause projection before printing.</p>'+
   row(primary('print','Print letters'))+
   '<details class="mm-private"><summary>Individual practice cards</summary><p>Share each link privately for home use. In class, keep devices away.</p>'+
   row(s.roster.map(id=>b('qr'+id,hero(state.players[id],36)+' Seat '+(id+1))).join(''))+'</details>'+
   row(link('current','Back to the case'))+'</section>'
 }
 function verdict(){
  if(s.solved)return '<section class="mm-slip">'+star(3)+
   '<h2>The Clock Room is open!</h2><p class="mm-note">The Tide Otter has been keeping the Winter Star warm. Bring your class inside and whisper a wish together.</p>'+
   row(primary('enter','Enter the Clock Room '+icon('right'))+(api.eventScope?'':link('leave','Back to lesson')))+'</section>'
  return '<section class="mm-slip"><h2>Does the evidence fit?</h2>'+
   '<div class="mm-chapters">'+s.theory.map((answer,i)=>b('week'+(i+1),'<b>'+names[i]+'</b><em>'+suspects[i][answer]+'</em>'+icon('right'),'mm-chapter')).join('')+'</div>'+
   (wrong?'<p role="status" class="mm-note">The star is still asleep. Reopen a chapter and check both lines of evidence.</p>':'')+
   row(primary('test','We explained our theory')+undo())+'</section>'
 }
 function restart(){
  return '<section class="mm-slip"><h2>Start the case over?</h2><p class="mm-note">This will clear the clues and theories saved on this device. The new case will use the current '+state.size+' seats.</p>'+
   row(primary('reset','Start over')+link('current','Cancel'))+'</section>'
 }
 function body(){
  if(blocked)return '<section class="mm-slip">The case changed in another tab. '+b('reload','Reload')+'</section>'
  if(failed)return '<section class="mm-slip">The casebook could not be read. '+row(b('reset','Reset casebook')+link('leave','Leave'))+'</section>'
  if(!s)return intro()
  const letters=order(s.roster,s.week), complete=s.heard[s.week-1]===letters.length
  const top=heading('Week '+s.week+' of 4',(api.eventScope?link('leave','Back to class'):'')+(page==='current'?b('book',icon('book')+' Casebook'):''))
  if(page==='book')return top+archive()
  if(page==='restart')return top+restart()
  if(page==='passes')return top+passes()
  if(page==='chapter')return top+(s.heard[look-1]===order(s.roster,look).length?review(look,true):
    '<section class="mm-slip"><h2>'+questions[look-1]+'</h2>'+evidence(look)+row(primary('current','Continue'))+'</section>')
  if(complete)return top+(s.week===4?verdict():review(s.week,false))
  return top+'<h1>'+questions[s.week-1]+'</h1>'+witness(letters)+
   row(s.heard[s.week-1]?(s.week<4?link('week'+s.week,'Review spoken clues'):'')+undo():link('passes',api.eventScope?'Home clues':'Take-home letters'))
 }
 function draw(){
  root.innerHTML='<div class="mm-case">'+(temporary?'<p role="status">Temporary case · This tab only</p>':'')+body()+'</div>'
  window.scrollTo(0,0)
 }
 function save(){
  try{localStorage.setItem(scope,JSON.stringify(s));temporary=false;temporaryCases.delete(scope)}catch{temporary=true;temporaryCases.set(scope,s)}
 }
 function act(e){
  const button=e.target.closest('button[data-mm]')
  if(!button||button.disabled||!root.contains(button))return
  const cmd=button.dataset.mm
  if(cmd==='size'){state.teacher.tab=1;return go('teacher')}
  if(cmd==='leave')return go('trail')
  if(cmd==='reload')return location.reload()
  if(cmd==='reset'){resetMission(api);failed=false;temporary=false;s=null;page='current';open=hint=wrong=false;draw();return}
  if(cmd==='start'||cmd==='passes'&&!s){s=fresh(api);save()}
  if(!s)return
  const w=s.week, letters=order(s.roster,w), c=letters[s.heard[w-1]]
  if(cmd==='enter'&&isSolved(api))return go('starlight')
  if(api.eventScope&&(cmd==='print'||cmd.startsWith('qr')))return
  if(cmd==='print'&&page==='passes')return api.printLetters(w,[...s.roster])
  if(cmd.startsWith('qr')&&page==='passes')return showPass(+cmd.slice(2),w,[...s.roster])
  if(cmd==='read')open=true
  else if(cmd==='hint')hint=true
  else if((cmd==='heard'||cmd==='undo')&&!s.solved){
   if(performance.now()<guardUntil)return
   if(cmd==='heard'&&c)s.heard[w-1]++
   else if(cmd==='undo'&&s.heard[w-1]){
    s.heard[w-1]--
    if(w<=3)s.theory[w-1]=-1
   }else return
   guardUntil=performance.now()+550
   open=hint=wrong=false;save()
  }
  else if(cmd.startsWith('week')){
   look=+cmd.slice(4);page=look===4?'current':'chapter';hint=false
  }else if(cmd.startsWith('guess')&&!s.solved){
   const i=(page==='chapter'?look:w)-1
   s.theory[i]=+cmd.slice(5);wrong=false;save()
  }else if(cmd==='next'&&w<4&&s.theory[w-1]>=0){s.week++;hint=open=false;save()}
  else if(cmd==='test'&&w===4&&!c){
   wrong=!answers.every((answer,i)=>answer===s.theory[i])
   if(!wrong){s.solved=true;save();chime('magic')}
  }else if(['book','current','passes','restart'].includes(cmd)){page=cmd;hint=false}
  draw()
 }
 function stale(e){if(e.key===scope||e.key===null){temporaryCases.delete(scope);blocked=true;draw()}}
 root.addEventListener('click',act);window.addEventListener('storage',stale)
 draw()
 return ()=>{root.removeEventListener('click',act);window.removeEventListener('storage',stale)}
}
