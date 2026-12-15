import test from 'node:test';
import assert from 'node:assert/strict';
import {attack,createGame,enterArea,restore,serialize} from '../../src/domain.ts';
import {installBrowser} from './browser-fixture.mjs';

test('the last guardian opens the ending and saves victory without requiring a manual save',async()=>{
 const b=installBrowser(),{$,events,save,notes,frame}=b;
 const key='wildheart-journey-v1',g=createGame();
 for(const area of [1,2,3,4]){
   assert.ok(enterArea(g,area));
   const p=g.party[0],boss=g.enemies.find(e=>e.boss);
   // A one-hit guardian represents the end of a normal encounter, not a forged victory.
   Object.assign(boss,{hp:1,x:p.x+40,y:p.y});
   p.recovery=0;p.strike=0;p.facing={x:1,y:0};
   if(area<4)assert.ok(attack(g));
 }
 assert.ok(enterArea(g,3,true));
 Object.assign(g.party[0],{x:860,y:288});
 const raw=serialize(g);assert.ok(restore(raw),'the prepared final encounter is a valid save');
 save.set(key,raw);
 await import('../../src/main.ts');
 const overlay=$('overlay');
 const action=name=>{const btn=overlay.children.find(el=>el.dataset.do===name);assert.ok(btn,name);btn.click();};
 const press=k=>events.get('keydown')({key:k,target:$('world'),preventDefault(){}});
 action('continue');
 assert.match($('embers').html,/3 \/ 3 LANTERN EMBERS/);
 assert.match($('route').html,/LIGHT RESTORED/);
 assert.match($('objective').textContent,/A guardian is free/);
 $('interact').click();
 assert.match($('area-name').textContent,/Heartroot/);
 $('sound').click();
 let t=performance.now()+1;frame(t+=100);
 assert.ok(notes[0] < 230,'Heartroot lowers the melody octave');
 $('strike').click();
 frame(t+=100);
 assert.match(overlay.html,/And the forest sang/);
 assert.match($('objective').textContent,/forest sings again/);
 assert.equal(restore(save.get(key)).mode,'victory');
 action('reset');press('Escape');assert.match(overlay.html,/And the forest sang/);
 action('reset');action('new');
 frame(t+=100);
 assert.equal(restore(save.get(key)).area,0);
});
