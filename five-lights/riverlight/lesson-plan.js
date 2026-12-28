// The dated plan owns the sequence. Games only receive the selected review.
import {sample} from './sample.js'
export let course,words,novels
let chunks,discuss
export function useBooks(data=sample){
 ;({course,chunks,words,novels,discuss}=data)
}
useBooks()
export const seoulDay=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10)
export const dateLabel=iso=>new Date(iso+'T12:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})
const unpack=record=>Object.fromEntries(Object.entries(record).filter(([k])=>k!=='due').map(([k,n])=>[k,chunks[n]]))
export function meeting(code,now=seoulDay()){
 const row=Object.hasOwn(course,code)&&course[code]
 if(!row||now<'2027-01-01'||now>'2027-02-28')return [0,0]
 for(const [i,w] of row.weeks.entries())for(const [d,date] of w.dates.entries())if(w.days[d]&&date>=now)return [i,d]
 return [row.weeks.length-1,1]
}
export function vocabulary(book,unit){
 const {title,words:list}=words[book][unit-1]
 return {name:book+' · '+title,kind:'words',title,book,words:list}
}
export function reading(title,section){
 const {range,cards}=novels[title][section]
 return {name:title+' · '+range,kind:'novel',title,range,words:cards}
}
const step=(q,hint='',extra={})=>({q,hint,...extra})
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const paper=(title,work)=>step(title,work,{paper:true})
const prompts=[
 'Read the whole question aloud. Answer in a complete sentence.',
 'Which word or line helped you decide?',
 'Read your corrected answer aloud. Explain one change.'
]
const check=(item,task)=>[paper(item,task),...prompts.map(q=>step(q,'Keep your book open. Listen and self-check.'))]
const lines=s=>s.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean)
const gapRule='Read with the blank. Then say the complete sentence with your word.'
function recall(deck){
 const frames=[step('Which word fits?',gapRule,{game:'words'})]
 for(let k=0;k<deck.words.length;k+=3){
  const rows=deck.words.slice(k,k+3)
  frames.push(step('Read, fill and explain.',gapRule,{rows:rows.map(([w,m,s])=>s||m),answers:rows.map(([w])=>w)}))
 }
 return frames
}
function showWords(deck){
 return deck.words.map(([word,meaning,gap,pos],i)=>step(word,
  'Find the clue in your book. Then use the word in your own sentence.',
  {label:(i+1)+' / '+deck.words.length+(pos?' · '+pos:''),answers:[word+' · '+meaning,...(gap?[gap.replace('____',word)]:[])]}))
}
function timings(blocks,total){
 const flexible=blocks.filter(b=>!b.fixed)
 const left=total-blocks.filter(b=>b.fixed).reduce((v,b)=>v+b.minutes,0)
 const sum=flexible.reduce((v,b)=>v+b.minutes,0)
 let n=0
 for(const b of flexible){
  const before=Math.round(n*left/sum)
  n+=b.minutes
  b.minutes=Math.round(n*left/sum)-before
 }
}
export function plan(code,week,day){
 const row=course[code],w=row.weeks[week],raw=w.days[day]
 if(!raw)return null
 const date=w.dates[day],v=vocabulary(w.book,w.unit)
 const task=unpack(raw),due=unpack(raw.due),books=w.books
 const open=row.weeks.flatMap(x=>x.days.flatMap((l,i)=>l?[{date:x.dates[i],due:l.due,story:x.story,books:x.books,novel:x.novel}]:[]))
 const index=open.findIndex(l=>l.date===date)
 const next=open[index+1]||row.after
 const visit=open.slice(0,index).filter(l=>l.story===w.story).length
 const questions=discuss[w.story][visit]
 const home=unpack(next.due)
 const n=w.novel?reading(w.novel,novels[w.novel].length===1?0:week-4):null
 if(n&&n.words.length===8)n.words=n.words.slice(week%2*4,week%2*4+4)
 if(n&&w.chapters&&/^[0-9]+–[0-9]+$/.test(w.chapters)&&!/^Ch|^Meet/.test(n.range))n.name=n.title+' · Chapters '+w.chapters
 const preview=/preview|teach words/i.test(task.vocab)?vocabulary(w.book,w.previewUnit||(week?row.weeks[week+1].unit:w.unit)):null
 const list=[],grade=code[0],level=+code[2],wb='Wonders Workbook '+w.book
 const reader='Wonders '+w.book[0]+' · '+w.story
 const voc='Vocabulary '+w.book+' · pp. '+w.pages
 const page=(w.unit-1)*8
 function add(id,title,book,minutes,frames,flags={}){
  const b={id,title,book,minutes,frames,...flags}
  list.push(b)
  return b
 }
 function test(id,title,book,minutes,instruction,done='Papers collected'){
  add(id,title,book,minutes,[step(instruction,'Wait for your teacher before moving on.')],{guard:done})
 }
 function rest(i){
  add('break'+i,'Break '+i,'',10,[step('Take ten minutes.','Leave your place marked. Come back when the clock runs out.')],{fixed:true,rest:true})
 }
 const handout=day||!w.days[1]?'Take the next homework sheet.':'Have your rewrites ready to hand in.'
 if(grade==='5')add('opening','Word Detective','',10,[
   step('Word Detective',handout,{game:'vault',label:'Four photo cases'}),
   step('Pass the clues around.','Say “The first forbidden word is …” Continue through all five. Try the bonus, then use all five or six in one sentence.',{game:'vault'})
 ])
 else add('opening','Opening','',4,[step('Get ready to speak.',handout),step('What do you remember from our last reading?','Tell your partner one detail in a full sentence.')])
 if(/EDE/.test(task.drill)){
  add('ede','EDE','Independent editing sheet',13,[
   paper('Read the passage.',/Introduce/.test(task.drill)?'Follow the first example together.':'Read without making changes.'),
   step('Find the errors.','Work on your own. Mark each change and write the code.',{clock:300}),
   step('Explain one fix.','Read the original, say the correction, give the code and explain the rule.'),
   ...range(10,i=>step('Correction '+(i+1),'Read the corrected sentence. Give the code and explain why it fits.')),
   step('Self-check your sheet.','Count correct fixes using the printed directions. Keep your score private.')
  ],{optional:/optional/i.test(task.drill)})
 }
 const review=()=>add('review','Vocabulary review',voc,17,recall(v))
 const reviewAt=task.vocab.search(/review activity|vocabulary activity/i),testAt=task.vocab.search(/test/i)
 if(/check homework/i.test(task.vocab)){
  const pageRef=due.vocab?.match(/(?:complete|finish|do)\s+(?:workbook\s+)?(pp?\.\s*[\d–-]+)/i)?.[1]
  add('vcheck','Vocabulary check','Vocabulary '+w.book+(pageRef?' · '+pageRef:''),10,
   [paper('Open your completed page.',due.vocab||task.vocab),step('Point to your clue.',gapRule),
   step('The definition of ___ is …','Say the word and its meaning. Then make your own example sentence.'),
   step('Self-check.','Read the whole sentence again with your correction.')])
 }
 const stretchFirst=/complete p\. 7/i.test(task.vocab)
 if(reviewAt>=0&&!stretchFirst&&(testAt<0||reviewAt<testAt))review()
 if(testAt>=0){
  const practice=/practice/i.test(task.vocab)
  if(practice)add('practice','Practice test',voc,15,[
   paper('Practice only · Ungraded','Listen for each word three times.'),
   ...['Spell the word.','Name its part of speech.','Explain what it means.','Use it in a new sentence.'].map(q=>step(q,'Work through the practice paper together.'))
  ])
  else test('vtest','Vocabulary test',voc,15,'Close your books. Work independently.','Both pages collected')
 }
 if(reviewAt>testAt&&testAt>=0)review()
 if(preview){
  const pages=w.previewPages||(week?row.weeks[week+1].pages:w.pages)
  add('preview','Vocabulary preview','Vocabulary '+w.book+' · pp. '+pages+' · '+preview.title,35,showWords(preview),{fixed:true})
  if(!week)add('vwork','Vocabulary workbook','Vocabulary '+w.book+' · pp. 3–6',12,check('Complete pp. 3–6 together.','Read the directions in your book. Underline the clues before choosing.'))
 }
 if(/stretch|complete p\. 7/i.test(task.vocab))add('stretch','Sentence Stretch','Vocabulary '+w.book+' · p. '+(page+7),10,[
   step('Build a sentence.','',{stretch:true}),step('Read your whole sentence.','Check the order. Does every detail help the reader?')
 ])
 if(stretchFirst&&reviewAt>=0)review()
 if(/grammar drill/i.test(task.drill))add('drill','Grammar drill','Drill sheet',6,[
  paper(/Introduce/.test(task.drill)?'Try the first item together.':'Open the drill sheet.','Read the directions before you begin.'),
  step('Work on your own.','Stop when time is up.',{clock:180}),
  step('Self-check.','Follow the class check. Correct your sheet and count your answers privately.')
 ],{optional:/optional/i.test(task.drill)})
 rest(1)
 const wonder=task.wonders
 if(w.scene)add('reader','Read aloud',reader,5,[step(w.scene,'Read together. Picture the scene.')])
 if(/fluency test/i.test(wonder))test('fluency','Reading fluency',reader,10,'Read when called. Listen quietly to each reader.','Reading complete')
 else if(/read out loud/i.test(wonder))add('aloud','Read aloud',reader,8,[step('Read the selection aloud.','Follow the words in your book. Pause at punctuation.'),step('Choose a line to reread.','Use your voice to show what the line means.')])
 add('discussion','Wonders discussion',reader,20,questions.map((q,i)=>step(q,i===0?'Share a first thought.':i===7?'What changed your thinking?':'Point to one detail in the text. Explain your idea in a full sentence.',{label:i===0?'Hook':i===7?'Wrap-up':'Discuss '+i+' / 6'})),{fixed:true})
 if(/workbook|check homework/i.test(wonder)){
  const homework=/check homework/i.test(wonder)
  const pageRef=(homework?due.wonders:wonder)?.match(/(?:workbook|wb)\s*(?:[456]A\s*)?(pp?\.\s*[\d–-]+)/i)?.[1]
  add('workbook','Wonders workbook',wb+(pageRef?' · '+pageRef:''),8,
   check(homework?'Open your completed page.':'Complete the '+(/graphic/i.test(wonder)?'graphic organizer.':'assigned page.'),homework?due.wonders||wonder:'Use the selection to support your answer.'))
 }
 if(/cloze|ice/i.test(wonder)){
  const either=/ice/i.test(wonder)
  add('cloze',either?'ICE or CLOZE':'CLOZE',w.story+' · '+(either?'assigned sheet':'CLOZE sheet'),10,[
   paper('Read the assigned passage.','Read the whole text before you write.'),
   step('Work independently.','Use the surrounding words to check your choice.',{clock:300}),
   step('Read the original line.',either?'For ICE, explain the edit and rewrite the sentence. For a blank, give your reason.':gapRule),
   step('What evidence supports your answer?','Point to the clue. Read the whole corrected line aloud.')
  ])
 }
 if(task.rc)add('rc','Comprehension Matters',books.rc+' · '+task.rc.replace(/^Sequence\. /,''),15,[
  paper('Read the complete passage together.','Follow along in your book.'),
  step('Which event comes first?','Find the signal words. Model the order on a timeline.'),
  step('Complete your own page.','Read each question carefully. Work independently.'),
  step('Check your work quietly.','Keep your answers covered. Hand in the page when asked.')
 ])
 function subject(id){
  if(!task[id])return
  const title=id==='grammar'?'Grammar':'Writing'
  const stages=lines(task[id]).filter(s=>!/collect the quizzes/i.test(s))
  const frames=[]
  const quiz=stages.find(s=>/^chapter \d+ quiz/i.test(s))
  for(const text of stages){
   if(text===quiz)continue
   if(/check homework|take up hw/i.test(text)&&due[id]){
    frames.push(paper('Open your completed work.',due[id]),step('Read your answer aloud.','Explain your choice. Self-check one answer at a time.'))
   }else frames.push(paper(text,'Follow the marked page or sheet.'))
  }
  if(!quiz)frames.push(id==='grammar'?step('Say the complete sentence.','Which rule helped you decide?'):step('Reread your work.','Check your main idea, details and punctuation.'))
  if(frames.length)add(id,title,books[id],id==='grammar'?22:15,frames)
  if(quiz)test('quiz','Grammar quiz',books[id],10,quiz+' Close your books.')
 }
 const grammarEarly=!task.rc&&(!n||/test/i.test(task.novel))
 if(grammarEarly)subject('grammar')
 function chapter(){
  if(!n||!task.novel)return
  const section=n.name
  const frames=[]
  const packet=/check homework/i.test(task.novel)?check('Open the novel packet.',due.novel||section):[]
  const first=/^check homework/i.test(task.novel)
  if(first)frames.push(...packet)
  if(/discussion|review/i.test(task.novel)){
   frames.push(step('Retell one turning point.','Use a detail from this reading.',{game:'novel'}))
   frames.push(...n.words.map(([q,cue])=>step(q,'Give evidence in a full sentence.',{answers:[cue]})))
  }
  if(!first)frames.push(...packet)
  if(frames.length)add('novel','Novel review',section,14,frames)
 }
 if(!task.rc&&!grammarEarly)chapter()
 rest(2)
 if(task.rc||grammarEarly)chapter()
 if(/test/i.test(task.novel))test('ntest','Novel test',n.title,12,'Close your novel and packet. Work on your own.')
 if(!grammarEarly)subject('grammar')
 subject('writing')
 if(task.project)add('project','Storytelling','Contest packet',4,[paper('Storytelling',task.project)])
 const names={grammar:next.books.grammar,writing:next.books.writing,wonders:next.story,vocab:'Vocabulary '+w.book,novel:next.novel,project:'Project',closing:next.books.song}
 const items=['grammar','writing','wonders','vocab','novel','project','closing'].filter(k=>home[k]).map(k=>[names[k]||k,home[k]])
 add('home','Homework','Due '+dateLabel(next.date),6,[step('What will you bring back?', 'Copy one task at a time.',{home:items,answers:items.map(pair=>pair[1])})],{fixed:true})
 add('points','Class points','',2,[step('Who helped you learn today?','Describe one specific action. Your teacher decides all rewards privately.')],{fixed:true})
 if(/test/i.test(task.closing))test('song','Song check',books.song,5,'Follow the song check directions.','Check complete')
 else add('song','Closing song',books.song,5,[step(books.song,/new song sheet/i.test(task.closing)?'Take your new sheet. Follow the class recording.':'Sing together with the class recording.')],{fixed:true})
 timings(list,180)
 // A change of materials is announced before the last complete turn, never inside a reveal.
 for(const [i,b] of list.entries()){
  const target=list.slice(i+1).find(t=>!t.rest)
  if(!target?.book||target.book===b.book||b.guard||b.rest||target.guard||['home','points','song'].includes(b.id))continue
  const end=b.frames.length-1
  if(end>0)b.frames.splice(end,0,step('Materials next','Keep this task open for one last turn.',{materials:target.book}))
 }
 return {date,next:next.date,list,v,n,preview,reader,task,week,day,code}
}
