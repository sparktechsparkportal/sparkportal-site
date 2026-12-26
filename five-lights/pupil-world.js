import {progressFor,lightPanel,addCrest,magic} from './crest.js?v=220';
import {drawPetPortrait} from './cast.js?v=18';
import {classJoin} from './class-join.js?v=220';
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
  talk: 'M4 4h16q2 0 2 2v10q0 2-2 2H10l-5 4v-4H4q-2 0-2-2V6q0-2 2-2ZM7 9h10M7 13h6',
  home: 'M3 21V5h4v4h2V4l3-2 3 2v5h2V5h4v16h-7v-5a2 2 0 0 0-4 0v5H3ZM3 12h5m8 0h5',
  pet: 'M12 11C9 11 4 16 4 19s5 1 8 1 8 2 8-1-5-8-8-8ZM5 10a1.8 2.4 0 1 0-3.6 0A1.8 2.4 0 1 0 5 10ZM11 5a2 2.6 0 1 0-4 0 2 2.6 0 1 0 4 0ZM17 5a2 2.6 0 1 0-4 0 2 2.6 0 1 0 4 0ZM22.6 10a1.8 2.4 0 1 0-3.6 0 1.8 2.4 0 1 0 3.6 0Z',
  lights: 'M12 2l3 6.5 7 .8-5.1 5 1.35 7-6.25-3.45-6.25 3.45 1.35-7-5.1-5 7-.8Z',
  class: 'M12 6v15M2 4q6-2 10 2 4-4 10-2v15q-6-2-10 2-4-4-10-2Z',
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

