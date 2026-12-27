// The companion's room. All changes use the trial's local state.
const ages = [
 ['Hatchling','Young','Skywing','Guardian','Mythic'],
 ['Cub','Young','Runner','Guardian','Storm Alpha'],
 ['Chick','Young','Flarewing','Guardian','Phoenix'],
 ['Pup','Young','Wavecrest','Guardian','Tidecaller'],
 ['Sprout','Young','Mossback','Guardian','Ancient Grove']
]
const milestones = [0,25,50,75,100]
const gifts = {
  Speak:['Bubble rings','Explain an idea out loud.','#9af3ff'],
  Practice:['Petal storm','Practise a tricky sentence.','#ffabba'],
  Analyze:['Star chart','Explain why a clue fits.','#c6a6ff'],
  Read:['Flying pages','Read a passage aloud.','#fff0c2'],
  Know:['Sun sparks','Explain a new word.','#ffe67a']
}
const characters = {
 playful:{pat:'pounces on your hand and rolls over.',snack:'tosses the berry into the air and catches it!',water:'blows bubbles in the bowl.',hello:'Did you bring a ball?'},
 curious:{pat:'sniffs your fingers and leans in closer.',snack:'counts the seeds in the berry.',water:'finds a tiny rainbow in the water.',hello:'Did you see the lights in the window?'},
 calm:{pat:'rests a warm chin on your hand.',snack:'saves half of the berry for you.',water:'watches the ripples dance away.',hello:'Come sit with me.'},
 sleepy:{pat:'yawns and curls up next to you.',snack:'finishes the berry with one eye closed.',water:'takes a sip and settles down again.',hello:'Just five more minutes…'}
}
const charms = {
 moon:['Moon lantern',4,'A moonlit lamp by the window.'],
 vine:['Rose garland',6,'A trail of pink blooms.'],
 stars:['Star canopy',8,'A little night sky indoors.']
}
const accessories = {
 head:['plain','bow','flower','crown','wizard'],
 collar:['plain','bell','scarf','charm','cape'],
 frames:['plain','glasses','shades']
}
const names={head:'Head',collar:'Neck',frames:'Eyes',plain:'None',wizard:'Wizard hat',shades:'Sunglasses'}
const colours={Ruby:'#c23e55',Ocean:'#187694',Gold:'#dc902c',Iris:'#7743bb',Leaf:'#3c8964'}
const symbol = {
 pat:'M8 9V5a1.5 1.5 0 013 0v4V3a1.5 1.5 0 013 0v6-4a1.5 1.5 0 013 0v6-3a1.5 1.5 0 013 0v6a8 8 0 01-14 5l-4-6q0-3 3-2l3 3z',
 water:'M12 2Q5 10 5 14a7 7 0 0014 0q0-4-7-12ZM8 14q0 3 3 3',
 snack:'M12 8Q3 4 4 13q2 11 8 7 6 4 8-7 1-9-8-5Zm0 0q0-6 6-6-1 5-6 6Zm0 0-3-5',
 magic:'M4 21 16 9m-5 5 2 2M5 3v6M2 6h6M19 2v6m-3-3h6m-4 10v6m-3-3h6',
 book:'M12 21Q8 18 2 19V4q6-1 10 2 4-3 10-2v15q-6-1-10 2V6',
 room:'M3 11 12 3l9 8v10H3zm6 10v-6a3 3 0 016 0v6',
 wear:'M9 3Q12 9 15 3l7 4-3 5-3-1v10H8V11l-3 1-3-5Z',
 pet:'M5 18q0-4 7-8 7 4 7 8t-7 2q-7 2-7-2ZM4 8a2 2.5 0 100 5 2 2.5 0 100-5ZM9 2a2 2.5 0 100 5 2 2.5 0 100-5Zm6 0a2 2.5 0 100 5 2 2.5 0 100-5Zm5 6a2 2.5 0 100 5 2 2.5 0 100-5Z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbol[k]+'"/></svg>'
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const moon='<svg viewBox="0 0 100 170" aria-hidden="true"><path d="M50 0v67" stroke="#e4b15c" stroke-width="3"/><path d="M15 83 50 54l35 29-14 67-20 18-23-18Z" fill="#14213e" stroke="#fac161" stroke-width="4"/><path d="M49 83a30 30 0 1 0 21 49Q33 121 49 83Z" fill="#ffe19f"/><path d="M59 85l2 9 10 4-10 4-2 9-3-9-9-4 9-4Z" fill="#fff7bc"/></svg>'
const nicknames=['Moonpetal','Emberwing','Frostbell','Starwhisker','Honeyglow','Featherfin','Mossdrop','Sunberry','Skybloom','Pebblepuff']
const forms={
 Frost:['Ice bridge','Freeze a trail of ice across the rug.','#a3f3ff'],
 Ember:['Fire wheel','Send a circle of sparks into the air.','#ffb36e'],
 Bloom:['Wild garden','Make flowers spring from your footprints.','#ffb2d8']
}
const decor=key=>{
 if(key==='moon')return '<div class="pt-moon">'+moon+'</div>'
 if(key==='vine')return '<svg class="pt-vine" aria-hidden="true" viewBox="0 0 500 94"><path d="M-20 10Q230 143 520 12" stroke="#749266" stroke-width="5" fill="none"/>'+Array.from({length:21},(_,i)=>{
   const k=i/20
   return '<g transform="translate('+(i*25)+' '+(18+220*k*(1-k))+') rotate('+(i*20)+')"><path d="M0 0Q10-30 26-15Q16-2 0 0M0 0Q-26-2-20 13Q0 20 0 0" fill="#92ba58"/><circle r="11" fill="'+(i%2?'#feaf97':'#ff738c')+'"/><path d="M-6 7Q-16-7 3-8Q13 1 0 3" stroke="#c6495f" stroke-width="3" fill="none"/><circle r="3" fill="#fff2b8"/></g>'
 }).join('')+'</svg>'
 return '<div class="pt-stars" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="left:'+(3+i*7.6)+'%;height:'+(9+(i*13)%22)+'%;animation-delay:'+(-i*.57)+'s"></i>').join('')+'</div>'
}
function grow(p,api){
 if(p.stage<1)return
 p.peak=Math.max(p.peak,p.balance)
 const next=Math.min(5,Math.max(1,1+Math.floor(p.peak/25)))
 if(next>p.stage){
   p.stage=next
   api.memory(p,'My companion reached stage '+next+'.')
   api.save()
 }
}
export function mount(root,api,view){
 const p=api.player(), esc=api.escape
 const has=()=>p.stage>0, egg=()=>p.stage===0
 const species=api.petNames[p.pet], house=api.houses[p.house]
 const mascot=()=>nicknames.includes(p.nickname)?p.nickname:species, level=()=>ages[p.pet][p.stage-1]
 const shelf=()=>p.room||{owned:[],equipped:[]}
 const form=()=>Object.hasOwn(forms,p.form)?forms[p.form]:null
 const mood=()=>Object.hasOwn(characters,p.style.personality)?p.style.personality:['curious','calm','playful','sleepy','calm'][p.pet]
 const earned=()=>api.skills.filter(k=>p.lights[k]>=1)
 const mainTrick=()=>earned().includes(p.trick)?p.trick:earned()[0]
 grow(p,api)
 let section=({pet:'pet',market:'room',wardrobe:'wear',room:'room',journal:'book',hatch:'pet'})[view]||'pet'
 let edit='avatar', style={...p.style}, avatar=p.avatar, trying='', telling=false, activeTrick='', chosen='', lastFlash=0
 let nickname=mascot(),comeback,refresh,disposed=false
 const say=t=>api.toast(t)
 const save=(s,fx='good')=>{if(s)api.memory(p,s);const saved=api.save();api.chime(fx);return saved}
 const act=(id,label,cl='',opts='')=>'<button type="button" class="'+cl+'" data-pet="'+id+'" '+opts+'>'+label+'</button>'
 const choice=(id,label,picked,cl='')=>act(id,label,'pt-chip '+cl,'aria-pressed="'+picked+'"')
 const balance=()=>'<span class="pt-money">'+api.icon('sparkle')+p.balance+' '+(p.balance===1?'Sparkle':'Sparkles')+'</span>'
 const capLine=(t,h)=>'<div class="pt-label">'+esc(t)+'</div><h2>'+esc(h)+'</h2>'
 const tabs=()=>'<nav class="pt-tools" aria-label="Companion pages">'+[['pet','Care'],['magic','Tricks'],['wear','Style'],['room','Room'],['book','Journal']].map(([key,name])=>act('tab/'+key,icon(key)+name,'','aria-current="'+(section===key?'page':'false')+'"')).join('')+'</nav>'
 function hero(){
   const preview={...p,style:section==='wear'?style:p.style,avatar:section==='wear'?avatar:p.avatar}
   const withAvatar=has()&&section==='wear'&&edit==='avatar'
   const costume=trying&&!shelf().equipped.includes(trying)?[...shelf().equipped,trying]:shelf().equipped
   const aura=has()&&form()?' style="--glow:'+form()[2]+'"':''
   const art=withAvatar?api.hero(preview,260):api.pet(preview,244,0)
   const tag=withAvatar?'Preview look':has()?'Pat '+mascot():egg()?'Hatch egg':'Meet your house'
   return '<div class="pt-scene"'+aura+'><div class="pt-decor" aria-hidden="true">'+costume.map(decor).join('')+'</div>'+
   '<div class="pt-heading">'+(house?'<span>'+api.crest(p.house,42)+esc(house.name)+'</span>':'<span>Hatchery</span>')+balance()+'</div>'+
   '<div class="pt-space">'+(withAvatar?'<div class="pt-actor pt-hero">'+art+'</div>':act(egg()?'hatch':has()?'pat':'sort',art,'pt-actor'+(egg()?' pt-egg':''),'aria-label="'+esc(tag)+'"'))+'</div>'+
   '<div class="pt-echo" role="status"></div></div>'
 }
 function carePanel(){
   if(!has())return capLine(egg()?'The Hatchery':'Your first visit',egg()?'A tiny knock…':'Five houses await')+'<p>'+(egg()?'Your companion is ready to come out. Receive 10 welcome Sparkles when it hatches.':'Meet your house and bring your very own egg home.')+'</p>'+act(egg()?'hatch':'sort',egg()?'Hatch my egg':'Begin the ceremony','pt-primary')
   const name=mascot()
   const fullName=(form()?p.form+' ':'')+species
   const upcoming=milestones[p.stage]
   const tip=p.stage===5?'All five stages reached.':(upcoming-p.balance)+' more '+(upcoming-p.balance===1?'Sparkle':'Sparkles')+' to reach stage '+(p.stage+1)+'.'
   const next=earned().length?act('perform/'+mainTrick(),'Show '+gifts[mainTrick()][0].toLowerCase(),'pt-primary'):act('tab/magic','Find a trick','pt-primary')
   const path=upcoming?'<div class="pt-meter"><meter min="0" max="'+upcoming+'" value="'+Math.max(0,p.balance)+'"></meter><b>'+p.balance+' / '+upcoming+'</b></div>':''
   return capLine('Stage '+p.stage+' · '+(name===species?level():fullName),name===species?fullName:name)+
    '<p class="pt-msg">'+(telling?'A new friend! The stars have given you 10 Sparkles.':'“'+characters[mood()].hello+'”')+'</p>'+
    (api.student?'':(telling&&api.present().some(i=>api.state.players[i].stage<1)?act('next','Next student','pt-primary'):'')+act('lesson','Back to class','pt-primary'))+
    '<div class="pt-care">'+[['pat','Pat'],['water','Water'],['snack','Snack']].map(([k,label])=>{
      const cool=k!=='pat'?Math.ceil(((p.care[k]||0)+30000-Date.now())/1000):0
      return act(k,icon(k)+(cool>0?label+' '+cool+'s':label),'',cool>0?'disabled':'')
    }).join('')+'</div>'+
    '<div class="pt-growth">'+path+'<p>'+tip+'</p></div>'+
    (p.stage>=2&&!form()?act('evolve','Choose my evolution','pt-primary'):next)+
    act('growth','See all five stages','pt-text')
 }
 function pathPanel(){
  return capLine('Growth path',species)+'<p>Spending slows growth. Each new stage is yours to keep.</p><ol class="pt-stages">'+ages[p.pet].map((label,n)=>'<li'+(n===p.stage-1?' aria-current="step"':'')+'>'+api.pet({...p,stage:n+1},52)+'<span>'+label+'</span><b>'+(n<p.stage?'Reached':milestones[n]+' ✦')+'</b></li>').join('')+'</ol>'+act('tab/pet','Back to care','pt-text')
 }
 function magicPanel(){
  const count=earned().length
  if(chosen&&gifts[chosen]&&p.lights[chosen]){
   let row=gifts[chosen]
   return capLine(chosen+' · '+p.lights[chosen]+' XP',row[0])+'<p>Earned with your '+chosen+' Light.</p>'+
    act('perform/'+chosen,'Show '+row[0].toLowerCase(),'pt-primary')+
    (p.trick===chosen?'<p class="pt-note">Your signature trick</p>':act('signature/'+chosen,'Make this my signature trick','pt-text'))+act('tab/magic','All tricks','pt-text')
  }
  return capLine('Tricks · '+count+' of 5','Five Lights')+'<p>Earn 1 XP in each Light to learn its trick.</p><div class="pt-list">'+api.skills.map(k=>{
   const open=p.lights[k]>=1
   return act(open?'pick/'+k:'lights','<span><b>'+gifts[k][0]+'</b><small>'+k+' · '+(open?Number(p.lights[k])+' XP':gifts[k][1])+'</small></span>'+api.icon(open?(p.trick===k?'star':'play'):'lock'))
  }).join('')+'</div>'+(p.stage>=2?(form()?act('perform/form','Show '+form()[0].toLowerCase(),'pt-primary'):act('evolve','Choose my evolution','pt-primary')):'')
 }
 function evolvePanel(){
   return capLine('Stage '+p.stage, 'Choose a power')+'<p>This changes your companion’s glow and adds a special trick.</p><div class="pt-list">'+Object.entries(forms).map(([key,row])=>act('preview/'+key,'<span><b>'+key+' · '+row[0]+'</b><small>'+row[1]+'</small></span>'+api.icon('play'),'','aria-pressed="'+(activeTrick===key)+'"')).join('')+'</div>'+
    (activeTrick?act('form/'+activeTrick,'Choose '+activeTrick,'pt-primary'):'')+act('tab/pet','Choose later','pt-text')
 }
 function wearPanel(){
   const cat=[['avatar','Avatar'],['pet','Pet'],['spirit','Mood'],['name','Name']]
   const content=edit==='name'?'<p>Give your '+species+' a nickname.</p><div class="pt-cluster pt-names">'+[species,...nicknames].map((n,i)=>choice('name/'+i,n,n===nickname)).join('')+'</div>':edit==='avatar'?'<div class="pt-faces">'+Array.from({length:10},(_,i)=>choice('avatar/'+i,api.hero({...p,avatar:i},54)+'<span>Look '+(i+1)+'</span>',avatar===i)).join('')+'</div>':edit==='spirit'?'<p>Change how your companion reacts to you.</p><div class="pt-cluster">'+Object.keys(characters).map(k=>choice('personality/'+k,cap(k),(style.personality||mood())===k)).join('')+'</div>':Object.entries(accessories).map(([slot,list])=>'<fieldset><legend>'+names[slot]+'</legend><div class="pt-cluster">'+list.map(k=>choice(slot+'/'+k,names[k]||cap(k),(style[slot]||'plain')===k)).join('')+'</div></fieldset>').join('')+'<fieldset><legend>Colour</legend><div class="pt-cluster">'+Object.entries(colours).map(([k,c])=>act('color/'+k,'<i style="background:'+c+'"></i>','pt-chip pt-dot','aria-label="'+k+'" aria-pressed="'+(style.color===c)+'"')).join('')+'</div></fieldset>'
   return capLine('Royal Atelier','Make it yours')+'<div class="pt-toggle">'+cat.map(([k,label])=>choice('edit/'+k,label,k===edit)).join('')+'</div>'+content+act('wear','Save look','pt-primary')
 }
 function roomPanel(){
   if(trying){
     const [label,price,copy]=charms[trying], owned=shelf().owned.includes(trying), on=shelf().equipped.includes(trying)
     return capLine(owned?'My collection':'Room preview',label)+'<p>'+copy+'</p>'+
       (owned?act('equip/'+trying,on?'Put away':'Place in my room','pt-primary'):p.balance>=price?'<p>Spend '+price+' Sparkles and keep '+(p.balance-price)+'. Your stage stays unlocked.</p>'+act('buy/'+trying,'Buy for '+price+' Sparkles','pt-primary'):'<p>You need '+(price-p.balance)+' more Sparkles.</p>')+act('tab/room','Back to room','pt-text')
   }
   return capLine('Starlight Market','My room')+'<p>Try a decoration before spending any Sparkles.</p><div class="pt-list">'+Object.entries(charms).map(([k,[label,price,copy]])=>act('show/'+k,'<span><b>'+label+'</b><small>'+copy+'</small></span><b>'+(shelf().owned.includes(k)?(shelf().equipped.includes(k)?'In room':'Owned'):price+' ✦')+'</b>')).join('')+'</div><p class="pt-note">Furniture stays yours. No daily upkeep.</p>'
 }
 function journalPanel(){
   const format=new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',month:'short',day:'numeric'})
   return capLine('Castle journal','Our memories')+(p.memories.length?'<ol class="pt-history">'+p.memories.map(m=>'<li><small>'+format.format(new Date(Number.isFinite(m.at)?m.at:Date.now()))+'</small><span>'+esc(m.text)+'</span></li>').join('')+'</ol>':'<p>Our story begins when we meet.</p>')
 }
 function render(reset=false){
   clearTimeout(refresh);clearTimeout(comeback)
   const old=root.querySelector('.pt-sheet')
   const selection=document.activeElement?.dataset?.pet
   const offset=old?.scrollTop||0
   const page=!has()?'pet':section
   root.innerHTML='<div class="auPet">'+hero()+'<section class="pt-sheet" aria-label="My companion">'+(has()?tabs():'')+'<div class="pt-copy">'+({pet:carePanel,magic:magicPanel,wear:wearPanel,book:journalPanel,room:roomPanel,evolve:evolvePanel,growth:pathPanel})[page]()+'</div></section></div>'
   root.querySelector('.pt-sheet').scrollTop=reset?0:offset
   if(selection)Array.from(root.querySelectorAll('[data-pet]')).find(x=>x.dataset.pet===selection)?.focus({preventScroll:true})
   if(has()&&page==='pet')schedule()
 }
 function schedule(){
   if(disposed)return
   let tick=false
   for(const k of ['water','snack']){
    const node=root.querySelector('.pt-care [data-pet="'+k+'"]')
    if(!node)continue
    const remain=Math.ceil(((p.care[k]||0)+30000-Date.now())/1000)
    node.lastChild.textContent=cap(k)+(remain>0?' '+remain+'s':'')
    node.disabled=remain>0
    if(remain>0)tick=true
   }
   if(tick)refresh=setTimeout(schedule,1000)
 }
 function show(text,spell='pat'){
   clearTimeout(comeback)
   const scene=root.querySelector('.pt-scene')
   if(!scene)return
   const echo=scene.querySelector('.pt-echo')
   echo.textContent=text
   const thing=scene.querySelector('.pt-actor:not(.pt-hero)')
   scene.querySelector('.pt-fx')?.remove()
   const fx=document.createElement('div')
   fx.className='pt-fx pt-fx-'+spell
   fx.setAttribute('aria-hidden','true')
   const dressed=section==='wear'?{...p,style}:p
   if(thing&&has())thing.innerHTML=api.pet(dressed,244,2)
   const color=gifts[spell]?.[2]||forms[spell]?.[2]||'#ffe5a1'
   scene.style.setProperty('--glow',color)
   const parts=spell==='Frost'?13:['Ember','Bloom','hatch','Analyze'].includes(spell)?16:10
   const seeds=Array.from({length:parts},(_,i)=>{
     const a=i*2*Math.PI/parts, dx=Math.cos(a),dy=Math.sin(a),radius=.8+.15*Math.cos(9*a)
     let x=dx*36*radius,y=dy*34*radius
     if(['Speak','Read','Practice','pat','water','snack'].includes(spell)){x=dx*29;y=-34+8*dy}
     if(['Frost','Bloom'].includes(spell)){x=37*(i*2/(parts-1)-1);y=18+6*dy}
     return '<i style="--x:'+x.toFixed(2)+'%;--y:'+y.toFixed(2)+'%;--i:'+i+';--spin:'+(i%2===0?-1:1)*(20+i*20)+'deg">'+(spell==='pat'?api.icon('heart'):spell==='Read'?icon('book'):spell==='water'?icon('water'):spell==='snack'?icon('snack'):['Frost','Speak','Practice','Bloom'].includes(spell)?'':api.icon('sparkle'))+'</i>'
   })
   fx.innerHTML=seeds.join('')
   scene.append(fx)
   comeback=setTimeout(()=>{
     if(disposed)return
     fx.remove()
     if(thing&&has())thing.innerHTML=api.pet(dressed,244)
     echo.textContent=''
     if(form())scene.style.setProperty('--glow',form()[2])
     else scene.style.removeProperty('--glow')
   },2800)
 }
 function action(event){
   const button=event.target.closest('[data-pet]')
   if(!button||!root.contains(button)||button.disabled||disposed)return
   const [id,k]=button.dataset.pet.split('/')
   if(id==='sort'&&!has()&&!egg())return api.go('sort')
   if(id==='hatch'&&egg()){
    p.stage=1
    p.balance+=10
    p.peak=Math.max(p.balance,p.peak)
    grow(p,api)
    section='pet'
    if(!api.student)api.music(api.state,'hatch')
    telling=true
    save('My '+species+' hatched. I received 10 Sparkles.','egg')
    render(true)
    show('Welcome, '+species+'!','hatch')
    return
   }
   if(!has())return
   if(id==='lesson')return api.go('trail')
   if(id==='next'){const next=api.present().find(i=>api.state.players[i].stage<1)
     if(next!=null){api.pick(next);return api.go(api.player().house?'hatch':'boarding')}
     return api.go('trail')}
   telling=false
   if(id==='tab'){
    if(!['pet','magic','room','wear','book'].includes(k))return
    section=k;trying='';chosen='';activeTrick='';style={...p.style};avatar=p.avatar;nickname=mascot();edit='avatar';render(true)
   }else if(['pat','snack','water'].includes(id)){
    const now=Date.now()
    if(id!=='pat'&&now-(p.care[id]||0)<30000)return
    if(id==='pat'&&now-lastFlash<200)return
    if(id==='pat')lastFlash=now
    const day=t=>Math.floor((t+9*3600000)/86400000)
    const first=!p.care[id]||day(now)!==day(p.care[id])
    p.care[id]=now
    const reaction=mascot()+' '+characters[mood()][id]
    if(first)save(reaction,'tap');else {api.save();api.chime('tap')}
    show(reaction,id)
    clearTimeout(refresh);schedule()
   }else if(id==='growth'){
    section='growth';render(true)
   }else if(id==='lights'){
    api.go('observatory')
   }else if(id==='pick'&&earned().includes(k)){
    chosen=k;render(true)
   }else if(id==='signature'&&earned().includes(k)){
    p.trick=k;save('I chose '+gifts[k][0]+' as my signature trick.');render()
   }else if(id==='perform'){
    if(k==='form'&&form()){show(form()[0]+'!',p.form);api.chime('magic')}
    else if(earned().includes(k)){show(gifts[k][0]+'!',k);api.chime('magic')}
   }else if(id==='evolve'&&p.stage>=2&&!form()){
    section='evolve';activeTrick='';render(true)
   }else if(id==='preview'&&forms[k]){
    activeTrick=k;render();show(forms[k][1],k);api.chime('tap')
   }else if(id==='form'&&activeTrick===k&&p.stage>=2&&!form()&&forms[k]){
    p.form=k;section='pet';save('My '+species+' learned '+forms[k][0]+'.','magic');render(true);show('A '+k+' '+species+'!',k)
   }else if(id==='edit'){
    edit=k;render()
   }else if(id==='avatar'&&Number(k)>=0&&Number(k)<10){
    avatar=Number(k);render()
   }else if(id==='name'&&[species,...nicknames][Number(k)]){
    nickname=[species,...nicknames][Number(k)];render()
   }else if(accessories[id]?.includes(k)||id==='personality'&&characters[k]){
    style[id]=k;render()
   }else if(id==='color'&&colours[k]){
    style.color=colours[k];render()
   }else if(id==='wear'){
    const renamed=mascot()!==nickname
    p.style=style;p.avatar=avatar;p.nickname=nickname===species?'':nickname
    section='pet';const saved=save(renamed?'My '+species+' is called '+nickname+'.':'We tried on a new look at the Royal Atelier.');render(true);if(saved)say('Look saved for this trial.')
   }else if(id==='show'&&charms[k]){
    trying=k;render(true)
   }else if(id==='buy'&&k===trying&&charms[k]&&!shelf().owned.includes(k)&&p.balance>=charms[k][1]){
    grow(p,api)
    const item=charms[k]
    p.balance-=item[1]
    p.room={owned:[...shelf().owned,k],equipped:[...shelf().equipped,k]}
    trying=''
    save('I spent '+item[1]+' Sparkles on '+item[0].toLowerCase()+'.','magic')
    render(true);say(item[0]+' added to your room.')
   }else if(id==='equip'&&shelf().owned.includes(k)){
    const equipped=shelf().equipped
    p.room.equipped=equipped.includes(k)?equipped.filter(x=>x!==k):[...equipped,k]
    trying='';save(null,'tap');render(true)
   }
 }
 root.addEventListener('click',action)
 render(true)
 return ()=>{disposed=true;clearTimeout(comeback);clearTimeout(refresh);root.removeEventListener('click',action)}
}
