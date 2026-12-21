// A private view. Never infer the signed-in child from the class roster.
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = 'pw-' + cls;
  if (text != null) n.textContent = text;
  return n;
};
const btn = (label, click, cls = 'button') => {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
};
const glyphs = {
  home: 'M3 21V5h4v4h2V4l3-2 3 2v5h2V5h4v16h-7v-5a2 2 0 0 0-4 0v5H3ZM3 12h5m8 0h5',
  pet: 'M12 11C9 11 4 16 4 19s5 1 8 1 8 2 8-1-5-8-8-8ZM5 10a1.8 2.4 0 1 0-3.6 0A1.8 2.4 0 1 0 5 10ZM11 5a2 2.6 0 1 0-4 0 2 2.6 0 1 0 4 0ZM17 5a2 2.6 0 1 0-4 0 2 2.6 0 1 0 4 0ZM22.6 10a1.8 2.4 0 1 0-3.6 0 1.8 2.4 0 1 0 3.6 0Z',
  wear: 'M9 6a3 3 0 1 1 4 2.8q-1 .4-1 2L2 18q-1 2 1 2h18q2 0 1-2L12 10.8',
  shop: 'M4 8h16l2 13H2L4 8ZM8 11V7a4 4 0 0 1 8 0v4',
  refresh: 'M20 11a8 8 0 1 0-2 7M20 5v6h-6',
  swap: 'M4 7h16l-4-4M20 17H4l4 4'
};
function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',glyphs[key]);
  svg.append(path);
  return svg;
}

