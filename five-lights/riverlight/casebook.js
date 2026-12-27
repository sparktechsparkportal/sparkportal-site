import {egg} from './art.js'
import {getCase} from './clues.js'

// Keep the same witness assignments as the classroom. Each page has a stable
// number across the four releases, even when a solo witness gets four clues.
const chapters=[
  ['Who?', 'Moon bell', 'A tiny bell rings under the snow. Which clue would you ask a friend for?'],
  ['Where?', 'Silver key', 'A key turns in the ice. What does your clue rule out?'],
  ['How?', 'Quill', 'A feather writes in frost. Which two clues might fit together?'],
  ['Tell it', 'Winter Star', 'One star is waiting for your voice. What makes you sure of your theory?']
]
const seals=[
  'M7 21Q11 18 11 13C11 5 21 5 21 13Q21 18 25 21ZM14 25Q16 28 18 25M16 7V4',
  'M19 14A6 6 0 1 1 21 16L10 27L5 22L8 19L11 22Z M22 10L23 9',
  'M6 27L21 10M10 22Q7 7 26 4L24 13L19 15L22 16Q19 22 10 22Z',
  'M16 3Q17 14 29 16Q17 18 16 29Q15 18 3 16Q15 14 16 3ZM24 5V9M22 7H26'
]
const dates=['Jan 4','Jan 11','Jan 18','Jan 25']
const tracks=['the carrier','the hiding place','the spell','your theory']
export function casebook(article,{seat,roster},key=''){
  const open=article.querySelector('.clues')
  const letter=document.createElement('dialog')
  letter.id='letter'
  letter.setAttribute('aria-labelledby','case-title')
  letter.innerHTML=`
    <div class="letter-top"><span>January mission</span><button id="close" autofocus>Close</button></div>
    <h2 id="case-title"></h2>
    <div class="constellation" role="group" aria-label="My weekly memories"></div>
    <section id="woven" hidden>
      <div class="night">
        <svg aria-hidden="true" viewBox="0 0 300 102" fill="none">
          <path class="arc" pathLength="1" d="M15 83Q39 70 76 79T150 34Q184 93 217 67T285 83"/>
          <path fill="#fff3aa" d="M150 5Q151 32 175 34Q151 36 150 65Q149 36 125 34Q149 32 150 5"/>
          <g fill="#ffe491"><circle cx="15" cy="83" r="3"/><circle cx="76" cy="79" r="4"/><circle cx="217" cy="67" r="4"/><circle cx="285" cy="83" r="3"/></g>
        </svg>
        <p></p>
      </div>
      <p class="prompt">Tell the whole story from memory</p>
      <p>I think … carried the star to … because …<br>We can wake it by …</p>
      <button id="review">Look back at my clues</button>
    </section>
    <div id="page" aria-live="polite" aria-atomic="true">
      <p id="seat"></p><p id="fact"></p><p class="prompt"></p><p id="starter"></p>
    </div>
    <div class="home-practice">
      <button id="practice"></button><button id="ready" hidden>I remembered it</button>
      <button id="resume" hidden></button>
    </div>
    <p id="response" role="status"></p>
    <nav aria-label="Other clues this week">
      <button id="prev">Previous</button><span id="position"></span><button id="next">Next</button>
    </nav>
    <p id="place"></p>`
  article.append(letter)
  const find=s=>letter.querySelector(s)
  const practice=find('#practice'),ready=find('#ready'),resume=find('#resume')
  const prev=find('#prev'),next=find('#next'),response=find('#response')
  const done=new Set()
  let week=0,pages=[],page,friend,covered=false
  function read(){
    if(!key)return
    try{
      const saved=JSON.parse(localStorage.getItem(key))
      if(Array.isArray(saved))for(const n of saved){
        if(pages.some(p=>p.number===n))done.add(n)
      }
    }catch{key=''}
  }
  const group=w=>pages.filter(p=>p.week===w)
  const missing=p=>!done.has(p.number)
  const pending=()=>pages.find(missing)
  const first=w=>group(w).find(missing)||group(w)[0]
  const buttons=chapters.map(([label,name],i)=>{
    const button=document.createElement('button')
    button.innerHTML=`<svg viewBox="0 0 32 32" width="31" height="31" aria-hidden="true"><path d="${seals[i]}"/></svg><span></span>`
    button.onclick=()=>show(first(i+1))
    find('.constellation').append(button)
    return button
  })
  function badge(){
    const left=pages.filter(missing).length
    const count=pages.length-left
    open.dataset.ready=String(!left)
    const message=!left&&week===4?'Tell my star story':!left?'Review my memories':count?'Continue my clue egg':'Open my clue egg'
    const hint=!left?(week===4?'Ready to tell the class':'Next egg on '+dates[week]):'Week '+pending().week+' · '+tracks[pending().week-1]
    open.innerHTML=egg(left?'A':'R',49)+`<b>${message}<small>${count}/${pages.length} practiced · ${hint}</small></b>`
    open.hidden=false
    find('#place').textContent=key?'Practice marks stay on this device.':'Practice marks last for this visit only.'
    buttons.forEach((button,i)=>{
      const [label,name]=chapters[i]
      const locked=i>=week,complete=!locked&&!group(i+1).some(missing)
      button.disabled=locked
      button.dataset.lit=String(complete)
      button.lastChild.textContent=locked?dates[i]:complete?name:label
      button.setAttribute('aria-label','Week '+(i+1)+' · '+(locked?'Opens '+dates[i]:complete?name+' · practiced':label))
      button.setAttribute('aria-pressed',String(page?.week===i+1))
    })
  }
  function show(p){
    if(!p)return
    find('#page').hidden=false
    find('#woven').hidden=true
    response.hidden=false
    page=p
    covered=false
    ready.hidden=resume.hidden=true
    practice.hidden=false
    letter.classList.remove('glimmer')
    practice.textContent='Try it from memory'
    find('#page .prompt').textContent='Start a full sentence'
    find('#starter').hidden=false
    find('#starter').textContent=p.starter
    find('#fact').textContent=p.text
    find('#seat').textContent='Seat '+(seat+1)+' · Week '+p.week+(missing(p)?'':' · Practiced')
    response.textContent=missing(p)?'Keep your clue secret until class. Leave your phone at home.':
      friend+' is listening. Can you explain it another way?'
    const set=group(p.week),i=set.indexOf(p)
    find('nav').hidden=set.length<2
    find('#position').textContent=(i+1)+' of '+set.length
    prev.disabled=i===0
    next.disabled=i===set.length-1
    badge()
    letter.scrollTop=0
  }
  prev.onclick=()=>show(pages[pages.indexOf(page)-1])
  next.onclick=()=>show(pages[pages.indexOf(page)+1])
  find('#close').onclick=()=>letter.close()
  function story(){
    find('#page').hidden=practice.hidden=ready.hidden=resume.hidden=response.hidden=find('nav').hidden=true
    find('#woven').hidden=false
    find('.night p').textContent='Four lights shine for you and '+friend+'.'
    buttons.forEach(button=>button.setAttribute('aria-pressed','false'))
    letter.scrollTop=0
    if(letter.open)find('#review').focus({preventScroll:true})
  }
  find('#review').onclick=()=>show(first(1))
  open.onclick=()=>{
    read()
    show(pending()||first(week))
    if(week===4&&!pending())story()
    letter.showModal()
  }
  practice.onclick=()=>{
    if(covered){show(page);ready.hidden=false;practice.textContent='Try again';return}
    covered=true
    ready.hidden=true
    find('#starter').hidden=true
    find('#fact').textContent='Tell '+friend+' about '+tracks[page.week-1]+' in a full sentence.'
    find('#page .prompt').textContent=''
    response.textContent='Say it out loud, then check. No recording.'
    practice.textContent='Check my words'
  }
  ready.onclick=()=>{
    if(ready.hidden)return
    read()
    done.add(page.number)
    if(key)try{localStorage.setItem(key,JSON.stringify([...done]))}catch{key=''}
    show(page)
    ready.hidden=practice.hidden=true
    const more=group(page.week).find(missing)||pending()
    if(!more&&week===4){story();return}
    const [,name,line]=chapters[page.week-1]
    const complete=!group(page.week).some(missing)
    response.textContent=complete?name+' · '+line:friend+' is listening. Can you connect the next clue?'
    if(!pending()&&week<4)response.textContent+=' Next egg on '+dates[week]+'.'
    resume.textContent=more?'Next clue · Week '+more.week:'Back to my portrait'
    resume.onclick=()=>{
      if(!more)return letter.close()
      show(more)
      practice.focus({preventScroll:true})
    }
    resume.hidden=false
    resume.focus({preventScroll:true})
    letter.classList.add('glimmer')
  }
  return {
    close:()=>letter.close(),
    update(w,companion){
      if(week===w&&friend===companion)return
      letter.close()
      friend=companion
      week=w
      const {title,clues}=getCase(roster,seat,w)
      find('#case-title').textContent=title
      pages=clues.map((p,i)=>({...p,number:10*(p.week-1)+1+clues.slice(0,i).filter(c=>c.week===p.week).length}))
      if(!pages.length){open.hidden=true;return}
      read()
      badge()
    }
  }
}
