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
  owner: 'This Google account cannot manage classes. Choose the school owner account.',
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
  paused:'Too many tries. Ask your teacher for help. 잠시 기다린 후 선생님께 말씀드려요.',
  link:'Ask for a new class link. 선생님께 새 링크를 받아요.',
  gone:'Ask your teacher to check your name. 선생님께 이름을 확인해 달라고 해요.',
  nopassword:'Ask your teacher for a class password. 선생님께 반 비밀번호를 받아요.',
  setup:'Ask your teacher to check sign-in. 선생님께 로그인을 확인해 달라고 해요.',
  empty:'Your class list is empty. 선생님께 이름을 등록해 달라고 해요.',
  signin:'Check your name and PIN. 이름과 내 번호를 확인해요.',
  offline:'Connect to Wi-Fi and try again. 인터넷 연결 후 다시 해 봐요.',
  busy:'The school is busy. 잠시 후 다시 해 봐요.',
  code:'Check your class code. 반 코드를 확인해요.',
  pin:'Enter four digits. 숫자 네 자리를 입력해요.',
  missing:'Choose your name. 내 이름을 골라요.',
  pass:'Enter the class password. 반 비밀번호를 입력해요.',
  unknown:'Could not connect. Check Wi-Fi and try again. 인터넷 연결을 확인하고 다시 해 봐요.'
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
    if(joined)card.querySelector('.back').remove();
    else card.querySelector('.back').textContent='My classes · 반 목록';
  }
  let active = true, pending = false, ownerSession = '', pupilSession = '';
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
    revoke(ownerSession);
    ownerSession = pupilSession = '';
    stage.querySelectorAll('input').forEach(field=>{field.value=''});
    stage.replaceChildren();
    card.remove();
    window.removeEventListener('pagehide', pageHide);
  }
  function pageHide(event) {
    dispose();
    if (event.persisted) {
      // A browser restoring a classroom computer's previous page must sign in again.
      document.documentElement.style.visibility = 'hidden';
      window.addEventListener('pageshow', () => location.reload(), {once: true});
    }
  }
  function logout() {
    if (!active) return;
    dispose();
    root.replaceChildren();
    if(joined){
      history.replaceState(null,'',location.pathname+(scan?'#'+encodeURIComponent(scan):''));
      location.reload();
    } else location.replace('./');
  }
  function check() {
    if (!active) throw failure('session');
  }
  async function call(name, payload) {
    check();
    try {
      const result = await request(name, payload, ownerSession);
      if (!active && name === 'portalGatewaySignIn') revoke(result?.session);
      check();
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
    status.textContent = teacher ? 'Checking…' : 'One moment… 확인 중이에요.';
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
      show('Meet my pet', 'Open SPARKADE · 스파케이드에서 만나요.', '<a class="enter">Continue · 계속하기</a>');
      stage.querySelector('a').href=joinAddress(scan);
      return {dispose};
    }
    const hash = selected ? '#open/'+encodeURIComponent(selected) : ['#add-class', '#add-students'].includes(location.hash) ? location.hash : '#teacher';
    show(teacher ? selected||'My classes' : 'Student sign-in', 'Sign in on sparkportal.kr to open your school account.',
      '<a class="enter" href="' + school + '/five-lights/?v=11' + hash + '">Continue to SPARKADE</a>');
    return {dispose};
  }
  return {show, stage, call, submit, attempt, logout, dispose, check, revoke,
    changeCode: code => {
      scan = publicClass(code);
      if(joined)history.replaceState(null,'',location.pathname+(scan?'#'+encodeURIComponent(scan):''));
    },
    setOwner: token => { ownerSession = token; },
    setPupil: token => { pupilSession = token; },
    pupil: () => pupilSession};
}

let googleLoaded;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!googleLoaded) googleLoaded = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => reject(failure('google')), 15000);
    script.src = 'https://accounts.google.com/gsi/client';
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