export function mountPupil(root,{run,logout,board,refresh,studentId,stage,petStudio,wardrobe,market,decorateCastle,demo=false,preview=false,withLook=s=>s,signature,shared=true}) {
  // Teacher previews are local rehearsals. Even a partial caller cannot send care.
  if (preview) demo = true;
  const effect = kind => {
    if (!stopped && typeof CustomEvent==='function')
      document.dispatchEvent(new CustomEvent('sparkade:effect',{detail:kind}));
  };
  const rules = PointsCore.SPARKADE, kinds = rules.COMPANIONS;
  const world = el('section','world'), head = el('div','head'), identity = el('div','id');
  const label = el('small','class'), name = el('h1','name');
  const wallet = preview ? el('div','wallet') : btn('',()=>go(page==='book'?'home':'book'),'wallet');
  const star = el('img'); star.src = 'star.svg'; star.alt = '';
  const amount = el('b'), amountHint = el('small',null,'Wallet');
  wallet.append(star,amount,amountHint);
  const exit = btn(preview?'Back to class':demo?'Exit practice':'Log out',leave,'exit');
  const reload = btn('',sync,'reload'), checked = el('small','checked');
  reload.append(icon('refresh'),checked);
  reload.setAttribute('aria-label','Refresh Sparkles and pet');
  reload.title = 'Refresh Sparkles and pet';
  identity.append(label,name);
  head.append(identity,wallet,reload,document.createElement('spark-sound'),exit);

  const main = el('div','main'), bg = el('div','backdrop');
  const scene = el('div','scene'), canvas = el('canvas','actor');
  const tag = el('span','caption'), flash = el('div','flash');
  const visit=btn('',()=>{
    if(page!=='pet')go('pet');
    else if(!board.me.companion)go('preview');
    else if(board.me.companion.state==='egg')react('pet','Nice and warm!');
    else careFor('pet','Happy hearts!');
  },'visit-pet');
  visit.append(tag);
  const connection=el('div','connection');
  connection.setAttribute('role','status');
  flash.setAttribute('role','status');
  const panel = el('section','panel'), nav = el('div','nav');
  panel.setAttribute('aria-label','My castle details');
  nav.setAttribute('role','navigation');
  nav.setAttribute('aria-label','My castle');
  const talk = btn('',()=>go(page==='talk'?'pet':'talk'),'talk');
  const talkLabel=el('span','talk-label');
  talk.append(icon('talk'),talkLabel);
  scene.append(canvas,visit,talk);
  main.append(bg,scene,panel,flash,connection);
  world.append(head,main,nav);

  let page = 'home', species = 0, level = 1, actor, decorations, sceneKey;
  let classTools, receipt='', lightsMissing=false;
  const phone=matchMedia('(max-width:680px) and (orientation:portrait),(max-width:490px)');
  let stopped = false, modal = false, revision = 0, timer, messageTimer;
  let remember=(!demo&&!shared)||!!signature?.remembered(),releaseTrick,closeTrick;
  const cast=btn('',()=>{
    const r=signatureRow()
    if(r)perform(r)
  },'play-trick')
  scene.append(cast)
  function signatureRow(){
    const rows=progressFor(board.me).rows.filter(r=>r.level)
    return rows.find(r=>r.name===signature?.read())||rows[0]
  }
  function perform(row){
    if(stopped||modal||!row.level)return
    if(page==='lights'&&phone.matches)go('home')
    clearTimeout(closeTrick);releaseTrick?.()
    actor.react('cheer')
    effect('care')
    say(row.trick+'!')
    releaseTrick=magic(scene,row,page==='pet')
    closeTrick=setTimeout(releaseTrick,2750)
  }
  function pin(name){
    try{
      signature.choose(name,remember&&!demo&&!shared)
      go('home')
      const row=signatureRow()
      if(row)perform(row)
    }catch{say('Turn off Remember and try again.')}
  }
  const doneCare = new Set();
  let pendingCare = '', questionIndex = 0, answered = false;
  const buttons = {};
  for (const [key,text,action] of [
    ['home','My Castle',()=>go('home')],
    ['pet','My Pet',()=>go('pet')],
    ['lights','Rewards',()=>go('lights')],
    ['class','My Class',()=>go('class')]
  ]) {
    const b = btn('',action,'tab');
    const tabLabel=el('span','nav-label',text);
    b.replaceChildren(icon(key),tabLabel);
    nav.append(b);
    buttons[key] = b;
  }
  const wardrobeButton=btn('My avatar',()=>open('wear'));
  const shop=btn('Market',()=>open('shop'));

  let stale=false;
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'});
  let lastChecked=Date.now(),checkedAt=clock.format(lastChecked);
  const offline=()=>!demo&&navigator.onLine===false;
  function showSync() {
    if(demo||stopped)return;
    checked.textContent=reload.disabled?'…':checkedAt;
    const state=offline()?'Offline':stale?'Check again':lightsMissing?'XP unavailable':'';
    const stamp='Last checked '+checkedAt+' KST';
    connection.textContent=state;
    reload.title='Refresh XP, Sparkles and pet · '+stamp;
    reload.setAttribute('aria-label',reload.title);
    reload.dataset.warning=String(!!state);
    shop.disabled=offline()||stale;
    showCare();
  }
  function connectionChanged() {
    if(stopped||demo)return;
    if(offline()){stale=true;showSync();}
    else if(!document.hidden&&!modal)sync();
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
    classTools=null;
    window.removeEventListener('online',connectionChanged);
    window.removeEventListener('offline',connectionChanged);
    document.removeEventListener('visibilitychange',connectionChanged);
    clearTimeout(messageTimer);
    clearTimeout(closeTrick);releaseTrick?.();
    actor?.destroy();
    decorations?.();
    world.remove();
  }
  function leave() {
    if (stopped) return;
    cleanup();
    logout();
  }
  function accept(next,schoolRead=false) {
    if (stopped) return false;
    if (!studentId || !next?.me || next.ok === false ||
        String(next.me.studentId) !== String(studentId)) {
      leave();
      return false;
    }
    if(demo&&!preview&&!next.me.lights)next={...next,me:{...next.me,lights:{Speak:11,Practice:5,Analyze:2,Read:8,Know:4}}};
    // Missing progress on a school reply means unknown, never an empty crest.
    const missing=!!next.lightsUnavailable||!next.me.lights||typeof next.me.lights!=='object'||Array.isArray(next.me.lights);
    if(schoolRead||!missing||next.lightsUnavailable)lightsMissing=missing;
    // Keep the last confirmed result in memory, including after partial wardrobe replies.
    if(missing&&board?.me?.studentId===studentId&&board.me.lights)
      next={...next,me:{...next.me,lights:board.me.lights,lightPeaks:board.me.lightPeaks}}
    board = next;
    return true;
  }
  function say(text) {
    clearTimeout(messageTimer);
    flash.textContent = text;
    messageTimer = setTimeout(()=>{ flash.textContent = ''; },4200);
  }
  async function sync(event) {
    if (demo || stopped || modal || reload.disabled || document.hidden) return;
    if(offline()){
      stale=true;
      showSync();
      if(event)say('Reconnect to Wi-Fi');
      return;
    }
    reload.disabled = true;
    showSync();
    const request = revision;
    try {
      const next = await refresh();
      if (stopped || request !== revision) return;
      if (!next?.me) throw Error();
      const before = board.me, oldClass = board.className, marketOn = board.market?.on, previousMissing=lightsMissing;
      if (!accept(next,true)) return;
      lastChecked=Date.now();
      checkedAt=clock.format(lastChecked);
      stale=false;
      const delta = board.me.balance - before.balance;
      const gains=[];
      if(!lightsMissing && before.lights){
        const prior=progressFor(before).rows;
        for(const [i,row] of progressFor(board.me).rows.entries()){
          const change=row.xp-prior[i].xp;
          if(change>0)gains.push('+'+change+' '+row.name+' XP');
          if(change<0)receipt='';
        }
      }
      if(gains.length)receipt=gains.join(' · ');
      if (JSON.stringify(before) !== JSON.stringify(board.me) || oldClass !== board.className ||
          marketOn !== board.market?.on || lightsMissing!==previousMissing || event) draw();
      const messages=page==='lights'?[]:gains.slice();
      if (delta > 0 || gains.length) {
        actor.react('jump');
        effect('award');
      }
      if (delta > 0) {
        const award=latestAward(board.me);
        const fresh=award && award.points===delta && award.at>(latestAward(before)?.at||0);
        messages.push('+' + delta + (fresh?' · '+award.label:' in your wallet!'));
      }
      if(event&&lightsMissing)messages.push('Couldn’t check XP. Tap refresh to retry.');
      if(messages.length)say(messages.join(' · '));
      else if(event&&!gains.length)say('Up to date!');
    } catch(error) {
      if (!stopped && request === revision){
        if(['session','signin','gone','link'].includes(error?.code))return leave();
        stale=true;
        say('Couldn’t refresh. Tap ↻ to retry.');
      }
    } finally {
      reload.disabled = false;
      showSync();
    }
  }
  function open(which) {
    if (modal || stopped) return;
    if(which==='shop'&&(stale||offline()))return say('Refresh before visiting the market.');
    modal = true;
    const current = ++revision;
    const close = (next,message) => {
      if (stopped || !modal || current !== revision) return;
      modal = false;
      if (next?.me) {
        if (accept(next)) {
          draw();
          if (message) say(message);
          if (stale||Date.now()-lastChecked>60000)sync();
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
  function go(next,previewSpecies) {
    if(stopped||modal)return;
    if(page==='class'&&next==='class')return;
    if (next === 'preview') {
      const pet = board.me.companion;
      species = previewSpecies ?? Math.max(0,kinds.findIndex(k=>k.id===pet?.species));
      level = nextStage(pet);
    }
    clearTimeout(closeTrick);releaseTrick?.();
    page = next;
    flash.textContent = '';
    panel.scrollTop = 0;
    draw();
    panel.querySelector('h2')?.focus({preventScroll:true});
    // A deliberate visit is a good time to check for newly earned XP.
    if((next==='lights'||next==='class') && Date.now()-lastChecked>8000)sync();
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
      b.disabled=!!pendingCare||(!doneCare.has(key)&&(offline()||stale));
      b.dataset.done=String(doneCare.has(key));
      b.textContent=(doneCare.has(key)?'✓ ':'')+b.dataset.label;
    }
    const left=careItems.find(([key])=>!doneCare.has(key));
    const status=panel.querySelector('.pw-visit');
    status.textContent=pendingCare?'Sending care…':(offline()||stale)?'Check your connection':left?
      doneCare.size+' / 3  ·  Try '+left[1]:'3 / 3  ·  Happy pet!';
  }
  async function careFor(key,msg) {
    if(stopped || modal || pendingCare || doneCare.has(key) || page!=='pet') {
      if(!stopped && !modal && !pendingCare && page==='pet' && doneCare.has(key))
        react(key==='water'?'drink':key,'Play only · '+msg);
      return;
    }
    if(offline()||stale){showSync();return;}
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
      effect('care');
      if(!modal && page==='pet')say(msg+(demo?' Practice only.':''));
    } catch {
      if(!stopped){
        stale=true;
        showSync();
        if(!modal)say('Care unconfirmed. Refresh first.');
      }
    } finally {
      pendingCare='';
      if(!stopped)showCare();
    }
  }
  // Speaking is voluntary, on device and unscored. No microphone or speech storage.
  function conversation(me) {
    const c=me.companion;
    const subjects={
      dragon:['fly','star'],
      wolf:['run','snowflake'],
      sunbird:['fly','feather'],
      otter:['swim','shell'],
      grove:['walk','flower']
    };
    const [verb,treasure]=subjects[c.species]||['go','star'];
    const lines=[
      ['Where can we '+verb+' together?','Let’s go together!'],
      ['What color is my '+treasure+'?','I love that color!'],
      ['What should we eat?','Yum! Let’s share.'],
      ['Can you describe me?','That’s me!'],
      ['What can we do with this '+treasure+'?','Let’s try it!']
    ];
    const [question,reply]=lines[questionIndex];
    heading('Speak aloud',c.name);
    const prompt=el('section','speech');
    prompt.setAttribute('aria-live','polite');
    prompt.append(el('small',null,(questionIndex+1)+' / '+lines.length),el('p',null,question));
    panel.append(prompt);
    const model=el('p','stem','Speak in a full sentence. Practice only.');
    const next=()=>{
      questionIndex=(questionIndex+1)%lines.length;
      answered=false;
      go('talk');
    };
    const answer=btn(answered?'Next question':'I said it!',()=>{
      if(answered)return next();
      answered=true;
      actor.react('cheer');
      effect('care');
      draw();
      panel.scrollTop=0;
      panel.querySelector('.pw-action')?.focus({preventScroll:true});
    },'action');
    panel.append(model);
    if(answered){
      const response=el('p','reply',reply);
      response.setAttribute('role','status');
      panel.append(response);
    }
    panel.append(answer);
    if(!answered)panel.append(btn('Another question',next,'link'));
    panel.append(btn('Back to my pet',()=>go('pet')));
  }
  function petActions() {
    const pair=el('div','pair');
    const care=btn('Pet care',()=>go('pet'),'action');
    pair.append(care,wardrobeButton);
    panel.append(pair);
  }
  function rewards(me,signatureLight,picked){
    if(receipt&&!lightsMissing){
      const latest=el('p','receipt',receipt);
      latest.setAttribute('role','status');
      panel.append(latest);
    }
    if(lightsMissing){
      heading('Five Lights',preview?'Private XP':'Check your XP');
      if(preview)note('Live XP is hidden in this preview.');
      else{
        note('We couldn’t check your Lights yet. Your XP stays with your account.');
        action('Try again',sync);
      }
    }else{
      lightPanel(panel,me,{btn,go,heading,perform,current:picked||signatureLight?.name,pin,
        persist:v=>v===undefined?remember:remember=v,shared:shared||demo});
    }
    if(!preview){
      const items=el('div','quick');
      items.append(btn('My Sparkles',()=>go('book')),shop);
      panel.append(items);
    }
  }
  function classroom(){
    // Keep only this visit's activity and step while switching between tabs.
    heading('My Class',board.className||'Class activity');
    if(!classTools){
      classTools=el('div','class-game');
      classJoin(classTools);
    }
    panel.append(classTools);
    if(!demo)panel.append(el('small','help',shared?
       'Keep this screen open. After a minute away, scan your card or sign in again.':
       'Keep this screen open. After a minute away, sign in again.'));
  }
  function growth(me,c) {
    const next=nextStage(c), form=rules.companion(c.species)?.stages[next-1] || 'Stage '+next;
    const left=c.nextMark-me.balance, tonight=c.growsTonight||left<=0;
    const growing=c.growsTonight||c.nextMark>0;
    const card=btn('',()=>go('preview'),'milestone'), target=el('span','target');
    const title=growing?(tonight?'Tonight · ':'Next · ')+form:'Fully grown!';
    const detail=growing?(tonight?'Midnight KST':left+(left===1?' more Sparkle':' more Sparkles')+' · '+me.balance+' / '+c.nextMark):'All five stages';
    target.append(el('b',null,title),el('small',null,detail));
    if(growing&&!tonight){
      const bar=el('span','meter');
      const fill=el('span','fill');
      fill.style.width=Math.max(0,Math.min(100,me.balance*100/c.nextMark))+'%';
      bar.append(fill);target.append(bar);
    }
    const more=el('span','more','All stages');
    card.append(portrait(me,c.species,growing?next:c.stage),target,more);
    card.setAttribute('aria-label',title+' · '+detail+' · See all five stages');
    panel.append(card);
  }
  function progress(me) {
    const c = me.companion, mark = me.eggMark || rules.EGG_MARK;
    if (!c) {
      const ready = me.balance >= mark;
      heading('Your first pet',ready ? 'Choose your egg!' : (mark - me.balance) + ' more for an egg');
      meter(me.balance,mark,'Wallet toward a free egg');
      const gallery=el('div','levels');
      for(const [i,kind] of kinds.entries()){
        const item=btn('',()=>go('preview',i));
        item.append(portrait(me,kind.id,1));
        item.setAttribute('aria-label','Preview '+kind.name);
        item.title=kind.name;
        gallery.append(item);
      }
      panel.append(gallery);
      action('Meet the five pets',()=>go('preview'));
      note((ready?'Ask your teacher for your free egg.':'Earn '+mark+' Sparkles to get a free egg.')+' Choose carefully. Your pet stays with you forever.');
    } else if (c.state === 'egg') {
      heading('Your egg',c.name);
      note('Ask your teacher to hatch your egg. You can keep it warm until then!');
      action('Peek inside',()=>go('preview'));
      panel.append(btn('Warm my egg',()=>react('pet','Nice and warm!')));
    } else {
      heading('Stage ' + c.stage + ' of 5 · ' + (c.stageName || rules.companion(c.species)?.stages[c.stage-1] || 'My pet'),c.name);
      if (page === 'pet') {
        const care = el('div','care');
        for (const [key,text,msg] of careItems) {
          const b=btn(text,()=>careFor(key,msg));
          b.dataset.action=key;
          b.dataset.label=text;
          b.title={pet:'Pat my pet',snack:'Give my pet a snack',water:'Give my pet water'}[key];
          care.append(b);
        }
        const visit=el('small','visit');
        visit.setAttribute('role','status');
        panel.append(visit,care);
        showCare();
        action('Style my pet',()=>open('pet'));
        panel.append(el('small','help','Free care · This visit only'));
      } else petActions();
      growth(me,c);
    }
    if(page==='home'){
      if(!c || c.state==='egg')panel.append(wardrobeButton);
      if(!lightsMissing)addCrest(panel,me,go,btn);
      else if(!preview)panel.append(btn('Check my XP',()=>go('lights')));
      if(!shop.hidden)panel.append(shop);
    }
  }
  function castleAwards(me){
      const island = me.island;
      const earned = el('div','earned');
      const prize = ['Flowers','Lanterns','Flags'][island.stage];
      earned.append(el('b',null,'Castle · ' + island.earned + ' earned'),btn('My rewards',()=>go('lights'),'link'));
      panel.append(earned);
      if (island.next) meter(island.earned,island.next,'Earned toward the next castle upgrade');
      panel.append(el('small','help',island.next ?
        (prize || 'Castle upgrade') + ' at ' + island.next + ' earned.' : 'Your castle is fully grown!'));

      const recent=latestAward(me);
      if(recent){
        const row=el('div','recent');
        row.append(el('small',null,'Last award · '+dateLabel.format(recent.at)),el('b',null,recent.label),el('strong',null,'+'+recent.points));
        panel.append(row);
      }
  }
  function showStages(me,kind) {
    heading('Preview · Stage ' + level,kind.stages[level-1]);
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
    panel.append(el('small','help','Tap a stage'),stages);
    note(level===1 ? 'Your teacher hatches your egg in class. You keep this pet forever.' :
      'Reach ' + rules.MARKS[level-1] + ' Sparkles in your wallet after hatching. Your pet grows at midnight, Seoul time.');
    if (!me.companion && level>1) note('Choose one pet with your teacher. Your choice is forever.');
    else if (level>1) note('Spending never takes away a stage you reached.');
    action('Back to my pet',()=>go('pet'));
  }
  function book(me) {
    heading('My awards',me.island.earned + ' earned');
    note(me.balance + ' Sparkles in your wallet. Spending never shrinks your castle.');
    castleAwards(me);
    if(!shop.hidden)panel.append(shop);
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
    const stayingInClass=page==='class'&&panel.dataset.page==='class';
    const picked=page==='lights'?panel.querySelector('.pw-trick-select')?.value:null;
    // The golden windows and blue sky are the default in every lesson.
    const night = true;
    const speaking=page==='talk' && c && c.state!=='egg';
    const room = page==='pet'||!!speaking, peek = page==='preview';
    panel.dataset.page=page;
    const {balance}=progressFor(me)
    const signatureLight=signatureRow()
    cast.hidden=!signatureLight||!c||c.state==='egg'||(page!=='home'&&page!=='pet')
    if(!cast.hidden){
      cast.textContent='✦ '+signatureLight.trick
      cast.title='Show my signature trick'
      cast.style.setProperty('--gem',signatureLight.color)
    }
    scene.dataset.crest=String(balance)
    world.dataset.page=page
    talk.hidden=!c||c.state==='egg'||peek||['book','lights','class'].includes(page);
    talkLabel.textContent=speaking?'My pet':'Pet talk';
    name.textContent = me.name;
    label.textContent = (preview?'Preview · ':demo?'Practice · ':'')+board.className;
    amount.textContent = me.balance;
    wallet.setAttribute('aria-label',me.balance+' Sparkles in wallet'+(preview?'':'. View my awards'));
    shop.hidden = !board.market?.on || demo;
    buttons.home.setAttribute('aria-current',String(page==='home'));
    buttons.lights.setAttribute('aria-current',String(page==='lights'||page==='book'));
    buttons.class.setAttribute('aria-current',String(page==='class'));
    buttons.pet.setAttribute('aria-current',String(room || peek));
    const owned = Object.values(me.market?.dorm || {});
    const key = JSON.stringify([room,night,me.island?.earned??0,owned]);
    if (key !== sceneKey) {
      decorations?.();
      bg.dataset.scene = room ? 'room' : night ? 'night' : 'day';
      decorations = decorateCastle?.(bg,{earned:me.island?.earned??0,night,season:'auto',room,owned});
      sceneKey = key;
    }
    const display = peek ? {...me, companion:{...c,species:kind.id,name:kind.name,
      stage:level,stageName:kind.stages[level-1],state:'pet',colour:c?.colour || 0}} : me;
    const options = {closeUp:!peek,scale:peek?.77:room?.72:.825,floor:room?.9:.925,crest:balance,night:night && !room,showChild:!peek && (!room || !c),showPet:peek || !!c};
    const caption = peek ? 'Preview · ' + kind.name : room && c ?
      c.name + (c.state==='egg'?' egg':'') : me.name + (c?' & '+c.name+(c.state==='egg'?' egg':''):'');
    const prompt=peek||speaking?'Back':room&&c?(c.state==='egg'?'Warm':'Pat'):room?'Meet the pets':c?'Visit':'My first pet';
    tag.replaceChildren(el('span','who',caption),el('span','tap',prompt));
    visit.setAttribute('aria-label',caption+' · '+prompt);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',caption);
    if (actor) actor.update(display,options);
    else actor = stage(canvas,display,options);
    // Don't discard a child's answer or a partially typed code on a fresh XP read.
    if(stayingInClass)return;
    const scroll = panel.scrollTop;
    panel.replaceChildren();
    if (peek) showStages(me,kind);
    else if(page==='lights')rewards(me,signatureLight,picked);
    else if(page==='class')classroom();
    else if (speaking) conversation(me);
    else if (page==='book') book(me);
    else progress(me);
    panel.scrollTop = scroll;
  }
  if (accept(board,true)) {
    root.replaceChildren(world);
    draw();
    if(!demo){
      showSync();
      window.addEventListener('online',connectionChanged);
      window.addEventListener('offline',connectionChanged);
      document.addEventListener('visibilitychange',connectionChanged);
      // Poll more often only while the child is following a lesson or reward.
      // Hidden tabs, open dialogs and outstanding requests never start another read.
      timer = setInterval(()=>{
        const fast=page==='class'||page==='lights';
        if(Date.now()-lastChecked>=(fast?14000:29000))sync();
      },15000);
    }
    else reload.hidden=true;
  }
  return cleanup;
}
