import {lessonSession} from './lesson-session.js?v=220'
// Public configuration shared with the production portal. Authentication, ownership,
// class membership, PIN versions and permission checks remain on the school server.
const school = 'https://sparkportal.kr';
const gateway = "https://script.google.com/macros/s/AKfycbz_yisUT04XOY23wQSd2Yzps9EfkE6C_W73QTh2XydzSyRlLQTlm4tEeS9GW5IVWOuK/exec";
const clientId = "313510619105-irt8a6pde830lqes16lb2sdnsm0d1c28.apps.googleusercontent.com";
const messages = {
  busy: 'The school server is busy. Please try again in a moment.',
  paused: 'Too many tries. Please wait and ask your teacher for help.',
  link: 'This class link is no longer active. Ask your teacher for a new one.',
  gone: 'Please ask your teacher to check your place in this class.',
  nopassword: 'Ask your teacher for a class link or a class password.',
  session: 'Your sign-in has ended. Please sign in again.',
  signin: 'Please sign in again.',
  setup: 'School sign-in needs to be set up by the portal administrator.',
  unavailable: 'The school server is unavailable. Please try again later.',
  owner: 'No classroom could be confirmed for this account. Check your school account or contact your portal administrator.',
  eggOwner: 'Only the class owner can give or hatch an egg. Choose the owner’s school account.',
  google: 'Google sign-in could not load. Check your connection and reload this page.',
  empty: 'There are no students here yet. Ask your teacher to add you.',
  unknown: 'Could not confirm the request. Check the latest class information before trying again.'
};
function failure(code) {
  const problem = new Error(Object.hasOwn(messages, code) ? messages[code] : messages.unknown);
  problem.code = code;
  return problem;
}

// Plain text avoids a CORS preflight on the Apps Script redirect. Never retry writes.
async function request(name, payload, session, leaving = false) {
  if (location.origin !== school) throw failure('unavailable');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(gateway, {
      method: 'POST', mode: 'cors', redirect: 'follow', credentials: 'omit',
      cache: 'no-store', referrerPolicy: 'no-referrer', keepalive: leaving,
      headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({v: 1, name, payload, session: session || undefined}),
      signal: controller.signal
    });
    if (!response.ok) throw failure('unknown');
    const reply = await response.json();
    if (reply?.ok !== true) throw failure(reply?.code || 'unknown');
    return reply.result;
  } catch (error) {
    throw failure(error?.code || 'unknown');
  } finally {
    clearTimeout(timer);
  }
}

// Student card requests never borrow the portal identity or a remembered device.
export function pupilCardRequest(payload){
  return request('portalCardVisit',payload,'');
}

const css = '<style>' +
  '.schoolGate{position:fixed;inset:0;z-index:50;display:flex;overflow:auto;pointer-events:auto;color-scheme:light;padding:20px 14px;background:linear-gradient(#0b214545,#03132dbf),url(assets/court-day-v2.webp) center/cover}' +
  '.schoolGate article{margin:auto;width:min(100%,422px);padding:22px clamp(16px,5vw,34px);background:linear-gradient(#fffdf0,#ffedc6);color:#112b52;text-align:center;border:3px solid #f6cc77;border-radius:28px;box-shadow:0 0 0 2px #844819,0 12px 35px #020f2b87,inset 0 0 0 3px #fff8df}' +
  '.schoolGate img{max-width:52%;max-height:68px;object-fit:contain;margin-bottom:10px}' +
  '.schoolGate h1{font-size:clamp(25px,5vw,32px);color:#142f5d;overflow-wrap:anywhere}' +
  '.schoolGate p{font-size:16px;color:#3e516e;margin:9px auto 18px;line-height:1.4}' +
  '.schoolGate form,.schoolGate label{display:grid;text-align:left;gap:12px;min-width:0}' +
  '.schoolGate label{gap:4px;font-size:16px}' +
  '.schoolGate input,.schoolGate select{font:inherit;color:#15345b;background:white;border:1.5px solid #b68e53;border-radius:12px;width:100%;padding:10px 13px;min-height:46px;user-select:text}' +
  '.schoolGate :focus-visible{outline:3px solid #2673b5;outline-offset:2px}' +
  '.schoolGate .enter{display:block;text-align:center;min-height:48px;padding:12px;border-radius:15px;background:linear-gradient(#214f89,#102d58);box-shadow:0 3px #081934;color:#fff4d0;font-size:18px;text-decoration:none;margin:4px 0}' +
  '.schoolGate .other,.schoolGate .back{display:inline-block;color:#344f76;text-decoration:underline;text-underline-offset:3px;margin-top:11px;font-size:15px;padding:6px}' +
  '.schoolGate [role=status]{color:#882c26;margin:12px 0 0}.schoolGate [role=status]:empty{display:none}' +
  '.schoolGate [data-google]{display:grid;justify-items:center;min-height:42px}' +
  '</style>';

