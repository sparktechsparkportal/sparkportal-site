// SPARKADE • private speaking desk. Only the deliberately small projection() object leaves the room.
// Names, team membership, card selection and speaking order never go into browser storage.
const modes={question:'Question',blank:'Fill in the blank',definition:'Definition',example:'Example sentence'}
const steps={
  question:'Read the question aloud. Answer in a complete sentence.',
  blank:'Read the sentence aloud with “blank.” Read it again with the answer.',
  definition:'Give the full definition in a complete sentence.',
  example:'Read the instruction aloud. Then say an original, complete sentence.'
}
function spoken({type,prompt}){
  if(type==='example')return 'Create an example sentence with the word “'+prompt+'.”'
  if(type==='definition')return 'Give the definition of the word “'+prompt+'.”'
  return prompt
}
function clean(v){return String(v??'').trim().replace(/\s+/g,' ')}
export function readCards(text,mode='question'){
  if(!Object.hasOwn(modes,mode))throw Error('Select a card format.')
  const result=[]
  for(const [i,raw] of String(text).split(/\r\n?|\n/).entries()){
    if(!raw.trim())continue
    const fail=message=>{throw Error('Line '+(i+1)+' · '+message)}
    const fields=raw.split(/[|\t]/).map(clean)
    let type=mode
    if(fields.length===3){
      type=fields.shift().toLowerCase()
      if(!Object.hasOwn(modes,type))fail('Use question, blank, example or definition as the first column.')
    }
    if(fields.length>2)fail('One card per line. Use the separator only between columns.')
    const [prompt,answer='']=fields
    if(!prompt||prompt.length>280)fail('Use a prompt of 1–280 characters.')
    if(answer.length>180)fail('Keep the private answer under 181 characters.')
    if(type==='blank'&&!/_{2,}/.test(prompt))fail('Use ___ to mark the blank.')
    if(result.length>=36)fail('Start another set after 36 cards.')
    result.push({type,prompt,answer})
  }
  if(!result.length)throw Error('Add at least one prompt.')
  return result
}
const starters=[
  {id:'starter-a',title:'The moon garden · Words',cards:readCards([
    'definition|silent|Without sound.',
    'example|silent|',
    'definition|glow|To give off a soft light.',
    'example|glow|',
    'definition|tiny|Very small.',
    'example|tiny|',
    'definition|brave|Ready to act even when afraid.',
    'example|brave|'
  ].join('\n'))},
  {id:'starter-b',title:'The moon garden · Story',cards:readCards([
    'blank|The lanterns began to ___ as the sky grew dark.|glow',
    'question|Why might a garden be more exciting at night?|',
    'blank|The pond was ___ until a frog began to sing.|silent',
    'question|What could you use to cross a pond without getting wet?|',
    'blank|A ___ dragon fit inside my pocket.|tiny',
    'question|If you could talk to the dragon, what would you ask it?|',
    'blank|The mouse felt afraid but was ___ enough to cross the bridge.|brave',
    'question|How could the mouse and the dragon become friends?|'
  ].join('\n'))},
  {id:'starter-c',title:'Big ideas · Discussion',cards:readCards([
    'What is one classroom rule you would add, and why?',
    'Which helps you learn more, working alone or working with a partner?',
    'If the library could buy only one new book, what would you choose?',
    'How could you help someone feel welcome on their first day?',
    'Should the class vote on every decision? Explain your opinion.',
    'How could you disagree with a classmate politely?',
    'What skill would you like to teach the class?',
    'What question would you ask a classmate about their idea?'
  ].join('\n'))}
]
function shuffle(list){
  const a=list.slice()
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
}
export function splitTeams(pupils,n){
  if(!Number.isInteger(n)||n<1||n>pupils.length)throw Error('Choose a team size.')
  const teams=Array.from({length:n},()=>[])
  shuffle(pupils).forEach((p,i)=>teams[i%n].push(p))
  return teams
}
const teamName=(teams,i)=>teams.length===1?'Class':(teams.every(g=>g.length===1)?'Solo ':'Team ')+(i+1)
// Rebuild from confirmed turns, including a partially completed round after reopening or an undo.
// New groups score their current members' work. Only groups of equal completed rounds can be compared.
export function speakingRound(teams,turns){
  const records=new Map(teams.flat().map(p=>[p.studentId,[]]))
  for(const t of turns)records.get(t.studentId)?.push(t)
  const done=Math.min(...Array.from(records.values(),a=>a.length))
  const line=[]
  for(let seat=0;seat<Math.max(...teams.map(t=>t.length));seat++){
    for(let j=0;j<teams.length;j++){
      const i=(j+done)%teams.length,p=teams[i][seat]
      if(p)line.push({p,i,spoken:records.get(p.studentId).length>done})
    }
  }
  const scores=teams.map((team,i)=>{
    const wins=team.reduce((sum,p)=>sum+records.get(p.studentId).slice(0,done).filter(t=>t.result==='correct').length,0)
    const total=team.length*done
    return {label:teamName(teams,i),score:total?Math.round(100*wins/total):0,wins,total}
  })
  const remaining=line.filter(t=>!t.spoken)
  return {line,next:remaining[0],done,scores,left:remaining.length}
}
const el=(tag,kind,...kids)=>{
  const n=document.createElement(tag)
  n.className='sr-'+kind
  n.append(...kids)
  return n
}
const box=(kind,...kids)=>el('div',kind,...kids)
const row=(...kids)=>box('row',...kids)
const strip=(...kids)=>box('strip',...kids)
const note=t=>el('p','note',t)
const tag=t=>el('span','tag',t)
const sub=t=>el('h3','sub',t)
const action=(caption,fn,style='button',active)=> {
  const b=Object.assign(el('button',style,caption),{type:'button',onclick:fn})
  if(active!==undefined)b.setAttribute('aria-pressed',String(active))
  return b
}
const choice=(label,pairs,value,change)=>{
  const n=el('select','choose')
  n.setAttribute('aria-label',label)
  for(const [val,t] of pairs)n.append(Object.assign(el('option','option',t),{value:val}))
  n.value=value
  n.onchange=()=>change(n.value)
  return n
}
const field=(title,input)=>el('label','field',title,input)
const sign=x=>x>0?'+'+x:String(x)
const cardCount=n=>n===1?'1 card':n+' cards'
const colors=['#7ae0cb','#ffca72','#c4b1ff','#ffabcd','#82cbff','#ecdf82']
const accent=(node,i)=>{node.style.setProperty('--sr-accent',colors[i%colors.length]);return node}
const dots=(text)=>el('span','label',text)

