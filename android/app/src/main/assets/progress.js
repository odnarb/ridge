/* Calendar periods use local dates and a Monday start, matching Today. */
window.Progress = (() => {
  'use strict';
  const {esc,icon,art,ico,top,btn,link,row,nav,tabs,time,date,offset,short,activities,phase,week,weekCount} = R;
  let period='week', shift=0, selected=null, filter='all';
  const asDate = a=>new Date(a.ts*1000);
  const isLift = a=>a.sport==='strength';
  const labelTime = seconds => seconds<60?seconds+' s':seconds<3600?Math.floor(seconds/60)+' min':Math.floor(seconds/3600)+'h'+(Math.floor(seconds%3600/60)?' '+Math.floor(seconds%3600/60)+'m':'');
  const title = a=>a.title || (isLift(a)?'Strength':a.sport==='walk'?'Outdoor walk':'Outdoor run');
  const dateLong = a=>asDate(a).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
  const dayRange = (a,b)=>short(a)+' – '+(a.getMonth()===b.getMonth()?b.getDate():short(b));
  const weeks = ()=>week().map(day=>date(day));
  const thisWeek = () => {
    const keys=weeks();
    return activities().filter(a=>keys.includes(date(asDate(a))));
  };
  function range() {
    const today=new Date();
    let start,end,labels,index,title;
    if (period==='week') {
      start=offset(-7*shift,week()[0]);
      end=offset(7,start);
      labels=['M','T','W','T','F','S','S'];
      index=d=>(d.getDay()+6)%7;
      title=dayRange(start,offset(-1,end))+(start.getFullYear()===today.getFullYear()?'':' ’'+String(start.getFullYear()).slice(-2));
    } else if (period==='month') {
      start=new Date(today.getFullYear(),today.getMonth()-shift,1);
      end=new Date(start.getFullYear(),start.getMonth()+1,1);
      labels=Array.from({length:Math.ceil(offset(-1,end).getDate()/7)},(_,i)=>
        `${1+i*7}–${Math.min(7+i*7,offset(-1,end).getDate())}`);
      index=d=>Math.floor((d.getDate()-1)/7);
      title=start.toLocaleDateString(undefined,{month:'long',year:'numeric'});
    } else {
      start=new Date(today.getFullYear()-shift,0,1);
      end=new Date(start.getFullYear()+1,0,1);
      labels=['J','F','M','A','M','J','J','A','S','O','N','D'];
      index=d=>d.getMonth();
      title=String(start.getFullYear());
    }
    const first=date(start), after=date(end);
    const subset=activities().filter(a=>{const d=date(asDate(a));return d>=first && d<after;});
    const values=labels.map(()=>0);
    for (const a of subset) values[index(asDate(a))]+=a.seconds;
    return {title,subset,labels,values,focus:shift===0?index(today):values.lastIndexOf(Math.max(...values))};
  }
  const styles = `<style>
    .prog .prog-head{padding:24px 20px 18px}
    .prog .prog-head .display{font-size:clamp(40px,12vw,53px)}
    .prog .prog-total{font-size:clamp(43px,13.5vw,64px);margin:9px 0}
    .prog .prog-span{display:flex;align-items:center;font-size:14px;justify-content:space-between;gap:6px}
    .prog .prog-span button{width:34px;height:46px}
    .prog .prog-span button:disabled{opacity:.3}
    .prog .prog-span b{flex:1;text-align:center}
    .prog .prog-chart .column{min-width:0}
    .prog .prog-chart.year .column b{font-size:12px}
    .prog .prog-chart .column small{font-size:12px;white-space:nowrap}
    .prog .prog-chart .chart{gap:2%;margin-top:8px}
    .prog .prog-chart .column i{min-height:4px}
    .prog .prog-feature{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 14px;border-radius:18px;background:var(--tile)}
    .prog .prog-feature b{font-size:16px}
    .prog .prog-feature small{color:var(--hot);margin-top:4px;font-weight:660}
    .prog .prog-feature img{width:65px;height:65px}
    .prog .prog-foot{margin-top:auto;display:flex;flex-direction:column;gap:9px}
    .prog .prog-focus{font-size:clamp(31px,9vw,44px);margin:13px 0}
    .prog .prog-split{display:grid;grid-template-columns:15% 40% 45%;text-align:center;align-items:center;min-height:51px;font-size:14px}
    .prog .prog-split strong{padding:10px 5px;border-radius:12px;background:var(--soft)}
    .prog .prog-split .prog-adjust{background:var(--g)}
    .prog .prog-stat .display{font-size:clamp(22px,7vw,32px)}
    .prog .prog-chart.empty .chart{height:110px}
    .prog .prog-chart{position:relative}
    .prog .prog-mountain{position:absolute;inset:0 0 38px;color:#4a7559;display:grid;place-items:center;pointer-events:none;overflow:hidden}
    .prog .prog-mountain svg{width:100%;height:70px}
    @media(max-height:740px){.prog .prog-chart .chart{height:110px}.prog .prog-chart.empty .chart{height:93px}.prog .prog-mountain svg{height:55px}.prog .item{min-height:56px}.prog .prog-head{padding-block:17px 12px}}
    @media(max-width:350px){.prog .prog-feature img{width:50px;height:50px}.prog .prog-span{font-size:13px}.prog .prog-chart .column small{font-size:10px}}
  </style>`;
  function setLabel(lift,set) {
    const load=set.weight==null?'':`${set.weight} ${lift.unit} × `;
    return load + set.reps + (lift.timed?' sec':set.weight==null?' reps':'')+(lift.perSide?' / side':'');
  }
  function highlight(list) {
    const latest=list.find(a=>isLift(a) && a.lifts?.some(l=>l.sets.length));
    const lift=latest?.lifts.find(l=>l.sets.length);
    if (!lift) return '';
    const best=lift.sets.reduce((a,b)=>b.weight>a.weight || (b.weight===a.weight && b.reps>a.reps)?b:a);
    return `<button class="prog-feature" data-act="prog:history" data-val="${esc(lift.id)}">
      ${art('plate')}<span class="flex"><b>${esc(lift.name)}</b><small>${esc(setLabel(lift,best))} · ${esc(short(asDate(latest)))}</small></span>${icon('chev',18)}</button>`;
  }
  function overview() {
    const {title,values,labels,focus,subset}=range();
    const total=values.reduce((a,b)=>a+b,0);
    const hours=period==='year' && Math.max(...values)>=3600;
    // A sub-minute session has a real duration. Keep its bar visible and label it accurately.
    const ceiling=Math.max(...values,1);
    const bars=values.map((n,i)=>{
      const v=n?(Math.round(n/(hours?3600:60))||'&lt;1'):'';
      return `<div class="column ${focus===i?'active':''}" aria-label="${labels[i]} · ${labelTime(n)}">
        <b>${v}</b><i style="height:${n/ceiling*68}%"></i><small>${labels[i]}</small></div>`;
    }).join('');
    const montage=total?'':`<div class="prog-mountain" aria-hidden="true"><svg viewBox="0 0 340 65" preserveAspectRatio="none">
      <path d="M1 60L48 40L63 46L95 17L103 23L129 7L165 42L192 26L210 40L259 14L287 42L304 36L339 60V65H1Z" fill="#132b20"/>
      <path d="M1 60L48 40L63 46L95 17L103 23L129 7L165 42L192 26L210 40L259 14L287 42L304 36L339 60" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M128 8L116 28L111 22L97 34L105 22Z" fill="#48775c"/>
      </svg></div>`;
    const chartHtml=montage+'<div class="chart">'+bars+'</div>';
    const latest=subset[0];
    const feature=highlight(subset) || (latest?
      row(latest.sport,titleForTrail(latest),short(asDate(latest)),'prog:recap',latest.id,labelTime(latest.seconds)):
      `<button class="prog-feature" data-go="train">${art('dumbbell')}<span class="flex"><b>No sessions this ${period}</b><small>Choose a workout</small></span>${icon('chev',18)}</button>`);
    return `<div class="screen night prog">
      <header class="between prog-head"><h1 class="display">Progress</h1>${ico('person','profile','Profile',true)}</header>
      <div class="pad">${tabs([['week','Week'],['month','Month'],['year','Year']],period,'prog:period')}
      <div class="prog-span"><button aria-label="Previous ${period}" data-act="prog:older">${icon('back',18)}</button>
        <b>${esc(title)}</b><button aria-label="Next ${period}" data-act="prog:newer" ${shift?'':'disabled'}>${icon('arrow',18)}</button></div>
      <div class="eyebrow muted">Workout time · ${hours?'Hours':'Minutes'}</div>
      <div class="between"><h2 class="display prog-total">${total?labelTime(total):'0 min'}</h2><small>${subset.length} ${subset.length===1?'session':'sessions'}</small></div>
      <div class="prog-chart ${period}${total?'':' empty'}" aria-label="${hours?'Hours':'Minutes'} by ${period==='year'?'month':period==='month'?'week':'day'}">${chartHtml}</div>
      ${feature}
      ${row('list','Activity history','','prog:logbook')}${row('progress','Weight trend','','weight')}${row('flag','Weekly review','','review')}</div>
      ${nav('progress')}</div>`;
  }
  const titleForTrail = a=>title(a)+' · '+R.distance(a.meters||0)+' '+R.state.profile.unit;
  function logbook() {
    const list=activities().filter(a=>filter==='all'||a.sport===filter);
    const live=Lift.summary();
    let heading='';
    const rows=list.map(a=>{
      const d=asDate(a), group=d.toLocaleDateString(undefined,{month:'long',year:'numeric'});
      const label=group!==heading?`<h3 style="margin-top:20px">${esc(group)}</h3>`:'';
      heading=group;
      const kind=isLift(a)?`${a.sets} sets`:`${R.distance(a.meters||0)} ${R.state.profile.unit}`;
      return label+row(isLift(a)?'train':a.sport,title(a),short(d)+' · '+kind,'prog:recap',a.id,time(a.seconds));
    }).join('');
    return `<div class="screen prog">${top('Activity history','progress','review','flag')}<div class="content">
      <h1 class="display">Logbook</h1>${tabs([['all','All'],['strength','Lift'],['run','Run'],['walk','Walk']],filter,'prog:filter')}
      ${live.active && ['all','strength'].includes(filter)?row('train',live.name,'In progress','workout','','Resume'):''}
      <section>${rows||'<p class="muted">No saved sessions in this view yet.</p>'}</section>
      <div class="prog-foot">${btn('Choose a workout','train')}</div></div></div>`;
  }

  function finish() {
    const list=activities();
    const a=list.find(item=>item.id===selected) || list[0];
    if (!a) return logbook();
    if (!isLift(a)) return Track.recap(a);
    const fresh=weeks().includes(date(asDate(a)));
    const summit=fresh && weekCount()>=R.state.profile.weekly;
    const stats=[[time(a.seconds),'Time'],[a.count,'Lifts'],[a.sets,'Sets']];
    const rows=a.lifts.map(lift=>{
      const sets=lift.sets.map(s=>setLabel(lift,s)).join(' · ');
      return row('train',lift.name,sets,'prog:history',lift.id);
    }).join('');
    const earlier=list.filter(item=>isLift(item) && item.ts<a.ts);
    let improvement='';
    for (const lift of a.lifts) {
      const prev=earlier.find(other=>other.lifts?.some(l=>l.id===lift.id))?.lifts.find(l=>l.id===lift.id);
      if (!prev || prev.unit!==lift.unit) continue;
      for (const set of lift.sets) {
        const prior=prev.sets.filter(s=>s.weight===set.weight).map(s=>s.reps);
        const delta=set.reps-Math.max(...prior);
        if (!prior.length || delta<=0) continue;
        improvement=`<div class="night panel">
          <b>${esc(lift.name)} · ${esc(setLabel(lift,set))}</b>
          <p class="accent" style="margin-top:5px">${delta} more ${lift.timed?delta===1?'second':'seconds':delta===1?'rep':'reps'} than your best comparable set last time.</p></div>`;
        break;
      }
      if (improvement) break;
    }
    return `<div class="screen prog night">
      ${top('Workout saved','logbook','progress','progress')}${fresh?R.summit():''}
      <div class="paper sheet content">
        <div class="eyebrow accent">${esc(dateLong(a))} · This phone</div>
        <h1 class="display" style="font-size:clamp(36px,11vw,49px)">${summit?'Summit reached':'Workout logged'}</h1>
        <p><b>${esc(title(a))}</b>${a.effort?' · Felt '+esc(a.effort):''}</p>
        <div class="between center prog-stat">${stats.map(([v,k])=>`<div><b class="display">${esc(v)}</b><small>${k}</small></div>`).join('')}</div>
        ${improvement}<section>${rows}</section>
        <div class="prog-foot">${btn('Weekly review','review')}${link('Back to Today','today')}</div>
      </div></div>`;
  }
  function review() {
    const list=thisWeek(), proposal=Lift.suggestion(), day=R.day();
    const chosen=R.state.profile.phase;
    const planned=Day.plan();
    const easy=day.adapt || planned.low;
    const [focus,note]=easy?['Make room for rest','A lighter day can fit your goal. Review your plan when you feel ready.']:
      chosen==='lose'?['Hold steady','Aim for familiar sets with good form. Your weigh-in alone won’t change the workout.']:
      chosen==='gain'?proposal.eligible?['Add a rep','Last time felt easy. You can try one more rep if your form stays steady.']:
      ['Build steadily','Review your most recent sets and rate your effort after your next lift.']:
      ['Stay regular','Repeat a comfortable session or pick a shorter workout when time is tight.'];
    const counts=[['Strength',list.filter(isLift).length],['Runs',list.filter(a=>a.sport==='run').length],['Walks',list.filter(a=>a.sport==='walk').length]];
    return `<div class="screen prog">${top('Weekly review','progress','goal','settings')}<div class="content">
      <h1 class="display">${esc(phase())}</h1>
      <p class="muted">${esc(dayRange(week()[0],week()[6]))} · ${list.length} of ${R.state.profile.weekly} workouts</p>
      <div class="night panel"><div class="eyebrow accent">Weekly focus</div>
        <h2 class="display prog-focus">${focus}</h2><p>${note}</p></div>
      <div class="between prog-stat center">${counts.map(([k,v])=>`<div><b class="display">${v}</b><small>${k}</small></div>`).join('')}</div>
      ${highlight(list)}
      <section>${row('bolt','Readiness','Today’s check-in','check','',day.energy||'Check in')}
        ${row('flag',planned.name,'Today’s plan','plan')}</section>
      <div class="prog-foot">${btn('Preview next session','next')}${link('Switch goal','goal')}</div></div></div>`;
  }
  function next() {
    const p=Lift.suggestion(), lift=Lift.summary(), planned=Day.plan(), day=R.day();
    const other=planned.sport!=='strength'||day.adapt;
    const apply=!other && p.eligible && !p.accepted;
    const rows=p.plans.map((v,j)=>`<div class="prog-split"><b>${j+1}</b>
      <span>${esc(v.last)}</span><strong class="${v.last!=='–' && v.last!==v.next?'prog-adjust':''}">${esc(v.next)}</strong></div>`).join('');
    return `<div class="screen prog night">${top('Next session','review','goal','settings')}
      <div class="pad" style="padding-block:12px 38px">
        <div class="eyebrow accent">${esc(phase())} · ${esc(other?'Today':lift.name)}</div>
        <h1 class="display prog-focus">${esc(other?planned.name:p.name)}</h1>
        <p class="muted">${esc(other?planned.summary:p.prior?'Compared with '+short(new Date(p.prior.ts*1000)):'First session · choose your own starting point')}</p>
      </div>
      <div class="paper sheet content">
      ${other?`<h2>Today’s plan</h2><p>${day.adapt?'Your lighter plan is still in place. You can revisit the schedule any time.':'Use your check-in to decide whether this still fits your day.'}</p>
        ${row('cal','Day plan','Review your timing','plan')}
        ${row('train',lift.name,'View your next strength routine','workout')}`:
      `<h2>${lift.active?'Workout in progress':p.accepted?'Plan updated':'One step at a time'}</h2>
        ${p.prior?`<section><div class="prog-split muted"><b>Set</b><b>Previous</b><b>Proposed</b></div>${rows}</section>`:''}
        <p>${esc(p.description)}</p>
        ${apply?'<small>Only the first set changes. Review the entry before logging it.</small>':''}
        ${!day.energy?link('Check readiness','check'):''}`}
      <div class="prog-foot">${other?btn('See day plan','plan'):apply?btn('Use this plan','prog:apply'):btn(lift.active?'Resume workout':'View workout','workout')}
      ${link('Change my goal','goal')}</div></div></div>`;
  }
  function render(screen) {
    const pages={progress:overview,logbook,finish,review,next};
    return styles+(pages[screen] || overview)();
  }
  function action(name,value) {
    switch(name) {
      case 'prog:period':
        if (!['week','month','year'].includes(value)) return;
        period=value; shift=0; break;
      case 'prog:older': shift=Math.min(500,shift+1); break;
      case 'prog:newer': shift=Math.max(0,shift-1); break;
      case 'prog:filter': filter=value; break;
      case 'prog:logbook': filter='all'; return R.go('logbook');
      case 'prog:recap': return R.recap(value);
      case 'prog:history': return Lift.openHistory(value,R.screen);
      case 'prog:apply':
        if (Day.plan().sport!=='strength' || R.day().adapt) return R.go('plan');
        return Lift.applySuggestion();
      default: return;
    }
    R.draw();
  }
  return {render,action,recap(id){selected=id;}};

})();
