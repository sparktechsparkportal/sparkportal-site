// Only display codes are allowed. The school verifies both class and student.
export const base='https://sparkportal.kr/five-lights/join.html';
export function displayCode(raw){
 const code=String(raw??'').trim().replace(/ +/g,' ').toUpperCase();
 return /^[A-Z0-9][A-Z0-9 -]{0,15}$/.test(code)?code:'';
}
export function parseScan(raw){
 if(!raw)return {code:'',demo:false};
 if(raw==='#practice')return {code:'',demo:true};
 let code='';
 try{code=displayCode(decodeURIComponent(raw.slice(1)))}catch{}
 return code?{code,demo:false}:{code:'',demo:false,invalid:true}
}
export function scanFragment({code,demo}){
 const valid=displayCode(code);
 if(demo)return '#practice';
 return valid?'#'+encodeURIComponent(valid):''
}
export const studentUrl=selection=>base+scanFragment(selection);
