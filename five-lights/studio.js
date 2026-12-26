import {stage,avatarFor,lookFor} from './show.js?v=181';
import {hairNames,outfits,colors,names,normalizeLook,renderPortrait,pinOptions,pinNames,glassOptions,glassNames} from './avatar.js?v=18';
import {gearFor,gearChoices} from './look-memory.js?v=18';
import {drawPetPortrait} from './cast.js?v=18';

function element(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className='st-'+cls;
 if(text)node.textContent=text;
 return node
}
function button(text,action,cls='pick'){
 const b=element('button',cls,text);b.type='button';b.onclick=action;return b
}
const zip=(keys,labels)=>keys.map((k,i)=>[k,labels[i]]);
const effects=[['none','None'],['cap','Petals'],['wizard','Starlight'],['crown','Sun dust']];
const schoolHair={boy:['hair-01',null,'hair-03'],girl:['hair-04','hair-02',null]};
const schoolClothes=['outfit-01','outfit-02',null,'outfit-03',null];
function schoolLook(student,look){
 const hair=schoolHair[look.base]?.[look.hair],outfit=schoolClothes[look.outfit];
 if(!hair||!outfit)return null;
 const {body}=avatarFor(student);
 return {v:1,body,hair,outfit}
}
export function openStudio(student,{pet=false,demo=false,teacher=false,shared=false,practice=false,remembered=false,apply,close}){
 const dlg=element('dialog','studio'),panel=element('section','panel'),view=element('div','view'),canvas=element('canvas','art');
 const original=pet?gearFor(student.petGear):lookFor(student),draft={...original};
 const title=element('h2','title',student.name+(pet?'’s pet':'’s avatar'));
 title.id='st-name';dlg.setAttribute('aria-labelledby',title.id);
 const personal=!shared&&!teacher&&!demo&&!practice;
 const help=element('p','help'),status=element('div','status');status.setAttribute('role','status');
 const remember=element('input','remember');remember.type='checkbox';remember.checked=personal;
 const cancel=button('Cancel',()=>finish(false),'cancel'),save=button('',()=>commit(),'save');
 const actions=element('div','actions');actions.append(cancel,save);
 const footer=element('div','footer'),options=element('div','options'),header=element('div','header'),tabs=element('div','tabs');
 const tabNames=pet?['Head','Clothes','Magic']:['Hair','Clothes','Extras','Magic'];
 const label=pet?(student.companion.name||PointsCore.SPARKADE.companion(student.companion.species)?.name||'My pet'):student.name;
 let preview,closed=false,busy=false,tab=0;
 const reset=button('Reset',()=>{if(busy)return;Object.assign(draft,original);paint();draw()},'reset');
 reset.title='Undo my changes';header.append(title,reset);
 view.append(canvas,element('span','tag',label));canvas.setAttribute('aria-label',label+' preview');
 panel.append(header,tabs,options,footer);
 const grid=element('div','grid');grid.append(view,panel);dlg.append(grid);
 function updateNote(){
  if(demo){help.textContent='This sample look is saved in this browser.';save.textContent='Save sample look'}
  else if(practice){help.textContent='Practice · Your look lasts until you leave.';save.textContent='Use in practice'}
  else if(teacher){
   const school=!pet&&schoolLook(student,draft);
   help.textContent=school?'Haircut and outfit save to school. Colors and extras last for this visit.':
      pet?'Pet styling lasts for this teacher visit.':'This look is for this visit only. For a school portrait, choose a school haircut and outfit.';
   save.textContent=school?'Save avatar':'Wear for this visit';
  }else if(shared){
   help.textContent='For this visit only. To remember a look, sign in with your PIN on your own device.';
   save.textContent='Wear for this visit'
  }else{
   help.textContent=remember.checked?'Only save on your own device.':'This visit only. Your school picture stays the same.';
   save.textContent=remember.checked?'Save on this device':'Wear for this visit'
  }
 }
 function draw(){
  updateNote();
  const model=pet?{...student,petGear:draft}:{...student,previewLook:draft};
  if(preview)preview.update(model);else preview=stage(canvas,model,{showPet:pet,showChild:!pet,scale:pet?.62:.75,floor:.86});
 }
 function choices(key,title,items,{crop,swatches=false}={}){
  const field=element('fieldset','group'),row=element('div','choices'),legend=element('legend',null,title);
  if(crop)row.classList.add('st-tiles');
  if(swatches)row.classList.add('st-palette');
  field.append(legend,row);
  function update(){
   const chosen=items.find(([k])=>k===draft[key]);
   if(swatches)legend.textContent=title+' · '+(chosen?.[1]||'');
   [...row.children].forEach((child,i)=>child.setAttribute('aria-pressed',String(draft[key]===items[i][0])));
  }
  for(const [value,text] of items){
   const b=button('',()=>{
    if(busy)return;
    const top=options.scrollTop;
    draft[key]=value;
    if(key==='base'){
     if(draft.hair>=hairNames[value].length)draft.hair=0;
     paint();
     options.querySelectorAll('.st-choices')[0].children[items.findIndex(([k])=>k===value)]?.focus({preventScroll:true});
     options.scrollTop=top
    }else{
     update();
     if(swatches){
      for(const art of options.querySelectorAll('[data-st-preview]'))art.draw()
     }
    }
    draw();
    if(pet)preview.react('pet')
   });
   if(swatches){
    b.setAttribute('aria-label',text);b.title=text;
    const dot=element('i','swatch');dot.style.background=value;b.append(dot)
   }else{
    if(crop){
     const art=element('canvas','thumb');art.setAttribute('aria-hidden','true');art.dataset.stPreview='yes';
     art.width=crop==='hair'?188:156;art.height=crop==='hair'?142:156;
     art.draw=()=>{
      if(!art.isConnected)return;
      const sample={...draft,[key]:value};
      if(pet){
       if(key==='head'){sample.frames='plain';sample.collar='plain'}
       if(key==='collar'){sample.frames='plain';sample.head='plain'}
       drawPetPortrait(art,student.companion.species,student.companion.stage,sample)
      }else{
       if(key==='hair'){sample.glasses='none';sample.pin='none'}
       if(key==='pin')sample.glasses='none';
       if(key==='glasses')sample.pin='none';
       renderPortrait(art,sample,crop)
      }
     };
     b.append(art);queueMicrotask(art.draw)
    }
    b.append(element('span',null,text));
    if(teacher&&!practice&&!pet&&((key==='hair'&&!schoolHair[draft.base][value])||(key==='outfit'&&!schoolClothes[value]))){
     b.append(element('small','only','This visit'))
    }
   }
   row.append(b)
  }
  update();options.append(field)
 }
 function paint(){
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
  options.replaceChildren();options.scrollTop=0;status.textContent='';
  if(pet){
   if(tab===0){
    choices('head','Headwear',gearChoices.head,{crop:'pet'});
    choices('frames','Glasses',gearChoices.frames)
   }else if(tab===1){
    choices('collar','Pet clothes',gearChoices.collar,{crop:'pet'})
   }else{
    choices('personality','Personality',gearChoices.personality);
    options.append(element('p','hint','Watch your pet react. Pick a different mood to try it out.'))
   }
   if(tab!==2)choices('color','Accessory color',gearChoices.color,{swatches:true});
  }else if(tab===0){
   choices('base','Avatar',[['boy','Boy'],['girl','Girl']]);
   choices('hair','Back & shape',hairNames[draft.base].map((v,i)=>[i,v]),{crop:'hair'});
   choices('fringe','Bangs',[['natural','Original'],['soft','Soft'],['sweep','Sweep'],['curly','Curls'],['loose','Loose']],{crop:'hair'});
   choices('tie','Hair tie',[['none','None'],['ribbon','Ruby bow'],['sun','Sunstone'],['leaf','Petals']],{crop:'hair'});
   choices('hairColor','Hair color',zip(colors.hairColor,names.hairColor),{swatches:true})
  }else if(tab===1){
   choices('outfit','Outfit',outfits.map((v,i)=>[i,v]),{crop:'outfit'});
   choices('neck','Collar',[['none','None'],['ascot','Silk bow'],['scarf','Scarf'],['buckle','Medallion']],{crop:'outfit'});
   choices('jacket','Outfit color',zip(colors.jacket,names.jacket),{swatches:true})
  }else if(tab===2){
   choices('pin','Hair accessories',zip(pinOptions,pinNames),{crop:'detail'});
   choices('glasses','Glasses',zip(glassOptions,glassNames),{crop:'detail'})
  }else{
   choices('hat','Sparkles',effects);
   options.append(element('p','hint','Decorative sparkle effects are free. Your points stay the same.'))
  }
  if(personal&&remembered)options.append(button('Erase my saved '+(pet?'pet look':'avatar')+' here',()=>commit(true),'erase'));
 }
 for(const [i,name] of tabNames.entries()){
  tabs.append(button(name,()=>{if(!busy){tab=i;paint()}},'tab'))
 }
 if(personal){
  const option=element('label','device');option.append(remember,element('span',null,'Remember on this device'));
  footer.append(option);remember.onchange=updateNote
 }
 footer.append(help,status,actions);document.body.append(dlg);
 dlg.oncancel=e=>{e.preventDefault();finish(false)};
 dlg.showModal();paint();draw();
 function stop(){
  if(closed)return;
  closed=true;preview?.destroy();dlg.close();dlg.remove()
 }
 function finish(ok,message){if(!closed&&!busy){stop();close?.(ok,message)}}
 async function commit(forget=false){
  if(busy||closed)return;
  const schoolAvatar=teacher&&!pet&&!practice?schoolLook(student,draft):null;
  busy=true;status.textContent=schoolAvatar?'Saving…':'';
  const buttons=dlg.querySelectorAll('button,input');buttons.forEach(b=>b.disabled=true);
  try{
   const persist=personal&&remember.checked;
   const value=pet?gearFor(draft):normalizeLook(draft);
   if(teacher)await apply(value,{schoolAvatar});
   else if(demo)await apply(value);
   else await apply(pet?value:{v:2,...value},{remember:persist,forget});
   busy=false;finish(true,forget?'Saved look erased from this device.':persist?'Look saved on this device.':schoolAvatar?'School avatar saved. Colors and extras last for this visit.':demo?'Sample saved.':'Wearing this look for this visit!')
  }catch{
   busy=false;buttons.forEach(b=>b.disabled=false);
   status.textContent=practice?'Couldn’t use this look. Try again.':personal?(forget?'Couldn’t erase that look. Check your browser settings.':'Couldn’t save here. Turn off Remember to wear it for this visit.'):'Could not confirm the save. Check your class before trying again.'
  }
 }
 return stop
}
