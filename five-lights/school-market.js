// The student board supplies the current prices and availability. The portal
// kit supplies the item names and thumbnails, never saved prices or balances.
const products = [
  ['cape', 'Navy cape'], ['star-badge', 'Gold star badge'],
  ['round-glasses', 'Round glasses'], ['explorer-jacket', 'Explorer jacket'],
  ['festival-jacket', 'Festival jacket'], ['hanbok-vest', 'Hanbok vest'],
  ['crown-hairpin', 'Crown hairpin'], ['scarf', 'Scarf'],
  ['headphones', 'Headphones'], ['wizard-hat', 'Wizard hat'],
  ['rain-boots', 'Rain boots'], ['backpack', 'Backpack'],
  ['star-quilt', 'Star quilt', 'dorm'], ['round-rug', 'Round rug', 'room'],
  ['striped-rug', 'Striped rug', 'room'], ['fairy-lights', 'Fairy lights', 'dorm'],
  ['framed-drawing', 'Framed drawing', 'dorm'], ['navy-banner', 'Navy banner', 'dorm'],
  ['plant', 'Plant', 'room'], ['lantern', 'Lantern', 'dorm'],
  ['trophy-shelf', 'Trophy shelf', 'room'], ['curtains', 'Curtains', 'room'],
  ['pet-bed', 'Pet bed', 'room'], ['toy-chest', 'Toy chest', 'dorm']
].map(([slug, name, art = 'wear']) => {
  const id = 'mk-' + slug, kind = art === 'wear' ? 'wear' : 'dorm';
  const suffix = art === 'wear' ? '-stand' : art === 'room' ? '-room' : '';
  const src = 'https://sparkportal.kr/sparkade/' + kind + '/' + id + suffix + '.webp';
  return {id, name, kind, src};
});
// Match the school's hidden wear list. Existing wishes can still be removed.
const hidden = new Set(['mk-headphones', 'mk-wizard-hat']);
const limit = 3;
const expiry = new Set(['session', 'signin', 'gone', 'link']);
const notices = {
  closed: 'Your teacher has closed the market.',
  busy: 'The market is busy. Try again in a moment.',
  item: 'This item has left the market.',
  owned: 'You already have this gift!',
  full: 'You have three wishes. Remove one to make a new wish.'
};
function part(tag, style, text) {
  const el = document.createElement(tag);
  el.className = 'sm-' + style;
  if (text != null) el.textContent = text;
  return el;
}
function button(style, text, action) {
  const el = part('button', style, text);
  el.type = 'button';
  el.onclick = action;
  return el;
}
function sparkles(amount) {
  const price = part('span', 'price', String(amount));
  const icon = part('img', 'spark');
  icon.alt = ' Sparkles';
  icon.src = 'star.svg';
  price.append(icon);
  return price;
}

