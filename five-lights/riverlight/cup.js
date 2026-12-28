// One event on the teacher's projector. The scoreboard never writes to a class or student record.
const storageKey = 'sparkade.riverlight.cup.runaway.v1'
const sparks = [
 ['mount','What strange creature could we ride to catch it?'],
 ['gallop','Something races across the sky. What is it?'],
 ['spry','Someone much older than the castle joins the chase.'],
 ['guide','Who knows a shortcut through the clouds?'],
 ['giddy','A character gets so excited that something goes wrong.'],
 ['fascinate','What might distract a hungry giant?'],
 ['emphasis','A wizard repeats one part of a warning. Which part?'],
 ['recognize','A stranger in disguise steps out of a cloud.'],
 ['indicate','Something in the sky points the way.'],
 ['strenuous','The chase suddenly gets much harder.'],
 ['fuss','Someone worries about a very small problem.'],
 ['sprout','A seed lands somewhere ridiculous. What grows?']
]
const detours = [
 ['guide','An unlikely hero shows us the way.'],
 ['fascinate','Something tiny catches everyone’s attention.'],
 ['mount','We need a new ride. What do we choose?'],
 ['recognize','A familiar voice calls from inside the castle.'],
 ['indicate','What clue shows that we are nearly there?'],
 ['spry','An old friend springs into action.']
]
const ending = [
 ['preservation','What part of the castle must we protect?'],
 ['urge','How can we persuade the castle to land?'],
 ['savor','Finish the story. What do we finally get to enjoy?']
]

function firstTeams(ids,api){
 const known=ids.map(id=>api.state.players[id].house)
 const options=api.letters.filter(h=>known.includes(h))
 const size=[1,3,5].includes(ids.length)?ids.length:ids.length===9?3:2
 for(const h of api.letters)if(options.length<size&&!options.includes(h))options.push(h)
 return known.map((h,i)=>api.letters.includes(h)?h:options[i%options.length])
}
function load(ids,api,count){
 let data
 if(api.eventScope)data=api.eventMemory.cup
 else try{data=JSON.parse(sessionStorage.getItem(storageKey))}catch{}
 if(data&&data.date===api.state.date&&Array.isArray(data.ids)&&data.ids.length===ids.length&&data.ids.every((id,i)=>id===ids[i])&&
  Array.isArray(data.teams)&&data.teams.length===ids.length&&data.teams.every(h=>api.letters.includes(h))&&
  Array.isArray(data.points)&&data.points.every(n=>n===1||n===2)&&data.points.length<=ids.length*Math.ceil(count/ids.length)&&
  ['setup','story','live','paused','end'].includes(data.phase)&&typeof data.hint==='boolean'){
  if(data.phase==='story'||data.phase==='setup'){data.points=[];data.hint=false}
  else data.phase=data.points.length===ids.length*Math.ceil(count/ids.length)?'end':'paused'
  return data
 }
 return {date:api.state.date,ids,teams:firstTeams(ids,api),points:[],phase:'setup',hint:false}
}

