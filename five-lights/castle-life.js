// Coordinates are tied to the two painted 1672 × 941 courtyards.
let sequence = 0;
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
const seasons = {
  spring: ['#ff91b3','#ffeced','#ff7d98'],
  summer: ['#ffd351','#fff1ae','#ff823e'],
  autumn: ['#f37b30','#ffe36d','#c53924'],
  winter: ['#f9fcff','#95d8ff','#b6afff']
};
const currentSeason = () => ['winter','spring','summer','autumn'][Math.floor(((new Date(Date.now()+9*3600000).getUTCMonth()+1)%12)/3)];
const star = 'M0 -18 3 -4 13 -10 5 0 16 2 4 4 0 18 -3 5 -12 11 -5 1 -16 -1 -4 -4Z';

// A quadratic cord connecting two finials. Align the flags to its tangent.
function garland(x,y,X,Y,dip,count,flags) {
  const width = X-x;
  return `<path d="M${x} ${y}q${width/2} ${(Y-y)/2+2*dip} ${width} ${Y-y}" fill="none" stroke="#734027" stroke-width="3"/>
    ${repeat(count,i=>{
      const t=(i+1)/(count+1), dx=x+width*t, dy=y+(Y-y)*t+4*dip*t*(1-t);
      const angle=Math.atan((Y-y+4*dip*(1-2*t))/width)*180/Math.PI;
      if(!flags) return `<circle cx="${dx}" cy="${dy}" r="4" fill="#fffbc2" stroke="#ffd779"/>`;
      return `<g transform="translate(${dx} ${dy}) rotate(${angle})">
        <path d="M-13 0H13L10 39 0 30 -10 39Z" fill="${['#ad3350','#24518a','#157574'][i%3]}" stroke="#eeb851" stroke-width="2"/>
        <path d="M-12 4H12M0 9L4 17 0 25 -4 17Z" fill="#ffda64" stroke="#ffe7a5"/></g>`;
    })}`;
}

