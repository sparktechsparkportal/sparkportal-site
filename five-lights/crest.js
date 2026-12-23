// Only the signed-in child's five public-to-them totals belong here.
// Lifetime levels derive from server peaks. No XP writes, accounts or microphone access.
const make=(tag,cls,text)=>{
 const n=document.createElement(tag);n.className='pw-'+cls;
 if(text)n.textContent=text;return n
}
const thresholds=[1,5,10,25,50]
const specs=[
 ['Speak','Bubble rings','#53bcff','Say a full sentence.'],
 ['Practice','Blossom shower','#32edab','Complete your practice.'],
 ['Analyze','Ice bridge','#ce7cf9','Explain your reasoning.'],
 ['Read','Paper wings','#ff916c','Read a passage aloud.'],
 ['Know','Shooting stars','#ffda45','Recall a fact or meaning.']
]
const amount=v=>Number.isSafeInteger(v)?v:0
export function progressFor(me){
 const rows=specs.map(([name,trick,color,task])=>{
   const xp=amount(me.lights?.[name])
   const peak=Math.max(0,xp,amount(me.lightPeaks?.[name]))
   const level=thresholds.filter(mark=>mark<=peak).length
   return {name,trick,color,task,level,xp,next:thresholds[level]}
 })
 return {rows,balance:Math.min(...rows.map(r=>r.level)),lit:rows.filter(r=>r.level).length}
}
export function crest(rows){
 const makeSvg=(tag,attrs)=>{
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
  return n
 }
 const svg=makeSvg('svg',{viewBox:'0 0 120 120','aria-hidden':true,class:'pw-medal'})
 const colors=rows.map(r=>r.level?r.color:'#68799e')
 svg.append(makeSvg('circle',{cx:60,cy:60,r:51,fill:'#112149',stroke:'#eab565','stroke-width':1}))
 for(let n=0;n<5;n++){
  const group=makeSvg('g',{transform:'rotate('+(72*n)+' 60 60)'})
  group.append(makeSvg('path',{d:'M60 19 L99 47 M60 19 L84 93',fill:'none',stroke:'#ffe89a','stroke-width':2}))
  group.append(makeSvg('path',{d:'M60 1Q62 18 74 19Q62 22 60 36Q58 22 46 19Q58 17 60 1Z',fill:colors[n],stroke:'#fff3ca','stroke-width':1.5}))
  svg.append(group)
 }
 svg.append(makeSvg('path',{d:'M60 32L67 51L88 52L72 65L77 86L60 74L43 86L48 65L32 52L53 51Z',fill:'#ffc75c',stroke:'#ffefb7','stroke-width':2}))
 svg.append(makeSvg('path',{d:'M60 32L60 61L32 52L53 51ZM60 61L88 52L72 65L77 86ZM60 61L60 74L43 86Z',fill:'#fff1a6',stroke:'none'}))
 return svg
}
export function addCrest(panel,me,go,btn){
 const {rows,lit,balance}=progressFor(me)
 const open=btn('',()=>go('lights'),'crest-link')
 const text=make('span','crest-title')
 text.append(make('b','crest-name','Five Lights'),make('small','crest-count',balance?'Crest level '+balance:lit+' of 5 glowing'))
 open.append(crest(rows),text,make('span','crest-more','My magic  ›'))
 panel.append(open)
}
export function lightPanel(panel,me,{btn,go,heading,perform,current,pin,persist,shared}){
 const {rows,lit,balance}=progressFor(me)
 const pet=me.companion?.state==='pet'||me.companion?.stage>0
 const titles=['Five Lights','Star pin','Crystal ring','Aurora sky','Starfall','Crown of light']
 heading('Five Lights · '+lit+' of 5 glowing',balance?titles[balance]+' unlocked':'Light your crest')
 const list=make('div','light-list')
 for(const r of rows){
  const act=btn('',()=>perform(r),'spell')
  act.disabled=!r.level
  act.style.setProperty('--gem',r.color)
  const badge=make('span','gem-letter',r.name[0])
  const left=make('span','spell-main')
  left.append(make('b','skill-name',r.name+(r.level?' · Lv '+r.level:'')))
  const target=r.level===thresholds.length?'Max level':r.level?Math.max(1,r.next-r.xp)+' XP to level '+(r.level+1):r.task
  left.append(make('small','skill-task',target))
  act.append(badge,left,make('span','trick-name',r.level?'▶  '+r.trick:'1 XP'))
  act.setAttribute('aria-label',[r.name,'Level '+r.level,target,r.level?'Show '+r.trick:'Locked'].join(' · '))
  list.append(act)
 }
 panel.append(list)
 const summary=make('small','crest-tip',balance<5?'Get all five Lights to level '+(balance+1)+' for '+titles[balance+1]+'.':'All five Lights are at their brightest!')
 panel.append(summary)
 if(lit&&pet){
  const group=make('div','signature')
  const selector=make('select','trick-select')
  selector.setAttribute('aria-label','Choose my signature trick')
  for(const r of rows)if(r.level)selector.append(new Option(r.trick,r.name,false,r.name===current))
  const choose=btn('Set trick',()=>pin(selector.value),'button')
  group.append(selector,choose)
  if(!shared) {
   const remember=make('label','trick-memory')
   const field=make('input','trick-remember');field.type='checkbox';field.checked=persist()
   field.onchange=()=>persist(field.checked)
   remember.append(field,document.createTextNode('Remember on this device'))
   group.append(remember)
  }
  panel.append(group)
 }
 panel.append(btn('Back to my castle',()=>go('home'),'link'))
}
// A bounded, two-second effect. The CSS handles compositor-only flight,
// while the original pose and the crest stay visible with reduced motion.
export function magic(scene,row,petAlone){
 const burst=make('div','burst')
 burst.setAttribute('aria-hidden','true')
 burst.dataset.skill=row.name
 burst.style.setProperty('--gem',row.color)
 const count=7+row.level*2
 for(let i=0;i<count;i++){
  const mote=make('i','mote')
  const f=i/(count-1),angle=(f*1.3-.15)*Math.PI
  let x=51-Math.cos(angle)*38,y=67-Math.sin(angle)*50
  if(row.name==='Analyze'){x=15+f*70;y=82-Math.sin(f*Math.PI)*11}
  if(row.name==='Read'){x=f*76+13;y=19+Math.sin(f*Math.PI)*32}
  if(row.name==='Speak'){x=77-f*46+Math.cos(i*1.9)*8;y=58-f*42}
  mote.style.setProperty('--dx',((petAlone?50:68)-x)+'cqw')
  mote.style.setProperty('--dy',((petAlone?46:59)-y)+'cqh')
  mote.style.setProperty('--to-x',x+'%');mote.style.setProperty('--to-y',y+'%')
  mote.style.setProperty('--lag',(i*35)+'ms')
  mote.style.setProperty('--turn',Math.round(100*Math.sin(i*1.7))+'deg')
  mote.style.setProperty('--scale',(.68+(i%3)*.17+row.level*.05).toFixed(2))
  burst.append(mote)
 }
 scene.querySelector('.pw-burst')?.remove()
 scene.append(burst)
 return ()=>burst.remove()
}