const joinPath = '/five-lights/join.html';
// Accept only public class codes. Never read a credential from the address bar.
function publicClass(value){
  const code = String(value||'').trim().replace(/\s+/g,' ').toUpperCase();
  return /^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code) ? code : '';
}
function joinAddress(code) {
  return school + joinPath + (code ? '#' + encodeURIComponent(code) : '');
}
const studentHelp = {
  paused:'Too many tries. Ask your teacher for help.',
  link:'Ask for a new class link.',
  gone:'Ask your teacher to check your name.',
  nopassword:'Ask your teacher for a class password.',
  setup:'Ask your teacher to check sign-in.',
  empty:'Your class list is empty. Ask your teacher to add you.',
  signin:'Check your name and PIN.',
  offline:'Connect to Wi-Fi and try again.',
  busy:'The school is busy. Try again in a moment.',
  code:'Check your class code.',
  pin:'Enter four digits.',
  missing:'Choose your name.',
  pass:'Enter the class password.',
  unknown:'Could not connect. Check Wi-Fi and try again.'
};
function shortOptions(roster){
  const base = roster.map(({name},i)=>{
    const [first,...other]=String(name||'').trim().split(/\s+/);
    return {first:first||'Student '+(i+1),initial:other[0]?Array.from(other[0])[0].toUpperCase()+'.':''};
  });
  const counts = names=>names.reduce((m,n)=>m.set(n.toLowerCase(),(m.get(n.toLowerCase())||0)+1),new Map());
  const firstCounts=counts(base.map(a=>a.first));
  const names=base.map(({first,initial})=>firstCounts.get(first.toLowerCase())>1&&initial ? first+' '+initial : first);
  const totals=counts(names),seen=new Map();
  return names.map(name=>{
    const key=name.toLowerCase();
    if(totals.get(key)<2)return name;
    const n=(seen.get(key)||0)+1;
    seen.set(key,n);
    return name+' · '+n;
  });
}

// The portal owns its tab session. A role is a hint only, never proof of access.
const gatewayKey = 'cp-gateway-v1', roleKey = 'cp-signin-v1';
const classHintKey = 'sparkade-courtyard-v1';
const passKey='sparkade-private-device-v1', roomKey='sparkade-last-room', roomHintKey='sparkade-room-hint-v1';
function personalDoor(){
  if(location.origin!==school||window.self!==window.top)return null;
  try{
    // Never mix a portal visit (including a stale or malformed one) with
    // this browser's separate classroom grant.
    if(sessionStorage.getItem(gatewayKey)!==null||sessionStorage.getItem(roleKey)!==null||
       sessionStorage.getItem('sparkade-reverify')!==null)return null;
    const d=JSON.parse(localStorage.getItem(passKey));
    return d&&/^[a-f0-9-]{72}$/.test(d.device)&&Date.parse(d.expires)>Date.now()?d:null;
  }catch{return null}
}
function forgetDoor(){
  try{
    sessionStorage.removeItem(roomKey);
    sessionStorage.removeItem(roomHintKey);
    const record=localStorage.getItem(passKey);
    localStorage.removeItem(passKey);
    const d=JSON.parse(record);
    if(d?.device)request('portalCourtDoor',{action:'forget',device:d.device},'',true).catch(()=>{});
  }catch{}
}
function readPortalTeacher() {
  if (location.origin !== school || window.self !== window.top) return null;
  try {
    const t = JSON.parse(sessionStorage.getItem(gatewayKey));
    const role = sessionStorage.getItem(roleKey);
    // Staff are routed at the live Google gate, before the owner-only role menu.
    if (!t || (t.owner === true ? role !== 'teacher' : t.owner !== false || role !== null) ||
        typeof t.session !== 'string' ||
        !/^[a-zA-Z0-9-]{32,128}$/.test(t.session) ||
        typeof t.email !== 'string' || !t.email.trim() ||
        typeof t.expires !== 'string' || !(Date.parse(t.expires) > Date.now())) return null;
    return t;
  } catch (_) { return null; }
}
// Carry one selection across the hash change in this tab only. Never store a
// pupil ID in a URL or browser storage. The verified board checks both IDs.
let eggIntent;
// For an unqualified visit only. All explicit pupil, QR and sample routes win.
export function teacherLanding(hash) {
  if(hash!=='eggs')eggIntent=undefined;
  return hash || (readPortalTeacher() || personalDoor() ? 'teacher' : '');
}
function currentTeacher(original) {
  const t = readPortalTeacher();
  return !!t && t.session === original.session && t.email === original.email && t.owner === original.owner;
}
function clearMatchingPortalSession(token) {
  try {
    if (JSON.parse(sessionStorage.getItem(gatewayKey))?.session !== token) return;
    sessionStorage.removeItem(gatewayKey);
    sessionStorage.removeItem(classHintKey);
    lessonSession.clear();
    if (sessionStorage.getItem(roleKey) === 'teacher') {
      sessionStorage.removeItem(roleKey);
      sessionStorage.removeItem('cp-todo-v1');
    }
  } catch (_) { /* Server revocation does not depend on storage. */ }
}
// A short-lived display code selects a class only within the server's roster.
// Never copy the session, a roster, or a class access key into a launch hint.
function consumeClassHint() {
  if (location.hash !== '#courtyard') return '';
  try {
    const raw = sessionStorage.getItem(classHintKey);
    sessionStorage.removeItem(classHintKey);
    const h = JSON.parse(raw);
    const remaining = h?.expires - Date.now();
    return remaining > 0 && remaining <= 60000 && typeof h.code === 'string' &&
      /^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(h.code) ? h.code : '';
  } catch (_) { return ''; }
}

