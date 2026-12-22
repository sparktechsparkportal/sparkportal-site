import {drawPetPortrait} from './cast.js?v=10';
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

export function mountPupil(root,{run,logout,board,refresh,studentId,stage,petStudio,wardrobe,market,decorateCastle,demo=false,withLook=s=>s}) {
  const rules = PointsCore.SPARKADE, kinds = rules.COMPANIONS;
  const world = el('section','world'), head = el('div','head'), identity = el('div','id');
  const label = el('small','class'), name = el('h1','name');
  const wallet = btn('',()=>go(page==='book'?'home':'book'),'wallet');
  const star = el('img'); star.src = 'star.svg'; star.alt = '';
  const amount = el('b'), amountHint = el('small',null,'Wallet');
  wallet.append(star,amount,amountHint);
  const exit = btn(demo?'Exit practice':'Switch student',leave,'exit'); exit.prepend(icon('swap'));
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
  const doneCare = new Set();
  let pendingCare = '';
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

  function latestAward(me) {
    let recent;
    for (const item of me.history||[]) {
      const at = Date.parse(item.at);
      if (item.points>0 && item.label && Number.isFinite(at) && (!recent || at>recent.at))
        recent = {at,label:item.label,points:item.points};
    }
    return recent;
  }
  const dateLabel = new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',month:'short',day:'numeric'});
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
        const award=latestAward(board.me);
        const fresh=award && award.points===delta && award.at>(latestAward(before)?.at||0);
        say('+' + delta + (fresh?' · '+award.label:' in your wallet!'));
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
    const close = (next,message) => {
      if (stopped || !modal || current !== revision) return;
      modal = false;
      if (next?.me) {
        if (accept(next)) {
          draw();
          if (message) say(message);
        }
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
      level = nextStage(pet);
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
  function nextStage(pet) {
    return Math.min(5,pet?.growsTonight && pet.tonightStage>pet.stage ?
      pet.tonightStage : (Number(pet?.stage)||0)+1);
  }
  function portrait(me,id,stage) {
    const art=el('canvas','portrait');
    art.width=art.height=128;
    art.setAttribute('aria-hidden','true');
    drawPetPortrait(art,id,stage,withLook(me).petGear);
    return art;
  }
  // The checklist counts confirmed taps in this visit alone. A practice
  // session never contacts the school and never presents itself as saved.
  const careItems=[['pet','Pat','Happy hearts!'],['snack','Snack','Yum!'],['water','Water','All refreshed!']];
  function showCare() {
    const group=panel.querySelector('.pw-care');
    if(!group)return;
    for(const b of group.children) {
      const key=b.dataset.action;
      b.disabled=!!pendingCare;
      b.dataset.done=String(doneCare.has(key));
      b.textContent=(doneCare.has(key)?'✓ ':'')+b.dataset.label;
    }
    const left=careItems.find(([key])=>!doneCare.has(key));
    const status=panel.querySelector('.pw-visit');
    status.textContent=pendingCare?'Sending care…':left?
      doneCare.size+' of 3 this visit · Try '+left[1]:'All 3 this visit · Happy pet!';
  }
  async function careFor(key,msg) {
    if(stopped || modal || pendingCare || doneCare.has(key) || page!=='pet') {
      if(!stopped && !modal && !pendingCare && page==='pet' && doneCare.has(key))
        react(key==='water'?'drink':key,msg);
      return;
    }
    pendingCare=key;
    showCare();
    actor.react(key==='water'?'drink':key);
    try {
      if(!demo) {
        const reply=await run('portalPointsStudentCare',{action:key});
        if(stopped)return;
        if(!reply?.ok) {
          if(['session','signin','gone','link'].includes(reply?.reason))return leave();
          throw Error();
        }
      }
      doneCare.add(key);
      if(!modal && page==='pet')say(msg+(demo?' Practice only.':''));
    } catch {
      if(!stopped && !modal)say('Couldn’t confirm care. Try again later.');
    } finally {
      pendingCare='';
      if(!stopped)showCare();
    }
  }
  function classGoal() {
    const goal=board.goal;
    if(!(goal?.target>0))return;
    const remaining=Math.max(0,goal.target-goal.progress);
    panel.append(el('div','goal','Class goal · '+(goal.name||board.className)));
    meter(goal.progress,goal.target,'Class goal progress');
    panel.append(el('small','help',goal.progress+' / '+goal.target+' together · '+
      (remaining?remaining+' to go':'We did it!')));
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
      if (c.growsTonight || c.nextMark > 0) {
        const next = nextStage(c), form = rules.companion(c.species)?.stages[next-1] || 'Stage '+next;
        const card=el('div','milestone'), target=el('div','target');
        const left = c.nextMark-me.balance, tonight=c.growsTonight||left<=0;
        target.append(el('b',null,(tonight?'Tonight · ':'Next · ')+form),
          el('small',null,tonight?'Come back tomorrow!':left+(left===1?' more Sparkle · ':' more Sparkles · ')+me.balance+' / '+c.nextMark));
        card.append(portrait(me,c.species,next),target);
        panel.append(card);
        if(!tonight)meter(me.balance,c.nextMark,'Wallet toward the next stage');
      } else note('Fully grown! You reached the final stage together.');
      if (page === 'pet') {
        const care = el('div','care');
        for (const [key,text,msg] of careItems) {
          const b=btn(text,()=>careFor(key,msg));
          b.dataset.action=key;
          b.dataset.label=text;
          care.append(b);
        }
        const visit=el('small','visit');
        visit.setAttribute('role','status');
        panel.append(visit,care,el('small','help','Care is free. Sparkles help your pet grow.'));
        showCare();
        action('Style my pet',()=>open('pet'));
      } else action('Care for my pet',()=>go('pet'));
      panel.append(btn('See all five stages',()=>go('preview')));
    }
    if (page === 'home') {
      const island = me.island;
      const earned = el('div','earned');
      const prize = ['Flowers','Lanterns','Flags'][island.stage];
      earned.append(el('b',null,'Castle · ' + island.earned + ' earned'),btn('My awards',()=>go('book'),'link'));
      panel.append(earned);
      if (island.next) meter(island.earned,island.next,'Earned toward the next castle upgrade');
      panel.append(el('small','help',island.next ?
        (prize || 'Castle upgrade') + ' at ' + island.next + ' earned.' : 'Your castle is fully grown!'));
      panel.append(el('small','help','Spending lowers your wallet. Your castle keeps every point you earn.'));
      const recent=latestAward(me);
      if(recent){
        const row=el('div','recent');
        row.append(el('small',null,'Last award · '+dateLabel.format(recent.at)),el('b',null,recent.label),el('strong',null,'+'+recent.points));
        panel.append(row);
      }
      classGoal();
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
      const b = btn('',()=>{
        level=i+1;
        draw();
        panel.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',String(i+1===level));
      const current=me.companion?.stage===i+1 && me.companion?.state!=='egg';
      const target=i===0?'Hatch':rules.MARKS[i]+'';
      b.append(portrait(me,kind.id,i+1),el('small',null,current?'Now':target));
      if(current)b.setAttribute('aria-current','step');
      b.setAttribute('aria-label','Stage ' + (i+1) + ' · ' + text+(current?' · Current':'')+
        (i?' · '+target+' Sparkles':' · Hatch'));
      stages.append(b);
    });
    panel.append(el('small','help','Tap a stage · Wallet targets in Sparkles'),stages);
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
    classGoal();
    const list = el('ul','history');
    for (const row of me.history || []) {
      const li = el('li'), item = el('div'), date = Date.parse(row.at);
      item.append(el('b',null,row.label || 'Sparkles'));
      if (Number.isFinite(date)) item.append(el('small',null,dateLabel.format(date)));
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
    label.textContent = (demo?'Practice · ':'')+board.className;
    amount.textContent = me.balance;
    wallet.setAttribute('aria-label',me.balance+' Sparkles in wallet. View my awards');
    buttons.shop.hidden = !board.market?.on || demo;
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
    if(!demo)timer = setInterval(()=>sync(),60000);
    else reload.hidden=true;
  }
  return cleanup;
}
