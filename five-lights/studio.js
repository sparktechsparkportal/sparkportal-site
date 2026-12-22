import {stage,avatarFor} from './show.js?v=10';

function element(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className='st-'+cls;
 if(text)node.textContent=text;
 return node
}
function button(text,action,cls='pick'){
 const b=element('button',cls,text);b.type='button';b.onclick=action;return b
}
export function openStudio(student,{pet=false,demo=false,teacher=false,shared=false,practice=false,remembered=false,apply,close}){
 const dlg=element('dialog','studio'),panel=element('section','panel'),view=element('div','view'),canvas=element('canvas','art');
 const draft=pet?{style:'plain',color:'#bc4260',personality:'curious',...student.petGear}:avatarFor(student);
 const label=element('h2','title',student.name+(pet?'’s pet':'’s avatar'));
 label.id='st-name';dlg.setAttribute('aria-labelledby',label.id);
 const personal=!shared&&!teacher&&!demo&&!practice;
 const help=element('p','help',shared?'Shared device · Your look lasts until logout. 공용 기기에서는 이번에만 입어요.':practice?'Practice · This look lasts until you leave.':teacher?'This will update the student’s school avatar.':demo?'This sample pet is saved in this browser.':remembered?'A look is saved here. Wear a new one for this visit or replace the saved look.':'This look lasts until you sign out. Your class picture stays the same.');
 const remember=element('input','remember');remember.type='checkbox';remember.checked=false;
 const colors=[['#bc4260','Berry'],['#eb983e','Honey'],['#25866d','Jade'],['#2e68ae','Blue'],['#9e63c4','Lilac'],['#f17899','Pink']];
 let colorField;
 const status=element('div','status');status.setAttribute('role','status');
 const cancel=button('Cancel',()=>finish(false),'cancel'),save=button(teacher?(practice?'Use in practice':'Save avatar'):demo?'Save sample look':'Wear for this visit',()=>commit(),'save');
 const actions=element('div','actions');actions.append(cancel,save);
 view.append(canvas,element('span','tag',pet?(student.companion.name||PointsCore.SPARKADE.companion(student.companion.species)?.name||'My pet'):student.name));
 panel.append(label,help);
 const grid=element('div','grid');grid.append(view,panel);dlg.append(grid);
 let preview,closed=false,busy=false;
 function draw(){
  if(colorField){
   colorField.disabled=draft.style==='plain';
   const shade=colors.find(([color])=>color===draft.color);
   colorField.querySelector('legend').textContent=colorField.disabled?'Pick an accessory to use color':'Color · '+(shade?.[1]||'Custom');
  }
  const model=pet?{...student,petGear:draft}:{...student,avatarV2:draft,previewLook:null};
  if(preview)preview.update(model);else preview=stage(canvas,model,{showPet:pet,showChild:!pet,scale:pet?.65:.76,floor:.86});
 }
 function choices(key,title,options){
  const field=element('fieldset','group'),row=element('div','choices');
  field.append(element('legend',null,title),row);
  for(const [value,text] of options){
   const b=button(text,()=>{
    if(busy)return;
    draft[key]=value;
    for(const child of row.children)child.setAttribute('aria-pressed',String(child===b));
    draw();if(pet)preview.react('pet')
   });
   if(key==='color'){
    b.textContent='';b.setAttribute('aria-label',text);b.title=text;
    const dot=element('i','swatch');dot.style.background=value;b.append(dot)
   }
   b.setAttribute('aria-pressed',String(draft[key]===value));row.append(b);
  }
  panel.append(field);return field;
 }
 if(pet){
  choices('style','Accessory',[['plain','None'],['scarf','Scarf'],['bow','Bow'],['crown','Crown'],['charm','Charm'],['glasses','Glasses'],['cape','Cape']]);
  colorField=choices('color','Color',colors);
  choices('personality','Personality',[['curious','Curious'],['sleepy','Sleepy'],['playful','Playful'],['calm','Calm']])
 }else{
  choices('hair','Hair',[['hair-01','Tousled'],['hair-03','Curls'],['hair-04','Ponytail'],['hair-02','Bob']]);
  choices('outfit','Clothes',[['outfit-01','Explorer'],['outfit-02','Blazer'],['outfit-03','Varsity']]);
 }
 if(personal){
  const option=element('label','device');
  const prompt=element('span',null,'Remember on this device');
  prompt.append(element('small',null,'Only on your own device. Keep this off on shared computers.'));
  option.append(remember,prompt);panel.append(option);
  remember.onchange=()=>{save.textContent=remember.checked?'Save on this device':'Wear for this visit'};
  if(remembered)panel.append(button('Erase my saved '+(pet?'pet look':'avatar')+' here',()=>commit(true),'erase'))
 }
 panel.append(status,actions);document.body.append(dlg);
 dlg.oncancel=e=>{e.preventDefault();finish(false)};
 dlg.showModal();draw();
 function stop(){
  if(closed)return;
  closed=true;preview?.destroy();dlg.close();dlg.remove()
 }
 function finish(ok,message){if(!closed&&!busy){stop();close?.(ok,message)}}
 async function commit(forget=false){
  if(busy||closed)return;
  busy=true;status.textContent=teacher&&!practice?'Saving…':'';
  const buttons=dlg.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{
   const persist=personal&&remember.checked;
   if(personal)await apply({...draft},{remember:persist,forget});
   else await apply({...draft});
   busy=false;finish(true,forget?'Saved look erased from this device.':persist?'Look saved on this device.':'Wearing this look for this visit!')
  }catch{
   busy=false;buttons.forEach(b=>b.disabled=false);
   status.textContent=practice?'Couldn’t use this look. Try again.':personal?(forget?'Couldn’t erase that look. Check your browser settings.':'Couldn’t save here. Turn off Remember to wear it for this visit.'):'Could not confirm the save. Check your class before trying again.'
  }
 }
 return stop
}
