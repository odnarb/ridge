import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';


const source = name => readFileSync(new URL(`../android/app/src/main/assets/${name}.js`,import.meta.url),'utf8');
function launch(storage = new Map()) {
  let clock = Date.now(), inputHandler;
  const nodes = {};
  const context = createContext({
    window:{}, setTimeout:()=>0, clearTimeout:()=>{},
    Date:class extends Date { static now() {return clock;} },
    localStorage:{getItem:key=>storage.get(key)||null, setItem:(key,text)=>storage.set(key,text)},
    document:{addEventListener:(_,f)=>{inputHandler=f;},getElementById:key=>nodes[key]||null}
  });
  for (const name of ['core','lift']) runInContext(source(name),context);
  const {R, Lift} = context.window;
  const render = screen=>Lift.render(screen||R.screen);
  Object.assign(R,{
    toast(msg) {this.notice=msg;},
    draw() {render();},
    go(screen) {this.show(screen);this.draw();},
    finish(activity) {this.state.activities.unshift(activity);this.save();this.show('finish');}
  });
  const act = (id,v) => Lift.action('lift:'+id,String(v??''));
  const field = (key,value) => inputHandler({target:{dataset:{liftField:key},id:'lift-'+key, value:String(value), style:{}}});
  const advance = seconds=>{clock+=seconds*1000;Lift.tick();};
  R.show('workout');
  return {R,Lift,act,field,render,advance,nodes,storage};
}
test('new lift has blank fields, drafts survive guide, history and an app restart',()=>{
  const {R,act,render,field,storage} = launch();
  act('start');
  assert.equal(R.screen,'set');
  assert.match(render(),/id="lift-weight"[^>]+value=""/);
  assert.match(render(),/id="lift-reps"[^>]+value=""/);
  act('record'); assert.match(R.notice,/weight/);
  field('weight','25,5'); field('reps','10');
  assert.match(render('guide'),/Quick cues/);
  assert.match(render('history'),/first entry/);
  const relaunch = launch(storage);
  relaunch.act('start');
  assert.match(relaunch.render(),/id="lift-weight"[^>]+value="25.5"/);
  relaunch.act('record');
  assert.equal(relaunch.Lift.summary().logged,1);
  assert.equal(relaunch.R.state.lift.session.items[0].sets[0].weight,25.5);
});
test('edit a completed set, undo, log again and save once',()=>{
  const {R,Lift,act,field,render,advance} = launch();
  act('start'); field('weight','15'); field('reps','8'); act('record');
  field('reps','9'); act('editset',0); field('weight','20'); act('record');
  assert.equal(R.state.lift.session.items[0].draft.reps,'9');
  assert.equal(R.state.lift.session.items[0].sets[0].weight,20);
  act('record'); act('undo');
  assert.equal(Lift.summary().logged,1);
  act('record'); advance(120); act('review'); act('effort','easy'); act('save'); act('save');
  assert.equal(R.state.activities.length,1);
  const a = R.state.activities[0];
  assert.equal(a.sport,'strength'); assert.equal(a.seconds,120); assert.equal(a.count,1);
  assert.equal(a.lifts[0].sets[0].weight,20); assert.equal(a.lifts[0].sets[1].reps,9);
  assert.equal(a.effort,'easy'); assert.equal(a.sets,2);
  act('start');
  assert.match(render(),/id="lift-weight"[^>]+value="20"/);
  act('record');
  assert.match(render(),/id="lift-reps"[^>]+value="9"/);
  assert.match(render('history'),/Most reps at 20 lb/);
});
test('rest countdown uses elapsed time and remains available from the guide',()=>{
  const {R,act,field,advance,nodes} = launch();
  nodes['lift-rest']={}; nodes['lift-elapsed']={};
  act('start'); field('weight',20); field('reps',9); act('record');
  R.go('guide'); advance(7); assert.equal(nodes['lift-rest'].textContent,'00:53');
  act('rest',15); advance(5); assert.equal(nodes['lift-rest'].textContent,'01:03');
  assert.equal(R.screen,'guide'); assert.equal(nodes['lift-elapsed'].textContent,'00:12');
  advance(1000); assert.equal(nodes['lift-rest'].textContent,'00:00');
  act('rest',15); act('rest',0); advance(0); assert.equal(nodes['lift-rest'].textContent,'00:00');
});
test('swapping before launch keeps original routine untouched and history distinct',()=>{
  const {R,act,field,render} = launch();
  act('swaps'); act('swap',0); assert.match(render(),/Bench taken/);
  act('replace','floor'); assert.match(render(),/Dumbbell floor press/);
  act('start'); field('weight',30); field('reps',10); act('record');
  act('swap',0); act('replace','wall');
  assert.equal(R.state.lift.session.items[0].id,'floor');
  act('save'); assert.match(render('workout'),/Dumbbell bench press/);
  act('start'); assert.match(render(),/id="lift-weight"[^>]+value=""/);
  assert.equal(R.state.activities[0].lifts[0].id,'floor');
});
test('stored unit survives a mid-session switch and converts in a new session',()=>{
  const {R,act,field,render} = launch();
  act('start'); field('weight',20); field('reps',10); act('record');
  R.state.profile.unit='km'; act('save');
  assert.equal(R.state.activities[0].lifts[0].unit,'lb');
  act('start'); assert.match(render(),/id="lift-weight"[^>]+value="9.07"/);
  assert.match(render('history'),/9.07 kg/);
});
test('custom routine creation, editing, ordering, and bodyweight seconds',()=>{
  const {R,act,field,render,Lift} = launch();
  act('new'); field('name','<Abs & arms>'); act('add','curl'); act('add','plank');
  act('up',1); act('less',0); act('saveroutine');
  assert.match(render(),/&lt;Abs &amp; arms&gt;/); assert.equal(Lift.summary().count,2);
  act('start'); assert.match(render(),/Seconds/); assert.doesNotMatch(render(),/id="lift-weight"/);
  field('reps',20); act('record'); act('record'); act('extra'); act('record'); act('next');
  assert.match(render(),/Dumbbell curl/); act('save');
  assert.equal(R.state.activities[0].lifts[0].timed,true);
  assert.equal(R.state.activities[0].lifts[0].sets[0].weight,null);
  act('builder',3); act('remove',0); act('saveroutine'); assert.equal(Lift.summary().count,1);
});
test('phase and readiness inform optional progression without silent weight changes',()=>{
  const {R,act,field,render,advance} = launch();
  R.state.profile.phase='gain'; R.day().energy='Rested';
  act('start'); field('weight',15); field('reps',8); act('record'); act('effort','easy'); act('save');
  advance(1); act('start'); assert.match(render(),/Try 9 reps/);
  R.day().energy='Tired'; assert.match(render(),/Lighter day/);
  R.day().energy='Rested'; R.state.profile.phase='lose'; assert.match(render(),/Hold steady/);
  R.state.profile.phase='gain';
  for(let n=0;n<2;n++) {
    field('reps',10); act('record'); act('record'); act('record');
    act('effort','easy'); act('save'); advance(1); act('start');
  }
  assert.match(render(),/smallest extra weight/);
  assert.match(render(),/id="lift-weight"[^>]+value="15"/);
});
test('library opens single exercises, discard requires a separate action and keeps history intact',()=>{
  const {R,act,render,Lift} = launch();
  act('library'); assert.match(render(),/Wall push-up/);
  act('preview','wall'); assert.match(render(),/Quick cues/);
  act('quick'); assert.equal(Lift.summary().count,1); assert.equal(Lift.summary().active,true);
  act('plus','reps'); act('record'); act('discard'); assert.equal(Lift.summary().logged,1);
  act('confirmdiscard'); assert.equal(Lift.summary().active,false); assert.equal(R.state.activities.length,0);
  assert.equal(Lift.summary().count,5);
});
