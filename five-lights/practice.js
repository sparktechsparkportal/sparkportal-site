// Per-visit rehearsal only. There is no school client, session, or persistence here.
// Keep the same request/response shapes as the desk and give the UI detached copies.
export function practiceSession(sample) {
  const core = globalThis.PointsCore, rules = core.SPARKADE;
  const cls = {classId:'sample', code:'Castle Club', name:'Castle Club', demo:true};
  const behaviours = [
    ['sentence','Full sentence',1], ['word','New word',1], ['reader','Reading aloud',2],
    ['team','Teamwork',1], ['evidence','Text evidence',2], ['voice','Clear speaking',1],
    ['kind','Kindness',1],['revision','Revised writing',2],['help','Helped a classmate',1],
    ['homework','Homework complete',2],['effort','Brave first try',1],['idea','Creative idea',2],
    ['talk','Interrupting',-1],['work','Missing homework',-1],['focus','Off task',-1],['late','Late',-1],['gear','Missing materials',-1],['unkind','Unkind words',-2]
  ].map(([behaviourId,label,points]) => ({behaviourId,label,points}));
  // Rehearse direct point changes without creating school-wide reasons.
  for(const sign of [1,-1])for(let n=1;n<=5;n++){
    const points=sign*n;
    behaviours.push({behaviourId:'change'+points,label:'Teacher '+(points>0?'+':'')+points,points});
  }
  const gift = {id:'mk-star-badge',name:'Gold star badge',price:5};
  const journal = new Map();
  let goal = {name:'Extra story time',target:50,progress:43};
  function makeStudent(name, i, points=0, spent=0) {
    return {studentId:'sample-'+(i+1),name,active:true,creature:core.creatureFor(i),
      points, peak:points, spent, balance:points-spent,
      market:{owned:[],dress:[],dorm:{},wishes:[]},history:[]};
  }
  function pet(species,stage,balance) {
    const kind = rules.companion(species);
    const nextMark = stage ? rules.MARKS[stage] ?? null : null;
    const growsTonight = nextMark !== null && balance >= nextMark;
    return {species, name:kind.name, state:stage?'pet':'egg',stage,
      stageName:stage?kind.stages[stage-1]:'Egg',nextMark,growsTonight,
      tonightStage:growsTonight?rules.stageFor(balance):stage};
  }
  const students = sample.map((model,i) => {
    const s = makeStudent(model.name,i,[34,24,35,53,13,10,8][i],i===0?10:0);
    if (i===0) {
      s.avatarV2 = {v:1,body:'body-01',hair:'hair-01',outfit:'outfit-02'};
      s.market.owned.push('mk-explorer-jacket');
      s.market.dress.push('mk-explorer-jacket');
      s.history = [behaviours[0],behaviours[2],behaviours[3]].map(({label,points},i) =>
        ({label,points,at:new Date(Date.now()-i*86400000).toISOString()}));
    } else s.previewLook = model.previewLook;
    if (i===1) s.market.wishes.push(gift.id);
    if (i<5) s.companion = pet(model.companion.species,[1,1,2,3,0][i],s.balance);
    return s;
  });
  const find = id => students.find(s=>s.studentId===id);
  const bases = new Map(students.map(s=>[s.studentId,s.points]));
  const reply = fields => structuredClone({ok:true,...fields});
  function recalculate(extra={}) {
    // Replaying active batches also restores peaks and keeps an old undo out of a new goal.
    const totals = {};
    goal.progress = goal.initial;
    for (const s of students) {
      s.points = s.peak = bases.get(s.studentId) ?? 0;
      let earned = s.points;
      for (const entry of journal.values()) {
        if (entry.undone || !entry.ids?.includes(s.studentId)) continue;
        s.points += entry.points;
        s.peak = Math.max(s.peak,s.points);
        earned += Math.max(0,entry.points);
        if (entry.goal === goal) goal.progress += entry.points;
      }
      s.balance = s.points-s.spent;
      s.island = core.islandFor(earned);
      if (s.companion) s.companion = pet(s.companion.species,s.companion.stage,s.balance);
      const {points,peak,balance,companion} = s;
      totals[s.studentId] = {points,peak,balance,companion};
    }
    goal.progress = Math.max(0,goal.progress);
    return reply({goal,totals,...extra});
  }
  goal.initial=goal.progress;
  recalculate();
  async function run(method,p={}) {
    if (p.classId && p.classId!==cls.classId) throw Error('Practice class only');
    const s = find(p.studentId);
    switch (method) {
      case 'portalPointsData': {
        const wishes = students.filter(v=>v.market.wishes.includes(gift.id))
          .map(v=>({studentId:v.studentId,itemId:gift.id,price:gift.price}));
        return reply({ready:true,classes:[{...cls,students:students.filter(s=>s.active!==false).length}],behaviours,
          market:[gift],cls:{...cls,students,goal,wishes}});
      }
      case 'portalPointsSaveClass':
        if (p.classId!==cls.classId)throw Error();
        cls.code=p.code;cls.name=p.name||p.code;return reply({classId:cls.classId});
      case 'portalPointsSaveBehaviour': {
        const b=behaviours.find(b=>b.behaviourId===p.behaviourId);
        if(b) Object.assign(b,p);
        else behaviours.push({...p,behaviourId:crypto.randomUUID()});
        return reply({behaviours})
      }
      case 'portalPointsRemoveBehaviour': {
        const b=behaviours.find(b=>b.behaviourId===p.behaviourId);if(!b)throw Error()
        b.active=false;return reply({behaviours})
      }
      case 'portalPointsSaveStudents': {
        const list = p.students.filter(v=>!v.studentId);
        if (p.students.filter(v=>v.active!==false).length>60) throw Error('Practice class full');
        for(const v of p.students)if(v.studentId)Object.assign(find(v.studentId),{name:v.name,active:v.active!==false});
        for (const v of list) students.push(makeStudent(v.name,students.length));
        recalculate();
        return reply({added:list.length});
      }
      case 'portalPointsSaveAvatar':
        s.avatarV2 = structuredClone(p.avatarV2);
        delete s.previewLook;
        return reply({studentId:s.studentId});
      case 'portalPointsAward': {
        const entries = p.awards.map(({batchId,studentIds,behaviourId}) => {
          const b = behaviours.find(v=>v.behaviourId===behaviourId);
          if (!batchId || !b || b.active===false || !studentIds.length || !studentIds.every(id=>find(id)?.active)) throw Error('Invalid award');
          return [batchId,{ids:[...new Set(studentIds)],points:b.points,goal}];
        });
        for (const [key,entry] of entries) if (!journal.has(key)) journal.set(key,entry);
        return recalculate();
      }
      case 'portalPointsUndo': {
        const entry = journal.get(p.batchId);
        if (!entry || entry.undone) return recalculate({found:false});
        entry.undone=true;
        if (entry.giftFor) {
          const v = find(entry.giftFor);
          v.spent -= gift.price;
          v.market.owned = v.market.owned.filter(id=>id!==gift.id);
          v.market.dress = v.market.dress.filter(id=>id!==gift.id);
          v.market.wishes.push(gift.id);
        }
        return recalculate({found:true});
      }
      case 'portalPointsNewGoal':
        goal = {name:p.goalName,target:p.goalTarget,initial:0,progress:0};
        return reply({goal});
      case 'portalPointsGiveEgg':
        if (s.companion || s.balance<rules.EGG_MARK) throw Error('Egg unavailable');
        s.companion = pet(p.species,0,s.balance);
        return reply({companion:s.companion});
      case 'portalPointsHatch':
        if (s.companion?.state!=='egg' || p.species!==s.companion.species) throw Error('No matching egg');
        s.companion = pet(p.species,1,s.balance);
        return reply({companion:s.companion});
      case 'portalPointsGrant':
        if (journal.has(p.grantId)) return reply();
        if (p.itemId!==gift.id || !s.market.wishes.includes(gift.id)) return {ok:false,reason:'off'};
        if (s.balance<gift.price) return {ok:false,reason:'sparkles'};
        journal.set(p.grantId,{giftFor:s.studentId});
        s.spent += gift.price;
        s.market.wishes = [];
        s.market.owned.push(gift.id);
        s.market.dress.push(gift.id);
        return recalculate();
      default: throw Error('Unavailable in practice');
    }
  }
  const logout = () => {location.hash='classes'};
  const board = () => reply({className:cls.name,me:students[0],market:{on:false}});
  // Pupil care and appearance are handled by the practice UI alone.
  const care = async (method,p={}) => ({ok:method==='portalPointsStudentCare' && core.CARE.valid(p.action)});
  return {
    teacher:{demo:true,run,logout},
    pupil:{demo:true,run:care,logout,refresh:async()=>board(),board:board(),studentId:students[0].studentId}
  };
}
