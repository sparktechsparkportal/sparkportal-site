// Only teacher-authorized requests supplied by the mounted board reach the school.
const presets=[
 ['Full sentence',1,'🗣️'],['Used a new word',1,'💡'],['Text evidence',2,'📖'],['Homework complete',2,'📚'],
 ['Helped a classmate',1,'🤝'],['Careful listening',1,'👂'],['Self-correction',1,'✏️'],['Brave first try',1,'⭐'],
 ['Thoughtful question',2,'🙋'],['Clear explanation',2,'🎯'],['Great teamwork',2,'🙌'],['Revision complete',3,'🌟'],
 ['Off task',-1,'💬'],['Interrupting',-1,'🔇'],['Missing materials',-1,'📭'],['Unfinished homework',-1,'📚'],
 ['Phone out',-1,'📵'],['Unkind words',-2,'⚠️'],['Unsafe behavior',-2,'🚫'],['Repeated disruption',-2,'⚠️']
]
export function lessonTools(ui){
 const {node,box,btn,row,text,input,field,modal,form,work,status,request,fetchData,refresh,active,signed,close,board,demo,read}=ui
 function pointEditor(minus=false){
  const {data}=read(),list=data.behaviours.filter(b=>active(b)&&(b.points<0)===minus)
  const tabs=box('switch',btn('+ Give points',()=>pointEditor(false),minus?'btn':'primary'),btn('− Take points',()=>pointEditor(true),minus?'primary':'btn'))
  const ideas=presets.filter(([label,n])=>(n<0)===minus&&!list.some(b=>b.label.toLowerCase()===label.toLowerCase()))
  const buttons=box('choices',...list.map(b=>btn(row(b.label,node('strong','',signed(b.points))),()=>reason(b),minus?'minus':'plus')))
  const more=box('chips',...ideas.map(([label,points,icon])=>btn(label+' '+signed(points),()=>reason({label,points,icon}))))
  modal('Edit reasons',tabs,text(demo?'Practice only. Choose a reason to edit it.':'These reasons apply across your classes. Past awards keep their values.'),
    btn(minus?'New deduction':'New reward',()=>reason({label:'',points:minus?-1:1}),'gold'),buttons,
    ...(ideas.length?[node('h3','','Add a suggested reason'),more]:[]))
 }
 function reason(b){
  const {data}=read(),minus=b.points<0,editing=!!b.behaviourId,name=input({required:true,maxLength:40,value:b.label,placeholder:minus?'e.g. Interrupting':'e.g. Gave an example',autocomplete:'off'})
  const values=node('select','field')
  for(let i=1;i<=5;i++)values.add(new Option(signed(minus?-i:i)+' Sparkle'+(i===1?'':'s'),String(minus?-i:i)))
  values.value=String(b.points)
  const back=()=>pointEditor(minus)
  const controls=row(btn('Back',back))
  if(editing)controls.append(btn('Remove reason',()=>modal('Remove this reason?',text('Remove “'+b.label+'” from the choices in all classes? Past entries will stay in the record.'),row(btn('Cancel',()=>reason(b)),btn('Remove reason',()=>work(async()=>{
    const result=await request('RemoveBehaviour',{behaviourId:b.behaviourId})
    data.behaviours=result.behaviours;back()
  }),'minus'))),'minus'))
  form((editing?'Edit ':'New ')+(minus?'deduction':'reward'),[field('Reason',name),field('Value',values),controls],editing?'Save changes':'Add reason',()=>{
   const label=name.value.trim().replace(/\s+/g,' '),points=Number(values.value)
   if(!label||/[<>\x00-\x1f]/.test(label)||!Number.isInteger(points)||!points||Math.abs(points)>5||(points<0)!==minus)return status('Choose a valid name and a value of 1 to 5.',true)
   if(data.behaviours.some(r=>active(r)&&r.behaviourId!==b.behaviourId&&r.label.toLowerCase()===label.toLowerCase()&&(r.points<0)===minus))return status('This reason already exists.',true)
   work(async()=>{
    const result=await request('SaveBehaviour',{behaviourId:b.behaviourId,label,points,icon:b.icon||(minus?'💬':'⭐')})
    data.behaviours=result.behaviours;back();status('Saved '+label+' '+signed(points)+'.')
   })
  })
 }
 function editClass(){
  const {cls}=read(),code=input({required:true,maxLength:16,value:cls.code}),name=input({maxLength:30,value:cls.name||'',placeholder:'Optional class name'})
  form('Edit class',[field('Class code',code),field('Class name',name),text('Changing the code changes the student link. Print a new QR after a code change. Class members and their points stay together.')],'Save class',()=>{
   const next=code.value.trim().toUpperCase(),title=name.value.trim()
   if(!/^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(next)||/[<>\x00-\x1f]/.test(title))return status('Use letters, digits, spaces and hyphens for the code.',true)
   const apply=()=>work(async()=>{
    await request('SaveClass',{classId:cls.classId,code:next,name:title})
    await refresh(cls.classId,null,next===cls.code?'Class saved.':'Code changed. Use Student QR for updated cards.')
   })
   if(next!==cls.code)modal('Change the student link?',text(cls.code+' will become '+next+'. Older class codes will stop working.'),row(btn('Cancel',editClass),btn('Change code',apply,'gold')))
   else apply()
  })
 }
 const minimal=({studentId,name,creature,active:enabled})=>({studentId,name,creature,active:enabled!==false})
 const signature=roster=>JSON.stringify(roster.map(minimal))
 function roster(focusId){
  const {cls}=read(),prior=cls.students.map(minimal),rows=prior.map(r=>({...r})),list=box('roll'),head=text(''),changes=text('')
  const fields=[],switches=[]
  function totals(){
   const n=rows.filter(active).length
   head.textContent=n+' active · '+(rows.length-n)+' archived'
   switches.forEach((b,i)=>{b.textContent=rows[i].active?'Archive':'Restore';b.parentElement.classList.toggle('tb-archived',!rows[i].active)})
  }
  rows.forEach((s,i)=>{
   const f=input({value:s.name,maxLength:24,required:true,autocomplete:'off'})
   f.setAttribute('aria-label','Display name for '+s.name)
   fields.push(f)
   const move=btn('',()=>{s.active=!s.active;totals()})
   switches.push(move)
   list.append(box('roll-row',f,move))
  })
  totals()
  function open(){
   form('Edit students',[head,text('Change display names or archive pupils who have left. Archiving stops class access and keeps their points and pets. Restore them here.'),list,changes],'Review changes',review)
   const at=rows.findIndex(s=>s.studentId===focusId);if(at>=0)fields[at].focus()
  }
  function review(){
   const labels=new Set(),updates=[]
   for(const [i,s] of rows.entries()){
    const before=prior[i],label=fields[i].value.trim().replace(/\s+/g,' ')
    if(!label||label.length>24||/[<>\x00-\x1f]/.test(label)){fields[i].focus();return status('Enter a valid display name of up to 24 characters.',true)}
    if(labels.has(label.toLowerCase()))return status('Use an initial to distinguish duplicate names.',true)
    labels.add(label.toLowerCase());s.name=label
    if(label!==before.name)updates.push('Rename '+before.name+' to '+label)
    if(before.active!==s.active)updates.push((s.active?'Restore ':'Archive ')+label)
   }
   if(rows.filter(active).length>60)return status('Keep up to 60 active students.',true)
   if(!updates.length)return status('No changes yet.')
   modal('Review '+cls.code,head,...updates.map(text),row(btn('Back',open),btn('Save changes',()=>work(async()=>{
    const current=(await fetchData(cls.classId)).cls
    if(signature(current.students)!==signature(prior))return modal('Roster changed',text('Someone updated this class. Refresh before editing.'),btn('Refresh',()=>ui.load(cls.classId)))
    await request('SaveStudents',{classId:cls.classId,students:rows})
    await refresh(cls.classId,null,'Student list updated.')
   }),'gold')))
  }
  open()
 }
 return {pointEditor,editClass,roster}
}
