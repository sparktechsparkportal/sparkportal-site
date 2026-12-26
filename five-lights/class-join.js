import {missionFor} from './join-prompts.js?v=220'
const node=(tag,content,style='')=>{
 const n=document.createElement(tag)
 n.textContent=content;n.style.cssText=style;return n
}
const control='box-sizing:border-box;display:block;min-width:0;width:100%;font:inherit;font-weight:800;min-height:48px;padding:10px;border-radius:14px;color:#16213c;background:#ffdb84;border:1px solid #ffeeb7;cursor:pointer'
function button(title,action,quiet=false){
 const b=node('button',title,control+(quiet?';background:#233e66;color:white;border-color:#7897bd':''));b.type='button';b.onclick=action;return b
}
export function classJoin(host,initial=''){
 const box=node('section','','display:grid;grid-template-columns:minmax(0,1fr);text-align:center;gap:12px;align-content:center;overflow-wrap:anywhere;font-size:17px;color:white')
 host.replaceChildren(box)
 function gate(error=''){
  const lbl=node('label','Enter your teacher’s 5-digit activity code.','font-weight:700')
  const input=node('input','',control+';background:white;font-size:24px;text-align:center;letter-spacing:.18em;cursor:text;margin-top:9px')
  Object.assign(input,{type:'text',inputMode:'numeric',autoComplete:'off',maxLength:5,placeholder:'12345'})
  lbl.append(input)
  const msg=node('div',error,'font-weight:700;color:#ffdfaf')
  msg.setAttribute('role','alert')
  const start=()=>open(input.value.trim())
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();start()}}
  box.replaceChildren(lbl,button('Join activity',start),node('small','Use your voice with a partner. Keep your PIN private.','color:#d1e6ff'),msg)
  if(error)input.focus()
 }
 function open(code){
  const m=missionFor(code)
  if(!m){gate('Check the five digits with your teacher.');return}
  let step=0
  function render(){
   const end=step===m.steps.length
   const heading=node('strong',end?'Ready to share!':m.title,'font-size:1.35em;line-height:1.2')
   heading.tabIndex=-1
   const prompt=node('p',end?'Tell your class one idea you heard.':m.steps[step],'font-weight:700;font-size:1.15em;line-height:1.35;text-wrap:balance;margin:0')
   const status=node('small',m.label+'  •  '+code+'   /   '+(end?'Together':(step+1)+' of 3'),'color:#ffdc8c;font-weight:800')
   const foot=node('div','','display:flex;gap:8px')
   if(step)foot.append(button('Back',()=>{step--;render()},true))
   foot.append(button(end?'Swap roles':step===2?'Finish':'Next',()=>{step=end?0:step+1;render()}))
   box.replaceChildren(status,heading,prompt,node('small',end?'Your teacher awards XP in class.':'Move on when your teacher says so.','color:#c6ddff'),foot,button('Change code',()=>gate(),true))
   heading.focus({preventScroll:true})
  }
  render()
 }
 if(initial)open(initial);else gate()
}
