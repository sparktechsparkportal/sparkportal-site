// A device preference only. Never serialize the student or the school board.
import {normalizeLook} from './avatar.js?v=18';
export const gearChoices={
 head:[['plain','None'],['bow','Bow'],['crown','Crown'],['flower','Blossom'],['wizard','Wizard']],
 collar:[['plain','None'],['scarf','Scarf'],['cape','Cape'],['charm','Charm'],['bell','Bell']],
 frames:[['plain','None'],['glasses','Round'],['shades','Shades']],
 color:[['#bc4260','Berry'],['#eb983e','Honey'],['#25866d','Jade'],['#2e68ae','Blue'],['#9e63c4','Lilac'],['#f17899','Pink'],['#269eaa','Lagoon'],['#373253','Midnight']],
 personality:[['curious','Curious'],['sleepy','Sleepy'],['playful','Playful'],['calm','Calm']]
};
export function gearFor(input){
 const gear={};
 for(const [key,options] of Object.entries(gearChoices)){
  const value=input?.[key]??input?.style;
  gear[key]=options.find(([v])=>value===v)?.[0]||options[0][0];
 }
 return gear
}
const avatarOptions = {
  body:['body-01','body-02','body-03'],
  hair:['hair-01','hair-02','hair-03','hair-04'],
  outfit:['outfit-01','outfit-02','outfit-03']
};
function clean(pet, input) {
  if(!input||typeof input!=='object')return null;
  if(pet){
    const gear=gearFor(input);
    if(input.color!==gear.color||input.personality!==gear.personality)return null;
    if(input.style!==undefined?![gear.head,gear.collar,gear.frames].includes(input.style):
       ['head','collar','frames'].some(k=>gear[k]!==input[k]))return null;
    return gear
  }
  if(input.v===2){
    // v2 portraits predate the independent front, tie and collar choices.
    input={fringe:'natural',tie:'none',neck:'none',...input};
    const safe=normalizeLook(input);
    return Object.entries(safe).every(([key,v])=>v===input[key])?{v:2,...safe}:null
  }
  const value={v:1};
  for(const [key, values] of Object.entries(avatarOptions)) {
    if(!values.includes(input?.[key]))return null;
    value[key]=input[key];
  }
  return value;
}
export async function createLookMemory(studentId,{demo=false}={}) {
  const saved=new Map(), visit=new Map();
  let base='';
  // Keep the two slots independent. An erased slot stays erased even if
  // another tab writes a different piece of the outfit.
  if(studentId && !demo) {
    try {
      const bytes=new TextEncoder().encode('sparkade:look:v1/'+studentId);
      const sum=await crypto.subtle.digest('SHA-256',bytes);
      base='sparkade:look:v1:'+Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
    } catch { /* Visit-only preferences remain available. */ }
    for(const pet of [true,false]) {
      if(!base)break;
      try {
        const value=clean(pet, JSON.parse(localStorage.getItem(key(pet))));
        if(value)saved.set(pet,value);
      } catch { /* Blocked storage or an invalid value. */ }
    }
  }
  function key(pet) {return base+(pet?':pet':':avatar')}
  function apply(pet,input,{remember=false,forget=false}={}) {
    if(forget) {
      if(!base)throw Error('Storage unavailable');
      localStorage.removeItem(key(pet));
      saved.delete(pet);
      visit.delete(pet);
      return;
    }
    const value=clean(pet,input);
    if(!value)throw Error('Choose a valid look');
    if(remember) {
      if(!base)throw Error('Storage unavailable');
      localStorage.setItem(key(pet),JSON.stringify(value));
      saved.set(pet,value);
    }
    visit.set(pet,value);
  }
  function withLook(s) {
    if(!s || !studentId || String(s.studentId)!==String(studentId))return s;
    const avatarV2=visit.get(false)||saved.get(false);
    const petGear=visit.get(true)||saved.get(true);
    return {...s,...(avatarV2?.v===2?{previewLook:normalizeLook(avatarV2)}:avatarV2?{avatarV2,previewLook:null}:{}),...(petGear?{petGear}:{})};
  }
  // Save only a non-identifying trick key on an opted-in personal device.
  const trickKey=base+':signature'
  let selected='',reserved=false
  if(base)try{
    const stored=localStorage.getItem(trickKey)
    if(['Speak','Practice','Analyze','Read','Know'].includes(stored)){selected=stored;reserved=true}
  }catch{}
  const signature={
    read:()=>selected, remembered:()=>reserved,
    choose(name,remember){
      if(!['Speak','Practice','Analyze','Read','Know'].includes(name))throw Error()
      if(remember){
        if(!base)throw Error()
        localStorage.setItem(trickKey,name)
      }else if(base&&reserved)localStorage.removeItem(trickKey)
      selected=name;reserved=remember
    }
  }
  return {apply,withLook,signature,remembered:pet=>saved.has(pet)};
}