function gate(root, teacher, selected='') {
  root.innerHTML = '<div class="schoolGate">' + css +
    '<article aria-labelledby="gateTitle"><img src="assets/wordmark.webp" alt="SPARKADE">' +
    '<h1 id="gateTitle"></h1><p data-note></p><div data-stage></div>' +
    '<p role="status" aria-live="polite"></p><a href="./" class="back">Back to my classes</a></article></div>';
  const card = root.querySelector('.schoolGate');
  const stage = card.querySelector('[data-stage]');
  const status = card.querySelector('[role=status]');
  const joined = !teacher && /\/join\.html$/.test(location.pathname);
  let scan = selected;
  if (!teacher) {
    card.classList.add('studentGate');
    stage.before(status);
    card.querySelector('.back').remove();
  }
  let active = true, pending = false, ownerSession = '', pupilSession = '', borrowed = null;
  function show(title, note, html) {
    card.querySelector('h1').textContent = title;
    card.querySelector('[data-note]').textContent = note;
    status.textContent = '';
    stage.innerHTML = html;
    if(!teacher){
      card.scrollTop=0;
      const heading=card.querySelector('h1');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
  }
  function revoke(session) {
    if (session) request('portalGatewaySignOut', {}, session, true).catch(() => {});
  }
  function dispose() {
    if (!active) return;
    active = false;
    if (!borrowed) revoke(ownerSession);
    borrowed = null;
    ownerSession = pupilSession = '';
    stage.querySelectorAll('input').forEach(field=>{field.value=''});
    stage.replaceChildren();
    card.remove();
    window.removeEventListener('pagehide', pageHide);
  }
  function pageHide(event) {
    dispose();
    if (event.persisted) {
      // A restored page must check live access again before showing a roster.
      document.documentElement.style.visibility = 'hidden';
      window.addEventListener('pageshow', () => location.reload(), {once: true});
    }
  }
  function logout() {
    if (!active) return;
    if(teacher){lessonSession.clear();forgetDoor()}
    if (borrowed) {
      clearMatchingPortalSession(ownerSession);
      revoke(ownerSession);
    }
    dispose();
    root.replaceChildren();
    if(joined){
      history.replaceState(null,'',location.pathname+(scan?'#'+encodeURIComponent(scan):''));
      location.reload();
    } else location.replace(teacher?'./':joinAddress(scan));
  }
  function check() {
    if (!active) throw failure('session');
  }
  async function call(name, payload) {
    check();
    try {
      if (borrowed && !currentTeacher(borrowed)) throw failure('session');
      const result = await request(name, payload, ownerSession);
      if (!active && name === 'portalGatewaySignIn') revoke(result?.session);
      check();
      if (borrowed && !currentTeacher(borrowed)) throw failure('session');
      if (result?.reason === 'signin' && pupilSession) throw failure('session');
      return result;
    } catch (error) {
      if (error.code === 'session') logout();
      throw error;
    }
  }
  async function attempt(work, mismatch) {
    if (!active || pending) return;
    if(!teacher && navigator.onLine===false){
      status.textContent=studentHelp.offline;
      status.scrollIntoView({block:'nearest'});
      return;
    }
    pending = true;
    const controls = stage.querySelectorAll('button,select,input');
    controls.forEach(control => control.disabled = true);
    stage.setAttribute('aria-busy','true');
    status.textContent = teacher ? 'Checking…' : 'One moment…';
    try {
      await work();
    } catch (error) {
      if (active) status.textContent = error.code === 'mismatch' && mismatch ? mismatch :
        teacher ? failure(error.code).message :
        Object.hasOwn(studentHelp,error.code) ? studentHelp[error.code] : studentHelp.unknown;
      if (!teacher && active)status.scrollIntoView({block:'nearest'});
    } finally {
      controls.forEach(control => control.disabled = false);
      stage.removeAttribute('aria-busy');
      pending = false;
    }
  }
  function submit(work, mismatch) {
    const form = stage.querySelector('form');
    form.onsubmit = event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      form.querySelectorAll('input[type=password]').forEach(field => field.value = '');
      attempt(() => work(values), mismatch);
    };
  }
  window.addEventListener('pagehide', pageHide);
  if (location.origin !== school) {
    if (!teacher) {
      show('Meet my pet', 'Open SPARKADE to visit your pet.', '<a class="enter">Continue</a>');
      stage.querySelector('a').href=joinAddress(scan);
      return {dispose};
    }
    const hash = selected ? '#open/'+encodeURIComponent(selected) : ['#add-class', '#add-students','#eggs'].includes(location.hash) ? location.hash : '#teacher';
    show(teacher ? selected||'My classes' : 'Student sign-in', 'Sign in on sparkportal.kr to open your school account.',
      '<a class="enter" href="' + school + '/five-lights/?v=14' + hash + '">Continue to SPARKADE</a>');
    return {dispose};
  }
  return {show, stage, call, submit, attempt, logout, dispose, check, revoke,
    changeCode: code => {
      scan = publicClass(code);
      if(joined)history.replaceState(null,'',location.pathname+(scan?'#'+encodeURIComponent(scan):''));
    },
    setOwner: (token, portal = null) => { ownerSession = token; borrowed = portal; },
    setPupil: token => { pupilSession = token; },
    pupil: () => pupilSession};
}

