import {schoolLedger,today,cards} from './detective-ledger.js?v=1'
const main=document.querySelector('#room'),nav=document.querySelector('#actions')
const node=(tag,cls,...kids)=>{const e=document.createElement(tag);e.className=cls;e.append(...kids);return e}
const box=(cls,...kids)=>node('div',cls,...kids)
const label=s=>node('small','',s)
const note=(s,cls='')=>node('p',cls,s)
const button=(s,click,cls='')=>Object.assign(node('button',cls,s),{type:'button',onclick:click})
const link=(s,href)=>Object.assign(node('a','shortcut',s),{href})
const select=(title,pairs,value,change)=>{
  const field=node('select','')
  for(const [id,text] of pairs)field.add(new Option(text,id,false,id===value))
  field.setAttribute('aria-label',title)
  field.onchange=()=>change(field.value)
  return node('label','',label(title),field)
}
const target=/^#([A-Z0-9-]{1,16})\/(20\d\d-\d\d-\d\d)(?:\/(\d{1,2}))?$/.exec(location.hash)
const code=target?.[1],day=target?.[2]
const context=code&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
const when=context?code+'  ·  '+new Date(day).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Sample lesson'
const initial=Number(target?.[3])
const count=initial>=2&&initial<=36?initial:6
const teams=['Dragons','Sunbirds']
let screen,busy=false,stop,owner=false,ledger,state,present,notice='',failed=false
const who=id=>state.people.find(p=>p.id===id)?.name||'Unknown'
function closeScreen(){if(screen&&!screen.closed)screen.close();screen=null}
function show(prompt,word='',clues=''){
  if(!screen||screen.closed)return
  const doc=screen.document
  doc.title='SPARKADE · Class display'
  doc.body.style.cssText='margin:0;padding:4vw;box-sizing:border-box;min-height:100dvh;background:#102544;color:#fff8e2;display:flex;gap:5vh;align-items:center;justify-content:center;flex-direction:column;text-align:center;font:700 clamp(20px,4vw,72px)/1.25 system-ui'
  doc.body.replaceChildren()
  const scores=totals()
  for(const [s,css] of [[teams.map((name,i)=>name+'   '+scores[i]).join('     ·     '),'font-size:.64em;white-space:pre-wrap;color:#ffdf99'],[prompt,''],[word,'font:700 1.7em Georgia;color:#ffdb82'],[clues,'font-size:.75em;color:#a9eed9']]){
    if(!s)continue
    const line=doc.createElement('div');line.textContent=s;line.style.cssText=css;doc.body.append(line)
  }
}
function project(render){
  if(!screen||screen.closed)screen=window.open('about:blank','_blank','popup,width=1040,height=650')
  if(!screen){alert('Allow the classroom window to open.');return}
  screen.opener=null
  render()
}
function totals(){
  const points=[0,0]
  for(const r of state.records)if(r.definition==='c'&&r.sentence==='c')points[r.n%2]+=15
  return points
}
function frame(...kids){
  const head=box('hero line',box('',node('p','eyebrow',when+'  ·  '+(owner?'Teacher':'Practice')),node('h1','','Word Detective')))
  if(state){
    const pts=totals()
    head.append(box('score',...teams.map((t,i)=>node('span','',t,node('b','',String(pts[i]))))))
  }
  const paper=box('paper',...kids)
  if(notice){
    const status=note(notice,failed?'error':'ok');status.setAttribute('role','status');paper.prepend(status)
  }
  main.replaceChildren(head,paper)
}
function practice(){
  // Only fixed, fictional seat numbers and outcomes are retained. The school
  // ledger never receives rehearsal history, even after signing in on this tab.
  const key='sparkade.wd.practice.v1.'+count+'.'+(context?code+'.'+day:'sample')
  const people=Array.from({length:count},(_,i)=>({id:'p'+(i+1),name:'Player '+(i+1)}))
  const deck=cards('acorn | tree, seed, squirrel, brown, oak\nlantern | flame, glass, carry, light, dark\npebble | small, rock, smooth, beach, throw\nribbon | bow, wrap, gift, tie, hair')
  let log=[],here=people.map(p=>p.id),stored=true
  const valid=id=>people.some(p=>p.id===id)
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(saved&&saved.here.every(valid)&&saved.log.every(r=>Array.isArray(r)&&valid(r[0])&&valid(r[1])&&r[0]!==r[1]&&['c','p'].includes(r[2])&&['c','w','p'].includes(r[3]))){
      here=saved.here;log=saved.log
    }
  }catch{stored=false}
  present=new Set(here)
  function saveLocal(){try{localStorage.setItem(key,JSON.stringify({log,here:[...present]}))}catch{stored=false}}
  function current(){
    const scores={}
    for(const p of people)scores[p.id]={Know:0,Speak:0}
    const records=log.map(([k,s,definition,sentence],n)=>{
      if(definition==='c')scores[k].Know=1
      scores[s].Speak=Math.max(-1,Math.min(1,scores[s].Speak+(sentence==='c'?1:sentence==='w'?-1:0)))
      return {n,k:{pupil:k},s:{pupil:s},definition,sentence}
    })
    return {people,deck,scores,records}
  }
  return {current,saveLocal,stored:()=>stored,reset(){log=[];present=new Set(people.map(p=>p.id));saveLocal();return current()},
    save(t){if(t.n!==log.length||!present.has(t.k)||!present.has(t.s)||t.k===t.s)throw Error('Check attendance.')
      log.push([t.k,t.s,t.definition,t.sentence]);saveLocal();return current()},
    undo(){log.pop();saveLocal();return current()}}
}
function rehearse(){
  if(owner)return location.reload()
  owner=false;closeScreen();notice='';failed=false
  ledger=practice();state=ledger.current()
  nav.replaceChildren(context?button('Open school lesson',connect):link('My classes','./#teacher'))
  setup()
}
async function connect(){
  if(!context||owner)return
  closeScreen();owner=true;state=ledger=null;present=new Set();notice='';failed=false
  nav.replaceChildren(button('Practice',()=>location.reload()))
  frame(note('Checking school access…'))
  try{
    const {signInTeacher}=await import('./school-access.js?v=213')
    stop=signInTeacher(main,async({run,logout})=>{
      nav.replaceChildren(button('Practice',()=>location.reload()),button('Sign out',logout))
      frame(note('Checking class, lesson and saved XP…'))
      try{
        ledger=await schoolLedger(run,code,day);state=ledger.current()
        setup()
      }catch(e){
        frame(node('h2','','Lesson unavailable'),note(e.message,'notice'),note('Practice uses fictional players and keeps school records separate.'),
          box('duo',button('Return to practice',()=>location.reload(),'primary'),link('My classes','./#teacher')))
      }
    },code,undefined,false,false,undefined,true)
  }catch{frame(note('Could not open the school sign-in. Please reload.','notice'))}
}
const preview=()=>owner&&day>today()
const privateNote=()=>preview()?'Preview only. School XP opens on the lesson date in Seoul.':owner?'School XP is on. Confirm attendance before scoring. Use one teacher device.':
  ledger.stored()?'Fictional players. Practice progress stays in this browser. School XP is off.':'Fictional players. Browser storage is unavailable. Reloading clears practice.'
