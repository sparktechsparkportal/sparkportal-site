import {mount} from './school.js'
mount(document.querySelector('#screen'),{immersive:on=>document.body.classList.toggle('immersive',on),go:()=>location.replace('./#trail'),student:false})
