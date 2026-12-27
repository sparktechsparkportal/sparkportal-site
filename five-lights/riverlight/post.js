import {encodePass} from './pass.js'
import {qrMatrix} from '../qr.js'
import {isSolved} from './mission.js'

export function homeURL(p,seat,roster,week){
 const url=new URL('./phone.html',location.href)
 url.hash=encodePass(p,seat,roster,week,isSolved())
 return url
}
export function drawQR(url){
 const modules=qrMatrix(url.href),width=modules.length+8
 const code=document.createElement('canvas')
 code.width=code.height=width*8
 code.setAttribute('role','img')
 code.setAttribute('aria-label','Take-home QR code')
 const pen=code.getContext('2d')
 pen.fillStyle='#fff';pen.fillRect(0,0,code.width,code.height)
 pen.fillStyle='#091b31'
 modules.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)pen.fillRect((x+4)*8,(y+4)*8,8,8)}))
 return code
}
