import {stage,avatarFor} from './show.js?v=6';

function element(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className='st-'+cls;
 if(text)node.textContent=text;
 return node
}
function button(text,action,cls='pick'){
 const b=element('button',cls,text);b.type='button';b.onclick=action;return b
}
export function openStudio(student,{pet=false,demo=false,teacher=false,apply,close}){
 const dlg=element('dialog','studio'),panel=element('section','panel'),view=element('div','view'),canvas=element('canvas','art');
 const draft=pet?{style:'plain',color:'#bc4260',personality:'curious',...student.petGear}:avatarFor(student);
 const label=element('h2','title',student.name+(pet?'’s pet':'’s avatar'));
 label.id='st-name';dlg.setAttribute('aria-labelledby',label.id);
 const help=element('p','help',teacher?'This will update the student’s school avatar.':demo?'This sample pet is saved in this browser.':pet?'Try a new look until you sign out.':'Try a look until you sign out. Your teacher can save it for you.');
 const status=element('div','status');status.setAttribute('role','status');
 const cancel=button('Cancel',()=>finish(false),'cancel'),save=button(teacher?'Save avatar':demo?'Save sample look':'Wear for this visit',commit,'save');
 const actions=element('div','actions');actions.append(cancel,save);
 view.append(canvas,element('span','tag',pet?PointsCore.SPARKADE.companion(student.companion.species).name:student.name));
 panel.append(label,help);
 const grid=element('div','grid');grid.append(view,panel);dlg.append(grid);
 let preview,closed=false,busy=false;
 function draw(){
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
  panel.append(field);
 }
 if(pet){
  choices('style','Accessory',[['plain','None'],['scarf','Scarf'],['bow','Bow'],['crown','Crown'],['charm','Charm'],['glasses','Glasses'],['cape','Cape']]);
  choices('color','Color',[['#bc4260','Berry'],['#eb983e','Honey'],['#25866d','Jade'],['#2e68ae','Blue'],['#9e63c4','Lilac'],['#f17899','Pink']]);
  choices('personality','Personality',[['curious','Curious'],['sleepy','Sleepy'],['playful','Playful'],['calm','Calm']])
 }else{
  choices('hair','Hair',[['hair-01','Tousled'],['hair-03','Curls'],['hair-04','Ponytail'],['hair-02','Bob']]);
  choices('outfit','Clothes',[['outfit-01','Explorer'],['outfit-02','Blazer'],['outfit-03','Varsity']]);
  if(!teacher)panel.append(element('p','help','For a lasting change, show your teacher these choices.'))
 }
 panel.append(status,actions);document.body.append(dlg);
 dlg.oncancel=e=>{e.preventDefault();finish(false)};
 dlg.showModal();draw();
 function stop(){
  if(closed)return;
  closed=true;preview?.destroy();dlg.close();dlg.remove()
 }
 function finish(ok){if(!closed&&!busy){stop();close?.(ok)}}
 async function commit(){
  if(busy||closed)return;
  busy=true;status.textContent=teacher?'Saving…':'';
  const buttons=dlg.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{
   await apply({...draft});
   busy=false;finish(true)
  }catch{
   busy=false;buttons.forEach(b=>b.disabled=false);
   status.textContent='Could not confirm the save. Check your class before trying again.'
  }
 }
 return stop
}