let googleLoaded;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!googleLoaded) googleLoaded = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => reject(failure('google')), 15000);
    script.src = 'https://accounts.google.com/gsi/client?hl=en';
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(failure('google'));
    };
    script.onerror = () => { clearTimeout(timer); reject(failure('google')); };
    document.head.append(script);
  });
  return googleLoaded;
}

export function signInTeacher(root, onReady, selected='', showStaff, privateCards=false, privateEggs=false, prepare, privateLesson=false) {
  const eggTarget=privateEggs&&location.hash==='#eggs'&&eggIntent?.until>Date.now()?eggIntent:undefined;
  eggIntent=undefined;
  const ui = gate(root, true, selected);
  if (!ui.show) return ui.dispose;
  const {show, stage, call, attempt, logout} = ui;
  let verified = false, expiryTimer, staffCleanup;
  const hint = window.self === window.top ? consumeClassHint() : '';
  async function remember(){
    const d=await call('portalCourtDoor',{action:'remember'});
    if(!d?.ok||!/^[a-f0-9-]{72}$/.test(d.device)||!(Date.parse(d.expires)>Date.now()))return false;
    try{
      sessionStorage.removeItem('sparkade-reverify');
      localStorage.setItem(passKey,JSON.stringify({device:d.device,expires:d.expires}));
      return JSON.parse(localStorage.getItem(passKey)).device===d.device;
    }catch{request('portalCourtDoor',{action:'forget',device:d.device},'',true).catch(()=>{});return false}
  }
  async function openTeacher(token, portal = null) {
    ui.check();
    verified = true;
    ui.setOwner(token, portal);
    const run = async (name, payload = {}) => {
      if (!/^portalPoints(?!Student|Teacher)[A-Z][A-Za-z0-9]*$/.test(name)) throw failure('unknown');
      return call(name, payload);
    };
    await onReady({run, logout, remember, portalClass: portal ? hint : '', eggTarget});
  }
  // No owner board or general RPC handle is available in the staff view.
  // The server rechecks the class and pupil for every reward.
  async function openStaff(t, portal, device=null) {
    if (!showStaff || (!device&&(!t.session||t.owner!==false)) || !(Date.parse(t.expires) > Date.now())) {
      if (!portal) ui.revoke(t.session);
      return backToPortal();
    }
    if(privateEggs){
      if(!portal){ui.revoke(t.session);throw failure('eggOwner')}
      show('Pets & eggs','Only the class owner can give or hatch an egg.','');
      const back=root.querySelector('.schoolGate').querySelector('.back');
      back.textContent='Back to courtyard';back.href='#teacher';
      return;
    }
    const card = root.querySelector('.schoolGate');
    const exit = card.querySelector('.back');
    card.querySelector('.teacherPath')?.remove();
    const role = portal ? t : null;
    if(!device)ui.setOwner(t.session, role);
    verified = true;
    let serial = 0, leave, visibleClass, rosterStamp, visibilityCheck=0;
    const current = () => {
      ui.check();
      if(device&&personalDoor()?.device!==device)throw failure('session');
      if (Date.parse(t.expires) <= Date.now() || (role && !currentTeacher(t))) throw failure('session');
    };
    async function door(payload){
      current();
      const r=await call('portalCourtDoor',device?{...payload,device}:payload);
      current();
      return r;
    }
    function rewardControls(c,seq,kids){
      const reasons=['Complete Sentence','Working Hard'].map(label=>({key:label,label}));
      let saving=false;
      async function save(payload){
        if(saving||seq!==serial||visibleClass!==c)return {ok:false};
        saving=true;
        try{
          const r=await door({action:'reward',reward:payload});
          if(seq!==serial||r?.ok!==true||r.undone!==payload.undo)
            return {ok:false,retry:['busy','unavailable'].includes(r?.reason),message:'Check this class and reward before trying again.'};
          document.dispatchEvent(new CustomEvent('sparkade:effect',{detail:payload.undo?'undo':'award'}));
          return payload.undo?{ok:true}:{ok:true,label:'1 Sparkle',undo:()=>save({...payload,undo:true})};
        }catch(e){return {ok:false,retry:e.code!=='session'}}
        finally{saving=false}
      }
      function verifyEgg(studentId){
        if(saving||seq!==serial||visibleClass!==c||document.hidden)return;
        try{current()}catch{return}
        if(studentId!==undefined&&(typeof studentId!=='string'||!studentId||
           kids.filter(s=>s.active===true&&s.studentId===studentId).length!==1))return;
        eggIntent={code:c.code,classId:c.classId,studentId,until:Date.now()+60000};
        location.hash='eggs';
      }
      const quickOwner=device&&c.classId!==c.code;
      return {verifyEgg:quickOwner?verifyEgg:null,verifyCards:quickOwner?()=>location.hash='cards':null,remember:device?undefined:remember,reasons,award:(studentId,requestId,choice)=>
        choice.kind==='sparkle'&&reasons.some(r=>r.key===choice.key)?
        save({classId:c.classId,studentId,requestId,reason:choice.key,undo:false}):{ok:false}};
    }
    function clear() {
      leave?.(); leave = null;
      visibleClass = null;
      root.style.visibility='';
      card.style.display = '';
    }
    function stop() {
      ++serial;
      clearTimeout(expiryTimer);
      document.removeEventListener('visibilitychange', visibility);
      clear();
    }
    function signOut() { stop(); logout(); }
    exit.textContent = 'Sign out';
    exit.href = '#';
    exit.onclick = event => { event.preventDefault(); signOut(); };
    function failed(seq, error) {
      if (serial !== seq) return;
      try { ui.check(); } catch (_) { return; }
      if (error?.code === 'session') return signOut();
      clear();
      show('Class access unavailable', 'Check your school account and class assignment, then try again.',
        '<button class="enter" type="button">Check my classes</button>');
      stage.querySelector('button').onclick = () => list(false);
    }
    async function readRoom(c){
      let r;
      try{r=await door({action:'room',classId:c.classId})}
      catch(e){if(device||e.code==='session')throw e}
      if(!device&&r?.ok!==true)return call('portalSparkadeTeacherCourt',{classId:c.classId});
      return r;
    }
    const stamp=r=>JSON.stringify([r?.canAward,r?.cls?.classId,r?.cls?.code,
      r?.cls?.students?.map(s=>[s.studentId,s.name,s.active])]);
    // A room hint only skips the list request. The server still validates the
    // current grant and roster on every visit, including a tab that was restored.
    function roomHint(c){
      const {classId,code}=c||{};
      if(typeof code!=='string'||!code||code!==publicClass(code)||typeof classId!=='string')return;
      if(classId!==code&&!/^c[abcdefghijkmnpqrstuvwxyz0-9]{10}$/.test(classId))return;
      return {classId,code};
    }
    function previousRoom(){
      try{
        const last=sessionStorage.getItem(roomKey);
        const saved=JSON.parse(sessionStorage.getItem(roomHintKey));
        const c=roomHint(saved);
        if(!c||Object.keys(saved).length!==2||c.code!==last)return;
        const wanted=selected||(role&&hint);
        if(wanted&&publicClass(wanted)!==c.code)return;
        return c;
      }catch{}
    }
    async function enter(c,fromHint=false) {
      const seq = ++serial;
      clear();
      show(fromHint?'Opening SPARKADE':c.code, 'Opening your courtyard…', '');
      try {
        current();
        const r=await readRoom(c);
        if (seq !== serial) return;
        current();
        if (r?.ok !== true || r.cls?.classId !== c.classId || r.cls.code !== c.code ||
            !Array.isArray(r.cls.students) || r.cls.students.some(s => s?.active !== true ||
              typeof s.name !== 'string' || !s.name.trim())) {
          if(!fromHint)throw failure('owner');
          try{sessionStorage.removeItem(roomHintKey)}catch{}
          return list(true);
        }
        card.style.display = 'none';
        // Daily Update's order is visible to the teacher. A numbered name assigned
        // by a stable ID alone is not sufficient for teachers to distinguish a pair.
        rosterStamp=stamp(r);
        const kids=r.cls.students;
        const names=kids.map(s=>s.name.replace(/ [0-9]+$/,'').trim().toLowerCase());
        kids.forEach((s,i)=>{
          if(names.indexOf(names[i])!==names.lastIndexOf(names[i])&&s.studentId.startsWith('u')&&c.classId===c.code){
            s.name=s.name.replace(/ [0-9]+$/,'')+' · No. '+(i+1);
            s.dailyIndex=i+1;
          }
        });
        visibleClass = c;
        try{
          sessionStorage.setItem(roomKey,c.code);
          const next=roomHint(c);
          if(next)sessionStorage.setItem(roomHintKey,JSON.stringify(next));
          else sessionStorage.removeItem(roomHintKey);
        }catch{}
        leave = showStaff(r.cls, () => list(false), signOut, r.canAward?rewardControls(c,seq,kids):null);
      } catch (error) { failed(seq, error); }
    }
    async function list(first) {
      const seq = ++serial;
      clear();
      show('Opening SPARKADE', 'Checking your classes…', '');
      try {
        current();
        const r=device?await door({action:'list'}):await call('portalSparkadeTeacherClasses',{});
        if(device&&r?.reason==='access'){signOut();return}
        if (seq !== serial) return;
        current();
        const rows = r?.classes;
        if (r?.ok !== true || !Array.isArray(rows) || !rows.length ||
            rows.some(c => typeof c?.classId !== 'string' || !c.classId ||
              typeof c.code !== 'string' || !publicClass(c.code)) ||
            new Set(rows.map(c => c.classId)).size !== rows.length ||
            new Set(rows.map(c => publicClass(c.code))).size !== rows.length) throw failure('owner');
        if (first) {
          const code = publicClass(selected || (role && hint));
          let last;
          try{last=sessionStorage.getItem(roomKey)}catch{}
          const day=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',weekday:'short'}).format(new Date());
          const days={CM1:['Mon','Fri'],CM2:['Mon','Wed'],CT1:['Tue','Thu'],CT2:['Tue','Thu'],CW1:['Wed','Fri']};
          const match=code?rows.find(c=>publicClass(c.code)===code):
            rows.find(c=>c.code===last)||rows.find(c=>days[c.code.slice(-3)]?.includes(day))||rows[0];
          if (match) return enter(match);
        }
        show('My courtyards', 'Choose your class.', '');
        for (const c of rows) {
          const button = document.createElement('button');
          button.type = 'button'; button.className = 'enter'; button.style.width = '100%';
          button.textContent = c.code; button.onclick = () => enter(c); stage.append(button);
        }
      } catch (error) { failed(seq, error); }
    }
    async function visibility() {
      if (!visibleClass) return;
      const check=++visibilityCheck,seq=serial,c=visibleClass;
      root.style.visibility='hidden';
      if(document.hidden)return;
      try{
        const r=await readRoom(c);
        if(check!==visibilityCheck||seq!==serial||document.hidden)return;
        // Keep pending IDs and the last undo across a tab switch if the
        // authorized roster is unchanged. Never reveal an unverified view.
        if(r?.ok!==true||stamp(r)!==rosterStamp)failed(seq,failure('owner'));
      }catch(e){if(check===visibilityCheck&&seq===serial)failed(seq,e)}
      finally{if(!document.hidden&&check===visibilityCheck)root.style.visibility=''}
    }
    staffCleanup = () => { stop(); root.style.visibility = ''; };
    function expire(){
      const ms=Date.parse(t.expires)-Date.now();
      if(ms<=0){stop();location.reload()}else expiryTimer=setTimeout(expire,Math.min(2147483647,ms));
    }
    expire();
    document.addEventListener('visibilitychange', visibility);
    const room=(device||role)&&previousRoom();
    return room?enter(room,true):list(true);
  }
  function manualSignIn() {
    show(privateLesson?'Word Detective':privateEggs?'Pets & eggs':privateCards?'Student QR cards':selected||'Your courtyard',
      privateLesson?'Verify your school account to open the lesson and its XP record.':
      privateEggs?'Verify your school account to give or hatch an egg. Quick entry will still work for Sparkles.':
      privateCards?'Verify your school account to manage private student cards.':'Sign in once, then choose Menu → Quick entry on your private device.',
      '<div data-google>Loading school sign-in…</div>');
    const gateCard=root.querySelector('.schoolGate')
    gateCard.classList.add('teacherGate')
    const back=gateCard.querySelector('.back');back.textContent=privateEggs?'Back to courtyard':'My classes';back.href=privateEggs?'#teacher':'#classes'
    const routes=document.createElement('div')
    routes.className='teacherPath'
    routes.innerHTML='<a href="#practice">Practice class</a><a href="#student">Student sign-in</a>'
    if(privateLesson){
      back.textContent='Return to practice';back.href=location.pathname+location.hash;
      back.onclick=event=>{event.preventDefault();location.reload()};
    }else back.before(routes)
    function googleResponse(response) {
      if (verified) return;
      attempt(async () => {
        if (!response?.credential) throw failure('signin');
        const result = await call('portalGatewaySignIn', {idToken: response.credential});
        if (result?.ok === true && result.session && result.owner === false && showStaff) {
          return openStaff(result, false);
        }
        if (!result?.ok || !result.session || result.owner !== true) {
          ui.revoke(result?.session);
          throw failure('owner');
        }
        await openTeacher(result.session);
      });
    }
    const holder = stage.querySelector('[data-google]');
    loadGoogle().then(id => {
      ui.check();
      id.initialize({client_id: clientId, ux_mode: 'popup', auto_select: false, callback: googleResponse});
      holder.replaceChildren();
      id.renderButton(holder, {locale: 'en', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 240});
    }).catch(() => {
      googleLoaded=null;holder.textContent=messages.google;
      const again=document.createElement('button');again.className='enter';again.textContent='Retry sign-in';again.onclick=()=>location.reload();holder.append(again)
    });
  }
  function backToPortal() {
    show('Class access unavailable', 'Return to SPARK Portal to check your teacher access.',
      '<a class="enter" href="/?live=1#teacher:cl-today">Back to SPARK Portal</a>');
  }
  async function resume() {
    const t = readPortalTeacher();
    if(!t){
      const grant=privateLesson||privateCards||privateEggs?null:personalDoor();
      if(grant){
        prepare?.(false);
        return openStaff({owner:false,expires:grant.expires},false,grant.device);
      }
      return manualSignIn();
    }
    // Only warm public modules and artwork. No class data is requested here.
    prepare?.(t.owner);
    show('Opening SPARKADE', 'Checking your SPARK Portal session…', '');
    let identity;
    try {
      identity = await request('portalGatewayWhoAmI', {}, t.session);
    } catch (error) {
      try { ui.check(); } catch (_) { return; }
      if (error.code === 'session') {
        if (!currentTeacher(t)) return backToPortal();
        try{sessionStorage.setItem('sparkade-reverify','1')}catch{}
        forgetDoor();
        clearMatchingPortalSession(t.session);
        return manualSignIn();
      }
      // A temporary connection failure should never create a second login.
      show('Could not reach SPARK Portal', 'Check your connection and try again.',
        '<button class="enter" type="button">Try again</button>');
      stage.querySelector('button').onclick = () => { if (currentTeacher(t)) resume(); else backToPortal(); };
      return;
    }
    try { ui.check(); } catch (_) { return; }
    if (!currentTeacher(t) || identity?.ok !== true || identity.owner !== t.owner ||
        identity.email !== t.email) return backToPortal();
    if (!t.owner) return openStaff(t, true);
    return openTeacher(t.session, t);
  }
  resume().catch(() => { if (root.querySelector('.schoolGate')?.isConnected) backToPortal(); });
  return () => { staffCleanup?.(); ui.dispose(); };
}

