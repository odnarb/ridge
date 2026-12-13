// One recorder owns the session. Only a recorder event can advance its state.
window.Track=(()=>{
'use strict'
const {state:s,esc,art,btn,link,cap,top,icon,row,tabs,time,distance,now,save,toast,send,native,day,short}=R
let connected=false, note='Checking for Garmin Connect…', feedback='', pending=null,minutes=0, lastUpdate=0,lastWrite=0
let live=s.session||null
const source=t=>t==='watch'?'Forerunner 245 Music':'This phone'
function post(cmd,rec=live){
  let {id='',sport='run',target,minutes=0}=rec
  let seq=s.seq=Math.max((s.seq||0)+1,now(),(rec.seq||0)+1)
  let msg={target,v:1,cmd,id,sport,minutes,seq,ts:now()}
  if(!['ack','status'].includes(cmd))pending={cmd,seq,sent:now()}
  if(!send(msg)){pending=null;toast('Use the Ridge Android app for GPS recording.');return false}
  save();return true
}
function keep(l){const persist=!l||!live||l.id!==live.id||l.status!==live.status||l.laps!==live.laps||l.ts-lastWrite>=15;live=l;s.session=l;if(persist){save();lastWrite=now()}}
function active(rec){return live?.target===rec.target&&live?.id===rec.id}
function refresh(){if(['today','live','run','walk','watch'].includes(R.screen)&&!document.querySelector('input:focus'))R.draw()}
function receive(m){
  if(!m||!['watch','phone'].includes(m.target))return
  const watch=m.target==='watch'
  if(m.status==='connection'){
    let reconnect=!connected&&m.connected
    connected=!!m.connected;note=m.detail||(connected?'Connected':'No watch connected')
    if(reconnect)post('status',{target:'watch'})
    refresh();return
  }
  if(m.status==='notice'){
    if(watch)note=m.detail
    if(live?.target===m.target)feedback=m.detail
    if(['watch','live','run','walk'].includes(R.screen))toast(m.detail)
    refresh();return
  }
  if(m.v!==1)return
  if(watch&&Number.isInteger(m.steps)&&m.steps>=0&&Math.abs(now()-m.ts)<120){
    const d=day()
    if(d.stepSource!=='Manual'&&d.steps!==m.steps){d.steps=m.steps;d.stepSource='Garmin';if(!active(m))save()}
  }
  if(m.status==='saved'&&m.id&&Number.isFinite(m.seconds)&&m.seconds>=0){
    const exists=s.activities.find(a=>a.id===m.id)
    const match=active(m)
    if(match){live=null;s.session=null;pending=null;feedback=''}
    if(!exists){
      const a={id:m.id,sport:m.sport==='walk'?'walk':'run',title:m.sport==='walk'?'Outdoor walk':'Outdoor run',ts:m.ts||now(),seconds:m.seconds,meters:m.meters||0,hr:m.hr||0,laps:m.laps||0,minutes:m.minutes||0,source:m.target}
      if(Array.isArray(m.route)&&s.keepRoutes!==false){
        // Store route points separately. A full route cache must never prevent a summary from saving.
        try{localStorage.setItem('route:'+a.id,JSON.stringify(m.route));a.hasRoute=true}catch{toast('Storage is low. Saved the summary without a route.')}
      }
      s.activities.push(a)
    }
    if(!save())return
    post('ack',m)
    if(match||(!exists&&R.screen==='watch'))R.recap(m.id)
    else if(!exists){toast('Activity synced from '+source(m.target));refresh()}
    return
  }
  if(m.status==='idle'){
    if(watch)note='Ridge GPS is open and ready.'
    if(live?.target===m.target&&live.status!=='waiting'&&!pending&&m.ts>=live.ts){
      feedback='No active session reported. Check the recorder or refresh.'
      lastUpdate=0
    }
    refresh();return
  }
  if(!m.id||s.activities.some(a=>a.id===m.id))return
  if(live&&!active(m)){
    if(m.target!==live.target||!['waiting','error'].includes(live.status)||!['seeking','ready','recording','paused'].includes(m.status))return
    toast('Found an existing session on your recorder.')
  }
  if(active(m)&&((live.status!=='waiting'&&live.ts>m.ts)||((m.seq||0)<(live.seq||0)&&watch)))return
  if(m.status==='cancelled'){
    if(active(m)){keep(null);pending=null;feedback='';if(R.screen==='live')R.go('train');else refresh()}
    return
  }
  if(!['seeking','ready','recording','paused','error'].includes(m.status))return
  if(m.status==='error'&&active(m)&&['recording','paused'].includes(live.status)){
    feedback=m.detail||'Check the recorder.';pending=null;refresh();return
  }
  if(!active(m)&&m.status==='error')return
  if(watch&&Math.abs(now()-m.ts)>120)return
  if(!watch||!pending||pending.seq<=m.seq||pending.cmd==='prepare')pending=null
  lastUpdate=now();feedback=''
  const fresh=!active(m)
  if(watch&&active(m)&&m.seq<live.seq)return
  if(fresh)pending=null
  keep({...m,sport:m.sport||live?.sport||'run',seconds:m.seconds||0,meters:m.meters||0,laps:m.laps||0,route:undefined})
  if(fresh&&R.screen==='today')R.go('live')
  else refresh()
}
function begin(target){
  if(live)return R.go('live')
  if(!native())return toast('Install the Android build for device recording.')
  if(target==='watch'&&!connected)return R.go('watch')
  let id=(target==='watch'?'w':'p')+Date.now()+'-'+Math.random().toString(36).slice(2,8)
  const data={id,sport:R.screen,target,minutes,ts:now(),status:'waiting',seconds:0,meters:0,laps:0}
  feedback='';lastUpdate=0
  if(post(target==='watch'?'prepare':'start',data)){keep(data);R.go('live')}
}
function action(key,v){
  switch(key){
  case 'gps:watch':case 'gps:phone':return begin(key.slice(4))
  case 'gps:target':minutes=Number(v);return R.draw()
  case 'gps:detach':
    if(!live)return
    if(!confirm('Remove this session from the phone screen? Recording may continue on the device. Check the recorder before starting a new session.'))return
    keep(null);pending=null;feedback='';return R.go('train')
  case 'gps:sync':
    if(!native())return toast('Sync is available in the Android app.')
    if(!live&&!connected)send({target:'app',cmd:'init'})
    if(live?.target!=='phone')post('status',{target:'watch'})
    if(live?.target==='phone')post('status',live)
    toast('Checking the recorder…');return
  case 'gps:finish':if(!confirm('Save this activity and end recording?'))return;break
  }
  if(!live||pending)return
  post(key.slice(4));R.draw()
}
function setup(sport){
 const run=sport==='run'
 return `<div class="screen night">
 ${top('Outdoor session','train','watch','watch')}
 <div class="pad between" style="padding-bottom:12px;overflow:hidden"><div style="z-index:1"><div class="eyebrow muted">Open pace</div><h1 class="display" style="font-size:clamp(65px,18vw,86px)">${sport}</h1></div>
 <div style="background:var(--g);width:43%;aspect-ratio:1;border-radius:100%;position:relative;margin:15px 12px 30px 0"><img src="gear-shoe.svg" alt="" style="width:145%;position:absolute;right:-22%;top:-23%;transform:rotate(-10deg)"></div></div>
 <div class="paper sheet content">
 <div class="tabs">${['run','walk'].map(s=>`<button data-go="${s}" style="min-height:55px;${s===sport?'background:var(--k);color:var(--w)':''}">${icon(s)} &nbsp; ${s==='walk'?'Walk':'Run'}</button>`).join('')}</div>
 <div>${cap('Time goal')}${tabs([[0,'Open'],[15,'15 min'],[30,'30 min'],[45,'45 min']],minutes,'gps:target')}</div>
 <div>${row('watch','Forerunner 245 Music',connected?'Linked through Garmin Connect':'Open watch setup','watch')}
 <p class="small" style="margin-top:16px">${!native()?'Use the Android app to record GPS activities.':connected?'Open Ridge GPS on the watch, wait for a fix, then press Start here or on the watch.':'Phone GPS starts after a location fix. Head outside and allow precise location.'}</p></div>
 <div class="stack grow">${live?btn('Return to session','live'):connected?btn('Prepare on watch','gps:watch','watch')+btn('Start on phone','gps:phone','phone','alt'):btn('Start on phone','gps:phone','phone')+link('Connect my watch','watch')}</div>
 </div></div>`
}
function watchScreen(){
 return `<div class="screen night">${top('Your watch','today','alerts','bell')}
 <div class="content center">
 <h1 class="display" style="font-size:35px">Forerunner 245 Music</h1>
 <div style="padding:18px 0;background:linear-gradient(90deg,transparent 30%,#27372f 30% 70%,transparent 70%)">
 <button data-go="${live?'live':'plan'}" class="stack centerFlex" style="margin:auto;background:#000;aspect-ratio:1;width:84%;border-radius:50%;box-shadow:0 0 0 7px #111915,0 0 0 12px #38463e,inset 0 0 0 14px #1e2723;color:#00ff00;gap:6px">
 ${icon('peak',30)}<span class="eyebrow" style="color:white">${live?.target==='watch'?'Session':'Phone plan'}</span>
 <span class="display" style="font-size:36px">${live?.target==='watch'?esc(live.status):esc(Day.plan().sport)}</span>
 <b style="font-size:14px;color:white">${live?.target==='watch'?time(live.seconds):esc(Day.plan().when)}</b></button></div>
 <div class="panel stack" style="text-align:left;gap:8px"><h3 class="rowflex accent">${icon('sync')} ${connected?'Watch connected':'Watch setup'}</h3><p class="small">${esc(!native()?'Bluetooth is available in the Android build.':note)}</p></div>
 <p class="small">Pair the 245 Music in Garmin Connect and open Ridge GPS on the watch. Saved summaries sync when both apps are connected. The full GPS track stays in Garmin’s FIT file.</p>
 ${live?btn('View session','live'):btn('Check connection','gps:sync','sync')}
 ${link('Plan an outdoor session','run')}</div></div>`
}
function liveScreen(){
 const a=live
 if(!a)return setup('run')
 const watch=a.target==='watch',st=a.status,on=st==='recording',paused=st==='paused'
 const stale=watch&&['recording','paused','ready'].includes(st)&&(!connected||now()-lastUpdate>15)
 let label=({waiting:watch?'Open Ridge GPS':'Allow location',ready:'GPS ready',seeking:'Finding GPS',error:'GPS unavailable',paused:'Paused',recording:'Moving time'})[st]
 let prompt=({waiting:watch?'Accept the prompt on the watch, or open Ridge GPS from your activities.':'Allow precise location when asked.',seeking:watch?'Wait outside for GPS. You can start once the watch is ready.':'Step outside. Recording starts after a reliable GPS fix.',ready:'Start now on the phone or press START on the watch.'})[st]
 const pace=a.meters>0?time(Math.round(a.seconds*(s.profile.unit==='mi'?1609.344:1000)/a.meters)):'—'
 let controls=pending?`<p class="center muted">Waiting for ${watch?'watch':'phone'} confirmation…</p>`:
   stale?btn('Refresh status','gps:sync','sync'):
   st==='ready'?btn('Start '+a.sport,'gps:start','play'):
   paused?btn('Resume','gps:resume','play')+btn('Finish & save','gps:finish','check','alt'):
   on?`<div class="grid2">${btn('Lap','gps:lap','flag','alt')}${btn('Pause','gps:pause','pause')}</div>`:''
 if(['waiting','ready','seeking','error'].includes(st)&&!pending)controls+=link('Cancel setup','gps:cancel')
 return `<div class="screen night">${top('Outdoor '+a.sport,'today','gps:sync','sync')}
 <div class="content" style="justify-content:space-between">
 <div class="rowflex centerFlex accent">${icon(a.target)}${source(a.target)}</div>
 <div class="center"><div class="eyebrow muted">${stale?'Last update · '+esc(label):esc(label)}</div>
 <div class="display" style="font-size:clamp(62px,${a.seconds>=3600?18:25}vw,110px);margin-block:12px">${time(a.seconds)}</div>
 ${a.minutes?`<b class="accent">${a.seconds>=a.minutes*60?'Time goal reached':a.minutes+' min goal'}</b>`:''}</div>
 <div class="grid2 center">${[[distance(a.meters),s.profile.unit==='mi'?'Miles':'Kilometers'],[pace,'Pace / '+s.profile.unit]].map(([v,l])=>`<div><div class="display accent">${v}</div><div class="eyebrow">${l}</div></div>`).join('')}</div>
 <div class="stack"><div class="divider"></div><div class="between"><span class="rowflex">${icon('flag')}Current lap</span><b>${a.laps+1}</b></div>
 ${watch?`<div class="divider"></div><div class="between"><span class="rowflex">${icon('heart')}Heart rate</span><b>${a.hr>0?a.hr+' bpm':'—'}</b></div>`:''}</div>
 <div class="stack">${stale?'<p class="muted">Updates paused. Check the watch before taking any action.</p>':''}
 ${(feedback||a.detail||prompt)?'<p class="muted">'+esc(feedback||a.detail||prompt)+'</p>':''}
 ${controls}
 ${!pending&&(stale||st==='error'||feedback||st==='waiting')?link('Leave session screen','gps:detach'):''}</div></div></div>`
}
function drawRoute(a){
 let pts=[]
 try{if(a.hasRoute)pts=JSON.parse(localStorage.getItem('route:'+a.id)||'[]')}catch{}
 if(!pts||pts.length<2)return ''
 let scaleX=Math.cos(pts[0][0]*Math.PI/180)
 let x=pts.map(p=>p[1]*scaleX),y=pts.map(p=>-p[0]),left=Math.min(...x),right=Math.max(...x),low=Math.min(...y),high=Math.max(...y)
 let k=Math.min(296/Math.max(right-left,.0001),142/Math.max(high-low,.0001))
 let points=x.map((v,i)=>[(170+k*(v-(left+right)/2)).toFixed(1),(90+k*(y[i]-(low+high)/2)).toFixed(1)])
 return `<svg viewBox="0 0 340 180" width="100%" aria-label="GPS track" style="border-radius:16px;background:#123123">
 <polyline points="${points.join(' ')}" stroke="#94ff46" fill="none" stroke-width="3" stroke-linejoin="round"/>
 ${[points[0],points.at(-1)].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="5" stroke="#08140f" stroke-width="2" fill="${i?'#94ff46':'#fff'}"/>`).join('')}</svg>`
}
function recap(a){
 const pace=a.meters?time(Math.round(a.seconds*(s.profile.unit==='mi'?1609.344:1000)/a.meters)):'—'
 let stats=[[time(a.seconds),'Moving time'],[pace,'Avg pace / '+s.profile.unit],[a.laps+1,'Laps']]
 return `<div class="screen night">${top('Activity saved','logbook','progress','progress')}
 <div class="content"><div class="eyebrow accent">${short(new Date(a.ts*1000))}  ·  ${source(a.source)}</div><h1 class="display">${a.sport} complete</h1>
 ${drawRoute(a)||`<div class="center">${art('shoe')}</div>`}</div>
 <div class="paper sheet content">
 <div class="eyebrow">Distance</div><div class="display large">${distance(a.meters)} ${s.profile.unit}</div>
 <div class="divider"></div><div class="between">${stats.map(([v,l])=>`<div><div class="display" style="font-size:30px">${v}</div><small>${l}</small></div>`).join('')}</div>
 <p class="small">${a.source==='watch'?'Watch summary synced. Your full activity file is on the Garmin.':'Recorded with phone GPS.'}</p>
 ${btn('View progress','progress')+link('Done','today')}</div></div>`
}
function tick(){
 if(!live)return
 if(pending&&now()-pending.sent>12){
   pending=null;feedback='No confirmation yet. Check the recorder or refresh.';refresh()
 }
 if(R.screen==='live'&&live.target==='watch'&&now()-lastUpdate===16)refresh()
}
return {get active(){return live},get connected(){return connected},receive,action,tick,recap,
 render:screen=>screen==='watch'?watchScreen():screen==='live'?liveScreen():setup(screen)}
})()
