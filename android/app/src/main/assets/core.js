'use strict';
window.R = (() => {
const ic={today:'M3 10L12 3L21 10V21H15V14H9V21H3Z',train:'M3 9V15M6 6V18M18 6V18M21 9V15M6 12H18',progress:'M3 20V15M10 20V11M17 20V7M3 10L10 6L14 8L21 2',sync:'M4 10A8 8 0 0 1 18 6L21 9M21 4V9H16M20 14A8 8 0 0 1 6 18L3 15M3 20V15H8',plus:'M5 12H19M12 5V19',chev:'M9 6L15 12L9 18',back:'M20 12H4M11 5L4 12L11 19',sleep:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',heart:'M12 21L3 12C-2 4 7 1 12 7C17 1 26 4 21 12Z M5 12H9L11 9L13 15L15 12H19',water:'M12 2Q19 11 19 15A7 7 0 1 1 5 15Q5 11 12 2Z',walk:'M9 21L12 14L10 10L13 6L17 11H21M4 14L7 9L13 6M11 12L16 15L18 21M13 3A1.5 1.5 0 1 0 16 3A1.5 1.5 0 1 0 13 3',run:'M2 8L7 5L12 8L17 12L22 8M13 9L9 14L4 14L2 11M9 14L15 16L12 22M14 4A1.5 1.5 0 1 0 17 4A1.5 1.5 0 1 0 14 4',check:'M4 12L9 17L20 6',bolt:'M14 2L4 14H11L10 22L20 10H13Z',settings:'M3 7H9M13 7H21M3 17H13M17 17H21M9 4V10H13V4ZM13 14V20H17V14Z',clock:'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3M12 7V12L16 14',pin:'M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22M9 9A3 3 0 1 0 15 9A3 3 0 1 0 9 9',pause:'M8 5V19M16 5V19',flag:'M5 22V3L20 6L5 12',pluscircle:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 8V16M8 12H16',more:'M4 12H5M11 12H12M18 12H19'};
Object.assign(ic,{arr:'M4 12H20M13 5L20 12L13 19',up:'M5 19L19 5M6 5H19V18',swap:'M3 7H20L15 2M21 17H4L9 22',cal:'M4 6H20V21H4ZM4 10H20M8 3V8M16 3V8',bell:'M4 17H20L18 14V10C18 1 6 1 6 10V14ZM10 20Q12 23 14 20',phone:'M6 2H18V22H6ZM10 19H14',watch:'M8 6L9 2H15L16 6M8 18L9 22H15L16 18M5 12A7 7 0 1 0 19 12A7 7 0 1 0 5 12M12 8V12L14 13',lock:'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 14V16',mug:'M4 8H17V16Q17 20 13 20H8Q4 20 4 16ZM17 9H19C23 9 23 16 17 16M8 5V2M13 5V2',person:'M4 21V19C4 12 20 12 20 19V21M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7',minus:'M5 12H19',x:'M5 5L19 19M5 19L19 5',list:'M8 5H21M8 12H21M8 19H21M3 5H4M3 12H4M3 19H4',peak:'M2 19L10 5L14 12L17 8L23 19ZM7 11L10 13L12 10',fork:'M5 3V8Q5 12 9 12V21M9 3V12M13 3V8Q13 12 9 12M19 21V3Q15 7 16 14H19'})
Object.assign(ic,{
  edit:'M4 16L17 3L21 7L8 20H4ZM14 6L18 10',arrow:ic.arr,history:'M3 11A9 9 0 1 1 5 18M3 5V11H9M12 7V12L16 14',
  search:'M17 17L22 22M18 10A8 8 0 1 0 2 10A8 8 0 1 0 18 10',done:ic.check,book:'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
  trash:'M3 6H21M9 6V3H15V6M5 6L7 21H17L19 6M10 10V17M14 10V17',play:'M6 3L20 12L6 21Z',down:'M6 9L12 15L18 9'
})
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const icon=(k,size=22)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" stroke="currentColor" stroke-width="2" fill="${k==='play'?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ic[k]||ic.chev}"/></svg>`
const art=k=>`<img class="art" src="gear-${esc(k)}.svg" alt="">`
const ico=(k,action,name=action,shade=false)=>`<button class="btnIcon${shade?' shade':''}" aria-label="${esc(name)}" data-act="${esc(action)}">${icon(k)}</button>`
const top=(title,back,right='',symbol='more')=>`<div class="bar">${ico('back',back,'Back')}<span>${esc(title)}</span>${right?ico(symbol,right):'<span></span>'}</div>`
const btn=(label,action,symbol='arrow',cls='')=>`<button class="primary ${cls}" data-act="${esc(action)}">${esc(label)}${symbol?icon(symbol,21):''}</button>`
const link=(label,key)=>`<button class="link" data-act="${esc(key)}">${esc(label)}</button>`
const cap=(title,label='',key='')=>`<div class="cap"><h2>${esc(title)}</h2>${label?link(label,key):''}</div>`
const row=(key,title,sub,action,value='',trailing='')=>`<button class="item" data-act="${esc(action)}" data-val="${esc(value)}">${key?'<span class="badge '+esc(key)+'">'+icon(key)+'</span>':''}<span class="flex"><b>${esc(title)}</b>${sub?'<small>'+esc(sub)+'</small>':''}</span>${trailing!==''?'<b class="trailing">'+esc(trailing)+'</b>':''}<span class="chev">${icon('chev',16)}</span></button>`
const nav=(active='train')=>`<nav class="nav">${['today','train','progress'].map(s=>`<button data-go="${s}" class="${s===active?'active':''}" ${s===active?'aria-current="page"':''}><span>${icon(s,23)}</span>${s[0].toUpperCase()+s.slice(1)}</button>`).join('')}</nav>`
const tabs=(list,selected,act)=>`<div class="tabs">${list.map(([val,label])=>`<button data-act="${act}" data-val="${val}" aria-pressed="${selected===val}" class="${selected===val?'active':''}">${esc(label)}</button>`).join('')}</div>`
const pad=x=>String(x).padStart(2,'0')
const time=secs=>{let n=Math.max(0,Math.floor(Number(secs)||0));return (n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)}
const duration=mins=>mins?((mins>=60?Math.floor(mins/60)+'h ':'')+Math.round(mins%60)+'m'):'—'
const date=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const offset=(days,dt=new Date())=>{let d=new Date(dt);d.setHours(12,0,0,0);d.setDate(d.getDate()+days);return d}
const noon=str=>new Date(str+'T12:00:00')
const short=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'})
const week=()=>Array.from({length:7},(_,i)=>offset(i-(new Date().getDay()+6)%7))
const now=()=>Math.floor(Date.now()/1000)
const number=n=>Number(n).toLocaleString('en-US')
const native=()=>typeof window.RidgeNative?.send==='function'
function send(msg){if(!native())return false;try{window.RidgeNative.send(JSON.stringify(msg));return true}catch{toast('Couldn’t reach Android. Try again.');return false}}
const defaults=()=>({profile:{name:'',phase:'maintain',unit:'mi',weekly:3,water:8,steps:10000,wake:'07:00',bed:'22:30',workout:'17:30',routine:'strength'},days:{},lift:{},activities:[],alerts:{},weights:{},health:false,seq:0})
const key='ridge.local.v1'
let data=defaults(),canWrite=true,screen='today',toastId
try{const saved=JSON.parse(localStorage.getItem(key));if(saved)data={...data,...saved,profile:{...data.profile,...saved.profile}}}catch{canWrite=false}
function toast(text){let tip=document.getElementById('toast');tip.textContent=text;clearTimeout(toastId);toastId=setTimeout(()=>tip.textContent='',3800)}
function save(){
  if(canWrite)try{localStorage.setItem(key,JSON.stringify(data));return true}catch{}
  toast('Local storage unavailable. Keep Ridge open to preserve unsaved changes.');return false
}
const day=()=>data.days[date()]??=( {cups:0,meals:[],symptoms:[]} )
const phase=()=>({lose:'Lose fat',gain:'Build muscle',maintain:'Maintain'}[data.profile.phase])
const unit=()=>data.profile.unit==='mi'?'lb':'kg'
const distance=m=>(m/(data.profile.unit==='mi'?1609.344:1000)).toFixed(2)
const activities=()=>[...data.activities].sort((a,b)=>b.ts-a.ts)
const onDay=(item,dt=date())=>date(new Date(item.ts*1000))===dt
const weekCount=()=>{let days=week().map(date);return data.activities.filter(a=>days.includes(date(new Date(a.ts*1000)))).length}
const chart=(vals,labels,selected)=>`<div class="chart">${vals.map((v,i)=>`<div class="column ${i===selected?'active':''}"><b>${v||''}</b><i style="height:${v/Math.max(...vals,1)*67}%"></i><small>${labels[i]}</small></div>`).join('')}</div>`
function summit(count=weekCount(),goal=data.profile.weekly){
 const pct=Math.min(1,count/goal), trail='M-2 216L52 204L77 192L119 195L158 166L187 171L221 149L254 132L245 121L265 100L280 71'
 const places=[[0,216],[52,204],[77,192],[119,195],[158,166],[187,171],[221,149],[254,132],[245,121],[265,100],[280,71]]
 const end=Math.round(pct*10), [x,y]=places[end]
 return `<div class="summit"><svg viewBox="0 0 390 244" aria-hidden="true"><image href="summit.svg" width="390" height="248"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="${trail}" stroke="#04160a" stroke-width="4.7"/><path d="${trail}" stroke="#fff" stroke-width="2.2" stroke-dasharray="5 6"/>
 <path d="M${places.slice(0,end+1).join('L')}" stroke="var(--g)" stroke-width="3.7" class="trail"/>
 ${places.filter((_,i)=>i<end&&i>0&&i%3===1).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="var(--g)"/>`).join('')}
 <path d="M280 71V48L296 54L280 60" stroke="#05120a" fill="#05120a" stroke-width="2.4"/>
 <circle cx="${Math.max(x,10)}" cy="${y}" r="8" stroke="#071b10" stroke-width="4" fill="var(--g)"/></g></svg>
 <button class="tally" data-go="progress"><div class="eyebrow">${count>=goal?'Summit reached':'This week'}</div><div class="display">${count}<span> / ${goal}</span></div><b>workouts</b></button></div>`
}
const ui={get state(){return data}, get screen(){return screen},show(name){screen=name},esc,icon,art,ico,top,btn,link,cap,row,nav,tabs,pad,time,duration,date,offset,noon,short,week,now,number,native,send,toast,save,day,phase,unit,distance,activities,onDay,weekCount,chart,summit}
return ui
})()
