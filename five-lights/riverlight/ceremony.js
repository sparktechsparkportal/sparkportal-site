import {letters,houses,hero,pet,petNames,icon,crest,egg} from './art.js'
export const questions=[
 ['A tiny dragon is lost. What do you do first?',[
  'Call out to its family.','Walk beside it all the way home.','Look for tracks in the grass.','Read the map in its bag.','Find out what kind of dragon it is.']],
 ['Where would you spend a free afternoon?',[
  'On the stage with friends.','At the flying school.','In a secret tunnel.','In a library in the clouds.','In a garden of rare plants.']],
 ['Your team finds a locked door. What will you try?',[
  'Ask the guard for a clue.','Try each key, one at a time.','Solve the puzzle on the door.','Read the old letters on the wall.','Teach everyone a spell you know.']],
 ['Which gift would you like to open?',[
  'A shell that carries my voice.','A pair of jumping boots.','A lens that finds hidden clues.','A book I can step inside.','A compass that answers questions.']],
 ['The lantern festival starts tonight. What is your job?',[
  'Welcome everyone at the gate.','Help the smallest lantern fly.','Work out why a star is missing.','Tell a story under the moon.','Show friends how to make a lantern.']]
]
export function ranking(answers){
 const scores=letters.map(l=>answers.filter(a=>a===l).length)
 return letters.filter((_,i)=>scores[i]===Math.max(...scores))
}
export function order(n,id){
 const base=[2,4,1,3,0]
 return base.map(k=>letters[(k+n+id)%5])
}
const stars=()=>'<div class="au-burst" aria-hidden="true">'+Array.from({length:18},(_,i)=>`<i style="--a:${i*20}deg;--d:${i%5*.1}s"></i>`).join('')+'</div>'
const eyebrow=t=>`<div class="au-kicker">${t}</div>`
const cap=(k,api)=>`<div class="au-house-identity">${crest(k,69)}<div><h2>${houses[k].name}</h2><p>${houses[k].motto}</p></div></div>`
export function ceremony(root,api,view){
 const {player,save,go,chime,state:s}=api,p=player()
 if(p.house&&view!=='reveal'){view='reveal'}
 if(!p.house&&view==='reveal'){view='sort'}
 let step=Number.isInteger(p.step)?p.step:0,answers=p.answers||[],selected=p.pickHouse,blocked=0,lastTap
 function update(){
  p.step=step;p.answers=answers;p.pickHouse=selected;save()
 }
 function draw(choosing=false){
  let body
  if(view==='reveal'){
   const k=p.house,h=houses[k],unhatched=p.stage===0
   const next=s.players.slice(0,s.size).find(x=>!x.house&&s.present[x.id])
   body=`<section class="au-reveal" style="--glow:${h.glow}">${eyebrow(p.name+' · House '+k)}
   <h1>Welcome to ${h.name}</h1><p>${h.motto}</p>
   <div class="au-wonder">${stars()}${crest(k,112)}<div class="au-summon">${pet(p,167,2)}</div></div>
   <div class="au-reveal-note"><p>${unhatched?'Your '+petNames[p.pet]+' egg is ready.':api.escape(p.nickname||petNames[p.pet])+' is by your side.'}</p>
   <button data-act="hatch" class="au-primary">${unhatched?'Take my egg to my room':'Visit my companion'} ${icon('right')}</button>
   ${next&&!api.student?`<button class="au-link" data-act="next" data-val="${next.id}">Next ceremony · ${next.name}</button>`:'<button class="au-link" data-act="home">Continue</button>'}</div></section>`
  }else if(step<5){
   const [q,opts]=questions[step]
   body=`<section class="au-question au-paper">
    <div class="au-fold">${eyebrow(p.name+' · House ceremony')}<strong>${step+1} of 5</strong></div>
    <div class="au-steps" aria-hidden="true">${letters.map((_,j)=>`<i class="${j<=step?'lit':''}"></i>`).join('')}</div>
    <h1>${q}</h1>
    <div class="au-options">${order(step,p.id).map((k,i)=>`<button data-act="answer" data-val="${k}" aria-pressed="${answers[step]===k}"><span>${i+1}</span>${opts[letters.indexOf(k)]}</button>`).join('')}</div>
    <div class="au-fold"><button class="au-link" data-act="prev">${icon('left')} ${step?'Previous':api.student?'Courtyard':'Travelers'}</button><small>Choose one. Every answer fits.</small></div></section>`
  }else{
   const fit=ranking(answers)
   if(!selected&&fit.length===1)selected=fit[0]
   const h=houses[selected]
   body=`<section class="au-choice au-paper">
    ${eyebrow(p.name+' · Five houses')}
    <h1>${fit.length===1?houses[fit[0]].name+' calls to you':'More than one house calls to you'}</h1>
    <p>${fit.length===1?houses[fit[0]].description:'The stars are tied. Pick the house that feels like home.'} You can join any house.</p>
    <div class="au-shields">${letters.map(k=>`<button data-act="choose" data-val="${k}" aria-pressed="${selected===k}" aria-label="${houses[k].name}${fit.includes(k)?', a match':''}">${crest(k,69)}<span>${houses[k].name}</span>${fit.includes(k)?`<small>${icon('star')} Match</small>`:'<small></small>'}</button>`).join('')}</div>
    ${h?`<div class="au-bond">${egg(selected,70)}<div><h2>${h.name} · ${h.skill}</h2><div>${h.motto} Your egg holds a ${petNames[h.pet]}.</div></div></div>`:'<div class="au-bond">Tap a crest to see its companion.</div>'}
    <button class="au-primary" data-act="join" ${!h?'disabled':''}>${h?'Join '+h.name+' & receive my egg':'Choose a house above'} ${icon('right')}</button>
    <div class="au-fold"><button data-act="prev" class="au-link">${icon('left')} Go back</button><small>Every house learns all Five Lights.</small></div></section>`
  }
  root.innerHTML=`<div class="au-center au-ceremony">${body}</div>`
  root.querySelector('h1').setAttribute('tabindex','-1')
  if(!choosing){root.querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0)}
 }
 function action(e){
  let b=e.target.closest('[data-act]');if(!b||!root.contains(b))return
  let {act,val}=b.dataset
  const now=performance.now()
  if(e.detail&&lastTap&&now-lastTap.time<420&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<22&&
     (act!==lastTap.act||act==='join'||act==='choose'))return
  if(e.detail)lastTap={time:now,x:e.clientX,y:e.clientY,act}
  if(act==='home')return go(api.student?'home':'trail')
  if(act==='hatch')return go(p.stage===0?'hatch':'pet')
  if(act==='next'){api.pick(+val);return go('boarding')}
  if(view==='reveal')return
  if(act==='answer'&&step<5&&letters.includes(val)){
   if(e.detail>1||now<blocked)return
   blocked=performance.now()+160;answers[step]=val;step++;selected=null
   if(step===5){const top=ranking(answers);selected=top.length===1?top[0]:null}
   if(step===5)api.music(s,'crest');chime(step===5?'magic':'tap')
  }else if(act==='prev'){
   if(!step)return go(api.student?'home':'boarding')
   step--;selected=null
  }else if(act==='choose'&&step===5&&letters.includes(val)){selected=val;chime('tap')}
  else if(act==='join'&&step===5&&answers.length===5&&letters.includes(selected)&&!p.house&&p.stage<0){
   const h=houses[selected];p.house=selected;p.pet=h.pet;p.stage=0
   delete p.answers;delete p.step;delete p.pickHouse
   api.memory(p,'Joined '+h.name+' and received a '+petNames[p.pet]+' egg.');p.arrival=Date.now();api.music(s,'egg');save();chime('magic');return go('reveal',true)
  }else return
  update();draw(act==='choose')
  if(act==='choose'){
   const crestButton=root.querySelector('[data-val="'+val+'"]')
   crestButton.focus({preventScroll:true})
   const join=root.querySelector('[data-act=join]')
   const margin=join.getBoundingClientRect().bottom-(document.getElementById('dock').getBoundingClientRect().top||innerHeight)+12
   if(margin>0)window.scrollBy(0,Math.max(0,Math.min(margin,crestButton.getBoundingClientRect().top-10)))
  }
 }
 root.addEventListener('click',action);draw();return ()=>root.removeEventListener('click',action)
}