export function signInTeacher(root, onReady, selected='') {
  const ui = gate(root, true, selected);
  if (!ui.show) return ui.dispose;
  const {show, stage, call, attempt, logout} = ui;
  show(selected||'Teacher sign-in',selected?'Sign in with your school Google account to open this roster.':'Use your school Google account to open your classes, edit pets and give Sparkles.',
    '<div data-google>Loading Google sign-in…</div>');
  const gateCard=root.querySelector('.schoolGate')
  gateCard.classList.add('teacherGate')
  const back=gateCard.querySelector('.back');back.textContent='My classes';back.href='#classes'
  const routes=document.createElement('div')
  routes.className='teacherPath'
  routes.innerHTML='<a href="#pets">Explore pets &amp; eggs</a><a href="#practice">Practice class</a><a href="#preview">Student preview</a><a href="#student">Student sign-in</a>'
  back.before(routes)
  let verified = false;
  function googleResponse(response) {
    if (verified) return;
    attempt(async () => {
      if (!response?.credential) throw failure('signin');
      const result = await call('portalGatewaySignIn', {idToken: response.credential});
      if (!result?.ok || !result.session || result.owner !== true) {
        ui.revoke(result?.session);
        throw failure('owner');
      }
      verified = true;
      ui.setOwner(result.session);
      // The gateway verified the owner. Keep class access limited to the Points service.
      const run = async (name, payload = {}) => {
        if (!/^portalPoints(?!Student|Teacher)[A-Z][A-Za-z0-9]*$/.test(name)) throw failure('unknown');
        return call(name, payload);
      };
      await onReady({run, logout});
    });
  }
  const holder = stage.querySelector('[data-google]');
  loadGoogle().then(id => {
    ui.check();
    id.initialize({client_id: clientId, ux_mode: 'popup', auto_select: false, callback: googleResponse});
    holder.replaceChildren();
    id.renderButton(holder, {theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 240});
  }).catch(() => {
    googleLoaded=null;holder.textContent=messages.google;
    const again=document.createElement('button');again.className='enter';again.textContent='Retry sign-in';again.onclick=()=>location.reload();holder.append(again)
  });
  return ui.dispose;
}

// This anonymous device identifier is shared with the portal for failed-attempt limits.
// Credentials, class keys, names, PINs and sessions never go into web storage.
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
    return '<ol class="joinSteps" aria-label="Sign-in steps">'+['Class · 반','PIN · 내 번호','Pet · 펫'].map((label,i)=>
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
    const intro = byLink ? 'Paste the link from your teacher. 선생님이 주신 링크를 붙여 넣어요.' :
      code ? 'Meet my pet · 내 펫 만나기' : 'Use your class code. 반 코드를 입력해요.';
    show(code||'Meet my pet · 내 펫 만나기',intro,
      steps(0)+'<form autocomplete="off" novalidate>' + (byLink
        ? '<label>Private class link · 반 링크<input name="link" type="password" required autocomplete="off" autocorrect="off" spellcheck="false"></label>'
        : (code?'':'<label>Class code · 반 코드<input name="code" maxlength="16" required autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"></label>') +
          '<label>Class password · 반 비밀번호<input name="password" type="password" maxlength="24" required autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off"></label>') +
      '<button class="enter">Find my class · 우리 반 찾기</button></form>' +
      '<button type="button" class="other">' + (code ? 'Change class · 다른 반' : byLink ? 'Use a class code · 반 코드로 입장' : 'Use a private link · 반 링크로 입장') + '</button>' +
      '<details><summary>Need help? · 도움이 필요해요</summary>' +
      '<p>Ask your teacher for the class password. 선생님께 반 비밀번호를 물어봐요. Keep your own PIN secret. 내 번호는 비밀이에요.</p></details>');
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
    }, 'Check your class and password. 반과 비밀번호를 확인해요.');
  }
  function chooseStudent(key, roster, selected) {
    show(selected||roster.className||'My class', 'Choose your name. 내 이름을 골라요.',
      steps(1)+'<form autocomplete="off" novalidate><label>My name · 내 이름<select required name="studentId"><option value="">Choose · 선택하기</option></select></label>' +
      '<label>My 4-digit PIN · 내 번호 4자리<input required name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" spellcheck="false"></label>' +
      '<label class="sj-personal"><input type="checkbox" name="personal" autocomplete="off">My own device · 내 기기에서만 스타일 기억하기</label>' +
      '<button class="enter">See my pet · 내 펫 보기</button></form>' +
      '<button type="button" class="other">Change class · 다른 반</button>' +
      '<details><summary>Forgot your PIN? · 번호를 잊었어요</summary>' +
      '<p>Missing name or same name? Ask your teacher privately. 이름이나 번호가 헷갈리면 선생님께 따로 물어봐요. Keep your PIN secret. 내 번호는 비밀이에요.</p></details>');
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
    }, 'Check your name and PIN. 이름과 내 번호를 확인해요.');
  }
  async function loadPet(studentId){
    show('My pet · 내 펫','Opening your castle… 성으로 들어가요.',steps(2));
    try{
      await openBoard(studentId);
    }catch(err){
      ui.check();
      show('My pet · 내 펫','Could not load your pet. 다시 해 볼까요?',steps(2)+
        '<button type="button" class="enter">Try again · 다시 시도</button>' +
        '<button type="button" class="other">Start over · 처음부터</button>');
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
          const data = await call(name, {session});
          if (data?.ok && data.me?.studentId !== studentId) {
            logout();
            throw failure('session');
          }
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
