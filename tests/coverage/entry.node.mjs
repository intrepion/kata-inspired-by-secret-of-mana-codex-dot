import test from 'node:test';
import assert from 'node:assert/strict';
import {installBrowser} from './browser-fixture.mjs';
import {AREAS, createGame, enterArea, restore, warningRadius} from '../../src/domain.ts';

test('the real title, pause and reset flows preserve a saved journey unless reset is confirmed',async()=>{
 const browser=installBrowser(),{$,events,doc,save,buttons,notes,frame}=browser;
 await import('../../src/main.ts');
 const buttonsFor=(name)=>{const b=$('overlay').children.find(x=>x.dataset.do===name);assert.ok(b,name);return b;};
 assert.match($('overlay').html,/forest is calling/);
 $('commands').click();assert.match($('overlay').html,/forest is calling/);
 $('help').click();assert.match($('overlay').html,/traveler’s guide/);
 $('commands').click();assert.match($('overlay').html,/forest is calling/);
 buttonsFor('guide').click();assert.match($('overlay').html,/traveler’s guide/);
 buttonsFor('close').click();assert.match($('overlay').html,/forest is calling/);
 buttonsFor('begin').click();assert.equal($('overlay').hidden,true);assert.equal(browser.focused,$('world'));
 const current=()=>restore(save.get('wildheart-journey-v1'));
 assert.equal(current().area,0);
 let now=performance.now();frame(now+=125);
 const cards=$('party').children;
 cards[1].click();assert.equal(cards[1].querySelector('.role').textContent,'LEADER');
 $('commands').click();assert.match($('overlay').html,/moment by the lantern/);
 buttonsFor('tactic').click();assert.match($('overlay').html,/Companions: Follow/);
 buttonsFor('save').click();const before=save.get('wildheart-journey-v1');
 buttonsFor('reset').click();assert.match($('overlay').html,/Start a new journey/);
 buttonsFor('close').click();assert.equal(save.get('wildheart-journey-v1'),before);
 $('commands').click();buttonsFor('reset').click();buttonsFor('new').click();
 assert.equal(current().leader,0);assert.equal($('overlay').hidden,true);
 $('sound').click();assert.equal($('sound').attrs['aria-pressed'],'true');
 $('motion').click();assert.match($('motion').textContent,/off/);
 $('world').onpointerdown({clientX:905,clientY:288});
 for(let i=0;i<170;i++)frame(now+=50);
 $('interact').click();frame(now+=150);
 assert.notEqual($('world-status').textContent,'SAFE HAVEN');
 assert.equal($('bossbar').hidden,false);assert.match($('bossbar').html,/PHASE 1/);
 assert.ok(notes.every(n=>n>0));assert.ok(notes.length>0);
 const event=(key)=>({key,target:$('world'),preventDefault(){}});
 events.get('keydown')(event(' '));frame(now+=150);
 events.get('keyup')(event(' '));events.get('keydown')(event('q'));
 assert.equal($('party').children[1].querySelector('.role').textContent,'LEADER');
 $('magic').click();$('help').click();assert.match($('overlay').html,/traveler’s guide/);
 buttonsFor('close').click();
 document.hidden=true;doc.get('visibilitychange')();
 assert.match($('overlay').html,/moment by the lantern/);
 $('sound').click();assert.equal($('sound').attrs['aria-pressed'],'false');
 document.hidden=false;
 buttonsFor('switch').click();
 assert.equal($('party').children[2].querySelector('.role').textContent,'LEADER');
 $('commands').click();buttonsFor('heal').click();
 assert.equal($('overlay').hidden,true);
 $('commands').click();buttonsFor('cast').click();
 assert.equal($('overlay').hidden,true);
 const strike=$('strike');
 strike.onpointerdown({currentTarget:strike,pointerId:5});assert.equal(strike.pointer,5);
 strike.onlostpointercapture({pointerId:5});frame(now+=150);
 assert.ok(!$('party').children[2].querySelector('.power').classes.has('charging'),'lost pointer capture cancels the held attack');
 $('commands').click();buttonsFor('save').click();
 assert.equal(current().area,1);
 assert.equal(current().leader,2);

 // The pause dialog keeps keyboard focus within its own controls in both directions.
 const press=(key,extra={})=>{
  let prevented=false;
  events.get('keydown')({...event(key),...extra,preventDefault(){prevented=true;}});
  return prevented;
 };
 const overlay=$('overlay');
 const first=overlay.children[0], last=overlay.children.at(-1);
 first.focus();
 assert.equal(press('Tab',{shiftKey:true}),true);
 assert.equal(browser.focused,last);
 assert.equal(press('Tab'),true);
 assert.equal(browser.focused,first);
 frame(now+=150);
 buttonsFor('reset').click();
 assert.equal(press('Escape'),true);
 assert.match(overlay.html,/moment by the lantern/);
 assert.equal(press('Escape'),true);
 assert.equal(overlay.hidden,true);
 assert.equal(browser.focused,$('world'));

 // Pointer release stops a sustained movement; losing focus also clears the input.
 const left=buttons.find(button=>button.dataset.move==='-1,0');
 assert.ok(left,'left movement button');
 const pos=()=>{ $('commands').click();buttonsFor('save').click();const g=current(); assert.equal(press('Escape'),true); return g.party[g.leader].x; };
 const start=pos();
 left.onpointerdown({pointerId:9});
 assert.equal(left.pointer,9);
 for(let i=0;i<4;i++)frame(now+=50);
 events.get('pointerup')({pointerId:9});
 assert.ok(pos()<start,'held left moved the party');
 const released=pos();
 for(let i=0;i<4;i++)frame(now+=50);
 assert.equal(pos(),released,'left did not remain held');
 left.onpointerdown({pointerId:10});
 events.get('blur')();
 assert.match(overlay.html,/moment by the lantern/);
 assert.equal(press('Escape'),true);
 for(let i=0;i<4;i++)frame(now+=50);
 assert.equal(pos(),released,'blur cleared the held movement while paused');

 // A quick direction tap issues a short step; the duplicate click from a long press does not.
 const right=buttons.find(button=>button.dataset.move==='1,0');
 $('commands').click();
 right.onpointerdown({pointerId:11});
 assert.equal(right.pointer,undefined,'paused movement does not capture the pointer');
 right.click();
 assert.equal(press('Escape'),true);
 const tapStart=pos();
 right.onpointerdown({pointerId:12});
 events.get('pointerup')({pointerId:12});
 right.click();
 for(let i=0;i<12;i++)frame(now+=50);
 const tapEnd=pos();
 assert.ok(tapEnd>tapStart,'a quick tap advances the party');
 right.onpointerdown({pointerId:13});
 for(let i=0;i<4;i++)frame(now+=50);
 events.get('pointerup')({pointerId:13});
 right.click();
 const holdEnd=pos();
 for(let i=0;i<5;i++)frame(now+=50);
 assert.equal(pos(),holdEnd,'release after a hold does not queue an extra tap');
 document.hidden=false;
 doc.get('visibilitychange')();
 assert.equal(overlay.hidden,true);

 const keyboardStart=pos();
 assert.equal(press('ArrowLeft'),true);
 for(let i=0;i<4;i++)frame(now+=50);
 events.get('keyup')(event('ArrowLeft'));
 const keyboardEnd=pos();
 assert.ok(keyboardEnd<keyboardStart,'the ArrowLeft alternative moves left');
 for(let i=0;i<4;i++)frame(now+=50);
 assert.equal(pos(),keyboardEnd);
 const leaderBefore=current().leader;
 press('q',{repeat:true});
 assert.equal($('party').children[leaderBefore].querySelector('.role').textContent,'LEADER');
 press('1');
 assert.equal($('party').children[0].querySelector('.role').textContent,'LEADER');
 $('commands').click();
 $('world').onpointerdown({clientX:400,clientY:400});
 strike.onpointerdown({currentTarget:strike,pointerId:18});
 assert.equal(strike.pointer,5,'paused strike does not capture a new pointer');
 $('interact').click();
 $('magic').click();
 press('ArrowRight');
 events.get('keyup')(event(' '));
 assert.match(overlay.html,/moment by the lantern/);
 buttonsFor('tactic').click();buttonsFor('tactic').click();
 assert.match(overlay.html,/Companions: Engage/);
 $('commands').click();assert.equal(overlay.hidden,true);
 strike.onlostpointercapture({pointerId:91});
 strike.onclick({detail:1});
 strike.click();
 assert.match($('party').children[0].querySelector('.role').textContent,/LEADER/);
 press('Enter',{target:strike});assert.equal(overlay.hidden,true);
 for(const code of ['ArrowUp','ArrowDown','ArrowRight']){
   press(code);for(let i=0;i<3;i++)frame(now+=50);events.get('keyup')(event(code));
 }
 press('f');press('h');press('e');
 for(let i=0;i<145;i++)frame(now+=50);
 assert.match($('narration').textContent,/Face your foe and release Space/);
 press('Escape');assert.match(overlay.html,/moment by the lantern/);
 const lead=$('party').children;
 lead[1].click();assert.equal(lead[0].querySelector('.role').textContent,'LEADER');
 events.get('blur')();assert.match(overlay.html,/moment by the lantern/);
 document.hidden=true;doc.get('visibilitychange')();
 assert.match(overlay.html,/moment by the lantern/);
 document.hidden=false;
});