export function mountPupil(root,{run,logout,board,refresh,studentId,stage,petStudio,wardrobe,market,decorateCastle}) {
  const rules = PointsCore.SPARKADE, kinds = rules.COMPANIONS;
  const world = el('section','world'), head = el('div','head'), identity = el('div','id');
  const label = el('small','class'), name = el('h1','name');
  const wallet = btn('',()=>go(page==='book'?'home':'book'),'wallet');
  const star = el('img'); star.src = 'star.svg'; star.alt = '';
  const amount = el('b'), amountHint = el('small',null,'Sparkles');
  wallet.append(star,amount,amountHint);
  const exit = btn('Switch student',leave,'exit'); exit.prepend(icon('swap'));
  const reload = btn('',sync,'reload'); reload.append(icon('refresh'));
  reload.setAttribute('aria-label','Refresh Sparkles and pet');
  reload.title = 'Refresh Sparkles and pet';
  identity.append(label,name);
  head.append(identity,wallet,reload,exit);

  const main = el('div','main'), bg = el('div','backdrop');
  const scene = el('div','scene'), canvas = el('canvas','actor');
  const tag = el('div','caption'), flash = el('div','flash');
  flash.setAttribute('role','status');
  const panel = el('section','panel'), nav = el('div','nav');
  panel.setAttribute('aria-label','My castle details');
  nav.setAttribute('role','navigation');
  nav.setAttribute('aria-label','My castle');
  scene.append(canvas,tag,flash);
  main.append(bg,scene,panel);
  world.append(head,main,nav);

  let page = 'home', species = 0, level = 1, actor, decorations, sceneKey;
  let stopped = false, modal = false, revision = 0, timer, messageTimer;
  const buttons = {};
  for (const [key,text,action] of [
    ['home','My castle',()=>go('home')],
    ['pet','My pet',()=>go('pet')],
    ['wear','Dress up',()=>open('wear')],
    ['shop','Market',()=>open('shop')]
  ]) {
    const b = btn(text,action,'tab');
    b.prepend(icon(key));
    nav.append(b);
    buttons[key] = b;
  }

  function cleanup() {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    clearTimeout(messageTimer);
    actor?.destroy();
    decorations?.();
    world.remove();
  }
  function leave() {
    if (stopped) return;
    cleanup();
    logout();
  }
  function accept(next) {
    if (stopped) return false;
    if (!studentId || !next?.me || next.ok === false ||
        String(next.me.studentId) !== String(studentId)) {
      leave();
      return false;
    }
    board = next;
    return true;
  }
  function say(text) {
    clearTimeout(messageTimer);
    flash.textContent = text;
    messageTimer = setTimeout(()=>{ flash.textContent = ''; },3100);
  }
  async function sync(event) {
    if (stopped || modal || reload.disabled || document.hidden) return;
    reload.disabled = true;
    const request = revision;
    try {
      const next = await refresh();
      if (stopped || request !== revision) return;
      if (!next?.me) throw Error();
      const before = board.me, oldClass = board.className, goal = board.goal, marketOn = board.market?.on;
      if (!accept(next)) return;
      const delta = board.me.balance - before.balance;
      if (JSON.stringify(before) !== JSON.stringify(board.me) || oldClass !== board.className ||
          JSON.stringify(goal) !== JSON.stringify(board.goal) || marketOn !== board.market?.on || event) draw();
      if (delta > 0) {
        actor.react('jump');
        say('+' + delta + ' in your wallet!');
      } else if (event) say('Up to date!');
    } catch {
      if (!stopped && request === revision) say('Couldn’t refresh. Please try again.');
    } finally {
      reload.disabled = false;
    }
  }
  function open(which) {
    if (modal || stopped) return;
    modal = true;
    const current = ++revision;
    const close = next => {
      if (stopped || !modal || current !== revision) return;
      modal = false;
      if (next?.me) {
        if (accept(next)) draw();
      } else sync();
    };
    const fail = () => {
      if (stopped || current !== revision || !modal) return;
      modal = false;
      say('Couldn’t open. Try again.');
    };
    try {
      const result = which === 'shop' ? market(board,run,refresh,close) :
        (which === 'wear' ? wardrobe : petStudio)(board.me,close);
      Promise.resolve(result).catch(fail);
    } catch { fail(); }
  }
  function go(next) {
    if (next === 'preview') {
      const pet = board.me.companion;
      species = Math.max(0,kinds.findIndex(k=>k.id===pet?.species));
      level = Math.min((pet?.stage || 0)+1,5);
    }
    page = next;
    flash.textContent = '';
    panel.scrollTop = 0;
    draw();
    panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function meter(value,max,title) {
    const bar = el('progress','meter');
    bar.max = max;
    bar.value = Math.max(0,Math.min(value,max));
    bar.setAttribute('aria-label',title);
    panel.append(bar);
  }
  function heading(kicker,title) {
    const h = el('h2','title',title);
    h.tabIndex = -1;
    panel.append(el('small','kicker',kicker),h);
  }
  function note(text) { panel.append(el('p','copy',text)); }
  function action(label,fn) { panel.append(btn(label,fn,'action')); }
  function react(action,caption) {
    actor.react(action);
    say(caption);
  }
  function progress(me) {
    const c = me.companion, mark = me.eggMark || rules.EGG_MARK;
    if (!c) {
      const ready = me.balance >= mark;
      heading('Your first pet',ready ? 'Choose your egg!' : (mark - me.balance) + ' more for an egg');
      meter(me.balance,mark,'Wallet toward a free egg');
      note(ready ? 'Pick a free egg with your teacher.' :
        'Save ' + mark + ' Sparkles from class. Then pick a free egg with your teacher.');
      note('Only your teacher can hatch it. Your pet stays with you forever.');
      action('Meet the five pets',()=>go('preview'));
    } else if (c.state === 'egg') {
      heading('Your egg',c.name);
      note('Ask your teacher to hatch your egg in class. This pet is yours forever.');
      action('Peek inside',()=>go('preview'));
      panel.append(btn('Warm my egg',()=>react('pet','Nice and warm!')));
    } else {
      heading('Stage ' + c.stage + ' of 5 · ' + c.stageName,c.name);
      if (c.growsTonight) {
        note('Your pet grows tonight! Come back tomorrow to see it.');
      } else if (c.nextMark > 0) {
        const left = c.nextMark - me.balance;
        note(left > 0 ? left + ' more Sparkles to grow. Fill your wallet to ' + c.nextMark + '.' :
          'Your wallet reached ' + c.nextMark + '! Check back tomorrow.');
        meter(me.balance,c.nextMark,'Wallet toward the next stage');
      } else note('Fully grown! You reached the final stage together.');
      if (page === 'pet') {
        const care = el('div','care');
        for (const [key,text,msg] of [['pet','Pat','Happy hearts!'],['snack','Snack','Yum!'],['drink','Water','All refreshed!']]) {
          care.append(btn(text,()=>react(key,msg)));
        }
        panel.append(care,el('small','help','Care is always free.'));
        action('Style my pet',()=>open('pet'));
      } else action('Care for my pet',()=>go('pet'));
      panel.append(btn('See all five stages',()=>go('preview')));
    }
    if (page === 'home') {
      const island = me.island;
      const earned = el('div','earned');
      const prize = ['Flowers','Lanterns','Flags'][island.stage];
      earned.append(el('b',null,island.earned + ' earned'),btn('My awards',()=>go('book'),'link'));
      panel.append(earned);
      if (island.next) meter(island.earned,island.next,'Earned toward the next castle upgrade');
      panel.append(el('small','help',island.next ?
        (prize || 'Castle upgrade') + ' at ' + island.next + ' earned.' : 'Your castle is fully grown!'));
    }
  }
  function preview(me,kind) {
    heading('Preview only · Stage ' + level,kind.stages[level-1]);
    if (!me.companion) {
      const arrows = el('div','arrows');
      const choose = dir => {
        species = (species + kinds.length + dir) % kinds.length;
        draw();
        panel.querySelector(dir>0?'.pw-next':'.pw-prev').focus({preventScroll:true});
      };
      const prev = btn('‹',()=>choose(-1),'prev'), next = btn('›',()=>choose(1),'next');
      prev.setAttribute('aria-label','Previous pet');
      next.setAttribute('aria-label','Next pet');
      arrows.append(prev,el('b',null,kind.name),next);
      panel.append(arrows);
    }
    const stages = el('div','levels');
    kind.stages.forEach((text,i)=>{
      const b = btn(i+1,()=>{
        level=i+1;
        draw();
        panel.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',String(i+1===level));
      b.setAttribute('aria-label','Stage ' + (i+1) + ' · ' + text);
      stages.append(b);
    });
    panel.append(stages);
    note(level===1 ? 'Your teacher hatches your egg in class. You keep this pet forever.' :
      'Reach ' + rules.MARKS[level-1] + ' Sparkles in your wallet after hatching. Your pet grows at midnight in Korea.');
    if (!me.companion && level>1) note('Choose one pet with your teacher. Your choice is forever.');
    else if (level>1) note('Spending never takes away a stage you reached.');
    action('Back to my pet',()=>go('pet'));
  }
  function book(me) {
    heading('My awards',me.island.earned + ' earned');
    note(me.balance + ' Sparkles in your wallet. Spending never shrinks your castle.');
    panel.append(btn('Back to my castle',()=>go('home')));
    const goal = board.goal;
    if (goal?.target > 0) {
      panel.append(el('div','goal','Class goal · ' + (goal.name || board.className)));
      meter(goal.progress,goal.target,'Class goal progress');
      panel.append(el('small','help',goal.progress >= goal.target ? 'We did it!' :
        goal.progress + ' of ' + goal.target + ' together'));
    }
    const list = el('ul','history');
    const format = new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',month:'short',day:'numeric'});
    for (const row of me.history || []) {
      const li = el('li'), item = el('div'), date = Date.parse(row.at);
      item.append(el('b',null,row.label || 'Sparkles'));
      if (Number.isFinite(date)) item.append(el('small',null,format.format(date)));
      li.append(item,el('strong',row.points < 0?'minus':'plus',(row.points>0?'+':'')+row.points));
      list.append(li);
    }
    if (list.children.length) panel.append(list);
    else note('Your first award will appear here.');
  }
  function draw() {
    const me = board.me, c = me.companion, kind = kinds[species];
    const hour = new Date(Date.now()+9*3600000).getUTCHours();
    const night = hour >= 19 || hour < 6;
    const room = page==='pet', peek = page==='preview';
    name.textContent = me.name;
    label.textContent = board.className;
    amount.textContent = me.balance;
    wallet.setAttribute('aria-label',me.balance+' Sparkles in wallet. View my awards');
    buttons.shop.hidden = !board.market?.on;
    buttons.home.setAttribute('aria-current',String(!room && !peek));
    buttons.pet.setAttribute('aria-current',String(room || peek));
    const owned = Object.values(me.market?.dorm || {});
    const goal = board.goal?.target > 0 && board.goal.progress >= board.goal.target;
    const key = JSON.stringify([room,night,me.island.earned,owned,goal]);
    if (key !== sceneKey) {
      decorations?.();
      bg.dataset.scene = room ? 'room' : night ? 'night' : 'day';
      decorations = decorateCastle?.(bg,{earned:me.island.earned,night,season:'auto',room,owned,goal});
      sceneKey = key;
    }
    const display = peek ? {...me, companion:{...c,species:kind.id,name:kind.name,
      stage:level,stageName:kind.stages[level-1],state:'pet',colour:c?.colour || 0}} : me;
    const options = {night:night && !room,showChild:!peek && (!room || !c),showPet:peek || !!c};
    const caption = peek ? 'Preview · ' + kind.name : room && c ?
      c.name + (c.state==='egg'?' egg':'') : me.name + (c?' & '+c.name+(c.state==='egg'?' egg':''):'');
    tag.textContent = caption;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',caption);
    if (actor) actor.update(display,options);
    else actor = stage(canvas,display,options);
    const scroll = panel.scrollTop;
    panel.replaceChildren();
    if (peek) preview(me,kind);
    else if (page==='book') book(me);
    else progress(me);
    panel.scrollTop = scroll;
  }
  if (accept(board)) {
    root.replaceChildren(world);
    draw();
    timer = setInterval(()=>sync(),60000);
  }
  return cleanup;
}
