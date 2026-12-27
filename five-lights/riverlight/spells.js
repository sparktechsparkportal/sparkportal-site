// DOM particles exist only for the duration of a successful spoken turn.
const reduce=()=>document.body.classList.contains('au-lite')||matchMedia('(prefers-reduced-motion:reduce)').matches
function particle(name,x,y,frames,opts){
 const node=document.createElement('i')
 node.className=name;node.ariaHidden='true'
 node.style.left=x+'px';node.style.top=y+'px'
 document.body.append(node)
 const anim=node.animate(frames,{...opts,fill:'both'})
 anim.onfinish=anim.oncancel=()=>node.remove()
}
export function light(origin,dest,full){
 if(reduce()||!dest||!origin)return
 const end=dest.getBoundingClientRect()
 const x=origin.x+origin.width*.45,y=origin.y+origin.height/2
 const dx=end.x+end.width/2-x,dy=end.y+end.height/2-y
 for(let i=0;i<12;i++){
  const bend=(i%3-1)*10
  particle('rl-meteor',x,y,[{transform:'scale(0)',opacity:0},{transform:`translate(${dx*.5+bend}px,${dy*.5-82+bend}px) scale(${1-i/15})`,opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.4)`,opacity:0}],{duration:520,delay:i*22,easing:'ease-out'})
 }
 if(full)dest.parentElement.animate([{filter:'brightness(1)'},{filter:'brightness(1.9)'},{filter:'brightness(1)'}],{duration:780,delay:370})
}
export function lanterns(){
 if(reduce())return
 for(let i=0;i<18;i++){
  const x=Math.random()*innerWidth
  const drift=(Math.random()-.5)*136
  particle('rl-glory',x,innerHeight+20,[{transform:'scale(.4)',opacity:0},{transform:`translate(${drift/2}px,-45vh) rotate(7deg) scale(${.5+Math.random()})`,opacity:1},{transform:`translate(${drift}px,-105vh) rotate(-10deg) scale(.45)`,opacity:0}],{duration:2400+Math.random()*1500,delay:i*100,easing:'ease-out'})
 }
}