function setup(){
  closeScreen()
  const grid=box('attendance')
  const start=button(state.records.length?'Resume round':'Start round',()=>{
    ledger.saveLocal?.();notice='';failed=false;play()
  },'primary')
  const all=button('Select all',()=>{present=new Set(state.people.map(p=>p.id));setup()})
  const countLabel=label('')
  const update=()=>{
    countLabel.textContent=present.size+' of '+state.people.length+' present'
    start.disabled=present.size<2||!!state.partial
    if(!owner)ledger.saveLocal()
  }
  for(const p of state.people){
    const c=Object.assign(node('input',''),{type:'checkbox',checked:present.has(p.id)})
    c.onchange=()=>{if(c.checked)present.add(p.id);else present.delete(p.id);update()}
    grid.append(node('label','',c,p.name))
  }
  const bottom=box('tray',start,button('XP record',summary))
  if(!owner)bottom.append(button('Reset practice',()=>{
    if(confirm('Clear this practice round on this browser?')){state=ledger.reset();notice='';failed=false;setup()}
  },'quiet'))
  update()
  if(state.partial)return recovery()
  frame(note(privateNote(),'notice'),box('line',node('h2','','Who’s here?'),countLabel,all),grid,
    note('One player describes the word. A second player guesses and uses it in a full sentence. Earn 15 team points for a correct pair.'),bottom)
}
function xpTable(){
  const table=node('table','',node('thead','',node('tr','',...['Player','Turns','Know','Speak'].map(s=>node('th','',s)))))
  const body=node('tbody','')
  for(const p of state.people){
    const scores=state.scores[p.id]||{}
    body.append(node('tr','',...[p.name,turns(p.id),scores.Know||0,scores.Speak||0].map(s=>node('td','',String(s)))))
  }
  table.append(body)
  return table
}
function turns(id){return state.records.filter(r=>r.k.pupil===id||r.s.pupil===id).length}
function summary(){
  show('Team scores')
  const on=state.people.filter(p=>present.has(p.id)),equal=on.length>=2&&new Set(on.map(p=>turns(p.id))).size===1
  const n=state.records.length
  const bottom=box('tray',button('Attendance',setup),button('Project scores',()=>project(summary)))
  if(n&&!preview())bottom.append(button('Undo last card',()=>perform(null)))
  if(on.length>=2)bottom.append(button(equal&&n?'Play another set':'Resume round',()=>{notice='';play()},'primary'))
  frame(label('Teacher view  /  '+n+' cards  /  0 Sparkles'),node('h2','',n&&equal?'Everyone has had equal turns.':n&&on.length>1?'Keep going for equal turns.':'XP record'),note(privateNote(),'notice'),xpTable(),bottom)
}
function play(stage=0,choice){
  const n=state.records.length,card=state.deck[n%state.deck.length]
  const people=state.people.filter(p=>present.has(p.id)).sort((a,b)=>turns(a.id)-turns(b.id))
  if(people.length<2||state.partial)return setup()
  const swap=Math.floor(n*2/people.length)%2
  const t=choice||{n,k:people[swap].id,s:people[1-swap].id,definition:'c',sentence:'c'}
  const a=who(t.k),b=who(t.s)
  const heading=box('line',label(teams[n%2]+'  /  Card '+(n+1)+'  /  '+people.length+' present'),button('Open projector',()=>project(()=>play(stage,t))))
  const area=box('card')
  if(!stage){
    show('Detective, turn around.')
    area.append(Object.assign(node('img','crest'),{src:'lights-crest.svg',alt:''}),node('h2','',b+', turn around.'),
      note(a+' will describe the mystery word. Listen, guess and use it in a full sentence.'),
      box('duo',button('Swap roles',()=>play(0,{...t,k:t.s,s:t.k})),button('Show teammates',()=>play(1,t),'primary')))
  }else if(stage===1){
    show('Describe the word without saying it.',card.word,'Avoid   ·   '+card.words.join('   ·   '))
    area.append(label(a+'  /  Describe the word'),node('h2','word',card.word),note('Avoid these words'),box('pills',...card.words.map(w=>node('span','',w))),
      button('Reveal to detective',()=>play(2,t),'primary'))
  }else{
    show('Use the word in a full sentence.',card.word)
    area.append(label(b+'  /  Say a full sentence'),node('h2','word',card.word),note('Allow one retry. Then offer a sentence starter.'))
    if(!preview()){
      const choices=box('choices',select(a+' · Definition',[['c','Correct · Know'],['p','Pass · no XP']],t.definition,v=>t.definition=v),
        select(b+' · Sentence',[['c','Correct · Speak'],['p','Pass · no XP'],['w','Incorrect · −1 Speak']],t.sentence,v=>t.sentence=v))
      area.append(choices,button(owner?'Save school XP':'Confirm turn',()=>perform({...t}),'primary'))
    }else area.append(note('Scoring opens on the lesson date. Switch to practice to score a full round.','notice'),button('Practice',()=>location.reload(),'primary'))
  }
  const tray=box('tray',button('Attendance',setup),button('XP record',summary))
  if(n&&!preview()&&!stage)tray.append(button('Undo last card',()=>perform(null)))
  frame(heading,area,tray)
}
function recovery(t,undo=false){
  const row=state.partial,choices=box('duo')
  if((t&&ledger.pending)||(undo&&ledger.undoing))choices.append(button(t?'Check and retry':'Retry undo',()=>perform(t),'primary'))
  if(row&&!preview()&&!undo)choices.append(button('Undo incomplete card',()=>perform(null),'primary'))
  choices.append(button('Reopen lesson',()=>location.reload()))
  frame(node('h2','',row?'Incomplete card':'Check this turn'),
    note(row?who((row.k||row.s).pupil)+' has a saved '+(row.k?'definition':'sentence')+' record. The other role is unconfirmed.':'No result is assumed. Recheck both receipts before continuing.','notice'),
    xpTable(),choices)
}
async function perform(t){
  if(busy||preview())return
  busy=true;main.inert=true;nav.inert=true;main.setAttribute('aria-busy','true')
  notice='';failed=false
  frame(note(owner?'Checking the register and XP receipts…':'Updating practice…'))
  show('Checking this turn…')
  try{
    state=await (t?ledger.save(t,present):ledger.undo())
    notice=(t?(t.definition==='c'&&t.sentence==='c'?'+15 team points. ':'Turn recorded. '):'Last card undone. ')+
      (owner?'School XP verified.':ledger.stored()?'Practice saved on this device.':'Practice only. Keep this tab open.')
    if(!t)return summary()
    if(state.records.length%state.deck.length===0||state.records.length>state.deck.length&&
       new Set([...present].map(turns)).size===1)return summary()
    play()
  }catch(e){
    failed=true;notice=e.message
    try{if(owner)state=await ledger.refresh()}catch{state=ledger.current()}
    if(owner)recovery(t,!t);else setup()
  }finally{busy=false;main.inert=false;nav.inert=false;main.removeAttribute('aria-busy')}
}
window.addEventListener('pagehide',()=>{closeScreen();stop?.();main.replaceChildren();nav.replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('hashchange',()=>location.reload())
window.addEventListener('beforeunload',e=>{if(owner&&busy){e.preventDefault();e.returnValue=true}})
rehearse()