export function openSpeakRoom({pupils,save,stats,undo,close,library=[],saveLibrary,activity,destinations=[],changeDestination,display,demo=false}){
  const dlg=el('dialog','room'),head=box('head'),body=box('body'),status=box('status')
  dlg.setAttribute('aria-label','Speaking room')
  status.setAttribute('role','status')
  dlg.append(head,status,body)
  const count=pupils.length
  let stage='setup',busy=false,swap=null,projecting=false,disposed=false,extra=null,started=false
  let teams=count?splitTeams(pupils,[1,2,3,5].includes(count)?count:count===9?3:2):[]
  let decks=library.slice(),selected=[],pool=[],used=new Set(),at=-1,latest=null,manual='',dirty=false
  let lastClick=-Infinity,numbered=false,boardPage=0
  const collection=()=>[...decks,...starters]
  const selectedSets=()=>selected.map(id=>collection().find(d=>d.id===id)).filter(Boolean)
  const current=()=>pool[at]
  const round=()=>speakingRound(teams,stats.turns)
  const speakXP=p=>Number(stats.scores?.[p.studentId]?.Speak)||0
  const notice=(s='',bad=false)=>{status.textContent=s;status.dataset.error=bad?'yes':'no'}
  function cleanup(){
    if(disposed)return
    disposed=true
    window.removeEventListener('hashchange',cleanup)
    window.removeEventListener('pagehide',cleanup)
    if(projecting)display?.(null)
    if(dlg.open)dlg.close()
    dlg.remove()
    close?.()
  }
  function leave(){
    if(!busy&&(!dirty||window.confirm('Discard the unsaved set?')))cleanup()
  }
  dlg.oncancel=e=>{e.preventDefault();leave()}
  dlg.onclose=cleanup
  window.addEventListener('hashchange',cleanup)
  window.addEventListener('pagehide',cleanup)
  async function work(message,task){
    if(busy||disposed)return
    busy=true;notice(message);dlg.setAttribute('aria-busy','true')
    body.inert=head.inert=true
    try{await task()}
    catch(e){
      if(!disposed)notice('Save unconfirmed. Check the lesson before trying again. '+(e?.hint||''),true)
    }finally{
      busy=false;body.inert=head.inert=false;dlg.removeAttribute('aria-busy')
    }
  }
  function page(name,heading,...tools){
    stage=name;notice();dirty=false
    head.replaceChildren(box('mast',el('span','seal','✦'),box('brand',dots(demo?'SPARKADE · PRACTICE':'SPARKADE · SPEAK'),el('h2','heading',heading))),
      row(document.createElement('spark-sound'),...tools,action('Back to class',leave,'exit')))
    body.replaceChildren()
    dlg.scrollTop=0
    if(projecting&&!['round','summary','pick'].includes(stage))project({title:'Speaking activity',prompt:'Ready for the next turn?',team:'',round:0,scores:[]})
  }
  function project(payload,open=false){
    if(!display||disposed||(!open&&!projecting))return
    try{projecting=display(payload,open)!==false}
    catch{projecting=false}
    if(!projecting&&open)notice('Allow the classroom window to open and try Project again.',true)
  }
  function projection(r,open=false){
    const card=current(),finish=stage==='summary',choosing=stage==='pick'
    const start=boardPage*36
    const tiles=choosing?pool.slice(start,start+36).map((c,i)=>used.has(c.key)?0:start+i+1):null
    const prompt=finish?'Well played!':card?spoken(card)+'\n\n'+steps[card.type]:manual||'Listen to your teacher. Answer in a complete sentence.'
    project({
      title:choosing?'Choose a card':finish?'Speaking activity':card?modes[card.type]:'Teacher prompt',
      ...(choosing?{tiles,prompt:''}:{prompt}),team:finish?'':teamName(teams,r.next.i),round:finish?r.done:r.done+1,
      scores:r.done?r.scores.map(({label,score})=>({label,score})):[]
    },open)
  }
  function projector(r){
    return action(projecting?'Stop projection':'Project',()=>{
      if(projecting){display(null);projecting=false}else projection(r,true)
      if(projecting||status.dataset.error!=='yes')(stage==='summary'?summary:stage==='pick'?cardPicker:play)()
    },'button')
  }
  function toggle(id){
    selected=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]
  }
  function chooseDecks(){
    const section=box('panel')
    section.append(strip(sub('Content sets'),action('+ New set',()=>edit(null),'aqua')),
      note('Combine sets without resetting XP. Leave them all off to use your own prompts.'))
    const list=box('sets')
    for(const d of collection()){
      const own=decks.includes(d),on=selected.includes(d.id)
      const mark=el('span','check',on?'✓':'')
      mark.setAttribute('aria-hidden','true')
      const pick=action(box('pick',mark,box('pack',el('strong','deckname',d.title),note((own?'My set':'Starter')+' · '+cardCount(d.cards.length)))),()=>{
        const before=list.scrollTop
        toggle(d.id);setup();body.querySelector('.sr-sets').scrollTop=before
      },'set',on)
      list.append(box('setrow',pick,action('Preview',()=>preview(d),'quiet')))
    }
    section.append(list)
    return section
  }
  function setup(){
    page('setup',started?'Change content sets':'Set up speaking')
    if(!count){
      body.append(sub('No students present'),note('Check attendance in the class before starting.'));return
    }
    const currentN=teams.length,left=box('panel'),teamList=box('teams')
    const groupLabel=n=>n===count?'Solo':n===1?'Together':n+' teams'
    const opts=[count,...Array.from({length:count-1},(_,i)=>i+1)]
    const reset=n=>{swap=null;teams=splitTeams(pupils,n);setup()}
    const selector=choice('Number of teams',opts.map(n=>[String(n),groupLabel(n)]),String(currentN),n=>reset(Number(n)))
    if(started)selector.disabled=true
    left.append(strip(sub(count+' present'),row(selector,...(started?[]:[action('Reshuffle',()=>reset(currentN))]))),
      note(started?'Keep the same teams and speaking order.':swap?'Tap a second student to swap places. Tap the first to cancel.':'Shuffled. Tap two names to swap places. Everyone speaks once per round.'))
    teams.forEach((group,i)=>{
      const team=accent(box('team',el('strong','teamname',teamName(teams,i))),i)
      for(const [k,p] of group.entries()){
        if(started){team.append(el('span','plain',p.name));continue}
        team.append(action(p.name,()=>{
          const before=teamList.scrollTop
          if(!swap)swap={i,k}
          else{
            const target=teams[swap.i]
            ;[target[swap.k],group[k]]=[group[k],target[swap.k]]
            swap=null
          }
          setup();body.querySelector('.sr-teams').scrollTop=before
        },'person',swap?.i===i&&swap?.k===k))
      }
      teamList.append(team)
    })
    left.append(teamList)
    const decksChosen=selectedSets()
    const n=decksChosen.reduce((s,d)=>s+d.cards.length,0)
    const summary=()=>note((n?cardCount(n)+' · ':'Teacher prompts · ')+(stats.turns.length?'Continue with saved turns.':'One check per Light across every set.'))
    const info=box('pack',dots('Save XP to · '+activity.label),summary())
    if(!started&&destinations.length>1&&changeDestination){
      const picker=choice('Save XP to',destinations,activity.id,id=>{
        const next=busy||started?null:changeDestination(id)
        if(!next){picker.value=activity.id;return}
        activity=next.activity
        stats=next.stats
        info.lastElementChild.textContent=summary().textContent
      })
      info.replaceChildren(field('Save XP to',picker),summary())
    }
    const order=choice('Card order',[['auto','In order'],['board','Pick numbers']],numbered?'board':'auto',v=>{numbered=v==='board'})
    body.append(box('cols',left,chooseDecks()),
      strip(info,row(...(n?[order]:[]),action(started?'Continue activity':'Start activity',begin,'main'))))
  }
  function preview(d){
    page('preview','Card preview',action('Back to setup',setup))
    const own=decks.includes(d),on=selected.includes(d.id)
    body.append(strip(sub(d.title),row(...(own?[action('Edit',()=>edit(d))]:[]),action('Duplicate',()=>edit(d,true)),
      action(on?'Deselect set':'Use set',()=>{toggle(d.id);setup()},'main'))),note('Answers below are for the teacher only.'),cardList(d.cards))
  }
  function cardList(cards){
    const list=box('list')
    for(const [i,c] of cards.entries()){
      const b=box('sample',dots((i+1)+' · '+modes[c.type]),el('strong','deckname',spoken(c)))
      if(c.answer)b.append(note('Answer · '+c.answer))
      list.append(b)
    }
    return list
  }
  function edit(d,duplicate=false){
    if((!d||duplicate)&&decks.length>=20)return notice('You have 20 sets. Remove one before creating another.',true)
    page('edit',duplicate?'Duplicate set':d?'Edit set':'Create a set')
    const deckId=d&&!duplicate?d.id:'pack-'+crypto.randomUUID()
    const title=Object.assign(el('input','input'),{value:((d?.title||'')+(duplicate?' copy':'')).slice(0,70),maxLength:70,placeholder:'Set name'})
    const text=Object.assign(el('textarea','input'),{rows:8,value:d?d.cards.map(c=>[c.type,c.prompt,c.answer||''].join(' | ')).join('\n'):'',placeholder:'What makes a good friend?\nWhich season do you enjoy most?\nWhat would you invent?'})
    const format=choice('Default format',Object.entries(modes),'question',()=>{dirty=true})
    const out=box('preview'),warning=box('error')
    warning.setAttribute('role','alert')
    title.oninput=text.oninput=()=>{dirty=true;out.replaceChildren();warning.textContent=''}
    const previous=()=>{if(!dirty||window.confirm('Discard the unsaved set?'))d?preview(d):setup()}
    const read=()=>{
      try{const items=readCards(text.value,format.value);warning.textContent='';return items}
      catch(e){warning.textContent=e.message;out.replaceChildren();return null}
    }
    const persist=(next,id)=>{
      work('Saving sets…',async()=>{
        await saveLibrary(next)
        if(disposed)return
        decks=next
        if(id&&!selected.includes(id))selected.push(id)
        selected=selected.filter(key=>collection().some(set=>set.id===key))
        setup();notice(id?'Set saved and selected.':'Set removed.')
      })
    }
    const store=()=>{
      if(!clean(title.value)){warning.textContent='Name the set.';title.focus();return}
      const cards=read()
      if(!cards)return
      const pack={id:deckId,title:clean(title.value),cards}
      persist([pack,...decks.filter(s=>s.id!==pack.id)],pack.id)
    }
    const controls=row(action('Cancel',previous),action('Preview',()=>{const cards=read();if(cards)out.replaceChildren(cardList(cards))}),action('Save set',store,'main'))
    if(d&&!duplicate)controls.prepend(action('Delete',()=>{
      if(window.confirm('Delete this set from the library? Saved XP stays in place.'))persist(decks.filter(s=>s.id!==d.id))
    },'red'))
    body.append(box('panel',row(field('Title',title),field('Default format',format)),
      note('Paste up to 36 cards, one per line. Use a word for definitions and examples. Mark a blank with ___. Add an optional private answer after |.'),
      field('Prompts · no student names',text),
      note('Mixed formats use type | prompt | answer. The type overrides the default. Choose question, blank, definition or example.'),
      warning,controls,out))
  }
  function setCard(n){
    at=n;boardPage=Math.max(0,Math.floor(n/36))
    const c=current(),type=c?.type
    extra=type==='definition'?'Know':type==='blank'?'Read':type==='example'?null:['Read','Practice','Analyze','Know'].includes(activity.light)?activity.light:null
  }
  function begin(){
    if(busy||disposed)return
    started=true;swap=null
    const next=selectedSets().flatMap(s=>s.cards.map((c,i)=>({...c,key:s.id+'-'+i,title:s.title})))
    const prior=current()
    if(prior&&!next.find(c=>c.key===prior.key&&c.prompt===prior.prompt))latest=null
    pool=next
    const remaining=pool.findIndex(c=>!used.has(c.key))
    const before=pool.findIndex(c=>c.key===prior?.key&&!used.has(c.key))
    if(pool.length&&remaining===-1)used.clear()
    setCard(before<0?Math.max(0,remaining):before)
    if(numbered&&pool.length)cardPicker();else play()
  }
  const leftCards=()=>pool.reduce((n,c)=>n+(!used.has(c.key)?1:0),0)
  function scoreStrip(r){
    const rail=box('scores')
    for(const [i,t] of r.scores.entries()){
      const pct=t.total?t.score+'%':'—'
      const b=accent(box('teamtotal',strip(el('strong','teamname',t.label),el('strong','percent',pct)),
        el('span','caption',t.total?(t.wins*15)+' / '+(t.total*15)+' points':'Awaiting round 1')),i)
      const fill=box('fill')
      fill.style.width=t.score+'%'
      b.append(box('meter',fill))
      rail.append(b)
    }
    return rail
  }
  function nextCard(){
    if(!pool.length){manual='';return}
    used.add(current().key)
    const exhausted=!leftCards()
    if(exhausted)used.clear()
    setCard(pool.findIndex(c=>!used.has(c.key)))
    return exhausted
  }
  function cardPicker(){
    const r=round(),start=boardPage*36,available=pool.slice(start,start+36)
    page('pick','Select a card',...(display?[projector(r)]:[]),action('Sets',setup),action('Review',summary),action('Next available',play,'aqua'))
    const {p,i}=r.next
    const turn=sub(p.name+' · '+teamName(teams,i)+' · Round '+(r.done+1))
    const controls=row(note('Ask the speaker to choose an unused number.'))
    if(pool.length>36){
      const pages=Array.from({length:Math.ceil(pool.length/36)},(_,i)=>[String(i),'Cards '+(i*36+1)+'–'+Math.min(pool.length,i*36+36)])
      controls.append(choice('Board page',pages,String(boardPage),v=>{boardPage=Number(v);cardPicker()}))
    }
    body.append(strip(turn,controls))
    const grid=box('tiles')
    for(const [index,c] of available.entries()){
      const id=start+index
      const t=action(box('pack',dots('Card '+(id+1)),el('span','fragment',spoken(c))),()=>{setCard(id);play()},'tile')
      t.disabled=used.has(c.key)
      grid.append(t)
    }
    body.append(grid)
    projection(r)
  }
  function summary(){
    const r=round()
    page('summary','Activity review',...(display?[projector(r)]:[]),action('Continue',play,'aqua'))
    body.append(strip(sub(r.done+' complete '+(r.done===1?'round':'rounds')),action('Finish & close',leave,'main')),
      scoreStrip(r),
      note('Each correct answer earns 15 team points. Compare the percentage of available points after every full round.'))
    if(r.left<count)body.append(note('Round '+(r.done+1)+' is unfinished. Earned XP stays with each student. This round is excluded from team scores.'))
    const summaryPanel=box('panel',sub('Teacher only · Speaking turns'))
    for(const {p} of r.line){
      const s=stats.scores[p.studentId]||{},turns=stats.turns.filter(t=>t.studentId===p.studentId)
      const lights=['Practice','Analyze','Read','Know'].filter(l=>s[l]>0).map(l=>tag(l+' +1'))
      summaryPanel.append(strip(el('strong','deckname',p.name),row(note(turns.filter(t=>t.result==='correct').length+' / '+turns.length+' correct'),
        tag('Speak '+sign(speakXP(p))),...lights)))
    }
    body.append(summaryPanel)
    projection(r)
  }
  function undoLatest(){
    const last=stats.turns.at(-1)
    if(!last)return
    work('Undoing turn…',async()=>{
      const result=await undo(last.id)
      if(disposed)return
      stats=result
      if(latest?.id===last.id){
        const idx=pool.findIndex(c=>c.key===latest.key)
        if(idx>=0){used=latest.used;setCard(idx)}
        manual=latest.manual;extra=latest.extra
      }
      latest=null
      play()
      notice('Last turn reversed. The student can answer again.')
    })
  }
  function markTurn(r,result){
    if(busy||disposed||performance.now()-lastClick<450)return
    lastClick=performance.now()
    const p=r.next.p,id=p.studentId,prev=speakXP(p)
    const pending={studentId:id,result,light:result==='correct'?extra:null}
    work('Recording '+p.name+'’s turn…',async()=>{
      const saved=await save(pending)
      if(disposed)return
      const receipt=saved?.turns?.at(-1)
      if(!receipt||receipt.studentId!==id||receipt.result!==result)throw Error('Refresh the activity.')
      stats=saved
      latest={id:receipt.id,key:current()?.key,used:new Set(used),manual,extra}
      const again=nextCard(),delta=speakXP(p)-prev
      const checked=result==='correct'?'Correct':result==='wrong'?'Wrong answer':'Incomplete'
      const info=(r.left===1?'Round '+(r.done+1)+' complete · ':'')+p.name+' · '+checked+' · '+(delta?'Speak '+sign(delta):'Speak unchanged')+
        (pending.light?' · '+pending.light+' '+sign(stats.scores[id][pending.light]||0)+' total':'')+
        (again?' · Cards reset':'')
      if(numbered&&pool.length)cardPicker();else play()
      notice(info)
    })
  }
  function play(){
    const r=round(),{p,i}=r.next,card=current()
    page('round','Speaking room',...(display?[projector(r)]:[]),action('Sets',setup),action('Review',summary,'aqua'))
    const now=accent(box('turn',dots('Round '+(r.done+1)+' · '+teamName(teams,i)),
      el('strong','speaker',p.name),note('Speak '+sign(speakXP(p))+' this activity')),i)
    const order=box('order')
    for(const item of r.line){
      const n=accent(el('span','seat',(item.spoken?'✓ ':'')+item.p.name),item.i)
      n.dataset.state=item.spoken?'done':item===r.next?'current':'waiting'
      order.append(n)
    }
    const desk=box('desk',strip(dots(card?modes[card.type]:'Teacher prompt'),
      ...(card?[action('Cards · '+leftCards()+' left',()=>{boardPage=Math.floor(at/36);cardPicker()},'cardlink')]:[action('Choose a set',setup,'cardlink')])))
    if(card){
      desk.append(el('h3','prompt',spoken(card)),note(steps[card.type]))
      if(card.type==='definition')desk.append(note('Teacher only · Require “The definition of the word '+card.prompt+' is …”'))
      const actions=strip(note(card.title))
      if(card.answer){
        const answer=el('details','answer',el('summary','answerlabel','Teacher key'),el('p','key',card.answer))
        actions.append(answer)
      }
      desk.append(actions)
    }else{
      desk.append(el('h3','prompt',manual||'Ask your question aloud.'),note('Students must answer in a full sentence. No hints or help.'))
      const message=Object.assign(el('input','input'),{type:'text',placeholder:'Optional prompt for the projector',maxLength:280,value:manual})
      message.setAttribute('aria-label','Prompt for the projector')
      const send=()=>{manual=clean(message.value);play()}
      message.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send()}}
      desk.append(row(message,action('Show prompt',send,'cardlink')))
    }
    const skill=choice('Additional Light on a correct answer',[['','Speak only'],...['Know','Read','Analyze','Practice'].map(l=>[l,'Speak + '+l])],
      extra||'',v=>{extra=v||null})
    const last=stats.turns.at(-1)
    const undoB=action('Undo last turn',undoLatest)
    undoB.disabled=!last||!pupils.some(t=>t.studentId===last.studentId)
    const panel=box('panel',
      strip(tag('Teacher only'),skill,undoB),
      box('marking',action(box('pack','Correct',el('span','hint','Full sentence · +1 Speak')),()=>markTurn(r,'correct'),'ok'),
        action(box('pack','Incomplete',el('span','hint','Fragment · 0 XP')),()=>markTurn(r,'incomplete'),'pass'),
        action(box('pack','Wrong answer',el('span','hint','−1 Speak')),()=>markTurn(r,'wrong'),'miss')),
      note('Independent answers only. Speak XP ranges from −1 to +1 for this activity, across all sets. Other Lights earn up to +1 each.'))
    const line=box('line',now,box('queue',strip(dots('Speaking order'),note((count-r.left)+' / '+count+' turns taken')),order))
    body.append(line,desk,panel,strip(sub('Team scores'),note('15 points per correct answer · Full rounds only')),scoreStrip(r))
    projection(r)
  }
  document.body.append(dlg)
  setup()
  dlg.showModal()
  return dlg
}