// This anonymous device identifier is shared with the portal for failed-attempt limits.
// This pupil identifier contains no credentials, class keys, names or PINs.
let device = '';
function deviceId() {
  if (device) return device;
  const key = 'spark-points-client';
  try { device = localStorage.getItem(key) || ''; } catch {}
  if (!/^[A-Za-z0-9-]{8,64}$/.test(device)) {
    device = crypto.randomUUID();
    try { localStorage.setItem(key, device); } catch {}
  }
  return device;
}

export function signInStudent(root, onReady, selectedCode='') {
  let personal=false;
  const scanned=publicClass(selectedCode);
  const ui = gate(root, false, scanned);
  if (!ui.show) return ui.dispose;
  const {show, stage, call, submit, logout, attempt} = ui;
  function steps(index) {
    return '<ol class="joinSteps" aria-label="Sign-in steps">'+['Class','PIN','Pet'].map((label,i)=>
      '<li'+(i===index?' aria-current="step"':'')+'>'+label+'</li>').join('')+'</ol>';
  }
  function changeClass(){
    ui.setPupil('');
    ui.changeCode('');
    classroom();
  }
  function classroom(byLink = false, prefill='') {
    ui.setPupil('');
    const code=publicClass(prefill);
    const intro = byLink ? 'Paste the class link from your teacher.' :
      code ? 'Enter your class password.' : 'Have your own pet card? Scan it with your camera. Or enter your class below.';
    show(code||'Meet my pet',intro,
      steps(0)+'<form autocomplete="off" novalidate>' + (byLink
        ? '<label>Private class link<input name="link" type="password" required autocomplete="off" autocorrect="off" spellcheck="false"></label>'
        : (code?'':'<label>Class code<input name="code" maxlength="16" required autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"></label>') +
          '<label>Class password<input name="password" type="password" maxlength="24" required autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off"></label>') +
      '<button class="enter">Find my class</button></form>' +
      '<button type="button" class="other">' + (code ? 'Change class' : byLink ? 'Use a class code' : 'Use a private link') + '</button>' +
      '<details><summary>Need help?</summary>' +
      '<p>Your own QR card opens your castle. A class QR needs the class password and your PIN. Ask your teacher for help in private.</p></details>');
    stage.querySelector('.other').onclick = code ? changeClass : () => classroom(!byLink);
    submit(async values => {
      let key, result;
      const selected=code||publicClass(values.code);
      if (byLink) {
        let url;
        try { url = new URL(values.link.trim()); } catch { throw failure('link'); }
        key = url.searchParams.get('points');
        if (url.origin !== school || !/^\/sparkade\/?$/.test(url.pathname) || !/^[a-z][a-z0-9]{11,39}$/.test(key || '')) throw failure('link');
        result = await call('portalPointsStudentClass', {key});
      } else {
        if(!selected)throw failure('code');
        if(!values.password)throw failure('pass');
        result = await call('portalPointsStudentOpenClass', {code:selected,password:values.password,client:deviceId()});
        key = result?.key;
      }
      if (!result?.ok || !key) throw failure(result?.reason || 'link');
      if (!Array.isArray(result.students)||!result.students.length) throw failure('empty');
      if(!byLink)ui.changeCode(selected);
      chooseStudent(key, result, selected);
    }, 'Check your class code and password.');
  }
  function chooseStudent(key, roster, selected) {
    show(selected||roster.className||'My class', 'Choose your name.',
      steps(1)+'<form autocomplete="off" novalidate><label>My name<select required name="studentId"><option value="">Choose</option></select></label>' +
      '<label>My 4-digit PIN<input required name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" spellcheck="false"></label>' +
      '<label class="sj-personal"><input type="checkbox" name="personal" autocomplete="off">This is my own device. Remember my style and trick here.</label>' +
      '<button class="enter">See my pet</button></form>' +
      '<button type="button" class="other">Change class</button>' +
      '<details><summary>Forgot your PIN?</summary>' +
      '<p>Ask your teacher privately for a new PIN or help finding your name. Keep your PIN secret.</p></details>');
    const picker = stage.querySelector('select'), field=stage.querySelector('[name=pin]');
    const display=shortOptions(roster.students);
    roster.students.forEach(({studentId},i)=>picker.add(new Option(display[i], studentId)));
    picker.onchange=()=>{field.value=''};
    stage.querySelector('.other').onclick = changeClass;
    submit(async ({studentId, pin, personal:deviceChoice}) => {
      if(!studentId)throw failure('missing');
      if(!/^[0-9]{4}$/.test(pin))throw failure('pin');
      const result = await call('portalPointsStudentSignIn', {key, studentId, pin});
      if (!result?.ok || !result.session || studentId !== result.studentId) throw failure(result?.reason || 'signin');
      personal=deviceChoice==='on';
      ui.setPupil(result.session);
      await loadPet(studentId);
    }, 'Check your name and PIN.');
  }
  async function loadPet(studentId){
    show('My pet','Opening your castle…',steps(2));
    try{
      await openBoard(studentId);
    }catch(err){
      ui.check();
      show('My pet','Could not load your pet.',steps(2)+
        '<button type="button" class="enter">Try again</button>' +
        '<button type="button" class="other">Start over</button>');
      stage.querySelector('.enter').onclick=()=>attempt(()=>loadPet(studentId));
      stage.querySelector('.other').onclick=changeClass;
      throw err;
    }
  }
  async function openBoard(studentId) {
    async function run(name, payload = {}) {
      const session = ui.pupil();
      if (!session) throw failure('session');
      switch (name) {
        case 'portalPointsStudentBoard': {
          const [data,progress]=await Promise.all([
            call(name,{session}),call('portalPointsStudentLights',{session}).catch(()=>null)
          ]);
          if (data?.ok && data.me?.studentId !== studentId) {
            logout();
            throw failure('session');
          }
          if(data?.ok&&data.me&&progress?.ok){
            data.me.lights=progress.lights
            data.me.lightPeaks=progress.lightPeaks
          }else if(data?.ok)data.lightsUnavailable=true
          return data;
        }
        case 'portalPointsStudentCare': return call(name, {session, action: payload.action});
        case 'portalPointsStudentWish': return call(name, {session, itemId: payload.itemId, on: payload.on});
        default: throw failure('unknown');
      }
    }
    const refresh = async () => {
      const board = await run('portalPointsStudentBoard');
      if (!board?.ok) throw failure(board?.reason || 'unavailable');
      return board;
    };
    const board = await refresh();
    await onReady({run, logout, board, refresh, studentId, personal});
  }
  classroom(false,scanned);
  return ui.dispose;
}
