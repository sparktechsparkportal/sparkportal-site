// Plan from confirmed turns. Passes and wrong answers still count as a turn.
// With R pairs remaining, a player can fill at most R slots. Once each missing
// role has a slot, any free slots can fill the remaining roles. A pairing with
// no self-partners exists iff no player needs more slots than there are pairs.
function goal(group) {
  const n=group.length
  const needK=group.reduce((sum,p)=>sum+p.needK,0)
  const needS=group.reduce((sum,p)=>sum+p.needS,0)
  const total=group.reduce((sum,p)=>sum+p.turns,0)
  const fewest=Math.min(...group.map(p=>p.turns))
  const required=Math.max(...group.map(p=>p.turns+p.needK+p.needS))
  let left=Math.max(needK,needS,...group.map(p=>p.needK+p.needS))
  if(n===2){
    // Both play every card, so an inherited difference cannot get smaller.
    for(const p of group)p.slots=left
  }else if(n%2 || total%2===0){
    // Minimal common total satisfying role needs, distinct partners and parity.
    let end=Math.max(required,Math.ceil((total+2*left)/n),Math.ceil((total-2*fewest)/(n-2)))
    if((end*n-total)%2)end++
    left=(end*n-total)/2
    for(const p of group)p.slots=end-p.turns
  }else{
    // A roster change left an odd total in an even group. Each new card adds
    // two turns, so finish as soon as everyone is within one turn of the rest.
    left=Math.max(left,Math.ceil(((required-1)*n-total)/2),
      Math.ceil((total-n*fewest-n+1)/(n-2)))
    for(;;left++){
      const base=Math.floor((total+2*left)/n)
      let extra=(total+2*left)%n
      if(base-fewest>left)continue
      for(const p of group){
        p.slots=Math.max(base-p.turns,p.needK+p.needS)
        extra-=p.slots+p.turns-base
      }
      if(extra<0)continue
      for(const p of group){
        if(extra&&p.slots<left&&p.turns+p.slots===base){p.slots++;extra--}
      }
      if(!extra)break
    }
  }
  return {left,needK,needS}
}

function precedes(a,b){
  if(!b)return true
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]
  return false
}

// A listener never has either speaking role on the same card. Reconstruct
// the rotation from the same public choices on resume, without another write.
function listen(group,k,s,turn){
  let next
  for(const p of group){
    if(p.id===k||p.id===s)continue
    if(!next||p.heard<next.heard||(p.heard===next.heard&&(p.k+p.s<next.k+next.s||(p.k+p.s===next.k+next.s&&p.lastListen<next.lastListen))))next=p
  }
  if(next){next.heard++;next.lastListen=turn}
  return next?.id??null
}

export function planRound(people,records,roundStart=0){
  const start=Math.min(records.length,Math.max(0,Math.trunc(roundStart)||0))
  const played=records.length-start
  const group=people.map(({id},pos)=>({id,pos,k:0,s:0,last:-1,heard:0,lastListen:-1,partners:new Map()}))
  const byId=new Map(group.map(p=>[p.id,p]))
  if(byId.size!==group.length)throw Error('Check the register for duplicate player IDs.')
  for(let i=start;i<records.length;i++){
    const r=records[i],k=byId.get(r.k.pupil),s=byId.get(r.s.pupil)
    if(k){k.k++;k.last=i}
    if(s){s.s++;s.last=i}
    if(k&&s){
      const meetings=(k.partners.get(s)||0)+1
      k.partners.set(s,meetings);s.partners.set(k,meetings)
    }
    if(group.length>2)listen(group,r.k.pupil,r.s.pupil,i)
  }
  for(const p of group){
    p.turns=p.k+p.s;p.needK=Number(p.k===0);p.needS=Number(p.s===0)
  }
  const counts=Object.fromEntries(group.map(p=>[p.id,p.turns]))
  const equal=group.length>0&&group.every(p=>p.turns===group[0].turns)
  const result=(remaining,k=null,s=null,canSwap=false)=>{
    const complete=group.length>0&&remaining===0
    const listener=remaining&&group.length>2?listen(group,k,s,records.length):null
    return {k,s,listener,remaining,target:played+remaining,counts,complete,equal,balanced:complete,canSwap}
  }
  if(!group.length)return result(0)
  if(group.length===1){
    const p=group[0],left=Math.max(0,3-p.s)
    return left?result(left,'clue',p.id):result(0)
  }
  const {left,needK,needS}=goal(group)
  if(!left)return result(0)
  const due=group.filter(p=>p.slots===left)
  // A choice is legal only when the remaining cards can still reach the goal.
  const fits=(k,s)=>k!==s&&k.slots>k.needS&&s.slots>s.needK&&
    (needK<left||k.needK===1)&&(needS<left||s.needS===1)&&due.every(p=>p===k||p===s)
  let best,speaker,detective
  for(const k of group)for(const s of group){
    if(!fits(k,s))continue
    const rank=[Math.min(k.turns,s.turns),Math.max(k.turns,s.turns),-k.needK-s.needS,
      k.k+s.s,k.partners.get(s)||0,(s.pos-k.pos+group.length)%group.length,Math.max(k.last,s.last),k.last+s.last]
    if(precedes(rank,best)){best=rank;speaker=k;detective=s}
  }
  if(!best)throw Error('Check attendance before assigning the next pair.')
  return result(left,speaker.id,detective.id,fits(detective,speaker))
}
