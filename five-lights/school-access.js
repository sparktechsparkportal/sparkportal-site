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

function gate(root, teacher, selected='') {
  root.innerHTML = '<div class="schoolGate">' + css +
    '<article aria-labelledby="gateTitle"><img src="assets/wordmark.webp" alt="SPARKADE">' +
    '<h1 id="gateTitle"></h1><p data-note></p><div data-stage></div>' +
    '<p role="status" aria-live="polite"></p><a href="./" class="back">Back to my classes</a></article></div>';
  const card = root.querySelector('.schoolGate');
  const stage = card.querySelector('[data-stage]');
  const status = card.querySelector('[role=status]');
  let active = true, pending = false, ownerSession = '', pupilSession = '';
  function show(title, note, html) {
    card.querySelector('h1').textContent = title;
    card.querySelector('[data-note]').textContent = note;
    status.textContent = '';
    stage.innerHTML = html;
  }
  function revoke(session) {
    if (session) request('portalGatewaySignOut', {}, session, true).catch(() => {});
  }
  function dispose() {
    if (!active) return;
    active = false;
    revoke(ownerSession);
    ownerSession = pupilSession = '';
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
    location.replace('./');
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
    pending = true;
    const controls = stage.querySelectorAll('button,select,input');
    controls.forEach(control => control.disabled = true);
    status.textContent = 'Checking…';
    try {
      await work();
    } catch (error) {
      if (active) status.textContent = error.code === 'mismatch' ? mismatch : failure(error.code).message;
    } finally {
      controls.forEach(control => control.disabled = false);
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
    const hash = !teacher ? '#student' : selected ? '#open/'+encodeURIComponent(selected) : ['#add-class', '#add-students'].includes(location.hash) ? location.hash : '#teacher';
    show(teacher ? selected||'My classes' : 'Student sign-in', 'Sign in on sparkportal.kr to open your school account.',
      '<a class="enter" href="' + school + '/five-lights/' + hash + '">Continue to SPARKADE</a>');
    return {dispose};
  }
  return {show, stage, call, submit, attempt, logout, dispose, check, revoke,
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
  const {show, stage, call, submit, attempt, logout} = ui;
  show(selected||'My classes', 'Use the school owner’s Google account, then sign in with your Teacher ID.',
    '<div data-google>Loading Google sign-in…</div>');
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
      show(selected||'Teacher sign-in', 'Enter the Teacher ID and password you use for SPARK Portal.',
        '<form><label>Teacher ID<input required name="id" maxlength="60" autocapitalize="none" autocomplete="username"></label>' +
        '<label>Password<input required name="password" type="password" maxlength="60" autocomplete="current-password"></label>' +
        '<button class="enter">Open my classes</button></form>');
      if(selected)stage.querySelector('.enter').textContent='Open '+selected;
      submit(async ({id, password}) => {
        const teacher = await call('portalSignIn', {role: 'teacher', id, password});
        if (!teacher?.ok || teacher.role !== 'teacher') throw failure(teacher?.reason || 'signin');
        const run = async (name, payload = {}) => {
          if (!/^portalPoints(?!Student|Teacher)[A-Z][A-Za-z0-9]*$/.test(name)) throw failure('unknown');
          return call(name, payload);
        };
        await onReady({run, logout});
      }, 'Check your Teacher ID and password.');
    });
  }
  const holder = stage.querySelector('[data-google]');
  loadGoogle().then(id => {
    ui.check();
    id.initialize({client_id: clientId, ux_mode: 'popup', auto_select: false, callback: googleResponse});
    holder.replaceChildren();
    id.renderButton(holder, {theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 240});
  }).catch(() => { holder.textContent = messages.google; });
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

export function signInStudent(root, onReady) {
  const ui = gate(root, false);
  if (!ui.show) return ui.dispose;
  const {show, stage, call, submit, logout} = ui;
  function classroom(byLink = false) {
    show('Student sign-in', byLink ? 'Paste the private class link from your teacher.' : 'Use the code and password from your teacher.',
      '<form autocomplete="off">' + (byLink
        ? '<label>Private class link<input name="link" type="password" required autocomplete="off"></label>'
        : '<label>Class code<input name="code" required autocapitalize="characters" spellcheck="false"></label>' +
          '<label>Class password<input name="password" type="password" maxlength="24" required autocomplete="off"></label>') +
      '<button class="enter">Find my class</button></form>' +
      '<button class="other">' + (byLink ? 'Use a class code' : 'Use a private class link') + '</button><br>');
    stage.querySelector('.other').onclick = () => classroom(!byLink);
    submit(async ({code, password, link}) => {
      let key, result;
      if (byLink) {
        let url;
        try { url = new URL(link.trim()); } catch { throw failure('link'); }
        key = url.searchParams.get('points');
        if (url.origin !== school || !/^\/sparkade\/?$/.test(url.pathname) || !/^[a-z][a-z0-9]{11,39}$/.test(key || '')) throw failure('link');
        result = await call('portalPointsStudentClass', {key});
      } else {
        result = await call('portalPointsStudentOpenClass', {code: code.trim(), password, client: deviceId()});
        key = result?.key;
      }
      if (!result?.ok || !key) throw failure(result?.reason || 'link');
      if (!result.students?.length) throw failure('empty');
      chooseStudent(key, result);
    }, 'Check your class code and password.');
  }
  function chooseStudent(key, roster) {
    show(roster.className, 'Choose your name and enter your own PIN.',
      '<form autocomplete="off"><label>My name<select required name="studentId"><option value="">Choose my name</option></select></label>' +
      '<label>My 4-digit PIN<input required name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off"></label>' +
      '<button class="enter">Enter the castle</button></form><button class="other">Choose a different class</button><br>');
    const picker = stage.querySelector('select');
    for (const {studentId, name} of roster.students) picker.add(new Option(name, studentId));
    stage.querySelector('.other').onclick = () => classroom();
    submit(async ({studentId, pin}) => {
      const result = await call('portalPointsStudentSignIn', {key, studentId, pin});
      if (!result?.ok || !result.session || studentId !== result.studentId) throw failure(result?.reason || 'signin');
      ui.setPupil(result.session);
      await openBoard(studentId);
    }, 'Check your name and PIN. Ask your teacher if you need a new PIN.');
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
    await onReady({run, logout, board, refresh, studentId});
  }
  classroom();
  return ui.dispose;
}
