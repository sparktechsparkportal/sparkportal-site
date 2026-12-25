// Each call returns a complete illustration. Its paint servers travel with it
// when a projector window adopts the SVG. All paths and palettes are local.
const ns='http://www.w3.org/2000/svg'
let serial=0
const uid=Math.random().toString(36).slice(2,9)
const pair=motif=>motif+'<g transform="translate(440) scale(-1 1)">'+motif+'</g>'
const mirror=motif=>motif+'<g transform="translate(120) scale(-1 1)">'+motif+'</g>'
const place=(x,y,s,angle,content)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+s+')">'+content+'</g>'
const stop=(color,i,colors)=>{
  const [rgb,opacity='1']=color.split(':')
  return '<stop offset="'+(i/(colors.length-1))+'" stop-color="#'+rgb+'" stop-opacity="'+opacity+'"/>'
}
const paint=(id,colors,coords='x2="0%" y2="100%"')=>{
  const tag=coords.startsWith('c')?'radialGradient':'linearGradient'
  return '<'+tag+' id="@'+id+'" '+coords+'>'+colors.split(' ').map(stop).join('')+'</'+tag+'>'
}
const across='x2="100%" y2="0%"',slant='x2="85%" y2="100%"',center='cx="50%" cy="50%" r="50%"'
const metal=()=>[
  paint('gold','ffffcc ffd966 f79b20 ce5311 76301c'),
  paint('rim','ffffed fff892 ffb936 f2821b c45618 ed9733 ffd45c'),
  paint('shine','d3671b ffcf4e fffac6 ffd340 b64b16 ffbc34 ffd65c',across),
  paint('foil','fffddd ffee76 ffac26 c56113 ffe56d',slant),
  paint('burn','ffffdf:1 ffee67:.75 f8a229:.24 ff9e19:0',center),
  paint('mint','edfffb 7affdf 05dadd 0092ad 00508c'),
  paint('blue','8effff 19b9e5 2469e6 4820ae'),
  paint('rose','ffefc0 ff8781 f8255c bc165f 570e47')
].join('')
function stars(coords){
  return coords.map(([x,y,s])=>place(x,y,s,0,'<g class="wda-spark"><circle r="15" fill="url(#@burn)"/><path d="M0-12 Q1-1 9 0 Q1 1 0 12 Q-1 1-9 0 Q-1-1 0-12" fill="#fffed9"/></g>')).join('')
}
function gem(x,y,r,color='mint',angle=0){
  return place(x,y,r/10,angle,'<path d="M0-13 10 0 0 13-10 0Z" fill="url(#@'+color+')" stroke="#351837" stroke-width="1.2"/><path d="M0-13 0 0-10 0Z" fill="#fff" opacity=".7"/><path d="M0-6 5 0 0 6-5 0Z" fill="url(#@'+color+')"/><path d="M0 6 10 0 0 13Z" fill="#291861" opacity=".5"/><path d="M0-13 10 0 0 13-10 0Z" fill="none" stroke="#fff" opacity=".34"/>')
}
const key=()=>`
 <g transform="rotate(44 60 60)">
   <path d="M53 41H67V86H84V98H77V105H68V99H65V111Q65 115 59 115Q53 115 53 111Z" fill="url(#@shine)" stroke="#632347" stroke-width="3"/>
   <path d="M56 62V110M65 88H81" fill="none" stroke="#fffcd0" stroke-width="2"/>
   <path d="M48 69H71V77H48Z" fill="url(#@gold)" stroke="#863706" stroke-width="1.8"/>
   <path d="M60 0 70 20 93 24 77 41 81 64 60 53 39 64 43 41 27 24 50 20Z" fill="#b04c0b" stroke="#562044" stroke-width="3.4" stroke-linejoin="round"/>
   <path d="M60 0 70 20 93 24 76 38 80 59 60 49 40 59 44 38 27 24 50 20Z" fill="url(#@foil)" stroke="#fff7a7" stroke-width="1.6" stroke-linejoin="round"/>
   <path d="M60 32 60 2 70 20ZM60 32 40 59 44 38ZM60 32 93 24 76 38Z" fill="#f29b22"/>
   <path d="M27 24 50 20 60 32ZM60 32 70 20 93 24Z" fill="#fffedd"/>
   <circle cx="60" cy="32" r="13" fill="#a24012" stroke="#ffe37f" stroke-width="2"/>
   ${gem(60,32,9,'blue')}
 </g>`