export function mount(root,api){
 const {letters,houses,icon,crest,hero,go,chime,escape:esc}=api
 const seat=id=>api.roleName?api.roleName(id):'Seat '+(id+1)
 const entries=api.decks[0].words,count=api.lesson?entries.length:15
 const ids=api.present(),size=ids.length,rounds=Math.ceil(count/(size||1))
 const event=load(ids,api,count)
 const deck=new Map(api.decks[0].words.map(([word,meaning])=>[word,meaning]))
 const beats=['What do we see below the castle?','Someone sends a warning. What does it say?',
  'What goes wrong with the rescue?','An unlikely friend arrives. How can they help?',
  'What does the castle do next?','How can we change course?']
 const scenes=api.lesson&&entries[0][0]!=='mount'
  ?Array.from({length:size*rounds},(_,i)=>[entries[i%count][0],i===size*rounds-1?'Bring the castle home. How does it land?':beats[i%beats.length]])
  :[...sparks,...detours.slice(0,size*rounds-15),...ending]
 const active=()=>letters.filter(h=>event.teams.includes(h))
 // Rotate through teams, giving every seat one turn before the next lap.
 function seats(){
  const rows=active().map(h=>ids.filter((_,i)=>event.teams[i]===h))
  return ids.flatMap((_,i)=>rows.map(row=>row[i]).filter(id=>id!==undefined))
 }
 const house=id=>event.teams[ids.indexOf(id)]
 const totals=()=>{
  const score=Object.fromEntries(active().map(h=>[h,0])),order=seats()
  event.points.forEach((v,i)=>{score[house(order[i%size])]+=v})
  return score
 }
 let guard=0,confirm=false
 const b=(cmd,label,cls='rl-btn')=>'<button class="'+cls+'" data-cup="'+cmd+'">'+label+'</button>'
 const gold=(cmd,label)=>b(cmd,label,'au-primary')
 const link=(cmd,label)=>b(cmd,label,'hc-link')
 const row=html=>'<div class="hc-actions">'+html+'</div>'
 const tag=txt=>'<div class="hc-meta">'+txt+'</div>'
 const head=(label,action)=>'<header>'+tag('House Cup &nbsp; / &nbsp; '+label)+action+'</header>'
 const undo=()=>event.points.length?link('undo',icon('undo')+' Undo score'):''
 function setup(){
  const n=active().length
  const counts=active().map(h=>event.teams.filter(x=>x===h).length)
  return head(api.classLabel||'5-3CM2',link('leave',api.eventScope&&!api.lesson?'Back to class':'Back to lesson'))+
   '<section class="hc-panel"><h1>The Runaway Castle</h1><p>Pick teams for this story. Everyone gets '+rounds+' turns. Every point counts toward the team total.</p>'+
   '<div class="hc-players">'+ids.map((id,i)=>'<label>'+hero(api.state.players[id],42)+'<span>'+seat(id)+'</span>'+crest(house(id),28)+
   '<select aria-label="'+seat(id)+' team" data-team="'+i+'">'+letters.map(h=>'<option value="'+h+'" '+(house(id)===h?'selected':'')+'>'+houses[h].name+'</option>').join('')+'</select></label>').join('')+'</div>'+
   '<div class="hc-note">'+(n===1?'One team · Try for '+Math.ceil(1.5*scenes.length)+' points.':new Set(counts).size>1?'Teams of '+counts.join(', ')+' · Larger teams get more turns.':n+' teams · '+counts[0]+' per team.')+' House membership stays the same.</div>'+
   row((size>1?b('shuffle','Shuffle teams'):'')+gold('story','Open the story '+icon('right')))+'</section>'
 }
 function story(){
  return head('The Runaway Castle',link('setup','Edit teams'))+'<section class="hc-panel hc-opening">'+
   crest(house(seats()[0]),68)+tag('Read aloud together')+
   (api.lesson?'<h1>“At <em>midnight</em>, the castle grew wings and flew away!”</h1>':'<h1>“Just as we began to <em>savor</em> our lunch, the castle grew wings and flew away!”</h1>')+
   '<p>Retell the last line. Add a new twist using the next word. Give two full sentences.</p>'+
   '<p class="hc-note">Earn 1 point for both sentences. Use the previous word from memory for 1 more.</p>'+
   row(gold('play','Pass the story to '+seat(seats()[0])+' '+icon('right')))+'</section>'
 }
 function scoreboard(){
  const score=totals()
  return '<div class="hc-scores" aria-label="Team totals">'+active().map(h=>'<div data-house="'+h+'">'+crest(h,35)+
   '<span>'+houses[h].name+'</span><strong>'+score[h]+'</strong></div>').join('')+'</div>'
 }
 function live(){
  const i=event.points.length,order=seats(),id=order[i%size],next=order[(i+1)%size]
  const [word,cue]=scenes[i],last=i?scenes[i-1][0]:api.lesson?'midnight':'savor'
  return head('Line '+(i+1)+' of '+scenes.length,b('pause',icon('pause')+' Pause'))+
   scoreboard()+'<section class="hc-panel hc-turn" data-cup-seat="'+id+'">'+
   '<h2>'+crest(house(id),40)+' '+seat(id)+' · '+houses[house(id)].name+'</h2>'+
   '<p>'+(event.hint?'Retell the last line using <strong>'+esc(last)+'</strong>.':'Retell the last line from memory.')+'</p>'+
   '<div class="hc-word">'+tag('Now add a sentence with')+'<h1>'+esc(word)+'</h1><p>'+esc(cue)+'</p></div>'+
   (event.hint?'<p class="hc-note">'+esc(word)+' means “'+esc(deck.get(word))+'”.</p>':'')+
   row((event.hint?'':gold('two','Remembered it +2'))+(event.hint?gold:b)('one','With help +1'))+
   row((event.hint?'':link('hint','Show a hint'))+undo())+'</section>'+
   (i+1<scenes.length&&size>1?'<div class="hc-next">'+seat(next)+', listen closely. You’re next.</div>':'')
 }
 function paused(){
  return head('The Runaway Castle',link('leave',api.eventScope&&!api.lesson?'Back to class':'Back to lesson'))+scoreboard()+
   '<section class="hc-panel hc-opening"><h1>'+(confirm?'Start a new event?':'Story paused')+'</h1>'+
   (confirm?'<p>Clearing this scoreboard lets you rearrange the teams. This cannot be undone.</p>'+row(gold('resumePause','Keep this game')+link('setup','Clear scores')):
    '<p>'+event.points.length+' of '+scenes.length+' lines told</p>'+row(gold('play','Resume story')+link('confirm','New event')))+'</section>'
 }
 function end(){
  const score=totals(),top=Math.max(...Object.values(score))
  const wins=active().filter(h=>score[h]===top),solo=active().length===1
  const headline=solo?(top>=Math.ceil(1.5*scenes.length)?'Cup challenge won!':'The castle is home!'):wins.length===1?houses[wins[0]].name+' wins the Cup!':'A shared House Cup!'
  return head('The Runaway Castle','')+
   '<section class="hc-finale">'+tag('The castle lands just in time for lunch.')+
   '<div class="hc-winners">'+wins.map(h=>'<div>'+crest(h,96)+'<b>'+houses[h].name+'</b></div>').join('')+'</div>'+
   '<h1>'+headline+'</h1><p>'+top+(wins.length>1?' points each':' points')+' · All '+count+' words used</p></section>'+
   scoreboard()+row(gold('leave',api.eventScope&&!api.lesson?'Back to class':'Back to lesson')+b('setup','New event')+undo())
 }
 function draw(preserveScroll=false){
  const content=size?({setup,story,live,paused,end})[event.phase]():'<section class="hc-panel"><h1>House Cup</h1><p>Mark at least one seat present to play.</p>'+row(gold('leave',api.eventScope&&!api.lesson?'Back to class':'Back to lesson'))+'</section>'
  root.innerHTML='<div class="hc-cup">'+content+'</div>'
  if(size&&api.eventScope)api.eventMemory.cup=event
  else if(size)try{sessionStorage.setItem(storageKey,JSON.stringify(event))}catch{}
  if(!preserveScroll)window.scrollTo(0,0)
 }
 function assign(e){
  const el=e.target,i=Number(el.dataset.team)
  if(event.phase!=='setup'||!Number.isInteger(i)||i<0||i>=size||!letters.includes(el.value))return
  event.teams[i]=el.value;draw(true);root.querySelector('[data-team="'+i+'"]').focus({preventScroll:true})
 }
 function act(e){
  const el=e.target.closest('[data-cup]')
  if(!el||!root.contains(el))return
  const k=el.dataset.cup
  if(k==='leave')return go('trail')
  if(k==='shuffle'){
   const teams=active()
   if(teams.length===1)teams.push(letters.find(h=>!teams.includes(h)))
   const mix=ids.map((_,i)=>teams[i%teams.length])
   for(let i=size-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[mix[i],mix[j]]=[mix[j],mix[i]]
   }
   if(mix.join('')===event.teams.join(''))mix.push(mix.shift())
   event.teams=mix
  }else if(k==='setup'){event.phase='setup';event.points=[];event.hint=false;confirm=false}
  else if(k==='story')event.phase='story'
  else if(k==='play'){event.phase='live';confirm=false;guard=performance.now()+400}
  else if(k==='pause')event.phase='paused'
  else if(k==='confirm'||k==='resumePause')confirm=k==='confirm'
  else if(k==='hint')event.hint=true
  else if(k==='one'||k==='two'||k==='undo'){
   if(performance.now()<guard)return
   guard=performance.now()+500
   if(k==='undo'){event.points.pop();event.phase='live'}
   else{
    event.points.push(k==='two'&&!event.hint?2:1)
    if(event.points.length===scenes.length){event.phase='end';chime('magic')}
    else chime('good')
   }
   event.hint=false
  }
  draw()
 }
 root.addEventListener('click',act);root.addEventListener('change',assign)
 draw()
 return ()=>{root.removeEventListener('click',act);root.removeEventListener('change',assign)}
}