test('canvas shows an active danger warning and hides it when the enemy stops winding up', async()=>{
 const {draw}=await import('../../src/render.ts');
 const calls=[];
 const grad={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient(){return grad;},createRadialGradient(){return grad;},measureText(t){return {width:t.length*8};}},{
  get(o,k){return o[k]??((...args)=>calls.push([k,...args]));}
 });
 const g=createGame();
 assert.equal(enterArea(g,1),true);
 g.cleared.push(1);
 assert.equal(enterArea(g,2),true);
 draw(ctx,g,false);
 const pool=AREAS[2].obstacles[0];
 assert.ok(calls.some(([k,x,y,rx])=>k==='ellipse'&&x===pool.x+pool.w/2&&y===pool.y+pool.h/2&&rx>pool.w/2),'Glasswater draws an oval centered on its pool');
 calls.length=0;
 const e=g.enemies[0];
 e.windup=0.2;
 e.target={x:433,y:333};
 g.effects.push({kind:'hurt',life:0.5,text:'12',x:433,y:333});
 draw(ctx,g,false);
 assert.ok(calls.some(([k,x,y,r])=>k==='arc'&&x===433&&y===333&&r===warningRadius(e)));
 assert.ok(calls.some(([k,t])=>k==='fillText'&&t==='!'));
 assert.ok(calls.some(([k,t])=>k==='fillText'&&t==='12'));
 e.windup=0;
 calls.length=0;
 draw(ctx,g,true);
 assert.ok(!calls.some(([k,t])=>k==='fillText'&&t==='!'));
 assert.ok(calls.some(([k,t,x,y])=>k==='fillText'&&t==='12'&&x===433&&y===298));
});

