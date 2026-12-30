// A numbered practice class and the verified school register share the same chooser.
// Never pass keys or personal data to the DOM. Targets are indices for this view only.
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function bonusForm({popup,names,reasons,title,send,practice=false}){
 const qty=n=>'+'+n
 const choices=[1,5,10]
 popup('Give Sparkles',`<form class="bonus-form" autocomplete="off">
 <p class="bonus-class">${escape(title)} · ${practice?'Practice only':'School record'}</p>
 <div class="bonus-top"><b>Who gets them?</b><button type="button" data-everyone>Clear all</button></div>
 <div class="bonus-list">${names.map((n,i)=>`<label><input type="checkbox" name="target" value="${i}" checked><span>${escape(n)}</span></label>`).join('')}</div>
 <label class="bonus-amount" for="bonus-number">Sparkles per student</label>
 <div class="bonus-presets">${choices.map(n=>`<button type="button" data-amount="${n}" aria-pressed="${n===1}">${qty(n)}</button>`).join('')}
 <input name="amount" id="bonus-number" type="number" min="1" max="10" step="1" required inputmode="numeric" placeholder="1–10" value="1"></div>
 ${practice?'':`<label class="bonus-amount" for="bonus-why">Reason</label><select id="bonus-why" name="reason" required><option value="">Choose a reason</option>${reasons.map((r,i)=>`<option value="${i}">${escape(r.label)}</option>`).join('')}</select>`}
 <p class="bonus-note">${practice?'Only these practice seats will change.':'Check attendance before saving. Each Sparkle is recorded separately.'}</p>
 <button type="submit" class="au-primary" disabled>Give Sparkles</button>
 </form>`)
 const form=document.querySelector('dialog[open] form.bonus-form')
 const number=form.elements.amount,why=form.elements.reason,submit=form.querySelector('[type=submit]')
 const inputs=[...form.querySelectorAll('[name=target]')],all=form.querySelector('[data-everyone]')
 const targets=()=>inputs.flatMap((x,i)=>x.checked?[i]:[])
 const presets=[...form.querySelectorAll('[data-amount]')]
 const sync=()=>{
  const n=targets().length,a=number.valueAsNumber
  for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.amount===a))
  all.textContent=n===inputs.length?'Clear all':'Select all'
  submit.disabled=!n||!number.validity.valid||(!practice&&!reasons[why.value])
  submit.textContent=!n?'Choose a student':!number.validity.valid?'Choose 1–10 Sparkles':
   `Give ${a} Sparkle${a===1?'':'s'}${n>1?' each':''} · ${n} ${practice?'seat':'student'}${n===1?'':'s'}`
 }
 for(const b of presets)b.onclick=()=>{number.value=b.dataset.amount;sync()}
 all.onclick=()=>{const value=targets().length!==inputs.length;for(const x of inputs)x.checked=value;sync()}
 form.oninput=form.onchange=sync
 form.onsubmit=e=>{
  e.preventDefault()
  if(!form.isConnected||document.hidden||submit.disabled)return
  sync()
  if(submit.disabled)return
  submit.disabled=true
  send(targets(),number.valueAsNumber,practice?null:reasons[why.value])
 }
 sync()
}
