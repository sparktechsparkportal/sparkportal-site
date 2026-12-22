// A device preference only. Never serialize the student or the school board.
const petOptions = {
  style:['plain','scarf','bow','crown','charm','glasses','cape'],
  color:['#bc4260','#eb983e','#25866d','#2e68ae','#9e63c4','#f17899'],
  personality:['curious','sleepy','playful','calm']
};
const avatarOptions = {
  body:['body-01','body-02','body-03'],
  hair:['hair-01','hair-02','hair-03','hair-04'],
  outfit:['outfit-01','outfit-02','outfit-03']
};
function clean(pet, input) {
  const value=pet?{}:{v:1};
  for(const [key, values] of Object.entries(pet?petOptions:avatarOptions)) {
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
    return {...s,...(avatarV2?{avatarV2,previewLook:null}:{}),...(petGear?{petGear}:{})};
  }
  return {apply,withLook,remembered:pet=>saved.has(pet)};
}