function court(stage,season,night,festival) {
  if (!stage && !festival) return '';
  const key='castle'+(++sequence);
  const use=(id,x,y,size=1)=>`<use href="#${key}${id}" transform="translate(${x} ${y}) scale(${size})"/>`;
  const blossoms = repeat(43,i=>{
    const x=Math.cos(2.4*i)*Math.sqrt(i)*5.4, y=Math.sin(2.4*i)*Math.sqrt(i)*3;
    return `<g transform="translate(${x} ${y}) rotate(${i*47}) scale(${.48+i%4*.08})">
      <path d="M-2 0Q-18 -16 -18 2Q-11 6 0 2Q14 10 17 -4Q5 -7 -2 0" fill="${i%2?'#4d782d':'#234637'}"/>
      <path d="M0 -4C-6 -12 -11 -2 -5 1C-12 8 -1 10 1 5C7 10 12 3 6 0C12 -8 3 -10 0 -4" fill="url(#${key}petal${i%3})" stroke="#fff9" stroke-width=".8"/>
      <circle r="2.2" fill="#ffdc50"/></g>`;
  });
  let art=`<defs>
    ${seasons[season].map((colour,i)=>`<radialGradient id="${key}petal${i}"><stop stop-color="#9a4427"/><stop offset=".53" stop-color="${colour}"/><stop offset="1" stop-color="#fff7ce"/></radialGradient>`).join('')}
    <linearGradient id="${key}shade" x2="0" y2="1"><stop stop-color="#fff99c" stop-opacity=".08"/><stop offset="1" stop-color="#36062f" stop-opacity="${night ? .64 : .38}"/></linearGradient>
    <radialGradient id="${key}shine"><stop stop-color="#fffde4"/><stop offset=".24" stop-color="#ffdc55" stop-opacity=".81"/><stop offset="1" stop-color="#fc8e22" stop-opacity="0"/></radialGradient>
    <linearGradient id="${key}metal"><stop stop-color="#813d18"/><stop offset=".26" stop-color="#ffc36a"/><stop offset=".41" stop-color="#ffe898"/><stop offset=".77" stop-color="#a55229"/><stop offset="1" stop-color="#602315"/></linearGradient>
    <g id="${key}flowers">
      <ellipse cy="-2" rx="43" ry="6" fill="#35173166"/>
      <path d="M-22 0H22L19 -6H9V-13Q28 -21 30 -40H-30Q-27 -21 -9 -13V-6H-19Z" fill="url(#${key}metal)" stroke="#6b3626" stroke-width="2"/>
      <path d="M-28 -32Q0 -29 28 -32M-18 -6H18" stroke="#fff1b3" stroke-width="2"/>
      <g transform="translate(0 -51)"><ellipse rx="37" ry="19" fill="#2a4222"/>${blossoms}<ellipse rx="40" ry="21" fill="url(#${key}shade)"/></g>
    </g>
    <g id="${key}light">
      <path d="M0 -28V-5M0 42V57" stroke="#804018" stroke-width="2"/>
      <path d="M0 -12L20 1 15 36 0 47 -15 36 -20 1Z" fill="url(#${key}metal)" stroke="#623624" stroke-width="2"/>
      <path d="M-16 4H16L13 32H-13Z" fill="#ffba27"/>
      <circle class="cl-flame" cy="18" r="54" fill="url(#${key}shine)"/>
      <path transform="translate(0 18) scale(.78)" d="${star}" fill="#fffde0"/>
      <path d="M-6 66L0 49 6 66Z" fill="#c23948"/>
    </g></defs>`;
  // Short and tall planters sit in the perspective of the rear wall.
  if(stage>=1) for(const [x,y,size] of [[97,583,1.45],[545,552,1.06],[690,551,.86],[994,551,.86],[1134,552,1.06],[1573,583,1.45]]) art+=use('flowers',x,y,size);
  if(stage>=2) {
    art+=garland(122,305,441,347,47,14,false)+garland(1240,345,1556,305,47,14,false);
    art+=garland(691,348,842,316,36,8,false)+garland(842,316,994,348,36,8,false);
    for(const [x,y,size] of [[168,366,1.15],[286,401,.98],[391,390,.87],[721,385,.76],[963,385,.76],[1290,390,.87],[1395,401,.98],[1512,366,1.15]]) art+=use('light',x,y,size);
  }
  if(stage>=3||festival) {
    art+=garland(64,97,433,236,86,9,true)+garland(433,236,655,179,62,6,true)
      +garland(1048,179,1242,236,62,5,true)+garland(1242,236,1607,97,86,9,true);
    art+=garland(655,179,746,104,38,3,true)+garland(950,115,1048,179,38,3,true);
  }
  if(festival) for(const [x,y] of [[552,152],[1109,119]]) art+=`<g transform="translate(${x} ${y})" opacity="${night?1:.85}">
    <g class="cl-firework">${repeat(18,i=>`<g transform="rotate(${i*20})"><path d="M0 20Q-5 38 0 ${i%2?53:74}" stroke="${i%2?'#ffbb38':'#fffce8'}" stroke-width="3" stroke-linecap="round" fill="none"/><circle cy="${i%2?61:84}" r="3" fill="#fff5c2"/></g>`)}</g></g>`;
  return `<svg viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
}

// Sparkade's existing shop art. Portrait and landscape coordinates from the kit.
// Every array holds x, y, width, height, brightness. Last flag selects alternate art.
const furniture = {
  'mk-round-rug':[[40,862,1010,790,.84],[8,506,1090,498,.9],true],
  'mk-striped-rug':[[150,930,800,620,.89],[150,560,800,400,.96],true],
  'mk-curtains':[[0,96,330,540,.86],[0,10,404,480,1],true],
  'mk-plant':[[0,640,200,286,.65],[206,330,108,150,1],true],
  'mk-trophy-shelf':[[566,150,480,356,.68],[520,96,360,266,.79],true],
  'mk-pet-bed':[[496,586,410,270,.74],[760,370,228,150,.73],true],
  'mk-star-quilt':[[40,1662,270,196,.68],[560,394,151,110,.82]],
  'mk-framed-drawing':[[360,196,170,198,.78],[1110,200,150,174,.67]],
  'mk-navy-banner':[[920,508,140,214,.82],[1300,96,150,230,.68]],
  'mk-lantern':[[346,418,66,124,1],[1010,430,56,104,1]],
  'mk-toy-chest':[[780,1660,270,206,.75],[1092,540,190,145,.7]],
  'mk-fairy-lights':[[420,0,640,146,1],[980,0,300,145,1]]
};
function dorm(owned) {
  const base='https://sparkportal.kr/sparkade/';
  // The last rug in purchase order takes the floor slot, as in the school market.
  const active = new Set(owned);
  if (active.has('mk-round-rug') && active.has('mk-striped-rug')) {
    active.delete(owned.lastIndexOf('mk-round-rug') < owned.lastIndexOf('mk-striped-rug') ? 'mk-round-rug' : 'mk-striped-rug');
  }
  return ['room','room-wide'].map((plate,i)=>{
    const W=i?1920:1080,H=i?1080:1920;
    const pieces=Object.entries(furniture).filter(([id])=>active.has(id)).map(([id,variants])=>{
      const [x,y,w,h,b]=variants[i], file=id+(variants[2]?'-'+plate:'');
      return `<i data-dorm="${id}" style="left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%;filter:brightness(${b});background-image:url(${base}dorm/${file}.webp)"></i>`;
    });
    return `<div class="cl-${plate}" style="background-image:url(${base}art/${plate}.webp)">${pieces.join('')}</div>`;
  }).join('');
}

export function decorateCastle(container,{earned=0,night=false,season='auto',room=false,owned=[],goal=0}={}) {
  const stage=globalThis.PointsCore?.islandFor(earned).stage ?? [50,150,300].filter(n=>earned>=n).length;
  const festival=typeof goal==='boolean'?goal:goal>0 && earned>=goal;
  if(!Object.hasOwn(seasons,season)) season=currentSeason();
  const layer=document.createElement('div');
  layer.className='castle-life cl-'+(room?'indoor':season)+(night?' cl-night':'');
  layer.dataset.stage=stage;
  layer.setAttribute('aria-hidden','true');
  layer.innerHTML=(room?dorm(owned):court(stage,season,night,festival))+repeat(room?10:24,i=>
    `<i class="cl-mote" style="left:${(i*37+2)%100}%;top:${(i*53+5)%93}%;--size:${3+i%6}px;animation-duration:${8+i%7}s;animation-delay:-${(i*1.79)%14}s"></i>`);
  container.querySelector(':scope > .castle-life')?.remove();
  container.prepend(layer);
  return ()=>layer.remove();
}
