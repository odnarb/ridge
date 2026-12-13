import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

// Real scheduling, data model and incoming messages. Neither an Android device
// nor a health account is needed for these boundary tests.
function app(store=new Map()) {
  const messages=[], fields={}
  const context={
    document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>fields[id]??={value:''}},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    RidgeNative:{send:m=>messages.push(JSON.parse(m))},
    Lift:{summary:()=>({minutes:35,count:5,name:'Full body A'})},
    setTimeout(){},clearTimeout(){},console
  }
  context.window=context
  vm.createContext(context)
  for(const name of ['core','day'])vm.runInContext(readFileSync(new URL('../android/app/src/main/assets/'+name+'.js',import.meta.url),'utf8'),context)
  Object.assign(context.R,{draw(){},go:context.R.show})
  return {...context,messages,fields,store}
}

test('A later wake reschedules today but preserves usual hours',()=>{
  const {R,Day,fields,store}=app()
  const normal=Day.plan()
  fields.bed={value:'23:21'}
  fields.wake={value:'08:14'}
  Day.action('saveSleep')
  assert.equal(R.day().sleep.minutes,533)
  assert.equal(Day.plan().times[4]-normal.times[4],74)
  assert.equal(R.state.profile.wake,'07:00')
  assert.equal(app(store).R.day().sleep.wake,'08:14')
})

test('Readiness suggests a change and waits for acceptance. No private symptoms on the wire',()=>{
  const {R,Day,messages}=app()
  Day.action('dailySport','run')
  Day.action('sym:1')
  assert.equal(Day.plan().sport,'run')
  Day.action('energy','Tired')
  assert.ok(Day.plan().low)
  assert.equal(Day.plan().sport,'run')
  Day.action('adaptYes')
  assert.equal(Day.plan().sport,'walk')
  Day.action('notify:1')
  assert.equal(messages.at(-1).items.length,1)
  assert.doesNotMatch(JSON.stringify(messages),/energy|cramps|cycle|symptoms|Tired/i)
  Day.action('restore')
  assert.equal(Day.plan().sport,'run')
  assert.equal(R.day().adapt,false)
})

test('Scheduling respects selected days and repeats only enabled reminders',()=>{
  const {R,Day,messages}=app()
  assert.equal(R.state.profile.trainingDays.length,3)
  const today=new Date().getDay()
  Day.action('trainDay:'+today)
  assert.equal(R.state.profile.weekly,2)
  assert.equal(Day.plan().rest,true)
  Day.action('notify:1')
  assert.equal(messages.at(-1).items[0].days&(1<<today),0)
  Day.action('notify:1')
  assert.deepEqual(JSON.parse(JSON.stringify(messages.at(-1).items)),[])
  Day.action('notify:3')
  assert.equal(messages.at(-1).items[0].weekday,2)
})

test('Health permission is optional, step sources never double count and manual input wins',()=>{
  const {R,Day}=app()
  Day.receive({steps:255})
  assert.equal(R.day().steps,undefined)
  R.state.health=true
  Day.receive({steps:255})
  assert.equal(R.day().steps,255)
  R.day().stepSource='Garmin'
  Day.receive({steps:400})
  assert.equal(R.day().steps,255)
  R.day().sleep={minutes:460,wake:'06:20',source:'Manual'}
  Day.receive({sleep:{minutes:420,wake:'06:10'}})
  assert.equal(R.day().sleep.minutes,460)
})

test('Meal, water, weight, phase and weekly goals persist separately',()=>{
  const {R,Day,fields,store}=app()
  Day.action('phase','gain')
  Day.action('block','8')
  const screen = Day.render('goal')
  assert.match(screen,/Phase length/)
  assert.match(screen,/data-act="block" data-val="8" aria-pressed="true"/)
  assert.match(screen,/Review on/)
  Day.action('meal:2')
  Day.action('water+')
  fields.weight={value:'194'}
  Day.action('weigh')
  const other=app(store)
  const saved=other.R.state
  assert.equal(saved.profile.phase,'gain')
  assert.equal(saved.profile.block,8)
  assert.equal(other.R.day().cups,1)
  assert.equal(other.R.day().meals[0],2)
  assert.ok(Math.abs(saved.weights[R.date()]-88)<0.01)
  assert.equal(other.R.weekCount(),0)
})
