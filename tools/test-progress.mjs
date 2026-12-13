import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';


const source = name => readFileSync(new URL(`../android/app/src/main/assets/${name}.js`,import.meta.url),'utf8');

function app(dateString='2026-12-12T16:20:00') {
  const fixed=new Date(dateString);
  const ctx=createContext({
    setTimeout:()=>0, clearTimeout:()=>{},
    Date:class extends Date {
      constructor(...args){if(args.length)super(...args); else super(+fixed);}
      static now(){return +fixed;}
    },
    document:{addEventListener:()=>{},getElementById:()=>null},
    localStorage:{getItem:()=>null,setItem:()=>{}}
  });
  ctx.window=ctx;
  for (const name of ['core','lift','day','progress']) runInContext(source(name),ctx);
  const {R,Lift,Progress:P}=ctx;
  Object.assign(R,{draw(){},go(route){this.show(route);},recap(id){P.recap(id);this.go('finish');}});
  ctx.Track={recap(activity){return 'GPS '+activity.id;}};
  const trail=(when,seconds,sport='run')=>({ts:Date.parse(when)/1000, sport, seconds, meters:100, title:'Track', id:when+sport});
  const lift=(when,reps=8,weight=22)=>({...trail(when,1500,'strength'),title:'My lift',sets:1,count:1,effort:'easy',
    lifts:[{name:'Goblet squat',id:'goblet',unit:'lb',sets:[{weight,reps}]}]});
  return {R,Lift,P,trail,lift,items:R.state.activities};
}
test('all progress screens support zero recorded workouts',()=>{
  const {P}=app();
  for(const s of ['progress','review','logbook','next','finish']){
    const screen=P.render(s);
    assert.doesNotMatch(screen,/undefined|NaN/);
  }
  assert.match(P.render('progress'),/0 min/);
  assert.match(P.render('next'),/First session/);
});
test('local week spans months, DST and calendar years without losing midnight sessions',()=>{
  const {P,items,trail}=app('2027-01-02T16:40:00');
  items.push(trail('2026-12-27T23:59:59',600),trail('2026-12-28T00:00:00',90),trail('2027-01-01T00:01:00',30));
  assert.match(P.render('progress'),/2 min/);
  P.action('prog:older'); assert.match(P.render('progress'),/10 min/);
  P.action('prog:period','month'); assert.match(P.render('progress'),/30 s/);
  P.action('prog:period','year'); P.action('prog:older'); assert.match(P.render('progress'),/11 min/);
  P.action('prog:newer'); assert.match(P.render('progress'),/30 s/);
  const spring=app('2026-03-08T20:00:00');
  spring.items.push(spring.trail('2026-03-02T00:15:00',120),spring.trail('2026-03-08T19:00:00',180));
  assert.match(spring.P.render('progress'),/5 min/);
});
test('outdoor activity recap delegates to tracker while strength shows real lift comparisons',()=>{
  const {P,items,trail,lift}=app();
  const gps=trail('2026-12-10T20:00:00',600);
  const one=lift('2026-12-09T20:00:00',7),two=lift('2026-12-11T20:00:00',9);
  items.push(gps,one,two);
  P.recap(gps.id); assert.ok(P.render('finish').endsWith('GPS '+gps.id));
  P.recap(two.id); assert.match(P.render('finish'),/2 more reps/);
  P.recap(one.id); assert.doesNotMatch(P.render('finish'),/more reps/);
  P.action('prog:filter','run'); assert.doesNotMatch(P.render('logbook'),/My lift/);
  P.action('prog:filter','strength'); assert.match(P.render('logbook'),/My lift/);
});
test('a rested check-in unlocks optional rep progression, adaption supersedes it',()=>{
  const {R,Lift,P,items,lift}=app();
  items.push(lift('2026-12-11T20:00:00',9));
  R.state.profile.phase='gain';
  R.day().energy='Rested';
  assert.match(P.render('next'),/Use this plan/);
  P.action('prog:apply'); assert.equal(R.screen,'workout');
  assert.match(P.render('next'),/Plan updated/);
  Lift.action('lift:pick','1'); Lift.action('lift:beginpreview');
  assert.equal(R.state.lift.session.items[1].draft.reps,10);
  Lift.action('lift:confirmdiscard');
  R.day().adapt=true; assert.match(P.render('next'),/lighter plan/);
  P.action('prog:apply'); assert.equal(R.screen,'plan');
  assert.equal(Lift.suggestion().eligible,false);
});
test('a suggestion expires if energy changes before the workout starts',()=>{
  const {R,Lift,P,items,lift}=app();
  items.push(lift('2026-12-11T20:00:00',8));
  R.state.profile.phase='gain';
  R.day().energy='Rested';
  P.action('prog:apply'); R.day().energy='Tired';
  Lift.action('lift:pick','1'); Lift.action('lift:beginpreview');
  assert.equal(R.state.lift.session.items[1].draft.reps,8);
});
