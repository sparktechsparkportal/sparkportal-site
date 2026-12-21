// School actions go to the portal. Its own sign-in and roster rules apply.
const school = 'https://sparkportal.kr/';
// The Points hash route can leave the main panel empty before the Teacher role signs in.
const board = school + '?live=1';
const pupils = school + 'sparkade/';
const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const arrow = svg('<path d="M4 12h15m-6-6 6 6-6 6"/>');
const people = svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2ZM16 5a3 3 0 0 1 0 6m2 2a5.5 5.5 0 0 1 4 5.5V20h-3"/>');
const tv = svg('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>');
const addPerson = svg('<circle cx="8" cy="8" r="3.5"/><path d="M2 20v-1a6 6 0 0 1 12 0v1M15 10h7m-3.5-3.5v7"/>');
const addClass = svg('<path d="M3 21V8l8-5 8 5v3M3 21h10m-6-1v-6h4v6m4-3h7m-3.5-3.5v7"/><circle cx="11" cy="9" r="1"/>');
export function schoolDoors(I) {
 return `<div class="schoolFront">
   <div class="welcomeArt" aria-hidden="true">
    <canvas class="friends"></canvas><canvas class="friends"></canvas>
   </div>
   <section class="schoolBook" aria-labelledby="schoolName">
    <h1 id="schoolName"><img src="assets/wordmark.webp" alt="SPARKADE"></h1>
    <div class="schoolLabel">Teachers</div>
    <a class="schoolLink teacherDoor" href="${board}">
      ${people}<span><b>My classes</b><small>Teacher → Teaching → Points</small></span>${arrow}
    </a>
    <p class="signInHint">Choose <b>Teacher</b> and sign in with your portal ID. Open <b>Points</b> to see students and give Sparkles.</p>
    <div class="howTo" aria-label="Class setup help" role="group">
     <button data-cmd="guide:class" aria-haspopup="dialog">${addClass}Add a class</button>
     <button data-cmd="guide:students" aria-haspopup="dialog">${addPerson}Add students</button>
    </div>
    <a class="projector" href="${pupils}?teacher=1">${tv}Classroom display</a>
    <div class="schoolLabel">Students</div>
    <a class="schoolLink studentDoor" href="${pupils}">${I('castle')}<span><b>Student sign-in</b><small>Use your class code and password</small></span>${arrow}</a>
    <div class="demoLine"><a href="#avatar">${I('hanger')}Try the avatar demo</a><small>Sample players · Saved on this device</small></div>
   </section>
  </div>`;
}
const guides = {
 class: {
  title:'Add a class',
  steps:[
   'Choose <b>Teacher</b> and sign in. Open the menu and choose <b>Teaching → Points</b>.',
   'Select <b>+ Add class</b>. Choose a class code or enter one and select <b>Add class</b>.',
   'Choose <b>Fill from Grades</b> to copy names from the latest assessment, or enter one name per line under <b>Pupils’ names</b>.',
   'Check the names, then select <b>Save class list</b>.'
  ],
  hint:'Importing from Grades copies the names once. Future changes won’t sync automatically.'
 },
 students: {
  title:'Add students',
  steps:[
   'Sign in as <b>Teacher</b>. Open <b>Teaching → Points</b> in the menu and select your class tab.',
   'Select <b>Set up class</b> and find <b>Pupils and PINs</b>. For an empty class, select <b>Add pupils</b>.',
   'Type one name per line in <b>New pupils</b>. For an empty class, use <b>Pupils’ names</b>.',
   'Select <b>Save class list</b>. Each new student gets a PIN.'
  ],
  hint:'Share each PIN privately with that student.'
 }
};
export function setupGuide(key,show) {
 const guide=guides[key];
 if(!guide)return;
 show(guide.title,`<div class="setupGuide"><ol>${guide.steps.map(step=>'<li>'+step+'</li>').join('')}</ol>
 <p>${guide.hint}</p><a class="gold" href="${board}">Open school portal ${arrow}</a></div>`,false,'setup-guide');
}
