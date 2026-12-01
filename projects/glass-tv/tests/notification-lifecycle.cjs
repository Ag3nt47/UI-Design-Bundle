/* Exact lifecycle clocks and independent DOM events, runnable on TV Node 0.12. */
'use strict';
var assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
var source=fs.readFileSync(path.resolve(__dirname,'../reusable/glass-tv-notifications.js'),'utf8');
var css=fs.readFileSync(path.resolve(__dirname,'../reusable/glass-tv-notifications.css'),'utf8');
var checks=[];
function harness(reduced){
  var now=0,serial=0,timers={},listeners={};
  function Element(tag){this.tagName=tag;this.children=[];this.parentNode=null;this.className='';this.style={};this.attrs={};this.handlers={};this._text='';}
  Object.defineProperty(Element.prototype,'textContent',{get:function(){return this._text;},set:function(t){this._text=t;while(this.children.length)this.removeChild(this.children[0]);}});
  Element.prototype.appendChild=function(n){if(n.parentNode)n.parentNode.removeChild(n);this.children.push(n);n.parentNode=this;return n;};
  Element.prototype.removeChild=function(n){var i=this.children.indexOf(n);assert.ok(i>=0);this.children.splice(i,1);n.parentNode=null;return n;};
  Element.prototype.setAttribute=function(k,v){this.attrs[k]=String(v);};
  Element.prototype.getAttribute=function(k){return this.attrs[k];};
  Element.prototype.addEventListener=function(k,f){(this.handlers[k]||(this.handlers[k]=[])).push(f);};
  Element.prototype.removeEventListener=function(k,f){var a=this.handlers[k]||[],i=a.indexOf(f);if(i>=0)a.splice(i,1);};
  Element.prototype.dispatch=function(k,event){(this.handlers[k]||[]).slice().forEach(function(f){f(event);});};
  Element.prototype.getBoundingClientRect=function(){return {left:this.parentNode?this.parentNode.children.indexOf(this)*552:0};};
  var doc={body:new Element('body'),hidden:false,createElement:function(t){return new Element(t);},createElementNS:function(ns,t){return new Element(t);},addEventListener:function(k,f){(listeners[k]||(listeners[k]=[])).push(f);},removeEventListener:function(k,f){var a=listeners[k]||[],i=a.indexOf(f);if(i>=0)a.splice(i,1);}};
  var root={document:doc,matchMedia:function(){return {matches:reduced};},setTimeout:function(f,ms){var id=++serial;timers[id]={f:f,due:now+ms};return id;},clearTimeout:function(id){delete timers[id];}};
  vm.runInNewContext(source,{window:root,Date:{now:function(){return now;}},module:{exports:{}}});
  var api=root.GlassTVNotifications.create({document:doc});
  function advance(ms){var end=now+ms,guard=0;while(true){var chosen=null;Object.keys(timers).forEach(function(k){if(timers[k].due<=end&&(!chosen||timers[k].due<timers[chosen].due))chosen=k;});if(chosen===null)break;assert.ok(++guard<1000);var task=timers[chosen];delete timers[chosen];now=task.due;task.f();}now=end;}
  function cards(){var host=doc.body.children[0];if(!host)return [];return host.children.reduce(function(a,s){return a.concat(s.children);},[]);}
  function find(key){return cards().filter(function(c){return c.getAttribute('data-glass-notification-key')===key;});}
  return {api:api,doc:doc,advance:advance,cards:cards,find:find,timers:function(){return Object.keys(timers).length;},visibility:function(hidden){doc.hidden=hidden;(listeners.visibilitychange||[]).slice().forEach(function(f){f();});},event:function(card,name,target){card.dispatch('animationend',{animationName:name||'glass-tv-toast-exit',target:target||card});}};
}
function show(h,key,extra){var v={key:key,title:key,message:'Readable status',persistent:true};Object.keys(extra||{}).forEach(function(k){v[k]=extra[k];});return h.api.show(v);}
function test(name,run){run();checks.push(name);}
test('entry falls down from above for380ms and exit moves up for280ms, separately from horizontal slot FLIP',function(){
  assert.ok(/glass-tv-toast-enter 0\.38s/.test(css));assert.ok(/glass-tv-toast-exit 0\.28s/.test(css));
  assert.ok(/@keyframes glass-tv-toast-enter \{ from \{ opacity: 0; transform: translateY\(-32px\)/.test(css));
  assert.ok(/@keyframes glass-tv-toast-exit[\s\S]*?to \{ opacity: 0; transform: translateY\(-32px\)/.test(css));
  assert.ok(source.indexOf("'translateX(' + difference")>=0);
});
test('short requested duration still has five readable seconds after entry',function(){var h=harness(false);show(h,'brief',{durationMs:1,persistent:false});h.advance(5379);assert.ok(h.find('brief')[0].className.indexOf('exiting')<0);h.advance(1);assert.ok(h.find('brief')[0].className.indexOf('exiting')>=0);h.advance(320);assert.equal(h.cards().length,0);h.api.stop();});
test('logical dismissal immediate; queued replacement waits for full exit and exact animationend',function(){var h=harness(false);['a','b','c','d'].forEach(function(k){show(h,k);});var old=h.find('a')[0];assert.equal(h.cards().length,3);assert.equal(h.api.dismiss('a'),true);assert.equal(old.getAttribute('aria-hidden'),'true');assert.equal(h.api.dismiss('a'),false);h.advance(279);h.event(old);assert.equal(h.find('d').length,0);h.advance(1);h.event(old,'glass-tv-toast-enter');assert.equal(h.find('d').length,0);h.event(old,'glass-tv-toast-exit',old.children[0]);assert.equal(h.find('d').length,0);h.event(old);assert.equal(h.find('d').length,1);assert.equal(h.cards().length,3);h.api.stop();});
test('dropped animationend has bounded fallback and releases occupied slot',function(){var h=harness(false);['a','b','c','d'].forEach(function(k){show(h,k);});h.api.resolve('a');h.advance(319);assert.equal(h.find('d').length,0);h.advance(1);assert.equal(h.find('d').length,1);h.api.stop();});
test('reopen same key during exit survives old timer and duplicate end events',function(){var h=harness(false);['a','b','c'].forEach(function(k){show(h,k);});var old=h.find('a')[0];h.api.dismiss('a');show(h,'a',{reopen:true,message:'New version'});h.advance(280);h.event(old);var replacement=h.find('a')[0];assert.notEqual(replacement,old);h.event(old);h.advance(10000);assert.equal(h.find('a')[0],replacement);assert.equal(h.api.dismissCurrent(),true);h.api.stop();});
test('same-key reopen waits for old exit even with another free slot, while unrelated subjects proceed',function(){var h=harness(false);show(h,'a');var old=h.find('a')[0];h.api.dismiss('a');show(h,'a',{reopen:true,message:'New version'});show(h,'b');assert.equal(h.find('a').length,1);assert.equal(h.find('a')[0],old);assert.equal(h.find('b').length,1);h.advance(320);assert.equal(h.find('a').length,1);assert.notEqual(h.find('a')[0],old);assert.equal(h.find('b').length,1);h.api.stop();});
test('hidden time pauses readable duration and identical show preserves its existing deadline',function(){var h=harness(false);show(h,'brief',{persistent:false});h.advance(380+1000);h.visibility(true);h.advance(60000);assert.ok(h.find('brief')[0].className.indexOf('exiting')<0);h.visibility(false);h.api.show({key:'brief',title:'brief',message:'Readable status',persistent:false});h.advance(3999);assert.ok(h.find('brief')[0].className.indexOf('exiting')<0);h.advance(1);assert.ok(h.find('brief')[0].className.indexOf('exiting')>=0);h.api.stop();});
test('updated message gets its own five readable seconds',function(){var h=harness(false);show(h,'brief',{persistent:false});h.advance(5000);show(h,'brief',{persistent:false,message:'New information'});h.advance(4999);assert.ok(h.find('brief')[0].className.indexOf('exiting')<0);h.advance(1);assert.ok(h.find('brief')[0].className.indexOf('exiting')>=0);h.api.stop();});
test('reduced motion skips movement and releases slot immediately',function(){var h=harness(true);['a','b','c','d'].forEach(function(k){show(h,k);});h.api.dismiss('a');assert.equal(h.find('a').length,0);assert.equal(h.find('d').length,1);h.api.stop();var r=harness(true);show(r,'brief',{persistent:false,durationMs:1});r.advance(4999);assert.equal(r.cards().length,1);r.advance(1);assert.equal(r.cards().length,0);r.api.stop();});
test('stop cancels display and exit timers; no deferred queue reappears',function(){var h=harness(false);show(h,'a',{persistent:false});show(h,'b');show(h,'c');show(h,'d');h.api.dismiss('a');assert.ok(h.timers()>0);h.api.stop();assert.equal(h.timers(),0);h.advance(60000);assert.equal(h.cards().length,0);});
process.stdout.write(JSON.stringify({passed:true,runtime:process.version,checks:checks.length,scenarios:checks})+'\n');
