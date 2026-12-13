'use strict';
(()=>{
const {state:s,art,ico,icon,day,esc,number,duration,cap,row,nav,top,btn,save,toast}=R
const root=document.getElementById('app')
const logo=`<div class="rowflex"><svg width="32" height="26" viewBox="0 0 32 24" fill="#94ff46"><circle cx="24" cy="5" r="4"/><path d="M0 19L12 2L19 13L24 8L32 19H26L24 16L19 21L12 10L6 19Z"/></svg><span class="display" style="font-size:27px">Ridge</span></div>`
function today(){
 const d=day(),pl=Day.plan(),lift=Lift.summary(),active=Track.active
 const recent=R.activities().find(a=>R.onDay(a))
 const next=active?{name:active.sport,summary:'View recorder status',go:'live'}:lift.active?{name:lift.name,summary:lift.logged+' sets saved',go:'set'}:
   recent?{name:R.weekCount()>=s.profile.weekly?'Summit reached':recent.title,summary:'View session',go:'recap:'+recent.id}:pl
 const header=active?'GPS session':lift.active?'Resume lift':recent?'Saved today':'Up next  ·  '+pl.when
 return `<div class="screen night">
 <div class="hero">${logo}${ico('watch','watch','Your watch',true)}</div>
 ${R.summit()}
 <div class="sheet pad paper">${cap('Today','Day plan','plan')}
 <button class="nextUp between" data-act="${esc(next.go)}"><span><span class="eyebrow">${header}</span><strong class="display">${esc(next.name)}</strong><span style="font-size:14px">${esc(next.summary)}</span></span><span class="btnIcon">${icon(recent&&!active&&!lift.active?'check':'play')}</span></button>
 ${row('walk','Steps',d.steps==null?'Connect or enter total':Math.round(d.steps*100/s.profile.steps)+'% of goal','steps','',d.steps==null?'—':number(d.steps))}
 ${row('sleep','Sleep',d.sleep?d.sleep.source:'Log last night','sleep','',duration(d.sleep?.minutes))}
 ${row('bolt','Readiness',pl.low?'Review a lighter day':'Morning check-in','check','',d.energy||'Check in')}
 ${row('water','Water','Meals & water log','fuel','',d.cups+' / '+s.profile.water+' cups')}
 </div><div class="paper" style="position:sticky;bottom:0;z-index:3">${nav('today')}</div>
 </div>`
}
function train(){
 const l=Lift.summary()
 const name=l.name==='Full body A'||l.name==='Full body B'?'Full<br>'+esc(l.name.slice(5)):esc(l.name)
 return `<div class="screen"><div class="header"><h1 class="display">Train</h1>${ico('person','profile','Profile',true)}</div>
 <div class="pad stack" style="padding-bottom:12px">
 ${Track.active?btn('Return to GPS session','live','watch'):''}
 <div class="feature night"><div class="eyebrow accent">${l.active?'In progress':'Next lift'}</div>
 <h2 class="display" ${l.name.length>12?'style="font-size:34px;min-height:82px"':''}>${name}</h2>
 ${art('dumbbell')}<p style="font-size:14px;position:relative">${l.minutes} min · ${l.count} exercises</p>
 ${btn(l.active?'Resume workout':'View workout',l.active?'set':'workout')}</div>
 <div>${cap('Quick start')}<div class="quick">${[['walk','Walk','walk'],['run','Run','run'],['train','Lift','workout'],['list','Library','library']].map(([k,l,id])=>`<button data-go="${id}"><span>${icon(k,28)}</span>${l}</button>`).join('')}</div></div>
 <div>${cap('My routines','Edit goal','goal')}
 ${[['bench',l.name,'Strength · Choose or edit','routine'],['shoe','Easy run','Outdoors · Open pace','run']].map(([img,name,desc,to])=>`<button class="item" style="padding:0" data-go="${to}">${art(img)}<div class="flex"><b>${esc(name)}</b><small>${desc}</small></div>${icon('chev',17)}</button>`).join('')}</div>
 </div>${nav()}</div>`
}
const lifts=k=>['workout','library','routine','set','swap','guide','exercise','history'].includes(k)||k.startsWith('lift')
const progress=k=>['progress','finish','review','next','logbook'].includes(k)
function draw(){
 let k=R.screen
 let html=k==='today'?today():k==='train'?train():['run','walk','watch','live'].includes(k)?Track.render(k):lifts(k)?Lift.render(k):progress(k)?window.Progress?.render(k):Day.render(k)
 if(!html){R.show('today');html=today()}
 root.innerHTML=html
}
function go(k){
 if(!k)return
 if(k.startsWith('recap:'))return recap(k.slice(6))
 root.classList.remove('enter')
 R.show(k);draw();window.scrollTo(0,0)
 root.classList.add('enter')
}
function recap(id){window.Progress?.recap(id);go('finish')}
function finish(a){
 if(!s.activities.some(x=>x.id===a.id))s.activities.push(a)
 if(save())recap(a.id)
 else toast('Couldn’t save permanently. Check local storage.')
}
function action(a,v){
 if(a==='back')return window.ridgeBack()
 if(a.startsWith('lift:'))return Lift.action(a,v)
 if(a.startsWith('prog:'))return Progress.action(a,v)
 if(a.startsWith('gps:'))return Track.action(a,v)
 return Day.action(a,v)
}
Object.assign(R,{draw,go,recap,finish})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act],[data-go]')
 if(!el||el.disabled)return
 if(el.dataset.go)go(el.dataset.go)
 else action(el.dataset.act,el.dataset.val??'')
})
window.ridgeBack=()=>{
 const k=R.screen
 if(k==='today')return false
 const back=lifts(k)?Lift.back(k):root.querySelector('.bar button')?.dataset.act
 if(back)action(back,'')
 else go('today')
 return true
}
window.ridgeEvent=m=>{if(m?.target==='habits')Day.receive(m);else Track.receive(m)}
let date=R.date()
function refresh(){
 if(R.date()!==date){date=R.date();Day.schedule();draw()}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{Track.tick();Lift.tick();refresh()},1000)
draw()
R.send({target:'app',cmd:'init'})
Day.schedule()
})()
