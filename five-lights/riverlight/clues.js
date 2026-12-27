// January 2027. Each line of evidence has two to five links.
// Start at the appropriate witness for the group size and keep all later links.
const title = 'The Missing Star'
const brief = 'Our Winter Star vanished. Who carried it away, where is it now, and how can we wake it?'
const leads = [
 [
  [
   'The carrier’s bell left a crescent mark in the snow.',
   'The mark left by the carrier’s bell matched the seal on a blue letter.',
   'The mark left by the carrier’s bell matched the seal on the letter for the miller.',
   'The carrier’s bell left the same mark as the seal on the letter delivered at dawn.'
  ],
  'At dawn, the post owl delivered a letter to the miller. The baker got a letter at noon.',
  'The miller got the blue letter. The baker got the gold letter.',
  'The blue letter bore a crescent seal. The gold letter bore a star seal.',
  'The Tide Otter and the Storm Wolf wear crescent bells. The other two companions wear star bells.'
 ],
 [
  [
   'The carrier’s footprints led over the bridge.',
   'The carrier left fresh footprints on a path made of oak.',
   'The carrier’s footprints followed the path that the fox had repaired.',
   'The carrier took the path repaired by the animal with a torn hat.'
  ],
  'The fox had a torn hat. The badger had a torn boot.',
  'The fox repaired the oak path. The badger repaired the stone path.',
  'The bridge is made of oak. The tunnel is made of stone.',
  'The Storm Wolf and the Sunbird took the tunnel. The other two companions crossed the bridge.'
 ],
 [
  [
   'The star is behind a door with a silver lock.',
   'The star is behind the door opened by the short key.',
   'The star is behind the door opened by the key on the red ribbon.',
   'The star is behind the door opened by the key found inside a shell.'
  ],
  'The key in the shell hangs on a red ribbon. The one in the nest hangs on a green ribbon.',
  'A red ribbon holds the short key. A green ribbon holds the long key.',
  'The short key fits only silver locks. The long key fits only copper locks.',
  'The Glasshouse and the Library have copper locks. The other two rooms have silver locks.'
 ],
 [
  [
   'The star is in a room with round windows.',
   'The star is in a room whose windows were made by the twins.',
   'The star is in a room with windows made by the glassmakers from the coast.',
   'The star is in a room with windows made by the glassmakers who arrived by ship.'
  ],
  'The glassmakers from the coast sailed in by ship. Those from the hills came by cart.',
  'The twins came from the coast. Their cousins came from the hills.',
  'The twins made round windows. Their cousins made square ones.',
  'The Library and the Clock Room have round windows. The other two rooms have square ones.'
 ],
 [
  [
   'The star can only wake to a charm with words.',
   'Only the charm marked with a feather can wake the star.',
   'The star needs a charm from the last page of the spellbook.',
   'The star needs a charm from the page that the little owl guarded.'
  ],
  'The little owl guarded the last page of the spellbook. The big owl guarded the first.',
  'The last page bears a feather. The first bears a flame.',
  'A feather marks each charm with words. A flame marks each charm without words.',
  'Reading a poem and whispering a wish use words. Ringing a bell and humming a tune use none.'
 ],
 [
  [
   'Only a charm from the garden can wake the star.',
   'The star needs a charm once taught by the gardener.',
   'The star needs a charm taught by the keeper of the white candle.',
   'The star needs a charm taught by the keeper whose candle burned until dawn.'
  ],
  'The white candle burned until dawn. The black one went out before midnight.',
  'The gardener kept the white candle. The sailor kept the black one.',
  'The gardener taught the garden charms. The sailor taught the sea charms.',
  'Humming a tune and whispering a wish are garden charms. The other two are sea charms.'
 ]
]
const starters = [
 'The bell tells us that …', 'The tracks suggest that …',
 'The key helps us because …', 'The windows tell us that …',
 'The spellbook shows that …', 'The keeper’s clue means that …'
]
const hearings = [
 ['Explain who carried the star. Use one clue about a bell or a path.', 'I think the carrier was … because …'],
 ['Explain where the star is. Use one clue about a lock or a window.', 'I think the star is in … because …'],
 ['Explain how to wake the star. Use one clue about a charm.', 'I would wake it by … because …']
]
const count = size => size < 3 ? 4 : size === 3 ? 6 : size

function dispatch(size,week){
 const total = count(size), split = Math.ceil(total/2)
 const strands = [split, total-split].map((length,i)=>{
  const group = 2*(week-1)+i, [open,...rest] = leads[group]
  return [open[length-2], ...rest.slice(1-length)].map(text=>({week,text,starter:starters[group]}))
 })
 // Interleave witnesses and rotate the first speaker with each new release.
 const letters = Array.from({length:total},(_,i)=>strands[i%2][i>>1])
 return letters.slice(week-1).concat(letters.slice(0,week-1))
}
export function getCase(roster,seatIndex,week){
 const result = {title,brief,clues:[]}
 if(!Array.isArray(roster)||!roster.length||roster.length>10||!roster.includes(seatIndex)||
    roster.some(id=>!Number.isInteger(id)||id<0||id>9)||new Set(roster).size!==roster.length||
    !Number.isInteger(week)||week<1||week>4)return result
 for(let w=1;w<=Math.min(week,3);w++){
  dispatch(roster.length,w).forEach((clue,i)=>{
   if(roster[i%roster.length]===seatIndex)result.clues.push(clue)
  })
 }
 if(week===4){
  const [text,starter]=hearings[roster.indexOf(seatIndex)%3]
  result.clues.push({week,text:roster.length===1?'Explain who carried the star, where it is and what will wake it. Use evidence for each part.':text,starter})
 }
 return result
}