function badgeFace(kind){
  const color=kind==='dragon'?'0b2748 134c78 15b3b3':'521b4b aa234f ff8846'
  return paint('badge',color)+`
    <circle cx="60" cy="60" r="55" stroke="#31183e" stroke-width="6" fill="url(#@shine)"/>
    <circle cx="60" cy="59" r="51" fill="url(#@badge)" stroke="#fff9c9" stroke-width="2"/>
    <path d="M60 11 65 43 90 21 77 50 109 47 81 65 106 79 76 77 88 100 64 80 60 108 54 80 32 101 42 76 13 80 40 64 12 47 43 51 30 21 55 43Z" fill="#fff7dd" opacity=".17"/>
    ${kind==='dragon'?place(1,1,.98,0,dragon()):bird()}
    ${stars([[14,77,.58],[102,34,.52]])}`
}
function dragon(){
  return paint('jade','c4ffdd 32f3cf 18c5cc 1376aa 123473','cx="41%" cy="25%" r="82%"')+
    paint('cream','fffee0 ffeaa0 edab5a')+`
    <g stroke-linecap="round" stroke-linejoin="round">
      ${mirror(`<path d="M40 40 Q15 27 26 3 Q28 16 51 22Z" fill="url(#@foil)" stroke="#122447" stroke-width="3"/>
        <path d="M27 12 Q29 20 39 23 M30 27 L37 27" fill="none" stroke="#ad5018" stroke-width="2"/>
        <path d="M32 44Q21 36 3 32L9 49L4 51Q10 71 33 69Z" fill="url(#@mint)" stroke="#112043" stroke-width="3"/>
        <path d="M29 51Q26 46 11 41L19 53 13 55Q17 61 28 62Z" fill="#3163a2"/>`)}
      <path d="M54 27 Q45 20 49 4 L60 13 70 2 69 17 78 14Q79 30 64 32Z" fill="url(#@mint)" stroke="#112343" stroke-width="3"/>
      <path d="M60 21C91 21 99 40 99 58C112 74 99 101 62 103C24 103 9 82 21 59C19 39 31 21 60 21Z" fill="url(#@jade)" stroke="#0e2548" stroke-width="3.5"/>
      <path d="M28 46 Q35 27 53 27" fill="none" stroke="#cefff1" stroke-width="3.2"/>
      <path d="M33 78 Q40 68 56 70Q69 65 81 74C101 91 73 103 56 101Q23 96 33 78Z" fill="url(#@cream)" stroke="#193960" stroke-width="2.2"/>
      ${mirror(`<path d="M34 46 Q39 40 46 43" fill="none" stroke="#185579" stroke-width="3"/>
        <ellipse cx="41" cy="61" rx="9.7" ry="12.8" fill="#142647"/>
        <ellipse cx="42.7" cy="68" rx="5.9" ry="3.4" fill="#2978aa"/>
        <circle cx="38.5" cy="56.5" r="4.3" fill="#fff"/>
        <circle cx="45" cy="63" r="1.9" fill="#fff"/>
        <ellipse cx="29.5" cy="74" rx="6.5" ry="3" fill="#ff9275"/>
        <path d="M49 76Q51 74 53 76" fill="none" stroke="#8a5338" stroke-width="2.6"/>`)}
      <path d="M45 83 Q60 88 75 83 Q74 98 60 98 Q50 97 45 83Z" fill="#54243d" stroke="#673046" stroke-width="2"/>
      <path d="M51 92 Q60 87 69 93Q60 101 51 92" fill="#ff7982"/>
      <path d="M49 85L55 86L52 91Z M65 86L71 85L68 91Z" fill="#fffdf0"/>
      ${gem(60,36,5.7,'gold')}
      <path d="M27 50L29 54 25 55ZM91 50L95 55 91 54Z" fill="#b8ffbb"/>
    </g>`
}
function bird(){
  return paint('feather','ffec83 ffa640 fc5f38 d72a3d 901550','cx="42%" cy="32%" r="72%"')+
  `<g stroke-linecap="round" stroke-linejoin="round">
    <path d="M44 40Q29 27 31 10L56 22Q54 11 69 2L70 21Q80 11 95 14L84 35 90 42Q105 41 113 32Q116 54 101 61L112 63Q107 81 87 88L94 94Q58 117 26 96L33 88Q11 79 8 64L19 62Q3 51 7 31Q16 42 31 42Z" fill="url(#@feather)" stroke="#482044" stroke-width="3.6"/>
    <path d="M38 32L34 16L54 28M62 22L67 9L67 23M76 28L90 17L82 34" fill="#ffdf60"/>
    <path d="M25 70 C14 45 37 25 60 25C85 25 104 46 95 70Q98 101 60 104Q21 100 25 70Z" fill="url(#@feather)" stroke="#67233d" stroke-width="2.7"/>
    <path d="M60 56Q45 40 27 46L30 56 20 58Q23 70 30 73L23 75Q30 99 60 103 Q91 99 97 75L90 73Q97 68 100 58L90 56 93 46Q74 40 60 56" fill="#fff1b7"/>
    ${mirror(`<ellipse cx="42" cy="66" rx="9.5" ry="11.7" fill="#421d41"/>
      <ellipse cx="43" cy="73" rx="6" ry="3.4" fill="#ae3760"/>
      <circle cx="39" cy="62" r="4.5" fill="white"/>
      <circle cx="45.5" cy="68" r="2" fill="white"/>
      <path d="M34 51Q38 47 46 50" fill="none" stroke="#8d2734" stroke-width="2.6"/>
      <ellipse cx="34.5" cy="79" rx="6.5" ry="3" fill="#ff8972"/>`)}
    <path d="M48 80L60 94 72 80" fill="#ff8039" stroke="#80334b" stroke-width="2.5"/>
    <path d="M48 80Q60 63 72 80L60 86Z" fill="url(#@rim)" stroke="#923c31" stroke-width="2.3"/>
    <path d="M60 29 63 36 71 37 65 42 66 50 60 46 53 50 55 42 49 37 57 36Z" fill="#fff8b0"/>
    <path d="M33 39Q45 28 55 29" stroke="#ffea93" stroke-width="3" fill="none"/>
  </g>`
}
function seal(name){
  const [colors,edge,icon]={
    ruby:['ffa791 fd4761 be1345 750536 360d30','#601536',
      '<path d="M60 22 69 48 92 31 76 56 99 60 75 66 90 89 67 73 60 98 52 73 30 89 43 66 21 60 43 54 29 30 52 47Z"/><circle cx="60" cy="60" r="15"/>'+gem(60,60,9,'rose')],
    aqua:['b9fff5 36ece1 069dbf 174182 122547','#0b3653',
      '<path d="M69 22C37 33 49 81 89 66Q85 97 50 91Q23 83 27 52Q33 26 69 22Z"/><path d="M80 26Q81 41 94 44Q81 46 80 60Q77 46 64 44Q78 42 80 26Z"/>'],
    violet:['ffc5ff e48cff 8e42d6 5c228e 2b165d','#451865',
      '<path d="M27 42 45 54 60 28 75 54 93 42 83 76H37Z"/><path d="M38 80H82V87H38Z"/><circle cx="26" cy="39" r="5"/><circle cx="60" cy="25" r="5"/><circle cx="94" cy="39" r="5"/>'+gem(60,61,8,'blue')]
  }[name]
  const wax='M61 6Q79-1 92 13Q109 14 110 35Q124 52 114 68Q121 85 104 95Q101 110 81 108Q68 121 49 113Q29 119 19 101Q1 95 8 74Q-3 61 6 44Q2 22 24 19Q34 2 49 9Z'
  return paint('wax',colors,'cx="33%" cy="14%" r="89%"')+`
    <path d="${wax}" fill="${edge}" stroke="${edge}" stroke-width="3.5" transform="translate(0 2)"/>
    <path d="${wax}" fill="url(#@wax)" stroke="#fff2c3" stroke-opacity=".5" stroke-width="1.3"/>
    <circle cx="60" cy="60" r="48" stroke="${edge}" stroke-width="3" fill="url(#@wax)"/>
    <circle cx="60" cy="60" r="43" fill="none" stroke="url(#@rim)" stroke-width="2.4"/>
    <circle cx="60" cy="60" r="39" fill="none" stroke="#ffe298" opacity=".74" stroke-width="1.4" stroke-dasharray="1 5"/>
    <g fill="url(#@foil)" stroke="${edge}" stroke-width="2" stroke-linejoin="round">${icon}</g>
    <path d="M24 28Q34 17 48 15 M97 92Q91 99 80 102" stroke="white" stroke-opacity=".72" stroke-width="2.75" stroke-linecap="round" fill="none"/>
    ${stars([[23,24,.82],[101,82,.47]])}`
}
function sky(open){
  const motes=Array.from({length:29},(_,i)=>'<circle cx="'+(29+((i*77)%373))+'" cy="'+(22+(37*i%202))+'" r="'+(i%3*.5+.7)+'"/>').join('')
  const rays=Array.from({length:21},(_,i)=>place(220,147,1,(i-10)*8.8,'<path d="M0 0 -8 -138 7 -138Z" fill="url(#@ray)"/>')).join('')
  return paint('halo',open?'ffffab:1 ffa416:.85 f65c4b:.27 f13589:0':'3ffefa:.98 2bdafe:.42 316ee5:.38 5a54e5:0',center)+
    paint('ray',open?'fff77d:0 fffc98:.65 fff8a2:.1':'89faff:0 71f8fc:.43 86fdf6:.07')+`
    <ellipse cx="220" cy="150" rx="219" ry="149" fill="url(#@halo)" class="wda-glow"/>
    <g fill="none" stroke="#9cffff" opacity=".45">
      <ellipse cx="220" cy="150" rx="184" ry="73" transform="rotate(-18 220 150)" stroke-dasharray="1 6"/>
      <ellipse cx="220" cy="150" rx="182" ry="67" transform="rotate(-18 220 150)"/>
      <circle cx="220" cy="150" r="121" stroke-dasharray="22 8 3 8"/>
      <circle cx="220" cy="150" r="115"/>
    </g>
    <g>${rays}</g>
    <g fill="#f5ffe3" opacity=".85">${motes}</g>
    ${stars([[74,100,.82],[52,170,1.1],[118,56,.9],[161,31,.65],[46,121,.43],[392,123,.7],[378,191,.56],[351,90,.52],[381,60,.85]])}`
}
function base(){
  const shard='<path d="M0-48 13-25 9 0 -7 0 -13-24Z" fill="url(#@blue)" stroke="#103054" stroke-width="2"/><path d="M0-48 3-23 -13-24Z" fill="#b7ffff"/><path d="M-13-24 3-23 1 0 -7 0Z" fill="#89fafb" opacity=".5"/><path d="M0-48 13-25 3-23 1 0" fill="#3869d8" opacity=".46"/>'
  return `
    <ellipse cx="220" cy="268" rx="182" ry="20" fill="#07142f" opacity=".58"/>
    <path d="M61 237L110 214H330L379 237 372 261 310 282H130L68 261Z" fill="url(#@obsidian)" stroke="#0d1230" stroke-width="5"/>
    <path d="M61 237L110 214H330L379 237 310 262H130Z" fill="url(#@tide)" stroke="url(#@rim)" stroke-width="4"/>
    <path d="M68 251L130 275H310L372 251" fill="none" stroke="#37d3df" stroke-width="2"/>
    <path d="M171 263H269L253 275H187Z" fill="url(#@foil)" stroke="#1d1941" stroke-width="2"/>
    <path d="M197 266H243L234 272H206Z" fill="#252153"/>
    ${gem(220,269,9,'mint',90)}
    ${pair(`<path d="M79 243 101 249 110 239 124 252" stroke="#292550" fill="none"/>
      ${place(71,237,1.14,-17,shard)}${place(83,241,.94,13,shard)}${place(62,239,.62,-55,shard)}
      ${gem(109,262,5,'blue',24)}`)}`
}
function lid(open){
  const cap='M99 146Q98 88 147 74Q220 51 293 74Q342 88 341 146Z'
  if(open)return `<path d="${cap}" fill="url(#@shine)" stroke="#181334" stroke-width="5" transform="translate(0 -13)"/>
    <path d="M110 135Q110 79 151 69Q220 47 289 69Q330 79 330 135Z" stroke="#632045" stroke-width="3" fill="url(#@rose)"/>
    <path d="M117 135Q118 87 153 76Q220 55 287 76Q322 87 323 135Z" fill="#761838" stroke="#f6973f" stroke-width="2"/>
    <path d="M90 151L104 122H336L350 151Z" fill="url(#@shine)" stroke="#291942" stroke-width="4"/>
    <path d="M102 149L112 130H328L338 149Z" fill="#9b3926"/>`
  return `
    <path d="${cap}" fill="url(#@tide)" stroke="#171632" stroke-width="6"/>
    <path d="M101 125Q100 90 147 74Q220 51 293 74Q340 90 339 125" fill="none" stroke="url(#@shine)" stroke-width="7"/>
    <path d="M147 105Q220 77 293 105 M142 126Q220 101 298 126" stroke="#053a5c" fill="none" stroke-width="2"/>
    <path d="M147 108Q220 80 293 108 M142 129Q220 104 298 129" stroke="#45e3db" fill="none" opacity=".62" stroke-width="1.6"/>
    ${pair(`<path d="M103 138Q106 86 153 70Q118 96 121 139Z" fill="url(#@rim)" stroke="#572642" stroke-width="2"/>
      <path d="M128 142C125 93 145 75 154 69L177 65C158 80 153 106 155 141Z" fill="url(#@shine)" stroke="#632b28" stroke-width="2.5"/>
      <path d="M134 136Q132 89 159 72" fill="none" stroke="#fffaab" stroke-width="2.3"/>
      ${gem(143,115,7,'rose',6)}
      <path d="M166 130Q191 124 202 108Q201 118 191 126L212 124M183 86Q205 78 217 78" fill="none" stroke="#e4f9a7" stroke-linecap="round" stroke-width="2"/>
      <path d="M167 116L192 72 211 70 188 111Z" fill="#cefffe" opacity=".21"/>`)}
    ${gem(220,90,10,'mint')}`
}
function treasure(){
  return `<g class="wda-glow"><ellipse cx="220" cy="117" rx="138" ry="105" fill="url(#@burn)"/></g>
    <g class="wda-pop">${pair(`<g class="wda-wing"><path d="M199 123Q160 60 122 88Q145 99 129 114Q157 110 150 131Q172 120 199 142Z" fill="url(#@mint)" stroke="#123654" stroke-width="3"/>
      <path d="M185 126Q160 90 136 90Q158 96 140 108Q158 107 156 122Q169 115 185 126Z" fill="#2e6ebe"/>
      <path d="M154 105L187 126" stroke="#1dd1da" stroke-width="3"/></g>`)}
      <path d="M173 151Q182 74 220 86Q258 74 267 151" fill="url(#@mint)" stroke="#113155" stroke-width="3"/>
      <ellipse cx="220" cy="134" rx="29" ry="24" fill="url(#@gold)"/>
      ${place(153,12,1.06,-4,dragon())}
      ${pair(`<ellipse cx="175" cy="133" rx="16" ry="12" fill="url(#@mint)" stroke="#123456" stroke-width="2.5"/>
        <path d="M171 129L170 139 M178 129L177 139" stroke="#15788e" stroke-width="2"/>`)}
    </g>
    ${pair(`<path d="M97 153L116 132H124L136 124 151 131 166 153Z" fill="url(#@rim)" stroke="#68311f" stroke-width="2"/>
      ${gem(135,134,10,'rose',-24)}${gem(151,144,7,'blue',5)}`)}
    <g class="wda-drift">
      ${gem(93,86,10,'rose',-16)}${gem(134,38,8,'mint',-22)}${gem(345,80,10,'blue',17)}${gem(295,39,7,'rose',22)}
      ${place(57,136,.55,-28,coin())}${place(365,122,.72,25,coin())}${place(324,52,.43,24,coin())}
    </g>`
}
const coin=()=>'<ellipse rx="20" ry="22" fill="url(#@gold)" stroke="#873f18" stroke-width="2"/><ellipse rx="15" ry="17" stroke="#fff7b1" stroke-width="2.5" fill="url(#@rim)"/><path d="M0-11L4-4 10 0 4 4 0 11-4 4-10 0-4-4Z" fill="#ffed8a" stroke="#be6116"/>'
function trunk(open){
  return `
    ${pair('<ellipse cx="99" cy="184" rx="14" ry="21" fill="none" stroke="#2e1742" stroke-width="14"/><ellipse cx="99" cy="184" rx="14" ry="21" fill="none" stroke="url(#@rim)" stroke-width="8"/>')}
    <path d="M98 155H342L332 241Q220 256 108 241Z" fill="url(#@tide)" stroke="#161834" stroke-width="6"/>
    <path d="M103 186Q220 198 337 186 M106 209Q220 221 334 209" stroke="#0c3954" fill="none" stroke-width="3"/>
    <path d="M103 188Q220 200 337 188 M106 211Q220 223 334 211" stroke="#63e2cc" fill="none" opacity=".44" stroke-width="1.8"/>
    <path d="M104 225Q220 241 336 225V241Q220 257 104 241Z" stroke="#361833" fill="url(#@rim)" stroke-width="3"/>
    ${pair(`<path d="M96 153H113L121 241H105Z" fill="url(#@shine)" stroke="#451c36" stroke-width="2"/>
      <path d="M127 153H155L161 244H133Z" fill="url(#@shine)" stroke="#411b38" stroke-width="3"/>
      <path d="M135 169L139 231 M109 174L113 220" stroke="#fff4a7" stroke-width="2.5"/>
      <path d="M155 174L182 177 169 188 165 182 170 184 M165 219Q179 218 181 206L193 225Z" fill="none" stroke="#a9f5bb" stroke-width="1.9"/>
      <path d="M103 221H120L130 234 160 235 166 247 116 251 104 242Z" fill="url(#@rim)" stroke="#582334" stroke-width="2.5"/>
      <circle cx="118" cy="239" r="4" fill="#803515" stroke="#fff69b"/>
      <path d="M131 199L144 181 159 199 145 217Z" fill="url(#@gold)" stroke="#893515" stroke-width="2"/>
      ${gem(145,199,8,'rose')}
      <circle cx="348" cy="173" r="5" fill="url(#@rim)" stroke="#642b23" stroke-width="2"/>`)}
    <path d="M94 139Q220 131 346 139L345 163Q220 174 95 163Z" fill="url(#@rim)" stroke="#3c1933" stroke-width="4"/>
    <path d="M96 154Q220 159 344 154" fill="none" stroke="#8c3a1a" stroke-width="4"/>
    <path d="M96 151Q220 156 344 151 M101 142Q220 135 339 142" fill="none" stroke="#ffffd9" stroke-width="3"/>
    ${pair('<path d="M122 137H161V165L143 177 124 166Z" stroke="#62282b" fill="url(#@rim)" stroke-width="2"/><circle cx="143" cy="151" r="7" stroke="#feec97" fill="url(#@foil)" stroke-width="2"/>')}
    <g transform="translate(220 175)">
      <circle r="45" fill="#073753" opacity=".74" transform="translate(0 5)"/>
      <path d="M0 ${open?-50:-64}L19-34 45-45 37-16 63 0 35 14 43 41 16 32 0 60-16 32-43 41-35 14-63 0-37-16-45-45-19-34Z" fill="url(#@foil)" stroke="#69233a" stroke-width="3"/>
      <path d="M0 ${open?-50:-64}V0L-19-34ZM0 0L-37-16-63 0ZM0 0L35 14 63 0ZM0 0L16 32 0 60Z" fill="#fffec0"/>
      <path d="M0 ${open?-50:-64}V0L19-34ZM0 0L37-16 63 0ZM0 0L-35 14-63 0ZM0 0L-16 32 0 60Z" fill="#dc6815"/>
      <circle r="37" fill="url(#@rim)" stroke="#8e3c21" stroke-width="2"/>
      <circle r="30" fill="url(#@obsidian)" stroke="#fffcc7" stroke-width="2.2"/>
      <circle r="26" fill="#163d6a" stroke="#45ffe6" stroke-width="1.7" stroke-dasharray="1.4 4"/>
      <path d="M0-27L8-10 27-8 13 5 16 24 0 16-16 24-13 5-27-8-8-10Z" fill="url(#@foil)" stroke="#fffaab" stroke-width="1.6"/>
      <path d="M-3 3A7 7 0 1 1 3 3L6 12H-6Z" fill="#150e31" stroke="#bf721b" stroke-width="1.7"/>
    </g>
    ${pair(place(82,254,.45,-13,coin())+place(99,257,.57,23,coin())+gem(120,266,8,'mint',-28))}
    ${stars([[118,138,1.18],[147,87,.65],[255,147,.86],[285,231,.8],[325,165,.74],[195,264,.6],[75,221,.66],[359,201,.49]])}`
}
function scene(open){
  return paint('tide','80fff3 26c6c3 077e96 045375 0d2853')+
    paint('obsidian','202652 101434 264b79 1b1647')+
    sky(open)+base()+lid(open)+(open?treasure():'')+trunk(open)+
    (open?stars([[143,61,.81],[281,32,.84],[236,129,.46],[315,105,1.16]]):`
      <g class="wda-drift">
        <path d="M217 90Q224 49 292 41Q225 42 209 82" fill="none" stroke="#fff49f" stroke-width="1.4" stroke-dasharray="1 5"/>
        <ellipse cx="290" cy="56" rx="74" ry="55" fill="url(#@burn)" class="wda-glow"/>
        ${place(235,4,.94,0,key())}${stars([[312,16,.71],[236,64,.7],[214,41,.88],[323,51,.6]])}
      </g>`)
}
export function art(name){
  const svg=document.createElementNS(ns,'svg')
  const large=name==='vault'||name==='open'
  const content=large?scene(name==='open'):name==='dragon'||name==='bird'?badgeFace(name):
    name==='key'?key():['ruby','aqua','violet'].includes(name)?seal(name):''
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('focusable','false')
  svg.setAttribute('class','wda-art')
  svg.setAttribute('viewBox',large?'0 0 440 300':'0 0 120 120')
  const prefix='wda-'+uid+'-'+(++serial)+'-'
  svg.innerHTML=('<defs>'+metal()+'</defs><g stroke-linejoin="round" stroke-linecap="round">'+content+'</g>').replaceAll('@',prefix)
  return svg
}
