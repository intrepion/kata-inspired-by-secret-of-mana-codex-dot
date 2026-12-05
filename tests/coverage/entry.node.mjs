import test from 'node:test';
import assert from 'node:assert/strict';
import {AREAS, createGame, enterArea, restore, warningRadius} from '../../src/domain.ts';

test('the real title, pause and reset flows preserve a saved journey unless reset is confirmed',async()=>{
 const n=new Map(), events=new Map(), doc=new Map(), save=new Map();
 let focused;const notes=[];
 const grad={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient(){return grad;},createRadialGradient(){return grad;},measureText(t){return {width:t.length*8};}},{get(o,k){return o[k]??(()=>{});}});
 class Item {
  constructor(tag='div',id=''){this.tagName=tag.toUpperCase();this.id=id;this.dataset={};this.attrs={};this.style={};this.children=[];this.lookup=new Map();this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};}
  set innerHTML(s){this.html=s;for(const [,tag,id] of s.matchAll(/<(\w+)[^>]*?\bid="([^"]+)"/g))n.set(id,new Item(tag,id));
   this.children=Array.from(s.matchAll(/<button[^>]*data-(do|party)="([^"]+)"/g),([_,k,v])=>{const el=new Item('button');el.dataset[k]=v;return el;});}
  querySelector(k){if(k==='button')return this.children[0];if(!this.lookup.has(k))this.lookup.set(k,new Item());return this.lookup.get(k);}
  querySelectorAll(){return this.children;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,v){this['on'+k]=v;}
  click(){if(!this.disabled)this.onclick?.({detail:0,preventDefault(){}});}
  getContext(){return ctx;}
  focus(){focused=this;}
  getBoundingClientRect(){return {left:0,top:0,width:960,height:576};}
  setPointerCapture(id){this.pointer=id;}
 }
 const app=new Item(), $=id=>{assert.ok(n.has(id),id);return n.get(id);};
 const buttons=[];
 globalThis.document={querySelector:()=>app,getElementById:id=>n.get(id),querySelectorAll(){if(!buttons.length)for(const [,a] of app.html.matchAll(/data-move="([^"]+)"/g)){const b=new Item('button');b.dataset.move=a;buttons.push(b);}return buttons;},addEventListener:(k,v)=>doc.set(k,v),hidden:false,get activeElement(){return focused;}};
 globalThis.window={matchMedia:()=>({matches:true}),addEventListener:(k,v)=>events.set(k,v)};
 globalThis.localStorage={getItem:k=>save.get(k)??null,setItem:(k,v)=>save.set(k,v)};
 globalThis.AudioContext=class {currentTime=3;destination={};resume(){}suspend(){}createOscillator(){const o={frequency:{},connect(){},start(){notes.push(o.frequency.value);},stop(){}};return o;}createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}};}};
 let frame;globalThis.requestAnimationFrame=fn=>{frame=fn;};
 await import('../../src/main.ts');
 const buttonsFor=(name)=>{const b=$('overlay').children.find(x=>x.dataset.do===name);assert.ok(b,name);return b;};
 assert.match($('overlay').html,/forest is calling/);
 buttonsFor('guide').click();assert.match($('overlay').html,/traveler’s guide/);
 buttonsFor('close').click();assert.match($('overlay').html,/forest is calling/);
 buttonsFor('begin').click();assert.equal($('overlay').hidden,true);assert.equal(focused,$('world'));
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
 assert.equal(focused,last);
 assert.equal(press('Tab'),true);
 assert.equal(focused,first);
 frame(now+=150);
 buttonsFor('reset').click();
 assert.equal(press('Escape'),true);
 assert.match(overlay.html,/moment by the lantern/);
 assert.equal(press('Escape'),true);
 assert.equal(overlay.hidden,true);
 assert.equal(focused,$('world'));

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
