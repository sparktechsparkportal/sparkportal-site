// A code picks the same spoken exercise on each device. No session, class,
// school material or answer is encoded. It confers no access to the portal.
const activities=[
 ['Speak','Convince a partner','Make a claim in one complete sentence.','Ask “What makes you think that?”','Repeat a detail you heard and give your own view.'],
 ['Practice','Coach a partner','Explain one answer without showing your work.','Tell your partner which step you would check.','Try that step together and explain the result.'],
 ['Analyze','Follow the evidence','Choose a clue. Describe it without giving the answer.','Say what you think happened and why.','Name another possibility. Which clue rules it out?'],
 ['Read','Find the line','Read one important sentence aloud.','Explain it in your own words.','Which detail changes the meaning? Read it again.'],
 ['Know','Guess my word','Choose a word from your list. Describe it without saying it.','Guess the word and explain which clue helped you.','Use the word in a new sentence.']
]
const stamp=()=>Math.floor((Date.now()+32400000)/86400000)%10
function check(body){return [...body].reduce((n,x,i)=>n+Number(x)*[3,7,1,9][i],0)%10}
export function activityCode(skill,seed){
 const index=Math.max(0,activities.findIndex(a=>a[0]===skill))
 let v=0
 for(const c of String(seed))v=(v*31+c.charCodeAt(0))%100
 const body=String(index+1)+stamp()+String(v).padStart(2,'0')
 return body+check(body)
}
export function missionFor(code){
 if(!/^[1-5]\d{4}$/.test(code)||+code[1]!==stamp()||check(code.slice(0,4))!==+code[4])return null
 const [label,title,...steps]=activities[+code[0]-1]
 return {label,title,steps}
}
