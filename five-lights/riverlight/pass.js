// Numbered practice seats only. The fragment is a public, read-only illustration,
// never a credential, record of ownership, school identifier or grant of access.
const wardrobe={
 head:['plain','bow','flower','crown','wizard'],
 frames:['plain','glasses','shades'],
 collar:['plain','bell','scarf','charm','cape'],
 color:['','#c23e55','#187694','#dc902c','#7743bb','#3c8964']
}
const houses='SPARK'
const skills=[null,'Speak','Practice','Analyze','Read','Know']
export function encodePass(p,seat,roster,week,solved=false){
 const style=Object.entries(wardrobe).map(([key,list])=>Math.max(0,list.indexOf(p.style?.[key]))).join('')
 const trick=p.trick&&p.lights?.[p.trick]>0?p.trick:skills.find(name=>name&&p.lights?.[name]>0)
 const value=['j1',String(week)+seat,roster.join(''),String(p.avatar)+p.pet+(p.stage+1)+style,p.balance,String(Math.max(0,skills.indexOf(trick)))+Number(solved&&week===4)].join('-')
 const decoded=decodePass(value)
 if(!decoded||decoded.p.house!==p.house||decoded.seat!==seat||decoded.roster.length!==roster.length)throw Error('Invalid practice seat')
 return value
}
export function decodePass(value){
 if(typeof value!=='string'||value.length>40)return null
 const match=/^j1-([1-4])([0-9])-([0-9]{1,10})-([0-9])([0-4])([0-6])([0-4][0-2][0-4][0-5])-(0|[1-9][0-9]{0,4})(?:-([0-5])([01]))?$/.exec(value)
 if(!match)return null
 const [,week,seat,ids,avatar,pet,age,gear,balance,skill,ending]=match
 const roster=ids.split('').map(Number)
 if(!roster.includes(+seat)||new Set(roster).size!==roster.length)return null
 const style={}
 Object.entries(wardrobe).forEach(([key,list],i)=>{if(+gear[i])style[key]=list[+gear[i]]})
 return {solved:week==='4'&&ending==='1',week:+week,seat:+seat,roster,p:{avatar:+avatar,pet:+pet,stage:age-1,house:+age?houses[+pet]:null,balance:+balance,trick:skills[+skill||0],style}}
}