export function openMarket(board, run, refresh, onClose) {
  const student = board?.me?.studentId;
  const offline = () => navigator.onLine===false;
  if (!student || board.ok === false) throw new Error('Sign in to open the market.');
  let tab = 'wear', stopped = false, busy = false, uncertain = false, changed = false;
  const dialog = part('dialog', 'market');
  const top = part('header', 'top'), title = part('h2', 'title', board.me.name+'’s market');
  title.id = 'sm-heading';
  dialog.setAttribute('aria-labelledby', title.id);
  const wallet = part('div', 'wallet');
  const reload = button('refresh', 'Refresh', () => perform(sync, 'Checking your gifts…'));
  const close = button('close', 'Done', () => finish());
  top.append(title, wallet, reload, close);
  const policy = part('p', 'policy', 'Wishes are free. Your teacher spends your Sparkles when they grant a wish.');
  const categories = part('div', 'categories'), tabs = {};
  categories.setAttribute('role', 'group');
  categories.setAttribute('aria-label', 'Market shelves');
  const shelf = part('section', 'shelf'), status = part('div', 'status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  for (const [key, name] of [['wear', 'Wear'], ['dorm', 'My room'], ['wishes', 'My wishes']]) {
    tabs[key] = button('category', name, () => {
      tab = key;
      draw();
      shelf.scrollTop = 0;
    });
    categories.append(tabs[key]);
  }
  dialog.append(top, policy, categories, shelf, status);

  function finish(notify = true) {
    if (stopped) return;
    stopped = true;
    window.removeEventListener('online',connectionChanged);
    window.removeEventListener('offline',connectionChanged);
    window.removeEventListener('pagehide', cleanup);
    window.removeEventListener('hashchange', cleanup);
    if (dialog.open) dialog.close();
    dialog.remove();
    if (notify) onClose(changed && !busy && !uncertain ? board : undefined);
  }
  function cleanup() { finish(false); }
  const wishes = () => board.me.market?.wishes || [];
  const owns = id => board.me.market?.owned?.includes(id);
  const enabled = () => board.market?.on === true;
  function available() {
    const prices = new Map();
    for (const item of board.market?.items || []) {
      if (item.active !== false && Number.isInteger(item.price) && item.price >= 0) {
        prices.set(item.id, item.price);
      }
    }
    return products.filter(({id}) => prices.has(id) &&
      (!hidden.has(id) || wishes().includes(id) || owns(id)))
      .map(item => ({...item, price: prices.get(item.id)}));
  }
  function card(item) {
    const {id, name, price, src} = item;
    const owned = owns(id), wanted = wishes().includes(id);
    const tile = part('article', 'card');
    tile.dataset.state = owned ? 'owned' : wanted ? 'wished' : 'available';
    const art = part('div', 'art'), image = part('img', 'item');
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => { image.onerror = null; image.src = 'star.svg'; };
    image.src = src;
    art.append(image);
    const cost = part('div', 'cost');
    const left = price - board.me.balance;
    cost.append(sparkles(price));
    if (!owned && Number.isFinite(board.me.balance)) {
      cost.append(part('span', left > 0 ? 'saving' : 'ready', left > 0 ? left + ' more' : 'Ready'));
    }
    tile.append(art, part('h3', 'name', name), cost);
    if (!owned && Number.isFinite(board.me.balance) && left<=0) {
      const pet=board.me.companion, after=board.me.balance-price;
      // Already reached marks remain earned even if the wallet drops before Seoul midnight.
      const rules=PointsCore.SPARKADE;
      const reached=pet?.growsTonight ? Math.max(pet.tonightStage||0,(+pet.stage||1)+1) : 0;
      const target=pet ? (pet.state==='egg'?0:reached?rules.MARKS[reached]:pet.nextMark) :
        board.me.eggMark||rules.EGG_MARK;
      const hint=part('div','after','If granted · '+after+' left');
      if(reached)hint.append(part('small','safe','Tonight’s growth is safe.'));
      if(price>0 && target>after)hint.append(part('small','gap',
        (target-after)+' more '+(reached?'for stage '+(reached+1):pet?'to grow':'for an egg')));
      tile.append(hint);
    }
    if (owned) {
      tile.append(part('span', 'owned', '✓ Yours'));
    } else {
      const full = !wanted && wishes().length >= limit;
      const action = button('wish', wanted ? 'Remove wish' : full ? 'List full' : 'Make a wish',
        () => perform(() => change(item, !wanted), 'Saving your wishes…', id));
      action.dataset.item = id;
      action.disabled = busy || uncertain || full || offline();
      action.setAttribute('aria-label', (wanted ? 'Remove wish for ' : 'Wish for ') + name);
      tile.append(action);
    }
    return tile;
  }
  function draw(message = '') {
    if (stopped) return;
    wallet.replaceChildren(sparkles(Number.isFinite(board.me.balance) ? board.me.balance : '—'));
    reload.disabled = busy;
    shelf.setAttribute('aria-busy', String(busy));
    tabs.wishes.textContent = 'My wishes ' + wishes().length + '/' + limit;
    for (const [key, el] of Object.entries(tabs)) el.setAttribute('aria-pressed', String(tab === key));
    categories.hidden = policy.hidden = !enabled();
    const items = enabled() ? available().filter(it =>
      tab === 'wishes' ? wishes().includes(it.id) : it.kind === tab) : [];
    const empty = !enabled() ? notices.closed : tab === 'wishes'
      ? 'Your wish list is empty. Pick something from Wear or My room.'
      : 'This shelf is empty today.';
    const scroll = shelf.scrollTop;
    shelf.replaceChildren(...(items.length ? items.map(card) : [part('p', 'empty', empty)]));
    shelf.scrollTop = scroll;
    status.textContent = offline()?'You’re offline. Reconnect and try again.':message || (uncertain ? 'Tap Refresh to check your wishes.' :
      !enabled() ? '' : wishes().length >= limit ? notices.full : 'You can wish for up to three things.');
  }

  function connectionChanged(){
    if(stopped)return;
    uncertain=true;
    if(!offline()&&!busy)return perform(sync,'Checking your gifts…');
    draw();
  }
  async function sync() {
    const next = await refresh();
    if (stopped) return;
    if (!next?.ok || next.me?.studentId !== student) {
      if (expiry.has(next?.reason) || next?.me?.studentId) return finish();
      throw new Error();
    }
    board = next;
    changed = true;
    uncertain = false;
    return 'Your market is up to date.';
  }
  async function change({id, name}, on) {
    if (!enabled() || uncertain || owns(id) || wishes().includes(id) === on ||
        !available().some(item => item.id === id) || (on && wishes().length >= limit)) return;
    const result = await run('portalPointsStudentWish', {itemId: id, on});
    if (stopped) return;
    if (expiry.has(result?.reason)) return finish();
    // Only a signed server response changes a wish. A grant and the resulting
    // balance always come back through the student's next board read.
    if ((result?.ok || result?.reason === 'full') && Array.isArray(result.wishes)) {
      board = {...board, me: {...board.me, market: {...board.me.market, wishes: result.wishes.slice()}}};
      changed = true;
      if (!result.ok) return notices.full;
      return result.wishes.includes(id) ? name + ' is on your wish list.' : name + ' removed.';
    }
    if (result?.reason === 'busy') return notices.busy;
    if (result?.reason === 'closed') {
      board = {...board, market: {...board.market, on: false}};
      changed = true;
      return '';
    }
    if (['item','owned','full'].includes(result?.reason)) {
      await sync();
      return notices[result.reason];
    }
    throw new Error();
  }
  async function perform(action, label, focusId) {
    if (busy || stopped) return;
    if (offline()) {uncertain=true;draw();return;}
    busy = true;
    reload.disabled = true;
    shelf.setAttribute('aria-busy', 'true');
    shelf.querySelectorAll('button').forEach(b => b.disabled = true);
    status.textContent = label;
    let message;
    try {
      message = await action();
    } catch (error) {
      if (expiry.has(error?.code)) return finish();
      uncertain = true;
      message = 'Couldn’t check your wishes. Tap Refresh to try again.';
    } finally {
      busy = false;
      if (!stopped) {
        draw(message);
        if (dialog === document.activeElement || document.activeElement === document.body) {
          const next = focusId && shelf.querySelector('[data-item="' + focusId + '"]:enabled');
          (next || (focusId ? tabs[tab] : reload)).focus({preventScroll: true});
        }
      }
    }
  }

  if (!available().some(it => it.kind === 'wear')) tab = 'dorm';
  draw();
  dialog.onkeydown = event => event.stopPropagation();
  dialog.oncancel = event => { event.preventDefault(); finish(); };
  dialog.onclose = () => finish();
  document.body.append(dialog);
  dialog.showModal();
  window.addEventListener('online',connectionChanged);
  window.addEventListener('offline',connectionChanged);
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('hashchange', cleanup);
  return cleanup;
}
