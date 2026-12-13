window.Day=(()=>{
'use strict'
const {state:s,day,top,btn,link,tabs,row,cap,esc,now,send,icon,number,short,date,week,noon,offset,chart,save,toast,pad,duration,native}=R
if(!s.profile.started){s.profile.started=date();save()}
const phaseNames={lose:'Lose fat',gain:'Build muscle',maintain:'Maintain'}
const p=s.profile
const weekday=()=>new Date().getDay()
const evenly=n=>Array.from({length:n},(_,i)=>(weekday()+Math.floor(7*i/n))%7)
if(!p.trainingDays){p.trainingDays=evenly(Math.min(7,p.weekly));save()}
const scheduleDays=()=>[1,2,3,4,5,6,0].map(n=>'<button aria-label="'+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][n]+'" aria-pressed="'+p.trainingDays.includes(n)+'" class="'+(p.trainingDays.includes(n)?'active':'')+'" data-act="trainDay:'+n+'">'+'SMTWTFS'[n]+'</button>').join('')
const goalStart=()=>p.started||date()
const reviewDate=()=>short(offset((p.block||4)*7,noon(goalStart())))
const mins=str=>{let [h,m]=str.split(':').map(Number);return h*60+m}
const mod=m=>(m+1440)%1440
const clock=m=>{let v=mod(m),h=Math.floor(v/60);return (h%12||12)+':'+pad(v%60)+(h<12?' AM':' PM')}
const when=d=>clock(mins(d))
const avgSleep=()=>{let data=Array.from({length:14},(_,i)=>s.days[date(offset(-1-i))]?.sleep?.minutes).filter(Boolean);return data.length?Math.round(data.reduce((a,b)=>a+b,0)/data.length):0}
let allowed=false,notice=''
function plan(){
 const d=day(),wake=mins(d.sleep?.wake||p.wake),bed=mins(p.bed),span=mod(bed-wake)||1440
 const usual=avgSleep(),low=d.energy==='Tired'||(d.energy!=='Rested'&&usual&&d.sleep?.minutes&&d.sleep.minutes+45<usual)
 const first=mins(p.wake),pref=mod(mins(p.workout)-first)
 const delta=Math.min(Math.max(0,span-45),Math.max(Math.min(45,span/2),pref))
 const workout=mod(wake+Math.round(delta))
 const recent=R.activities().find(a=>!R.onDay(a))
 let sport=d.sport||p.routine
 if(sport==='mixed')sport=recent?.sport==='strength'?(p.phase==='gain'?'walk':'run'):'strength'
 const base=sport
 const rest=!d.sport&&!p.trainingDays.includes(weekday())
 if(d.adapt||rest)sport='walk'
 const lift=Lift.summary()
 const name=sport==='strength'?lift.name:sport==='run'?'Easy run':d.adapt||rest?'Walk or rest':'Easy walk'
 const summary=sport==='strength'?lift.minutes+' min  ·  '+lift.count+' exercises':d.adapt||rest?'Keep it easy or take today off':'Outdoors  ·  Open pace'
 const go=sport==='strength'?'workout':sport
 const times=[0,.06,.34,.51,null,.76,.94].map(x=>x===null?workout:mod(wake+Math.min(span-1,Math.round(x*span/15)*15)))
 return {wake,span,low,usual,sport,base,rest,name,summary,go,when:clock(workout),times}
}
const labels=['Morning check-in','Breakfast','Lunch','Water break','Workout','Dinner','Wind down']
const groups=['Morning check-in','Workout','Meals & water','Weekly weigh-in','Wind down']
function timeline(){
 const pl=plan(), d=day()
 return labels.map((label,i)=>({label:i===4?pl.name:label,i,minute:pl.times[i],
   done:[d.energy,d.meals.includes(1),d.meals.includes(2),d.cups>=p.water,R.activities().some(a=>R.onDay(a)),d.meals.includes(5),false][i],
   target:['check','meal:1','meal:2','fuel',pl.go,'meal:5','sleep'][i]})).sort((a,b)=>mod(a.minute-pl.wake)-mod(b.minute-pl.wake))
}
function schedule(request=false){
 if(!native())return
 let items=[]
 for(let e of timeline()){
   let group=[0,2,2,2,1,2,4][e.i]
   if(!s.alerts[group])continue
   items.push({minute:e.minute,days:e.i===4?p.trainingDays.reduce((bits,n)=>bits|(1<<n),0):127,title:s.private?'Time for your next check-in.':['How did you sleep?','Breakfast break','Lunch break','Water break','Review today’s training plan','Dinner break','Time to wind down'][e.i]})
 }
 if(s.alerts[3])items.push({minute:mod(plan().wake+10),weekday:2,title:s.private?'Open your daily plan.':'Your weekly weigh-in is due.'})
 send({target:'habits',cmd:'schedule',items,request})
}
function receive(m){
 let d=day()
 if('allowed' in m){allowed=m.allowed;if(R.screen==='alerts')R.draw();return}
 if(m.notice){notice=m.notice;toast(m.notice)}else if(m.sleep||m.steps!=null)notice=''
 if(s.health&&m.sleep&&d.sleep?.source!=='Manual'&&(d.sleep?.wake!==m.sleep.wake||m.sleep.minutes!==d.sleep?.minutes)){
   d.sleep={...m.sleep,source:'Health Connect'};schedule()
 }
 if(s.health&&m.steps!=null&&!['Manual','Garmin'].includes(d.stepSource)){
   d.steps=m.steps;d.stepSource='Health Connect'
 }
 save()
 if(['today','alerts','privacy','plan','steps','sleep'].includes(R.screen)&&!document.querySelector('input:focus,select:focus'))R.draw()
}
const title=(t)=>`<h1 class="display">${esc(t)}</h1>`
const field=(label,id,val,type='text',attrs='')=>`<label>${label}<input id="${id}" value="${esc(val)}" type="${type}" ${attrs}></label>`
const choice=(label,id,value,options)=>`<label>${label}<select id="${id}">${options.map(([v,k])=>`<option value="${v}" ${v===value?'selected':''}>${esc(k)}</option>`).join('')}</select></label>`
const toggle=(label,sub,on,act)=>`<button class="item" data-act="${act}" role="switch" aria-checked="${!!on}"><span class="flex"><b>${label}</b><small>${sub}</small></span><span class="switch ${on?'on':''}"></span></button>`
const page=(heading,back,content,right='',key='settings',dark=false)=>`<div class="screen ${dark?'night':''}">${top(heading,back,right,key)}<div class="content">${content}</div></div>`
function entries(rows){
 return rows.map(({label,i,minute,done,target})=>`<button class="item" data-act="${target}" style="min-height:62px;gap:10px">
 <span style="width:76px;text-align:right;font-size:14px" class="muted">${clock(minute)}</span>
 <span class="centerFlex" style="width:23px;height:23px;border-radius:100%;background:${done?'#12603b':'#dae5d8'};color:white">${done?icon('check',15):''}</span>
 <b class="flex ${i===4?'accent':''}">${esc(label)}</b>${done&&[1,2,5].includes(i)?'<small>Undo</small>':icon('chev',17)}</button>`).join('')
}
function render(screen){
 const d=day(),pl=plan(),sleep=d.sleep,metric=p.unit==='km',kg=metric?1:2.20462262
 const entriesByDay=Object.entries(s.weights).sort(([a],[b])=>b.localeCompare(a))
 const last=entriesByDay[0], weight=last?Math.round(last[1]*kg*10)/10:''
 switch(screen){
 case 'plan':return page('Day plan','today',title(new Date().toLocaleDateString('en-US',{weekday:'long'}))+`<div class="night panel">${row('bolt',d.energy||'How do you feel?',sleep?duration(sleep.minutes)+' sleep  ·  Wake '+when(sleep.wake):'Check in to personalize today','check')}</div>
 <div>${entries(timeline())}</div>${tabs([['strength','Lift'],['run','Run'],['walk','Walk']],pl.sport,'dailySport')}
 ${btn(d.adapt?'Restore my plan':'Review lighter plan',d.adapt?'restore':'adapt','swap')+link('Training schedule','trainingDays')}`,'alerts','bell')
 case 'check':return page('Check-in','today',`<h1 class="display" style="font-size:55px">How do you<br><span class="accent">feel today?</span></h1>
 <p class="muted">Trust your own read on the morning.</p>
 ${['Tired','Okay','Rested'].map((a,i)=>`<button class="panel between" data-act="energy" data-val="${a}" aria-pressed="${d.energy===a}" style="min-height:72px;${d.energy===a?'background:var(--g);color:var(--k)':''}"><span class="rowflex">${icon(['sleep','bolt','peak'][i],26)}<h2>${a}</h2></span>${d.energy===a?icon('check'):''}</button>`).join('')}
 <div>${row('sleep','Last night',pl.usual?'Usual  ·  '+duration(pl.usual):'Log sleep and wake time','sleep','',duration(sleep?.minutes))}${row('heart','Cycle & symptoms','Optional  ·  Private','cycle')}</div>
 ${btn(pl.low?'See a lighter plan':'View today’s plan',pl.low?'adapt':'plan')}`,'sleep','sleep',true)
 case 'adapt':return page('Review changes','check',title('Take it easier')+
 `<p>${d.energy==='Tired'?'You marked “Tired” today.':pl.low?'Last night was shorter than usual.':'You can take a lighter day whenever you want.'}</p>
 <div class="night panel stack"><div class="eyebrow accent">Today  /  ${pl.when}</div><div class="display">Walk or rest</div><p>${pl.base==='strength'?'Save your lift for another day.':pl.base==='run'?'Move your run to another day.':'An easy walk is optional.'}</p></div>
 <p class="muted">Your next check-in starts fresh. Any workout already recording will continue unchanged.</p>
 ${btn('Accept changes','adaptYes','check')+link('Keep original plan','restore')}`,'plan','cal')
 case 'sleep':return `<div class="screen night" style="background:#12132a;--sub:#cac9e1;--tile:#262443;--stroke:#393850">${top('Sleep','today','alerts','bell')}
 <div class="content"><div class="eyebrow muted">Last night</div><div class="between"><h1 class="display large">${sleep?duration(sleep.minutes):'No log'}</h1><div style="color:#c8afff">${icon('sleep',69)}</div></div>
 <p class="muted">${sleep?esc(sleep.source):'Enter your sleep window or import from Health Connect.'}${pl.usual?' · Recent average '+duration(pl.usual):''}</p>
 <div>${cap('Last 7 nights')}${chart(Array.from({length:7},(_,i)=>Math.round((s.days[date(offset(i-6))]?.sleep?.minutes||0)/6)/10),Array.from({length:7},(_,i)=>offset(i-6).toLocaleDateString('en-US',{weekday:'short'})[0]),6)}<small>Hours per night</small></div>
 <div class="grid2" style="color-scheme:dark">${field('Fell asleep','bed',sleep?.bed||p.bed,'time','required')+field('Woke up','wake',sleep?.wake||p.wake,'time','required')}</div>
 <p class="small">Saving adjusts today’s schedule to your wake time.</p>
 ${btn('Save & check in','saveSleep','check')+link('Health Connect','privacy')}</div></div>`
 case 'steps':return `<div class="screen"><div class="night">${top('Steps','today','plan','cal')}<div class="content">
 <div class="eyebrow">Today  ·  ${esc(d.stepSource||'No reading')}</div><div class="between">
 <h1 class="display large accent">${d.steps==null?'—':number(d.steps)}</h1>${R.art('shoe')}</div>
 <div class="between"><b>of ${number(p.steps)} steps</b><b class="accent">${Math.floor((d.steps||0)*100/p.steps)}%</b></div>
 <div style="background:#33513d;border-radius:18px"><div style="width:${Math.min(100,(d.steps||0)*100/p.steps)}%;height:13px;border-radius:18px;background:var(--g)"></div></div></div></div>
 <div class="content"><div>${cap('This week','Set goal','editProfile')+chart(week().map(a=>s.days[date(a)]?.steps||0),'MTWTFSS'.split(''),(new Date().getDay()+6)%7)}</div>
 ${field('Enter today’s total','steps',d.steps??'','number','min=0 max=999999 required')+btn('Save steps','saveSteps','check')+btn('Start a walk','walk','walk','alt')+link(d.stepSource==='Manual'?'Use sensor readings again':'Connect a source',d.stepSource==='Manual'?'sensorSteps':'privacy')}</div></div>`
 case 'fuel':return `<div class="screen"><div class="night" style="background:#102730">${top('Meals & water','today','alerts','bell')}<div class="content">
 <div class="eyebrow" style="color:#9ed5f9">Water today</div>
 <div class="between"><h1 class="display large">${d.cups} <span style="font-size:30px;color:#9ed5f9">/ ${p.water} cups</span></h1>
 <div class="rowflex">${R.ico('minus','water-','Remove cup',true)+R.ico('plus','water+','Add cup',true)}</div></div>
 <div class="rowflex" style="gap:5px">${Array.from({length:p.water},(_,i)=>`<div class="flex" style="height:42px;border-radius:6px;background:${i<d.cups?'#9ed5f9':'#294654'}"></div>`).join('')}</div>
 <div class="between"><b>${d.cups>=p.water?'Goal reached':(p.water-d.cups)+' to your goal'}</b><small>1 cup  ·  8 fl oz</small></div></div></div>
 <div class="content"><div>${cap('Meal log','Set hours','editProfile')+entries(timeline().filter(x=>[1,2,5].includes(x.i)))}</div>
 <p class="small">Tap a meal to mark it as eaten. Today’s times follow your wake-up.</p>
 ${btn('Add a cup','water+','plus')+link('View day plan','plan')}</div></div>`
 case 'profile':return page('My profile','today',`<button data-act="editProfile" class="feature night profileCard" style="text-align:left;padding:22px;overflow:hidden"><span class="eyebrow accent">${p.name?'Edit profile':'Set up your profile'}</span>
 <div class="display" style="font-size:42px">${esc(p.name||'You')}</div><p>${[p.age?p.age+' yrs':'',p.height?(metric?Math.round(p.height)+' cm':Math.round(p.height/2.54)+' in'):'',last?weight+' '+R.unit():''].filter(Boolean).join('  /  ')||'Add details'}</p></button>
 <div>${row('peak','Goal phase','Keep all your history','goal','',R.phase())+row('cal','Training schedule',p.weekly+' workouts per week','trainingDays')+row('heart','Cycle & symptoms','Optional and private','cycle')+row('watch','Devices','Forerunner 245 Music','watch')+row('bell','Reminders','Around your sleep window','alerts')+row('lock','Privacy','Health Connect & GPS routes','privacy')+row('progress','Weight trend','View or log a weigh-in','weight')}</div>`,'privacy','lock')
 case 'trainingDays':return page('Training schedule','profile',title('Your week')+`<p>Choose the days you usually train. Other days start with a walk or rest. You can always change today’s plan.</p>
 <div class="panel stack"><div class="eyebrow accent">Training days</div><div class="tabs">${scheduleDays()}</div><h2>${p.trainingDays.length} per week · ${when(p.workout)}</h2></div>
 <div>${cap('Next 7 days')}${Array.from({length:7},(_,i)=>{const a=offset(i);return `<div class="between" style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${i?a.toLocaleDateString('en-US',{weekday:'long'}):'Today'}</b><span>${!i?esc(pl.name):!p.trainingDays.includes(a.getDay())?'Walk or rest':({strength:'Strength',run:'Easy run',walk:'Walk',mixed:'Strength / cardio'})[p.routine]}</span></div>`}).join('')}</div>
 ${btn('View day plan','plan')+link('Set workout time','editProfile')}`,'editProfile','settings')
 case 'editProfile':return page('Your details','profile',`<p class="muted">Make Ridge yours. Personal details are optional and stay on this phone.</p>
 ${field('Name','who',p.name,'text','maxlength=24 autocomplete=off')}
 <div class="grid2">${field('Age','age',p.age||'','number','min=1 max=120')+field('Height ('+(metric?'cm':'in')+')','height',p.height?Math.round((metric?p.height:p.height/2.54)*10)/10:'','number','min=1 max=300 step=0.1')}</div>
 ${choice('Units','units',p.unit,[['mi','Miles · pounds · inches'],['km','Kilometers · kilograms · cm']])}
 <p class="small">Height is entered in the units above the field. Switching units converts your saved measurements.</p>
 ${cap('Training','Edit goal','goal')+choice('Daily starting point','routine',p.routine,[['strength','Strength'],['mixed','Alternate strength and cardio'],['run','Run'],['walk','Walk']])}
 <div class="grid2">${field('Workouts / week','weekly',p.weekly,'number','required min=1 max=7')+field('Usual workout','training',p.workout,'time','required')+field('Typical wake','rise',p.wake,'time','required')+field('Bedtime','down',p.bed,'time','required')+field('Daily steps','stepGoal',p.steps,'number','min=1 max=999999 required')+field('Cups / day','waterGoal',p.water,'number','min=1 max=24 required')}</div>
 <small>Choose specific days in Training schedule. Updating the weekly goal spreads sessions across the week.</small>${btn('Save profile','profileSave','check')+link('Log weight','weight')}`)
 case 'goal':return page('Training phase','profile',title('Your priority')+`<p>Switch phases and keep every workout.</p>
 ${Object.entries(phaseNames).map(([v,l],i)=>`<button data-act="phase" data-val="${v}" class="panel stack ${v===p.phase?'night':''}" aria-pressed="${v===p.phase}" style="text-align:left;gap:7px"><span class="between"><span class="display" style="font-size:35px">${l}</span>${v===p.phase?icon('check'):''}</span>
 <span>${['Prioritize holding strength while tracking weight trends.','Build up reps or load gradually.','Keep a sustainable routine.'][i]}</span></button>`).join('')}
 <div class="stack"><h3>Phase length</h3><div class="eyebrow accent">Review on ${reviewDate()}</div>${tabs([[4,'4 weeks'],[8,'8 weeks'],[12,'12 weeks']],p.block||4,'block')}<small>You choose when to change goals.</small></div>
 ${btn('Review my week','review')+link('Body profile','editProfile')}`)
 case 'cycle':return page('Private check-in','check',title('Your signals')+`<p>Optional. Your notes stay off the watch and out of notifications.</p>
 <div>${['Period today','Cramps','Low energy','Disrupted sleep'].map((a,i)=>toggle(a,'',d.symptoms.includes(i),'sym:'+i)).join('')}</div>
 <p class="muted">Cycle dates alone won’t change your plan. If you want to change today’s training, update how you feel.</p>
 ${btn('Review my check-in','check')+link('Clear today’s notes','clearSymptoms')}`,'privacy','lock')
 case 'alerts':return page('Reminders','profile',title(Object.values(s.alerts).filter(Boolean).length+' of 5 on')+`<p>Based on today’s wake time of ${clock(pl.wake)}. Android may delay a reminder.</p>
 <div>${groups.map((a,i)=>toggle(a,[clock(pl.wake),pl.when,'At meal times and one water break','Monday after waking',clock(pl.times[6])][i],s.alerts[i],'notify:'+i)).join('')}</div>
 <p class="small">${!native()?'Notifications require Android.':!allowed?'Enable notifications in Android settings to receive alerts.':'Schedules refresh when you open Ridge or log sleep.'}</p>
 ${btn('View day plan','plan')+link('Set usual hours','editProfile')}`,'privacy','lock')
 case 'weight':{
   const samples=entriesByDay.slice(0,12).reverse(), vals=samples.map(([_,v])=>v), lo=Math.min(...vals), hi=Math.max(...vals)
   const points=vals.map((v,i)=>[12+308*i/Math.max(1,vals.length-1),124-100*(v-lo)/(hi-lo||1)])
   return `<div class="screen"><div class="night">${top('Weight trend','progress','alerts','bell')}<div class="content">
   <div class="eyebrow accent">${last?'Latest  ·  '+short(noon(last[0])):'Weigh-ins'}</div><h1 class="display large">${last?weight+' '+R.unit():'No entries'}</h1>
   ${vals.length>1?`<svg viewBox="0 0 332 146" width="100%"><path d="M0 30H332M0 75H332M0 120H332" stroke="#334339"/><polyline points="${points.join(' ')}" stroke="#94ff46" stroke-width="3" fill="none"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#94ff46"/>`).join('')}</svg>`:'<p class="muted">Log on two different days to see a trend.</p>'}
   </div></div>
   <div class="content">${field('Today’s weight ('+R.unit()+')','weight',s.weights[date()]?weight:'','number','step=0.1 min=1 max=2000 required')+btn(s.weights[date()]?'Update weight':'Log weight','weigh','check')}
   <div>${entriesByDay.slice(0,12).map(([key,v])=>`<div class="item between">${short(noon(key))}<b>${(v*kg).toFixed(1)} ${R.unit()}</b></div>`).join('')}</div>
   ${s.weights[date()]?link('Remove today’s weigh-in','removeWeight'):''}${link('Weekly review','review')}</div></div>`
 }
 case 'privacy':return page('Privacy','profile',title('Your data')+`<p>Ridge keeps your logs on this device. There is no Ridge account, ad tracking or subscription.</p>
 <div>${toggle('Health Connect','Read today’s step total and the longest sleep session ending today. Android 14+.',s.health,'health')+toggle('Save phone routes','Keep GPS coordinates with future phone runs and walks.',s.keepRoutes!==false,'routes')+toggle('Private reminders','Use a generic message in notifications.',s.private,'private')}</div>
 ${notice?'<small>'+esc(notice)+'</small>':''}
 ${s.health?link('Check Health Connect access','healthAccess'):''}
 <p class="small">Phone GPS uses precise location during a session. A local recovery copy is cleared after saving. Garmin Connect handles watch messages. The original FIT file remains on the watch.</p>
 <p class="small">Disabling import stops new reads. Remove permissions in Health Connect settings. Clearing Ridge’s app storage removes local history.</p>
 ${btn('Back to profile','profile')}`)
 }
}
function action(act,v){
 let d=day(), [key,arg]=act.split(':'), num=+arg
 const input=id=>document.getElementById(id).value
 const valid=()=>Array.from(document.querySelectorAll('input')).every(i=>i.reportValidity())
 const commit=(to,msg)=>{save();if(to)R.go(to);else R.draw();if(msg)toast(msg)}
 switch(key){
 case 'dailySport':d.sport=v;d.adapt=false;return commit()
 case 'energy':d.energy=v;return commit()
 case 'restore':case 'adaptYes':d.adapt=key==='adaptYes';return commit('plan',d.adapt?'Lighter day set':'Original plan restored')
 case 'meal':d.meals=d.meals.includes(num)?d.meals.filter(x=>x!==num):[...d.meals,num];return commit()
 case 'water+':case 'water-':d.cups=Math.max(0,Math.min(99,d.cups+(key==='water+'?1:-1)));return commit()
 case 'saveSteps':if(!valid())return;d.steps=+input('steps');d.stepSource='Manual';return commit('today','Step total saved')
 case 'sensorSteps':delete d.stepSource;delete d.steps;send({target:'watch',cmd:'status',v:1});send({target:'habits',cmd:'health',enabled:s.health});return commit('privacy')
 case 'saveSleep':{
  if(!valid())return
  let bed=input('bed'), wake=input('wake'), minutes=mod(mins(wake)-mins(bed))
  if(!minutes)return toast('Enter two different times.')
  d.sleep={bed,wake,minutes,source:'Manual'};schedule();return commit('check','Sleep saved. Today’s times updated.')
 }
 case 'sym':d.symptoms=d.symptoms.includes(num)?d.symptoms.filter(x=>x!==num):[...d.symptoms,num];return commit()
 case 'clearSymptoms':d.symptoms=[];return commit(null,'Notes cleared')
 case 'phase':if(v!==p.phase){p.phase=v;p.started=date()}return commit()
 case 'block':p.block=Number(v);p.started=p.started||date();return commit()
 case 'trainDay':{
   if(p.trainingDays.length===1&&p.trainingDays.includes(num))return toast('Keep at least one training day.')
   p.trainingDays=p.trainingDays.includes(num)?p.trainingDays.filter(n=>n!==num):[...p.trainingDays,num]
   p.weekly=p.trainingDays.length;schedule();return commit()
 }
 case 'notify':if(!native())return toast('Use Ridge on Android to schedule alerts.')
   s.alerts[num]=!s.alerts[num];schedule(s.alerts[num]);return commit()
 case 'health':case 'healthAccess':
   if(!native())return toast('Health Connect is available in the Android build.')
   s.health=key==='healthAccess'||!s.health;notice=''
   send({target:'habits',cmd:'health',enabled:s.health,request:s.health});return commit()
 case 'routes':s.keepRoutes=s.keepRoutes===false;return commit()
 case 'private':s.private=!s.private;schedule();return commit()
 case 'profileSave':{
   if(!valid())return
   if(input('rise')===input('down'))return toast('Choose a different bedtime and wake time.')
   if(s.lift.session&&p.unit!==input('units'))return toast('Finish your active lift before changing units.')
   if(+input('weekly')!==p.weekly)p.trainingDays=evenly(+input('weekly'))
   Object.assign(p,{name:input('who').trim(),age:+input('age'),height:+input('height')*(p.unit==='km'?1:2.54),
     weekly:+input('weekly'),steps:+input('stepGoal'),water:+input('waterGoal'),wake:input('rise'),bed:input('down'),routine:input('routine'),workout:input('training'),unit:input('units')})
   schedule();return commit('profile','Profile saved')
 }
 case 'weigh':if(!valid())return;s.weights[date()]=+input('weight')/(p.unit==='mi'?2.20462262:1);return commit(null,'Weigh-in saved')
 case 'removeWeight':if(confirm('Remove today’s weight?')){delete s.weights[date()];return commit()}return
 default:return R.go(act)
 }
}
return {plan,render,action,receive,schedule}
})()
