// Run with node --test lesson.test.mjs (Node 24). No network or class records.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,course,meeting,words,novels} from './lesson-plan.js'
import {planTurn} from './activities.js'

test('Every winter date resolves to one complete day or a closure',()=>{
 let count=0,off=0
 for(const [code,row] of Object.entries(course)){
  const dates=row.weeks.flatMap(w=>w.dates.filter((_,i)=>w.days[i])).concat(row.after.date)
  for(const [i,w] of row.weeks.entries())for(const [day,record] of w.days.entries()){
   const p=plan(code,i,day)
   if(!record){assert.equal(p,null);off++;continue}
   const block=id=>p.list.find(b=>b.id===id)
   assert.deepEqual(meeting(code,p.date),[i,day])
   assert.equal(p.date,dates.shift())
   assert.equal(p.next,dates[0])
   assert.equal(p.v.words,words[w.book][w.unit-1].words)
   assert.equal(p.n?.title??null,w.novel)
   if(p.n)assert.ok(novels[p.n.title].some(group=>p.n.words.every(pair=>group.cards.includes(pair))))
   assert.equal(p.list.reduce((sum,b)=>sum+b.minutes,0),180)
   assert.deepEqual(p.list.filter(b=>b.rest).map(b=>b.minutes),[10,10])
   assert.deepEqual(p.list.slice(-3).map(b=>b.id),['home','points','song'])
   const discussion=block('discussion')
   assert.equal(discussion.minutes,20)
   assert.equal(discussion.frames.filter(f=>!f.materials).length,8)
   assert.equal(new Set(p.list.map(b=>b.id)).size,p.list.length)
   for(const b of p.list){
    assert.ok(b.minutes>0&&b.frames.length)
    if(b.guard)assert.ok(b.frames.every(f=>!f.answers&&!f.game&&!f.materials))
    b.frames.forEach((f,index)=>{if(f.materials)assert.equal(index,b.frames.length-2)})
   }
   if(block('vtest')&&block('preview'))assert.ok(p.list.indexOf(block('vtest'))<p.list.indexOf(block('preview')))
   count++
  }
 }
 assert.deepEqual([count,off],[4,0])
})
test('Sample rehearsal separates paper collection, preview and reading',()=>{
 const code=Object.keys(course)[0]
 const monday=plan(code,1,0),wed=plan(code,1,1)
 assert.ok(monday.list.some(b=>b.id==='cloze'))
 assert.ok(!wed.list.some(b=>b.id==='cloze'))
 const i=wed.list.findIndex(b=>b.id==='vtest')
 assert.ok(wed.list[i].guard)
 assert.equal(wed.list[i+1].frames[0].q,'harvest')
 assert.equal(wed.list[i+1].minutes,35)
 assert.match(wed.reader,/Floating Post Office/)
 assert.equal(wed.next,'2027-01-18')
})
test('Every deck can end with equal speaking turns across all attendance combinations',()=>{
 for(const count of [4,8,12,15])for(let mask=1;mask<1024;mask++){
  const seats=Array.from({length:10},(_,i)=>i).filter(i=>mask&(1<<i))
  const turns=Array(10).fill(0),questions=turns.slice()
  let solved=0,last=-1
  for(let j=0;j<50;j++){
   const t=planTurn(seats,turns,solved,last,questions,count)
   if(!t)break
   if(t.clue!=null){
    assert.ok(seats.includes(t.clue)&&t.clue!==t.reply)
    turns[t.clue]++;questions[t.clue]++
   }
   assert.ok(seats.includes(t.reply))
   turns[t.reply]++;last=t.reply;solved=Math.min(solved+1,count)
  }
  assert.equal(solved,count)
  assert.equal(new Set(seats.map(i=>turns[i])).size,1)
 }
})
