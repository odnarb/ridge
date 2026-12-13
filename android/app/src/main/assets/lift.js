/* Ridge strength training. All plans are templates. Weights, performance and
 * progression come from completed sets on this device. */
(() => {
  'use strict';

  // Stable exercise IDs keep a substitute's history separate from the original lift.
  const exercises = {};
  function movement(id, name, group, gear, image, type, low, high, cues) {
    exercises[id] = {id, name, group, gear, image, low, high, cues,
      weighted:type.includes('weight'), perSide:type.includes('side'), timed:type.includes('time')};
  }
  movement('bench','Dumbbell bench press','Chest','Dumbbells & bench','bench','weight',8,10,[
    'Lie on a stable bench, with feet planted and weights above your chest.',
    'Lower slowly. Keep wrists over elbows and elbows angled in slightly.',
    'Press both weights up. Keep your shoulders against the bench.'
  ]);
  movement('floor','Dumbbell floor press','Chest','Two dumbbells','dumbbell','weight',8,10,[
    'Lie on your back with knees bent, feet flat and weights over your chest.',
    'Lower until your upper arms touch the floor gently.',
    'Press up together without bouncing your elbows off the floor.'
  ]);
  movement('push','Push-up','Chest','Bodyweight',null,'reps',6,12,[
    'Set hands just wider than your shoulders. Keep hips in line with shoulders.',
    'Bend your elbows and lower your chest, moving as one unit.',
    'Push the floor away. Use a stable raised surface for an easier version.'
  ]);
  movement('wall','Wall push-up','Chest','A sturdy wall',null,'reps',8,12,[
    'Place your palms against a wall at shoulder height. Step back a little.',
    'Keep a straight line from shoulders to ankles as your elbows bend.',
    'Press through your hands to return to standing.'
  ]);
  movement('goblet','Goblet squat','Quads','One dumbbell','dumbbell','weight',8,12,[
    'Hold the weight upright close to your chest. Plant both feet.',
    'Bend your hips and knees together. Keep your heels down.',
    'Drive through both feet to stand. Keep the weight close.'
  ]);
  movement('squat','Bodyweight squat','Quads','Bodyweight',null,'reps',8,12,[
    'Stand with your feet about shoulder width apart.',
    'Sit back and down as far as comfortable. Let your knees follow your toes.',
    'Stand up smoothly with both feet flat on the floor.'
  ]);
  movement('chair','Sit to stand','Quads','Stable chair',null,'reps',5,10,[
    'Sit near the front of a stable chair, feet flat and hip width apart.',
    'Lean slightly forward and press through both feet to stand.',
    'Reach your hips back and sit down slowly.'
  ]);
  movement('split','Split squat','Quads','Bodyweight',null,'side',6,10,[
    'Stagger your feet with room between them. Use a stable support if needed.',
    'Keep your front heel down and bend both knees within a comfortable range.',
    'Push through your front foot to stand. Repeat on the other side.'
  ]);
  movement('row','Dumbbell row','Back','Dumbbell & bench','dumbbell','weight side',8,10,[
    'Brace one hand on a stable bench, hips back and spine neutral.',
    'Pull the weight toward your hip without turning your chest.',
    'Lower slowly. Finish both sides before logging the set.'
  ]);
  movement('bent','Bent-over row','Back','Two dumbbells','dumbbell','weight',8,12,[
    'Soften your knees. Hinge at the hips and keep your back neutral.',
    'Draw both elbows back toward your hips, keeping the weights close.',
    'Lower both weights smoothly without swinging your torso.'
  ]);
  movement('krow','Kettlebell row','Back','Kettlebell & bench','kettlebell','weight side',8,12,[
    'Support one hand on a sturdy bench. Let the bell hang below the other shoulder.',
    'Keep your trunk steady as you bring the bell toward your hip.',
    'Lower slowly and repeat on the other side.'
  ]);
  movement('dead','Dumbbell deadlift','Hips','Two dumbbells','dumbbell','weight',8,10,[
    'Stand tall with the dumbbells close to your thighs.',
    'Push your hips back and bend your knees. Keep the weights close and back neutral.',
    'Press through your feet to stand tall without leaning back.'
  ]);
  movement('bridge','Glute bridge','Hips','Bodyweight',null,'reps',8,12,[
    'Lie on your back, knees bent and feet flat.',
    'Squeeze your glutes to lift your hips. Keep your ribs down.',
    'Lower slowly without arching your lower back.'
  ]);
  movement('hinge','Hip hinge','Hips','Bodyweight',null,'reps',8,12,[
    'Stand tall with feet hip width apart, hands on your hips.',
    'Soften your knees and reach your hips back, keeping your spine neutral.',
    'Press your feet down as you bring your hips forward to stand.'
  ]);
  movement('plank','Forearm plank','Core','Bodyweight',null,'time',20,30,[
    'Place your elbows below your shoulders. Start on knees or toes.',
    'Keep your head, back and hips in line as you breathe.',
    'Lower your knees before your hips sag. Log the seconds you held.'
  ]);
  movement('side','Side plank','Core','Bodyweight',null,'time side',10,20,[
    'Lie on your side with your elbow under your shoulder and knees bent.',
    'Lift your hips. Keep your shoulders stacked and breathe steadily.',
    'Lower with control. Repeat on the other side and log seconds per side.'
  ]);
  movement('bird','Bird dog','Core','Bodyweight',null,'side',6,10,[
    'Start with hands below your shoulders and knees below your hips.',
    'Reach one arm and the opposite leg away, keeping your hips level.',
    'Return gently and switch sides. Count the reps on each side separately.'
  ]);
  movement('press','Shoulder press','Shoulders','Two dumbbells','dumbbell','weight',8,12,[
    'Start with the weights by your shoulders and feet planted.',
    'Press the weights up as far as comfortable, keeping your ribs down.',
    'Lower under control to shoulder height.'
  ]);
  movement('curl','Dumbbell curl','Arms','Two dumbbells','dumbbell','weight',8,12,[
    'Stand with palms facing forward and elbows near your ribs.',
    'Bend your elbows without leaning back or swinging the weights.',
    'Lower both weights slowly, keeping your wrists straight.'
  ]);
  movement('calf','Calf raise','Calves','Stable support',null,'reps',8,12,[
    'Stand with your feet hip width apart, holding a stable support.',
    'Rise onto the balls of both feet without rolling your ankles outward.',
    'Pause briefly and lower your heels with control.'
  ]);


  const R = () => window.R;
  const E = value => R().esc(String(value));
  const icon = (name, size) => R().icon(name, size);
  const go = screen => { R().save(); R().go(screen); };
  const toast = msg => R().toast(msg);
  const now = () => Math.floor(Date.now() / 1000);
  const clone = data => JSON.parse(JSON.stringify(data));
  const unit = () => R().state.profile.unit === 'km' ? 'kg' : 'lb';
  const fmtDate = ts => new Date(ts*1000).toLocaleDateString(undefined, {month:'short', day:'numeric'});
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const item = (id, n = 3) => ({id, n, sets:[]});
  function data() {
    const d = R().state.lift ||= {};
    d.routines ||= [
      {name:'Full body A', items:['bench','goblet','row','dead','plank'].map(id => item(id))},
      {name:'Full body B', items:['split','floor','bent','bridge','side'].map(id => item(id))},
      {name:'No equipment', items:['squat','push','hinge','bird'].map(id => item(id,2))}
    ];
    d.selected ??= 0;
    return d;
  }
  const current = () => data().session || data().plan || data().routines[data().selected];
  const active = () => data().session?.items[data().session.at];
  const total = plan => plan.items.reduce((n,i) => n + i.sets.length, 0);
  const target = plan => plan.items.reduce((n,i) => n + i.n, 0);
  function summary() {
    const p = current();
    return {name:p.name, minutes:5*Math.ceil(target(p)*2.3/5), count:p.items.length,
      active:!!data().session, logged:total(p)};
  }
  function records(id) {
    const rows = [];
    for (const a of R().state.activities) {
      if (a.sport !== 'strength' || !Array.isArray(a.lifts)) continue;
      const lift = a.lifts.find(l => l.id === id);
      if (lift?.sets.length) rows.push({...lift, ts:a.ts, effort:a.effort});
    }
    return rows.sort((a,b) => b.ts - a.ts);
  }
  function weightIn(weight, from, to) {
    if (weight == null || weight === '' || from === to) return weight;
    return Math.round(weight * (to === 'kg' ? 0.45359237 : 1/0.45359237) * 100) / 100;
  }
  const units = () => data().session?.unit || unit();
  const displaySet = (e, set, from, full=false) => {
    if (!set) return '–';
    const load = e.weighted ? weightIn(set.weight,from,units())+(full?' '+units():'')+' × ' : '';
    return load + set.reps + (e.timed?' s':full && !e.weighted?' reps':'');
  };
  function draftFor(i) {
    const prev = records(i.id)[0];
    const lastTime = prev?.sets[i.sets.length];
    if (lastTime) {
      const day = R().state.days?.[R().date()];
      const use = !i.sets.length && i.proposed?.date===R().date() && i.proposed.ts===prev.ts &&
        day?.energy==='Rested' && !day.adapt && R().state.profile.phase==='gain';
      return {weight:weightIn(lastTime.weight,prev.unit,units()),reps:lastTime.reps+(use?1:0)};
    }
    if (i.sets.length) return {...i.sets[i.sets.length-1]};
    return {weight:'', reps:''};
  }
  function progression(i) {
    const phase = R().state.profile.phase;
    const day = R().state.days?.[R().date()];
    const e = exercises[i.id];
    const [p,q] = records(i.id);
    const reps = e.timed ? 'seconds' : 'reps';
    if (day?.adapt || day?.energy === 'Tired') return 'Lighter day. Skip a set, ease the load or rest if needed.';
    if (!p) return 'First time here. Log what feels comfortable with steady form.';
    if (p.effort === 'hard') return 'Last workout felt hard. Keep it manageable or scale back.';
    if (phase === 'lose') return 'Hold steady. Matching your usual '+reps+' is progress too.';
    if (phase !== 'gain') return 'Stay consistent. Repeat your last '+reps+' if they feel good.';
    const first = p.sets[0];
    const sameLoad = (a,b) => !e.weighted || a === b;
    const match = row => row && row.unit === p.unit && row.effort !== 'hard' &&
      row.sets.length >= i.n && row.sets.every(s => s.reps >= e.high && sameLoad(s.weight,first.weight));
    if (e.weighted && match(p) && match(q) && p.effort === 'easy' && q.effort === 'easy')
      return 'Two comfortable workouts at the top of your range. Consider the smallest extra weight if form stays solid.';
    if (first.reps < e.high && p.effort === 'easy' && day?.energy === 'Rested')
      return 'Feeling rested? Try '+(first.reps+1)+(e.timed?' seconds':' reps')+' on set 1'+(e.weighted?' at '+weightIn(first.weight,p.unit,units())+' '+units():'')+'. Keep your form steady.';
    return 'Repeat your previous '+reps+' with control. Rate your effort at the end.';
  }

  // Suggestions are opt-in and expire if today's check-in or training goal changes.
  function suggestion() {
    const p = current();
    const match = p.items.findIndex(i=>records(i.id).length);
    const index = Math.max(0,match), i=p.items[index], e=exercises[i.id];
    const prior = records(i.id)[0], first=prior?.sets[0];
    const day=R().state.days?.[R().date()];
    const eligible = !!(first && !data().session && R().state.profile.phase==='gain' &&
      day?.energy==='Rested' && !day.adapt && prior.effort==='easy' && first.reps<e.high);
    const accepted = !!(eligible && i.proposed?.date===R().date() && prior.ts===i.proposed.ts);
    return {eligible,accepted,index,id:e.id,name:e.name,n:i.n,prior,description:progression(i),
      plans:Array.from({length:i.n},(_,idx)=>{
        const prev=prior?.sets[idx];
        if (!prev) return {last:'–',next:'Choose'};
        const last=displaySet(e,prev,prior.unit,true);
        return {last,next:idx===0&&eligible?displaySet(e,{...prev,reps:prev.reps+1},prior.unit,true):last};
      })};
  }
  function applySuggestion() {
    const d = data(), proposal=suggestion();
    if (!proposal.eligible) return go('workout');
    d.plan ||= clone(current());
    d.plan.items[proposal.index].proposed = {date:R().date(),ts:proposal.prior.ts};
    go('workout');
  }
  function openHistory(id, from='progress') {
    if (!exercises[id]) return;
    data().preview={id,from};
    go('liftHistory');
  }

  function start(index) {
    const d = data();
    if (!d.session) {
      const base = current();
      d.session = { ...clone(base), started:now(), id:'lift-'+Date.now(), unit:unit(), at:0, rest:0, effort:'' };
      delete d.plan;
    }
    const s = d.session;
    if (Number.isInteger(index) && s.items[index]) {s.at=index; delete s.edit;}
    const i = active();
    if (i.sets.length < i.n) i.draft ||= draftFor(i);
    delete d.preview;
    go('set');
  }
  function complete() {
    const d = data(), s = d.session;
    if (!s || !total(s)) return toast('Log a set before saving.');
    const lifts = s.items.filter(i => i.sets.length).map(i => {
      const e = exercises[i.id];
      return {id:i.id, name:e.name, sets:clone(i.sets), unit:s.unit, timed:e.timed, perSide:e.perSide};
    });
    const activity = {id:s.id, sport:'strength', title:s.name, seconds:Math.max(1,now()-s.started),
      ts:now(), source:'phone', effort:s.effort, count:lifts.length, sets:total(s), lifts};
    delete d.session;
    delete d.preview;
    R().finish(activity);
  }
  function record() {
    const s = data().session, i = active();
    const draft = s?.edit || i?.draft;
    if (!i || !draft) return;
    const e = exercises[i.id];
    const weight = e.weighted ? Number(draft.weight) : null, reps = Number(draft.reps);
    if (e.weighted && (draft.weight === '' || !Number.isFinite(weight) || weight <= 0 || weight>9999))
      return toast('Enter the weight in '+s.unit+'.');
    if (!Number.isInteger(reps) || reps < 1 || reps>9999)
      return toast(e.timed?'Enter the seconds held.':'Enter your reps.');
    const entry = {weight, reps};
    if (s.edit) {
      i.sets[s.edit.index] = entry;
      delete s.edit;
    } else if (i.sets.length < i.n) {
      i.sets.push(entry);
      i.draft = i.sets.length < i.n ? draftFor(i) : null;
      s.rest = now() + 60;
    }
  }
  const restLeft = s => Math.max(0, (s.rest || 0)-now());
  function tick() {
    const s = data().session;
    if (!s) return;
    const elapsed = document.getElementById('lift-elapsed');
    const rest = document.getElementById('lift-rest');
    if (elapsed) elapsed.textContent = R().time(Math.max(0, now()-s.started));
    if (rest) rest.textContent = R().time(restLeft(s));
  }


  const css = `<style>
    .lift-ui{font-size:16px;background:var(--w);color:var(--k);line-height:1.28;overflow-wrap:anywhere}
    .lift-ui .display{line-height:1}
    .lift-ui .lift-space{padding-block:14px 24px}
    .lift-ui .lift-head{background:var(--k);color:var(--w)}
    .lift-ui .lift-head .lift-note{color:var(--g)}
    .lift-ui .lift-title{font-size:clamp(35px,11vw,48px);padding:8px 0 15px;line-height:1.03}
    .lift-ui .lift-head .lift-title{padding-inline:20px}
    .lift-ui .lift-head .lift-long{font-size:clamp(27px,9.1vw,43px)}
    .lift-ui .lift-hero{position:relative;isolation:isolate;padding:16px 41% 46px 20px;min-height:172px}
    .lift-ui .lift-hero img{width:41%;height:auto;position:absolute;right:0;top:0;z-index:-1;max-height:155px}
    .lift-ui .lift-hero h1{font-size:clamp(32px,11vw,46px)}
    .lift-ui .lift-hero .eyebrow{margin:14px 0}
    .lift-ui .lift-hero p{font-size:14px}
    .lift-ui .lift-sheet{border-radius:22px 22px 0 0;margin-top:-20px;background:var(--w);position:relative}
    .lift-ui .lift-mini{font-size:14px;color:var(--t);font-weight:550;display:block;margin-top:4px}
    .lift-ui .lift-titlebar{display:flex;align-items:center;gap:9px;min-height:60px;padding:4px 16px;font-size:14px;font-weight:650}
    .lift-ui .lift-titlebar button{display:grid;place-items:center;width:44px;flex-shrink:0}
    .lift-ui .lift-titlebar b{font-size:22px}
    .lift-ui .lift-titlebar span{flex:1}
    .lift-ui .lift-titlebar svg:last-of-type{color:var(--g)}
    .lift-ui .lift-btn{min-height:44px;flex-shrink:0;padding:4px 8px;color:var(--gr);font-weight:750;font-size:14px}
    .lift-ui .lift-tint{background:var(--soft);border-radius:12px;padding:7px 14px}
    .lift-ui .lift-wide{width:100%;display:block;text-align:center}
    .lift-ui .lift-dock{padding:10px 20px 14px;border-top:1px solid #15352524;background:var(--w);position:sticky;bottom:0;z-index:1;margin-top:auto}
    .lift-ui .lift-rest{display:flex;align-items:center;gap:9px;margin-bottom:12px;font-weight:680;font-size:15px}
    .lift-ui .lift-rest b{font-size:25px;color:var(--gr);margin-right:auto}
    .lift-ui .lift-rest svg{color:var(--gr)}
    .lift-ui .lift-tabs{display:flex;justify-content:space-around;padding:0 8px}
    .lift-ui .lift-tabs button{width:27%;height:48px;color:var(--w);border-bottom:4px solid transparent;font-weight:700}
    .lift-ui .lift-tabs button[aria-pressed=true]{border-color:var(--g);color:var(--g)}
    .lift-ui .lift-row{display:flex;gap:12px;align-items:center;min-height:72px;padding:10px 0;text-align:left;border-bottom:1px solid #15352524;width:100%}
    .lift-ui .lift-row>span:nth-child(2){flex:1;font-size:16px;font-weight:700}
    .lift-ui .lift-row>.display{font-size:22px;color:var(--gr);padding:4px}
    .lift-ui .lift-row>svg{color:var(--t)}
    .lift-ui .lift-gear{position:relative;display:grid;place-items:center;background:var(--soft);width:68px;height:68px;border-radius:15px;color:var(--gr);flex-shrink:0}
    .lift-ui .lift-gear img{width:100%;height:100%;object-fit:contain}
    .lift-ui .lift-demo{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 10px 15px 17px;background:#e1eddb;border-radius:18px;margin:4px 0 24px}
    .lift-ui .lift-demo .lift-gear{width:108px;height:108px;background:var(--g);border-radius:100%}
    .lift-ui .lift-demo img{transform:scale(1.13)}
    .lift-ui .lift-demo h3{margin:10px 0}
    .lift-ui .lift-demo .eyebrow{color:var(--gr)}
    .lift-ui .lift-cue{display:flex;align-items:flex-start;gap:14px;margin-top:20px;font-weight:600;line-height:1.4}
    .lift-ui .lift-cue b,.lift-ui .lift-check{font-size:18px;display:grid;place-items:center;width:30px;height:30px;border-radius:100%;color:var(--g);background:var(--k);flex:none}
    .lift-ui .lift-table{display:grid;align-items:center;text-align:center;grid-template-columns:13% 39% 24% 24%;min-height:54px;font-weight:650;width:100%;border-radius:12px}
    .lift-ui .lift-table strong{font-size:23px}
    .lift-ui .lift-table b{font-size:20px}
    .lift-ui .lift-table>span{font-size:14px;color:var(--t)}
    .lift-ui .lift-table .lift-check{justify-self:center;color:var(--w);background:var(--gr);width:26px;height:26px}
    .lift-ui .lift-current{background:#ddf6d5}
    .lift-ui .lift-columns{border-radius:0;border-bottom:1px solid #15352524;min-height:39px}
    .lift-ui .lift-grid{display:flex;gap:14px;margin:16px 0 7px}
    .lift-ui .lift-grid>div{flex:1;min-width:0}
    .lift-ui .lift-grid label{font-size:11px;color:var(--t);margin-bottom:7px;display:block}
    .lift-ui .lift-step{display:flex;align-items:center;border-radius:12px;background:var(--soft)}
    .lift-ui .lift-step button{display:grid;place-items:center;width:40px;height:53px;color:var(--gr);flex:none}
    .lift-ui .lift-step input{border:0;background:transparent;min-width:0;width:100%;height:50px;text-align:center;padding:0;border-radius:0;font-size:25px;color:var(--k);font-variant-numeric:tabular-nums}
    .lift-ui .lift-good{color:var(--gr);font-size:14px;font-weight:700}
    .lift-ui .lift-guide{padding-block:20px}
    .lift-ui .lift-actions{display:flex;align-items:center;justify-content:space-between;gap:6px}
    .lift-ui .lift-active{background:var(--k);color:var(--g)}
    .lift-ui .lift-search{display:block;padding:13px;border:1px solid #c6d3c5;background:var(--w);font:inherit;color:var(--k);border-radius:12px;width:100%;margin:14px 0;font-size:16px}
    .lift-ui .lift-choices{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
    .lift-ui .lift-edit{border-top:1px solid #15352524;padding:16px 0 6px}
    .lift-ui .lift-nudge{display:flex;align-items:center;gap:8px}
    .lift-ui .lift-nudge>button{min-width:42px;display:grid;place-items:center;padding:0}
    .lift-ui .lift-chart{display:flex;gap:12px;justify-content:space-evenly;margin:22px 0 30px;align-items:end}
    .lift-ui .lift-bar{display:grid;justify-items:center;gap:6px;font-size:12px;flex:1;text-align:center}
    .lift-ui .lift-bar div{background:#95b9a8;border-radius:6px 6px 0 0;width:70%;max-width:50px}
    .lift-ui .lift-bar:last-child div{background:var(--gr)}
    .lift-ui .lift-warning{color:#963c25}
    .lift-ui [hidden]{display:none!important}
    @media(max-width:355px){
      .lift-ui .lift-rest{gap:5px}.lift-ui .lift-rest button{padding-inline:11px}
      .lift-ui .lift-grid{gap:8px}.lift-ui .lift-step button{width:34px}
      .lift-ui .lift-step input{font-size:21px}
      .lift-ui .lift-titlebar{padding:2px 8px;gap:5px}
      .lift-ui .lift-nudge{gap:4px}
    }
    @media(max-height:550px){.lift-ui .lift-dock{position:static}}
  </style>`;


  const act = (action,val='') => `data-act="lift:${action}" data-val="${E(val)}"`;
  const link = (label,action,val='',extra='') => `<button class="lift-btn ${extra}" ${act(action,val)}>${label}</button>`;
  const primary = (label,action,symbol='arrow') => R().btn(label,'lift:'+action,symbol);
  const select = (name,label,val,chosen) => link(label,name,val,'lift-tint'+(chosen?' lift-active':''));
  const gear = e => `<span class="lift-gear">${e.image?R().art(e.image):icon('train',32)}</span>`;
  const elapsed = s => `<b class="display" id="lift-elapsed">${R().time(Math.max(0,now()-s.started))}</b>`;
  const row = (label,sub,action,val,left) => `<button ${act(action,val)} class="lift-row">${left}<span>${label}<span class="lift-mini">${sub}</span></span>${icon('chev',18)}</button>`;
  const label = (i,n=i.n) => {
    const e = exercises[i.id];
    return `${n} set${n===1?'':'s'} · ${e.low}–${e.high} ${e.timed?'sec':'reps'}${e.perSide?' per side':''}`;
  };
  const nextIndex = s => {
    for (let k=1;k<=s.items.length;k++) {
      const index = (s.at+k) % s.items.length;
      if (s.items[index].sets.length<s.items[index].n) return index;
    }
    return -1;
  };
  function workout() {
    const d = data(), p = current(), info = summary(), live = d.session;
    const tools = new Set(p.items.map(i => exercises[i.id].gear));
    const kit = [];
    if ([...tools].some(t=>/dumbbell/i.test(t))) kit.push('Dumbbells');
    if ([...tools].some(t=>/bench/i.test(t))) kit.push('Bench');
    if ([...tools].some(t=>/kettlebell/i.test(t))) kit.push('Kettlebell');
    if (tools.has('Stable chair')) kit.push('Chair');
    if (tools.has('Stable support')) kit.push('Stable support');
    if (tools.has('A sturdy wall')) kit.push('Wall');
    const image = kit.includes('Bench')?'bench':p.items.map(i=>exercises[i.id].image).find(Boolean);
    const done = total(p)===target(p);
    const accepted = d.plan && suggestion().accepted ? suggestion().id : null;
    const rows = p.items.map((i,j) => {
      const sub = i.sets.length ? `${i.sets.length} of ${i.n} sets logged` : label(i)+(i.id===accepted?' · +1 on set 1':'');
      const number = i.sets.length===i.n ? icon('check',20) : String(j+1).padStart(2,'0');
      return row(exercises[i.id].name,sub,'pick',j,`<span class="display">${number}</span>`);
    }).join('');
    return `<div class="night lift-head">${R().top('Your workout','train','lift:library','book')}
      <div class="lift-hero">${image?R().art(image):''}<h1 class="display">${E(p.name)}</h1>
      <div class="eyebrow lift-note">${live?`${total(p)} / ${target(p)} sets`:`~${info.minutes} min · ${info.count} ${info.count===1?'lift':'lifts'}`}</div>
      <p>${kit.join(' · ')||'Bodyweight'}</p></div></div>
      <div class="lift-sheet pad lift-space">
      <div class="between"><h3>Exercises</h3>${done?'':link('Swap a lift','swaps')}</div>
      ${rows}${d.plan?link('Restore saved routine','restore','','lift-wide'):''}
      <div style="margin-top:20px">${live&&done?primary('Review workout','review'):primary(live?'Resume workout':'Start workout','start')}</div>
      ${live?`${!done&&total(p)?link('Finish early','review','','lift-wide'):''}${link('Discard workout','discard','','lift-wide lift-warning')}`:link('My routines','routines','','lift-wide')}
      </div>`;
  }
  function tabs(tab) {
    const s = data().session, e = exercises[active().id];
    return `<div class="lift-head">
      <div class="lift-titlebar"><button data-go="workout" aria-label="Back to workout">${icon('back')}</button>
       <span>${E(s.name)} &nbsp;/&nbsp; ${s.at+1} of ${s.items.length}</span>${icon('clock',18)}${elapsed(s)}</div>
      <h1 class="pad lift-title display${e.name.length>16?' lift-long':''}">${e.name}</h1>
      <div class="lift-tabs">${[['set','Log'],['guide','Guide'],['history','History']].map(([id,title])=>
        `<button data-go="${id}" aria-pressed="${id===tab}">${title}</button>`).join('')}</div></div>`;
  }
  function dock(tab) {
    const s = data().session, i = active(), next = nextIndex(s);
    const cta = tab!=='set'?primary('Back to log','log','back'):
      s.edit ? primary('Save changes','record','check') :
      i.sets.length < i.n ? primary('Log set '+(i.sets.length+1),'record','check'):
      next>=0?primary('Next exercise','next'):primary('Review workout','review');
    return `<div class="lift-dock"><div class="lift-rest">${icon('clock')} Rest
      <b class="display" id="lift-rest">${R().time(restLeft(s))}</b>
      ${link('+15 s','rest',15,'lift-tint')}${link('Skip','rest',0,'lift-tint')}</div>${cta}</div>`;
  }
  function stepper(key,title,value) {
    const named = key==='weight'?'weight':title.toLowerCase();
    const width = String(value??'').length;
    return `<div><label for="lift-${key}" class="eyebrow">${title}</label><div class="lift-step">
      <button ${act('minus',key)} aria-label="Decrease ${named}">${icon('minus',18)}</button>
      <input id="lift-${key}" data-lift-field="${key}" class="display" maxlength="${key==='weight'?7:4}"
        inputmode="${key==='weight'?'decimal':'numeric'}" value="${E(value??'')}" placeholder="–" autocomplete="off"${width>4?' style="font-size:17px"':''}>
      <button ${act('plus',key)} aria-label="Increase ${named}">${icon('plus',18)}</button></div></div>`;
  }
  function setLog() {
    const s = data().session, i = active(), e = exercises[i.id], prev = records(i.id)[0];
    const draft = s.edit || i.draft, n = s.edit?.index ?? i.sets.length;
    const rows = Array.from({length:i.n}, (_,j) => {
      const set = i.sets[j], focus = j===n && draft, shown = focus?draft:set;
      const last = displaySet(e,prev?.sets[j],prev?.unit);
      const tag = set?'button':'div';
      const tagAttr = set?` ${act('editset',j)} aria-label="Edit set ${j+1}"`:'';
      const w = e.weighted?(shown?.weight||'–'):'·';
      return `<${tag}${tagAttr} class="lift-table${focus?' lift-current':''}">
        ${set?`<span class="lift-check">${icon('check',17)}</span>`:`<b class="display">${j+1}</b>`}
        <span>${last}</span><strong class="display" ${focus?'id="lift-now-weight"':''} style="font-size:${String(w).length>4?'16':'23'}px">${E(w)}</strong>
        <strong class="display" ${focus?'id="lift-now-reps"':''}>${E(shown?.reps||'–')}</strong></${tag}>`;
    }).join('');
    const controls = draft?`<div class="lift-grid">${e.weighted?stepper('weight',`Weight (${s.unit})`,draft.weight):''}
      ${stepper('reps',e.timed?'Seconds':'Reps',draft.reps)}</div>`:'';
    const caption = s.edit?`Editing set ${n+1}`:i.sets.length?`Set ${i.sets.length} saved`:'Ready when you are';
    const action = s.edit ? link('Cancel','canceledit') : i.sets.length ? link('Undo','undo') : link('Swap','swap',s.at);
    return `<div class="pad lift-space">
      <div class="between"><b>${label(i)}</b><button class="lift-btn" data-go="workout">Routine</button></div>
      <div class="lift-table lift-columns"><span>Set</span><span>Last time</span><span>${e.weighted?s.unit:'–'}</span><span>${e.timed?'Sec':'Reps'}</span></div>
      ${rows}${controls}
      <div class="between lift-good"><span role="status">${caption}</span>${action}</div>
      ${!s.edit && i.sets.length>=i.n && i.n<10 ? link('+ Add a set','extra','','lift-wide lift-tint'):''}
      <p class="lift-mini">${E(progression(i))}</p>
      ${e.gear.startsWith('Two dumbbells')||e.id==='bench'?'<p class="lift-mini">Enter weight per dumbbell.</p>':''}
      </div>`;
  }
  function guide(e) {
    return `<div class="pad lift-guide">
      <div class="lift-demo"><div><div class="eyebrow">Equipment</div><h3>${e.gear}</h3>
      <p class="lift-mini">${e.group}</p></div>${gear(e)}</div>
      <h3>Quick cues</h3>
      ${e.cues.map((s,j)=>`<div class="lift-cue"><b class="display">${j+1}</b><span>${s}</span></div>`).join('')}
      <p class="lift-mini" style="margin-top:20px">Move with control. Stop if you feel pain.</p></div>`;
  }
  function history(i) {
    const e = exercises[i.id], rows = records(i.id), latest = rows[0];
    const list = row => row.sets.map(s=>displaySet(e,s,row.unit,true)).join(' · ');
    const today = i.sets.length ? `<div class="lift-edit"><b>In progress</b><p class="lift-mini">${list({...i,unit:units()})}</p></div>` : '';
    let chart = '';
    if (latest) {
      const weight = weightIn(latest.sets[0].weight,latest.unit,units());
      const bars = rows.map(r => ({ts:r.ts, peak:Math.max(0,...r.sets.filter(s=>!e.weighted||weightIn(s.weight,r.unit,units())===weight).map(s=>s.reps))}))
        .filter(b=>b.peak).slice(0,5).reverse();
      const max = Math.max(...bars.map(b=>b.peak));
      chart = `<h3>${e.timed?'Longest hold':'Most reps'}${e.weighted?' at '+weight+' '+units():''}</h3>
        <div class="lift-chart">${bars.map(b=>`<div class="lift-bar"><b>${b.peak}${e.timed?' s':''}</b><div style="height:${Math.round(110*b.peak/max)}px"></div>${fmtDate(b.ts)}</div>`).join('')}</div>`;
    } else chart = '<h3>Your first entry starts here</h3><p class="lift-mini" style="margin-bottom:20px">Save a workout with this exercise to see it here.</p>';
    return `<div class="pad lift-guide">${chart}${today}
      ${rows.map(r=>`<div class="lift-edit"><div class="between"><b>${fmtDate(r.ts)}</b><small>${E(r.effort||'')}</small></div><p class="lift-mini">${E(list(r))}</p></div>`).join('')}
      </div>`;
  }


  function library() {
    const list = Object.values(exercises).map(e => row(e.name,e.group+' · '+e.gear,'preview',e.id,gear(e))).join('');
    return `${R().top('Exercise library','train','lift:workout','train')}
      <div class="pad lift-space"><h1 class="display lift-title">The lineup</h1>
      <input class="lift-search" type="search" id="lift-search" placeholder="Search lifts, muscles or equipment" aria-label="Search exercises">
      <div id="lift-list">${list}</div><p id="lift-empty" hidden>No matching exercises. Try a muscle or piece of equipment.</p></div>`;
  }
  function exercise(historyOnly) {
    const d = data(), id = d.preview?.id || R().state.activities.find(a=>a.lifts?.length)?.lifts[0].id;
    const e = exercises[id] || exercises[current().items[0].id];
    const idx = current().items.findIndex(i=>i.id===e.id);
    const i = idx<0 ? item(e.id) : current().items[idx];
    const buttons = idx>=0 ? primary(d.session?'Log this lift':'Start here','beginpreview','play')+
      (!i.sets.length && !historyOnly?link('Swap this lift','swap',idx,'lift-wide'):'') :
      d.session?primary('Add to this workout','addlive','plus'):primary('Start a single lift','quick','play');
    const prev = d.preview?.from || 'train';
    return `${R().top(historyOnly?'Lift history':'Exercise preview',historyOnly&&['workout','library'].includes(prev)?'exercise':prev)}
      <div class="pad"><h1 class="display lift-title">${e.name}</h1><div class="lift-good">${label(i)}</div></div>
      ${historyOnly?history(i):guide(e)}
      <div class="pad lift-space">${buttons}${historyOnly?'':link('View history','past','','lift-wide')}</div>`;
  }
  function swap() {
    const d = data(), plan = current(), idx = d.switchAt, i = plan.items[idx];
    if (!i || i.sets.length) {
      return `${R().top('Swap a lift','workout')}<div class="pad lift-space"><h1 class="display lift-title">Choose a lift</h1>
        <p class="muted">Switch any exercise you haven’t logged yet.</p>
        ${plan.items.map((it,j) => it.sets.length?'':row(exercises[it.id].name,label(it),'swap',j,gear(exercises[it.id]))).join('')}</div>`;
    }
    const e = exercises[i.id];
    const choices = Object.values(exercises).filter(x=>!plan.items.some(y=>y.id===x.id));
    const related = choices.filter(x=>x.group===e.group);
    const renderOption = x => row(x.name,x.group+' · '+x.gear,'replace',x.id,gear(x));
    return `${R().top('Swap a lift','workout')}
      <div class="pad lift-space"><div class="eyebrow lift-good">Replacing ${e.name}</div>
      <h1 class="display lift-title">${e.id==='bench'?'Bench taken?':'Just for today'}</h1>
      <p class="muted">Your saved routine stays the same.</p>
      ${related.map(renderOption).join('')}
      <h3 style="margin:24px 0 8px">Other movements</h3>
      ${choices.filter(x=>x.group!==e.group).map(renderOption).join('')||'<p>All movements are in your plan.</p>'}</div>`;
  }
  function routines() {
    const d = data();
    return `${R().top('My routines','train')}<div class="pad lift-space">
      <h1 class="display lift-title">Pick a routine</h1>
      ${d.session?'<p class="muted">Finish your active workout before starting another.</p>':''}
      ${d.routines.map((p,j)=>`<div class="between"><button class="lift-row" ${act('select',j)}>
        <span class="display">${d.selected===j?icon('check',20):String(j+1).padStart(2,'0')}</span>
        <span>${E(p.name)}<span class="lift-mini">${p.items.length} exercises · ${target(p)} sets</span></span></button>
        ${link('Edit','builder',j)}</div>`).join('')}
      <div style="margin-top:26px">${primary('New routine','new','plus')}</div>
      ${link('View workout','workout','','lift-wide')}</div>`;
  }
  function builder() {
    const b = data().builder;
    if (!b) return routines();
    const left = Object.values(exercises).filter(e=>!b.items.some(i=>i.id===e.id));
    const control = (action,name,j,symbol) => `<button class="lift-btn lift-tint" aria-label="${name}" ${act(action,j)}>${icon(symbol,18)}</button>`;
    return `${R().top('Edit routine','routine')}<div class="pad lift-space">
      <label for="lift-name" class="eyebrow">Routine name</label>
      <input id="lift-name" maxlength="34" value="${E(b.name)}" placeholder="e.g. Lunch break" class="lift-search">
      ${b.items.map((i,j)=>`<div class="lift-edit"><div class="between"><b>${exercises[i.id].name}</b>
        <button class="lift-btn lift-warning" ${act('remove',j)} aria-label="Remove ${exercises[i.id].name}">${icon('trash',20)}</button></div>
        <div class="between"><span class="lift-nudge">${control('less','One fewer set',j,'minus')}<b>${i.n} set${i.n===1?'':'s'}</b>
        ${control('more','One more set',j,'plus')}</span>${j?link('Move up','up',j):''}</div></div>`).join('')}
      <div style="margin-top:18px">${primary('Save routine','saveroutine','check')}</div>
      ${left.length?`<h3 style="margin:25px 0 6px">Add exercises</h3>
        ${left.map(e=>row(e.name,e.group+' · '+e.gear,'add',e.id,gear(e))).join('')}`:''}</div>`;
  }
  function review(discard=false) {
    const s = data().session;
    const done = s.items.filter(i=>i.sets.length);
    const remaining = target(s)-total(s);
    return `${R().top('Your workout','workout')}<div class="pad lift-space">
      <div class="eyebrow lift-good">${E(s.name)}</div><h1 class="display lift-title">${discard?'Discard workout?':'Finish workout?'}</h1>
      <div class="between panel"><b>${total(s)} / ${target(s)} sets</b>${elapsed(s)}</div>
      ${discard?`<p style="margin:22px 0">This removes this workout and its unsaved sets from your phone. Past workouts stay in your log.</p>
        ${primary('Keep workout','workout')}${link('Yes, discard','confirmdiscard','','lift-wide lift-warning')}`:
      `<p class="lift-mini">${remaining?remaining+' planned sets left. Only logged sets will be saved.':'You finished every planned set.'}</p>
      <h3 style="margin-top:22px">How did that feel?</h3>
      <div class="lift-choices">${['easy','steady','hard'].map(id=>select('effort',id[0].toUpperCase()+id.slice(1),id,s.effort===id)).join('')}</div>
      ${done.map(i=>`<div class="lift-edit"><b>${exercises[i.id].name}</b>
        <p class="lift-mini">${E(i.sets.map(set=>displaySet(exercises[i.id],set,s.unit,true)).join(' · '))}</p></div>`).join('')}
      <div style="margin-top:18px">${primary('Save workout','save','check')}</div>${link('Keep training','workout','','lift-wide')}`}
      </div>`;
  }
  function back(screen) {
    if (screen==='liftReview' || screen==='liftDiscard' || screen==='swap' || screen==='set') return 'workout';
    if (screen==='exercise') return data().preview?.from || 'library';
    if (screen==='liftBuilder') return 'routine';
    if (screen==='liftHistory') return ['workout','library'].includes(data().preview?.from)?'exercise':data().preview?.from || 'progress';
    if (screen==='history' || screen==='guide') return active()?'set':'exercise';
    return 'train';
  }
  function render(screen) {
    const d = data();
    let body;
    if (screen==='routine') body = routines();
    else if (screen==='liftBuilder') body = builder();
    else if (screen==='library') body = library();
    else if (screen==='exercise' || screen==='liftHistory') body = exercise(screen==='liftHistory');
    else if (screen==='swap') body = swap();
    else if ((screen==='liftReview'||screen==='liftDiscard') && d.session) body = review(screen==='liftDiscard');
    else if (['set','guide','history'].includes(screen) && d.session)
      body = tabs(screen)+(screen==='set'?setLog():screen==='history'?history(active()):guide(exercises[active().id]))+dock(screen);
    else if (screen==='guide' || screen==='history') body = exercise(screen==='history');
    else body = workout();
    return css+`<div class="screen lift-ui">${body}</div>`;
  }


  function input(event) {
    const node = event.target;
    if (node.id==='lift-search') {
      const query = node.value.toLowerCase().trim();
      let count=0;
      for (const row of document.querySelectorAll('#lift-list .lift-row')) {
        row.hidden = !row.textContent.toLowerCase().includes(query);
        if (!row.hidden) count++;
      }
      document.getElementById('lift-empty').hidden = count>0;
      return;
    }
    if (node.id==='lift-name' && data().builder) {
      data().builder.name = node.value;
      return R().save();
    }
    const key = node.dataset?.liftField;
    if (key!=='weight' && key!=='reps') return;
    const draft = data().session?.edit || active()?.draft;
    if (!draft) return;
    const candidate = node.value.trim().replace(',','.');
    if ((key==='weight'?/^\d{0,4}(?:\.\d{0,2})?$/:/^\d{0,4}$/).test(candidate)) draft[key]=candidate;
    else node.value = draft[key] ?? '';
    node.style.fontSize = node.value.length>4 ? '17px' : '';
    const mirror = document.getElementById('lift-now-'+key);
    if (mirror) {
      mirror.textContent = draft[key] || '–';
      mirror.style.fontSize = node.value.length>4?'16px':'';
    }
    R().save();
  }
  function action(a,value='') {
    const name = a.replace(/^lift:/,''), j=Number(value);
    const d = data(), p=current(), s=d.session, i=active(), b=d.builder;
    switch (name) {
      case 'start': return start();
      case 'workout': return go('workout');
      case 'library': return go('library');
      case 'pick':
        if (!p.items[j]) return;
        if (s) return start(j);
        d.preview = {id:p.items[j].id,from:'workout'};
        return go('exercise');
      case 'preview':
        if (!exercises[value]) return;
        d.preview = {id:value,from:'library'};
        return go('exercise');
      case 'past': return go('liftHistory');
      case 'beginpreview':
        return start(p.items.findIndex(it=>it.id===d.preview?.id));
      case 'quick':
      case 'addlive': {
        const id = d.preview?.id || R().state.activities.find(a=>a.lifts?.length)?.lifts[0].id;
        if (!exercises[id] || p.items.some(it=>it.id===id)) return go('workout');
        if (s) {
          s.items.push(item(id));
          return start(s.items.length-1);
        }
        d.plan={name:exercises[id].name, items:[item(id)]};
        return start(0);
      }
      case 'swaps': d.switchAt=-1; return go('swap');
      case 'swap': d.switchAt=j; return go('swap');
      case 'replace': {
        const idx=d.switchAt, old=p.items[idx];
        if (!old || old.sets.length || !exercises[value] || p.items.some(it=>it.id===value)) return go('workout');
        if (!s && !d.plan) d.plan=clone(p);
        current().items[idx]=item(value,old.n);
        if (s && s.at===idx) return start(idx);
        return go('workout');
      }
      case 'restore': delete d.plan; return go('workout');
      case 'plus':
      case 'minus': {
        const draft=s?.edit||i?.draft;
        if (!draft || !['weight','reps'].includes(value)) return;
        const amount = value==='weight'?(s.unit==='kg'?1:5):(exercises[i.id].timed?5:1);
        const delta = name==='plus'?amount:-amount;
        const previous = Number(draft[value])||0;
        draft[value]=Math.round(clamp(previous+delta,0,9999)*100)/100 || '';
        break;
      }
      case 'record': record(); break;
      case 'log': return go('set');
      case 'rest':
        if (!s) return;
        s.rest = j===15?now()+Math.min(3599,restLeft(s)+15):0;
        break;
      case 'editset':
        if (i?.sets[j]) s.edit={...i.sets[j], index:j};
        break;
      case 'canceledit': if (s) delete s.edit; break;
      case 'undo':
        if (!i?.sets.length || s.edit) return;
        i.draft=i.sets.pop();
        s.rest=0;
        break;
      case 'extra':
        if (!i || i.n>=10 || i.n!==i.sets.length) return;
        i.n++;
        i.draft=draftFor(i);
        break;
      case 'next':
        if (s && nextIndex(s)>=0) return start(nextIndex(s));
        return go('workout');
      case 'review': if (s && total(s)) return go('liftReview'); return go('workout');
      case 'effort':
        if (s && ['easy','steady','hard'].includes(value)) s.effort=s.effort===value?'':value;
        break;
      case 'discard': return go('liftDiscard');
      case 'confirmdiscard': delete d.session; return go('train');
      case 'save': return complete();
      case 'routines': return go('routine');
      case 'select':
        if (!d.routines[j]) return;
        if (s && j!==d.selected) return toast('Finish the active workout first.');
        if (!s) {
          d.selected=j;
          delete d.plan;
        }
        return go('workout');
      case 'new':
        d.builder={name:'',items:[],index:-1};
        return go('liftBuilder');
      case 'builder':
        if (!d.routines[j]) return;
        d.builder={...clone(d.routines[j]),index:j};
        return go('liftBuilder');
      case 'less':
      case 'more':
        if (b?.items[j]) b.items[j].n=clamp(b.items[j].n+(name==='more'?1:-1),1,10);
        break;
      case 'up':
        if (j>0 && b?.items[j]) [b.items[j-1],b.items[j]]=[b.items[j],b.items[j-1]];
        break;
      case 'remove': if (b?.items[j]) b.items.splice(j,1); break;
      case 'add':
        if (b && exercises[value] && !b.items.some(it=>it.id===value)) b.items.push(item(value));
        break;
      case 'saveroutine': {
        if (!b) return go('routine');
        if (!b.name.trim()) return toast('Name your routine.');
        if (!b.items.length) return toast('Choose at least one exercise.');
        const idx = b.index<0?d.routines.length:b.index;
        d.routines[idx] = {name:b.name.trim(),items:clone(b.items)};
        if (!s) {d.selected=idx;delete d.plan;}
        delete d.builder;
        return go(s?'routine':'workout');
      }
      default: return;
    }
    R().save();
    R().draw();
  }
  document.addEventListener('input',input);
  window.Lift = {render,action,summary,tick,back,suggestion,applySuggestion,openHistory};

})();
