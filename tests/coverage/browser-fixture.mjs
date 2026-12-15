import assert from 'node:assert/strict';

export function installBrowser(){
 const n=new Map(), events=new Map(), doc=new Map(), save=new Map();
 let focused,denyRead=false,denyWrite=false;const notes=[];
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
 globalThis.localStorage={getItem:k=>{if(denyRead)throw Error('read denied');return save.get(k)??null;},setItem:(k,v)=>{if(denyWrite)throw Error('write denied');save.set(k,v);}};
 globalThis.AudioContext=class {currentTime=3;destination={};resume(){}suspend(){}createOscillator(){const o={frequency:{},connect(){},start(){notes.push(o.frequency.value);},stop(){}};return o;}createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}};}};
 let frame;globalThis.requestAnimationFrame=fn=>{frame=fn;};
 return {$,events,doc,save,buttons,notes,get focused(){return focused;},frame:t=>frame(t),
  storage({read,write}){denyRead=!read;denyWrite=!write;}};
}
