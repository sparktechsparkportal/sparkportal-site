import {qrMatrix} from './qr.js?v=11';
import {displayCode,parseScan,scanFragment,studentUrl} from './join-link.js?v=11';
const el=(tag,cls='',txt='')=>{
 const n=document.createElement(tag);n.className='sq-'+cls;
 if(txt)n.textContent=txt;
 return n
}
const button=(txt,fn,cls='button')=>Object.assign(el('button',cls,txt),{type:'button',onclick:fn});
function link(txt,url,cls='button'){
 const a=el('a',cls,txt);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a
}
function labelFor({code,demo}){return demo?'Practice · 연습':displayCode(code)||'All classes · 모든 반'}
function pattern(surface,url,k=24){
 const grid=qrMatrix(url),n=grid.length;
 surface.height=surface.width=(n+10)*k;
 const ctx=surface.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,surface.width,surface.height);
 ctx.fillStyle='#08182b';
 grid.forEach((row,r)=>row.forEach((on,c)=>{if(on)ctx.fillRect((c+5)*k,(r+5)*k,k,k)}))
}
function qr(selection){
 const canvas=el('canvas','qr');
 const url=studentUrl(selection);
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','SPARKADE student QR · '+labelFor(selection));
 pattern(canvas,url);
 return canvas
}
function save(selection,note){
 const code=displayCode(selection.code),url=studentUrl(selection);
 const cv=qr(selection),out=document.createElement('canvas');
 out.width=cv.width;out.height=cv.height+232;
 const g=out.getContext('2d'),x=out.width/2;
 g.fillStyle='white';g.fillRect(0,0,out.width,out.height);
 g.fillStyle='#142c57';g.textAlign='center';g.font='bold 60px sans-serif';
 g.fillText('SPARKADE   /   '+labelFor(selection),x,90,out.width-96);
 g.drawImage(cv,0,110);
 g.font='bold 32px sans-serif';g.fillText(url,x,out.height-58,out.width-96);
 out.toBlob(blob=>{
  if(!blob){note.textContent='Open the poster and print it instead.';return}
  const dl=document.createElement('a');
  dl.href=URL.createObjectURL(blob);
  dl.download='SPARKADE_'+(selection.demo?'Practice':code.replaceAll(' ','_')||'Student')+'_QR.png';
  document.body.append(dl);dl.click();dl.remove();
  setTimeout(()=>URL.revokeObjectURL(dl.href),30000)
 },'image/png')
}
export function renderPoster(root,selection={}){
 const {demo=false}=selection,code=displayCode(selection.code);
 const wrap=el('section','poster'),pic=el('div','square'),copy=el('div','directions');
 const logo=el('img','mark');logo.src='assets/wordmark.webp';logo.alt='SPARKADE';
 const tag=el('p','tag',labelFor(selection)),url=studentUrl(selection);
 pic.append(qr(selection));
 const title=el('h1','title',demo?'Meet Rowan’s pet':'Meet your pet');
 copy.append(logo,tag,title,el('p','sub',demo?'연습용 펫을 만나 봐요':'내 펫을 만나 봐요'));
 const steps=el('ol','steps');
 for(const [en,ko] of (demo?[
  ['Scan with your camera','카메라로 QR 코드를 찍어요.'],['Try the sample pet','로그인 없이 연습해요.']
 ]:[
  ['Scan with your camera','카메라로 QR 코드를 찍어요.'],
  [code?'Enter the class password':'Enter the class code and password',code?'반 비밀번호를 입력해요.':'반 코드와 반 비밀번호를 입력해요.'],
  ['Pick your name and enter your PIN','내 이름을 고르고 내 번호 4자리를 입력해요.']
 ])){
  const li=el('li','step',en);li.append(el('small','ko',ko));steps.append(li)
 }
 const address=el('a','url',url.replace('https://',''));address.href=url;
 copy.append(steps,address);wrap.append(pic,copy);root.replaceChildren(wrap);
 return ()=>wrap.remove()
}
export function openShare({code='',codes=[],demo=false,hasPassword=null,count=null,onSetup,onProject}={}){
 if(document.querySelector('.sq-modal'))return;
 const list=[...new Set(codes.map(displayCode).filter(Boolean))];
 let selection={demo:!!demo,code:displayCode(code)},sent=false,removed=false,showing=false;
 const dlg=el('dialog','modal'),main=el('section','main'),large=el('div','large');
 dlg.setAttribute('aria-label','Student QR');
 const header=el('div','header'),body=el('div','body'),left=el('div','preview'),right=el('div','options');
 const note=el('div','note'),message=el('div','status');
 message.setAttribute('role','status');
 const url=el('input','address');url.readOnly=true;url.setAttribute('aria-label','Student link');
 url.onfocus=()=>url.select();
 const open=link('Open student page',studentUrl(selection),'text');
 const poster=link('Print poster','./poster.html','text');
 const marked=el('strong','caption');
 const heading=el('h2','h','Student QR');
 header.append(heading,button('Close',()=>finish(),'text'));
 const tools=el('div','actions'),secondary=el('div','actions');
 function change(){
  const target=studentUrl(selection);
  url.value=target;open.href=target;poster.href='./poster.html'+scanFragment(selection);
  marked.textContent=labelFor(selection);message.textContent='';
  left.replaceChildren(qr(selection),marked);
  note.textContent=selection.demo?'Practice opens Rowan’s sample pet. No account needed.':
    count===0?'Add students before sharing this code.':
    hasPassword===false?'Set a class password before students scan.':
    hasPassword===true?'Students need the class password and their own four-digit PIN. Give each PIN privately.':
    'Before sharing, check the class password and PINs in Private access. Give each PIN privately.';
 }
 if(!demo&&!code){
  const field=el('label','select','Class for this code'),picker=el('select','picker');
  picker.add(new Option('All classes · enter code manually',''));
  for(const c of list)picker.add(new Option(c,c));
  picker.add(new Option('Practice only','practice'));
  picker.onchange=()=>{selection={code:picker.value==='practice'?'':picker.value,demo:picker.value==='practice'};change()};
  field.append(picker);right.append(field)
 }
 function hideLarge(){
  showing=false;large.replaceChildren();large.hidden=true;main.hidden=false;
  dlg.classList.remove('sq-expanded');
  if(document.fullscreenElement===dlg)document.exitFullscreen().catch(()=>{});
  enlarge.focus()
 }
 const enlarge=button('Show large QR',()=>{
  showing=true;main.hidden=true;large.hidden=false;dlg.classList.add('sq-expanded');
  renderPoster(large,selection);const back=button('Back to sharing',hideLarge,'back');large.append(back);back.focus()
 },'primary');
 if(onProject){
  const project=button('Project QR',()=>{
   if(sent){
    onProject(false);sent=false;project.textContent='Project QR';message.textContent='QR removed from the display.'
   }else{
    sent=!!onProject(true);
    project.textContent=sent?'Stop projecting QR':'Project QR';
    message.textContent=sent?'The QR is on the student display. Closing this panel restores the class view.':'Pop-up blocked. Use Show large QR on this screen.'
   }
  },'primary');
  tools.append(project)
 }
 tools.append(enlarge);
 const copy=button('Copy link',async()=>{
  try{await navigator.clipboard.writeText(url.value);message.textContent='Student link copied.'}
  catch{url.focus();url.select();message.textContent='Select and copy the address above.'}
 });
 secondary.append(copy,button('Save PNG',()=>save(selection,message)));
 const small=el('div','links');small.append(poster,open);
 right.append(note);
 if(onSetup)right.append(button(count===0?'Add students':'Check private access',()=>{finish();onSetup()},'setup'));
 right.append(tools,url,secondary,small,message);
 body.append(left,right);main.append(header,body);
 const privacy=el('p','privacy','The QR contains only the student address and class code. Keep passwords and PINs off the screen.');
 if(!demo)main.append(privacy);
 large.hidden=true;dlg.append(main,large);change();
 function finish(){
  if(removed)return;
  removed=true;
  window.removeEventListener('hashchange',finish);window.removeEventListener('pagehide',finish);
  if(sent)onProject?.(false);
  dlg.close();dlg.remove()
 }
 window.addEventListener('hashchange',finish);window.addEventListener('pagehide',finish);
 dlg.oncancel=e=>{e.preventDefault();showing?hideLarge():finish()};
 dlg.onclose=finish;document.body.append(dlg);dlg.showModal()
}
export function posterPage(root){
 const sel=parseScan(location.hash);
 if(sel.invalid){root.textContent='Check the class code and reopen Student QR.';return}
 renderPoster(root,sel);
 const bar=el('div','posterControls');
 const full=button('Full screen',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}
  catch{full.hidden=true}
 });
 const sync=()=>full.textContent=document.fullscreenElement?'Exit full screen':'Full screen';
 if(document.fullscreenEnabled)bar.append(full);
 document.addEventListener('fullscreenchange',sync);
 bar.append(button('Print',()=>window.print()));
 root.append(bar);
 window.addEventListener('hashchange',()=>location.reload(),{once:true})
}
