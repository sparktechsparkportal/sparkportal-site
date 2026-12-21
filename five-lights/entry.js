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
    <a class="schoolLink studentDoor" href="./castle.html">${tv}<span><b>Show the castle</b><small>Seven sample students · No sign-in</small></span>${arrow}</a>
    <div class="schoolLabel">Teachers</div>
    <a class="schoolLink teacherDoor" href="#classes">${people}<span><b>My classes</b><small>Open a class and give Sparkles</small></span>${arrow}</a>
    <div class="howTo" aria-label="Class setup" role="group">
     <a href="#add-class">${addClass}Add a class</a>
     <a href="#add-students">${addPerson}Add students</a>
    </div>
    <div class="schoolLabel">Students</div>
    <a class="schoolLink pupilDoor" href="#student">${I('castle')}<span><b>Student sign-in</b><small>Open your own castle and pet</small></span>${arrow}</a>
    <div class="demoLine"><a href="#avatar">${I('hanger')}Try the avatar demo</a><small>Sample players · Saved on this device</small></div>
   </section>
  </div>`;
}
