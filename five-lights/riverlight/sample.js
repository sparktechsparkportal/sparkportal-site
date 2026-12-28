// A fictional two-week rehearsal. No school schedules or course files.
export const sampleCode='5-3 Studio'
const story='The Floating Post Office',next='The Orchard Above the Clouds'
const chapter='The Map in the Mail'
const flight=[
 ['glide','move smoothly','The kite can ____ without a sound.','verb'],
 ['fragile','easy to break','Wrap the ____ glass bottle in wool.','adjective'],
 ['drift','move with the air or water','Let the raft ____ with the current.','verb'],
 ['signal','a sign that carries a message','A green light is our ____ to go.','noun'],
 ['shelter','a place that keeps you safe','When the rain began, we found ____ in a cave.','noun'],
 ['deliver','take something to its destination','Can you ____ this letter to the tower?','verb'],
 ['inspect','look closely to check something','Before takeoff, we ____ every rope for damage.','verb'],
 ['route','the path taken to a place','Our shortest ____ goes over the lake.','noun'],
 ['steady','firm and still','Keep the ladder ____ while I climb.','adjective'],
 ['parcel','a wrapped package','A brown paper ____ arrived in the mail.','noun'],
 ['hesitate','pause because you are unsure','The great height made me ____ before jumping.','verb'],
 ['urgent','needing attention right away','The message was so ____ we sent our fastest bird.','adjective'],
 ['rescue','save from danger','We used a boat to ____ the stranded dog.','verb'],
 ['rare','seldom seen','A rainbow at night is very ____.','adjective'],
 ['promise','a firm agreement to do something','I gave my ____ to bring the boat back.','noun']
]
const garden=[
 ['harvest','gather ripe crops','We ____ our apples before winter.','verb'],
 ['orchard','a place where fruit trees grow','Pears grow in the ____ behind our house.','noun'],
 ['ripe','ready to eat','This peach is soft, sweet and ____.','adjective'],
 ['sprinkle','scatter a little at a time','Please ____ a few seeds on the soil.','verb'],
 ['prune','cut away unwanted branches','We ____ the trees to let in more light.','verb'],
 ['soil','the earth that plants grow in','The roots grow deep in the ____.','noun'],
 ['shade','an area away from direct sunlight','The oak gives us ____ at noon.','noun'],
 ['abundant','more than enough','Food was ____ after the good harvest.','adjective'],
 ['scent','a smell','The wind carried the sweet ____ of flowers.','noun'],
 ['pest','a creature that causes damage','This tiny ____ eats holes in our leaves.','noun'],
 ['absorb','take in','Plant roots ____ water from the ground.','verb'],
 ['bud','a flower before it opens','The tightly closed ____ will bloom tomorrow.','noun'],
 ['patient','able to wait calmly','Seeds take time, so be ____.','adjective'],
 ['supply','provide what is needed','Clouds ____ water for the plants.','verb'],
 ['share','give part to someone else','We can ____ our fruit with the neighbors.','verb']
]
const scene='A storm tore the address off a parcel. A small bell rang inside. The courier spotted a lighthouse flashing for help and a ferry waiting in the dark. Only one stop was possible before sunrise.'
const qs=[
 'What could a parcel contain that makes a sound?',
 'Which detail changes the courier’s job?',
 'How might the storm affect the journey?',
 'What do you know for sure about the lighthouse?',
 'What would you ask the ferry captain?',
 'Where would you go first? Defend your route.',
 'What might a classmate say against your plan?',
 'Which detail mattered most to your decision?'
]
const map=[{range:'Scene 1',cards:[
 ['The map shows a bridge, but the river is empty. What might have happened?','Explain what changed using the river as evidence.'],
 ['You discover the map is upside down. How does your route change?','Name a turn and explain its effect.'],
 ['A wet stamp covers a warning. Would you cross now?','Give a reason based on the hidden warning.'],
 ['A light appears across the river. What would you do next?','Explain what the light could mean.']
]}]
const chunks=['Teach words','Discussion','Open the practice sheet. Compare a past action with an action happening now.',
 'Draft a message to the courier. Support your choice with two reasons.','Read the parcel story aloud. Mark a detail that helps you decide.',
 'Practice test','EDE this week','Check homework. Sentence Stretch','Graded vocabulary test. Preview new words.',
 'Discussion. Check homework','Complete the reading organizer.','Read your example sentences aloud.',
 'Review Activity','Discussion. CLOZE','Finish your letter. Underline each reason.','Discussion. Workbook p. 1']
const day=(vocab,wonders,drill)=>({vocab,wonders,grammar:2,writing:3,novel:1,...(drill?{drill}:{}),due:{writing:14,wonders:wonders===9?10:4,vocab:11}})
const books={writing:'Writing notebook',grammar:'Grammar practice',song:'Class song'}
const week={book:'5A',unit:1,pages:'1–2',story,novel:chapter,chapters:'Scene 1',books,scene}
const course={[sampleCode]:{weeks:[
 {...week,dates:['2027-01-04','2027-01-06'],days:[day(0,1),day(5,15)]},
 {...week,dates:['2027-01-11','2027-01-13'],previewUnit:2,previewPages:'9–10',days:[day(12,13,6),day(8,9)]}
],after:{date:'2027-01-18',books,story:next,due:{writing:14,vocab:11}}}}
export const sample={course,chunks,words:{'5A':[{title:story,words:flight},{title:next,words:garden}]},
 novels:{[chapter]:map},discuss:{[story]:[qs,qs,qs,qs]}}