test('canvas draws highland barriers, fallen travelers and elemental feedback', async()=>{
 const {draw}=await import('../../src/render.ts');
 const g=createGame();
 for(const area of [1,2,3]){assert.ok(enterArea(g,area));if(area<3)g.cleared.push(area);}
 const calls=[];
 const gradient={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient(){return gradient;},createRadialGradient(){return gradient;},measureText(t){return {width:t.length*8};}},{
  get(o,k){return o[k]??((...args)=>calls.push([k,o.fillStyle,o.strokeStyle,...args]));}
 });
 const e=g.enemies[0];e.hp=e.maxHp-10;e.burn=2;e.slow=2;e.flash=.1;
 const fallen=g.party[0];fallen.hp=0;
 g.effects.push({kind:'hit',text:'10',life:.5,x:e.x,y:e.y},
   ...['ember','tide','gale'].map((kind,i)=>({kind,life:.4,x:100+20*i,y:300})));
 draw(ctx,g);
 assert.ok(calls.some(([kind,,stroke])=>kind==='stroke'&&stroke==='#ffcc7b99'));
 assert.ok(calls.some(([kind,fill,,text])=>kind==='fillText'&&text==='✦'&&fill==='#fff0c5'));
 assert.ok(calls.some(([kind,fill])=>kind==='fillRect'&&fill==='#e0bc82'));
 assert.ok(calls.some(([kind,,stroke])=>kind==='strokeRect'&&stroke==='#a3eafb'));
 assert.ok(calls.some(([kind,fill])=>kind==='fill'&&fill==='#ffb16b'));
 for(const color of ['#ffb27a','#b3eef6','#e7ccff'])assert.ok(calls.some(([kind,,stroke])=>kind==='stroke'&&stroke===color));
 assert.ok(calls.some(([kind,fill,,text])=>kind==='fillText'&&fill==='#fff4c6'&&text==='10'));
 e.flash=0;
 calls.length=0;draw(ctx,g);
 assert.ok(calls.some(([kind,fill])=>kind==='fill'&&fill==='#d89a7a'),'the unflashing Ember enemy keeps its regional palette');
 g.cleared.push(3);assert.ok(enterArea(g,4));
 draw(ctx,g,true);
 assert.ok(calls.some(([kind])=>kind==='bezierCurveTo'));
});
