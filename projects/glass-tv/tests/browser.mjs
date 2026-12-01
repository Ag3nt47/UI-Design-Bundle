/* Optional real-renderer acceptance check. Node 22+ and Chrome/Chromium; no services. */
import {spawn} from 'node:child_process';
import {access,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=path.resolve(project,'../..'),local=path.join(root,'.local/glass056');
const media=path.join(project,'media/screenshots');await mkdir(local,{recursive:true});
const candidates=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executable;for(const candidate of candidates){try{await access(candidate);executable=candidate;break;}catch{}}
assert.ok(executable,'Set CHROME_PATH to an installed Chrome/Chromium executable');
const browser=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port=9481','--user-data-dir='+path.join(local,'browser-profile'),'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let socket,call;
try{
 let target;for(let i=0;i<80;i++){try{target=await(await fetch('http://127.0.0.1:9481/json/new?about:blank',{method:'PUT'})).json();break;}catch{await delay(150);}}
 assert.ok(target?.webSocketDebuggerUrl);socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 let serial=0;const pending=new Map(),errors=[],externalRequests=[];
 socket.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))externalRequests.push(m.params.request.url);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(m.error):p?.resolve(m.result);}});
 call=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const waitFor=async(expression,label)=>{for(let i=0;i<80;i++){if(await evaluate(expression))return;await delay(80);}throw Error(label+'; errors='+JSON.stringify(errors));};
 const screenshot=async name=>writeFile(path.join(media,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
 const click=async(label,scope='#glass-tv-home')=>{assert.ok(await evaluate("(function(){var a=document.querySelectorAll('"+scope+" .glass-tv-tile');for(var i=0;i<a.length;i++)if(a[i].querySelector('span').textContent==='"+label+"'){a[i].click();return true;}return false;})()"),label);await delay(230);};
 const key=async code=>{await call('Input.dispatchKeyEvent',{type:'keyDown',windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await call('Input.dispatchKeyEvent',{type:'keyUp',windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});await delay(180);};
 const checks=[];
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"try{['glass-tv-theme','glass-tv-focus','glass-tv-usage'].forEach(function(k){localStorage.removeItem(k);});}catch(ignored){}"});
 await call('Page.navigate',{url:pathToFileURL(path.join(project,'reusable/index.html')).href+'?state=loading'});await waitFor("!!window.GlassTVNotifications&&!!document.querySelector('.glass-tv-tile.is-focused')",'Preview loaded');
 assert.equal(await evaluate("document.querySelector('#glass-tv-boot-screen>span:last-child').textContent"),'Loading GlassOS Homescreen');assert.equal(await evaluate("getComputedStyle(document.querySelector('.glass-tv-boot-wheel')).animationDuration"),'1.5s');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.glass-tv-chrome')).opacity"),'0');await screenshot('glass-tv-loading');checks.push('exact GlassOS loading message and authored icon over background while home is hidden');
 await key(27);await waitFor("!document.getElementById('glass-tv-screen').hasAttribute('data-home-loading')",'Home paint ends loading');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.glass-tv-chrome')).transitionDuration"),'0.65s');
 await waitFor("getComputedStyle(document.querySelector('.glass-tv-chrome')).opacity==='1'",'Luxury menu reveal completes');
 await evaluate("document.getElementById('glass-tv-time').textContent='12:00 PM';document.getElementById('glass-tv-date').textContent='Tuesday, December 1'");
 await screenshot('glass-tv-aurora');
 const quick=await evaluate("Array.from(document.querySelectorAll('#glass-tv-home [data-focus-row=\"2\"] .glass-tv-tile span')).map(function(n){return n.textContent;})");
 for(const label of ['App Updates','Picture','Sound','Network'])assert.ok(!quick.includes(label));for(const label of ['Remote Update','LG Store','Homebrew Store','Settings'])assert.ok(quick.includes(label));checks.push('clean quick row with Remote Update, both stores, and Settings');
 // Exercise actual keyboard navigation across all overflow tiles and back.
 await key(40);await key(40);
 for(let i=1;i<quick.length;i++)await key(39);
 let geometry=await evaluate("(function(){var n=document.querySelector('.glass-tv-tile.is-focused'),r=n.getBoundingClientRect();return {label:n.querySelector('span').textContent,left:r.left,right:r.right,top:r.top,bottom:r.bottom,fade:n.parentNode.parentNode.getAttribute('data-row-left-fade'),page:pageXOffset};})()");
 assert.equal(geometry.label,'Settings');assert.ok(geometry.left>=0&&geometry.right<=1920&&geometry.bottom<=1080);assert.equal(geometry.fade,'true');assert.equal(geometry.page,0);
 for(let i=1;i<quick.length;i++)await key(37);
 assert.equal(await evaluate("document.querySelector('.glass-tv-tile.is-focused span').textContent"),'Control Center');checks.push('far-right navigation returns left with full focus border and conditional row feather');
 await click('Settings');await waitFor("document.getElementById('glass-tv-settings').getAttribute('aria-hidden')==='false'",'Settings opens');
 for(const label of ['App Updates','Picture','Sound','Network','Sounds','All TV Settings'])assert.ok(await evaluate("document.getElementById('glass-tv-settings').textContent.indexOf('"+label+"')>=0"));
 await click('App Updates','#glass-tv-settings');await key(27);assert.equal(await evaluate("document.getElementById('glass-tv-settings').getAttribute('aria-hidden')"),'false');await key(27);
 assert.equal(await evaluate("document.querySelector('#glass-tv-home [data-focus-row=\"2\"] .glass-tv-tile span').textContent"),'Settings');checks.push('Settings children return to Settings; most-used quick tile moves first after returning home');
 await click('Control Center');const themeOrder=await evaluate("Array.from(document.querySelectorAll('#glass-tv-control [data-theme]')).map(function(n){return n.querySelector('span').textContent;})");assert.deepEqual(themeOrder.slice(0,2),['Live 4K','Aquarium']);await key(27);checks.push('Live 4K and Aquarium lead the theme picker');
 await click('Remote Update');assert.equal(await evaluate("document.querySelector('.glass-tv-version').textContent"),'GlassOS 0.1.58');assert.match(await evaluate("document.querySelector('.glass-tv-fixture-note').textContent"),/sample states only/);
 await click('Show Pairing','#glass-tv-remote');assert.equal(await evaluate("document.getElementById('glass-tv-pair-code').textContent"),'042691');await click('Show Connected','#glass-tv-remote');assert.ok(await evaluate("!document.getElementById('glass-tv-connected').classList.contains('is-hidden')"));
 await click('Show Download 70%','#glass-tv-remote');assert.equal(await evaluate("document.getElementById('glass-tv-remote-progress').getAttribute('aria-valuenow')"),'70');await waitFor("!!document.querySelector('.glass-tv-toast--downloading')",'Download notice');assert.equal(await evaluate("getComputedStyle(document.querySelector('.glass-tv-toast--downloading .glass-tv-toast-mark')).animationName"),'glass-tv-download-pulse');await delay(400);await screenshot('glass-tv-remote-update');checks.push('clearly labeled sample pairing, connected check, measured fixture download and glowing emblem');
 await click('Show Failed','#glass-tv-remote');assert.equal(await evaluate("document.getElementById('glass-tv-force-update').classList.contains('is-hidden')"),false);await click('Force update','#glass-tv-remote');assert.equal(await evaluate("document.getElementById('glass-tv-remote-progress').getAttribute('aria-valuenow')"),null);assert.equal(await evaluate("document.getElementById('glass-tv-remote-percent').textContent"),'Working');
 const install=await evaluate("(function(){var n=document.getElementById('glass-tv-remote-fill'),s=getComputedStyle(n),a=n.getAnimations()[0];return {color:s.backgroundImage,duration:s.animationDuration,timing:s.animationTimingFunction,direction:s.animationDirection,frames:a.effect.getKeyframes().map(function(k){return k.transform;})};})()");
 assert.match(install.color,/rgb\(101, 215, 145\)/);assert.equal(install.duration,'2.4s');assert.equal(install.timing,'linear');assert.equal(install.direction,'normal');assert.deepEqual(install.frames,['translateX(-105%)','translateX(320%)']);
 const sweep=await evaluate("(function(){var n=document.getElementById('glass-tv-remote-fill'),a=n.getAnimations()[0];a.pause();a.currentTime=0;var start=new DOMMatrix(getComputedStyle(n).transform).m41;a.currentTime=2399;var end=new DOMMatrix(getComputedStyle(n).transform).m41;a.currentTime=2401;var reset=new DOMMatrix(getComputedStyle(n).transform).m41;a.currentTime=1200;return {start:start,end:end,reset:reset,width:n.parentNode.clientWidth};})()");
 assert.ok(sweep.start<0&&sweep.end>sweep.width&&sweep.reset<0);await waitFor("!document.querySelector('.glass-tv-toast--exiting')",'Previous failure notice finishes leaving');await screenshot('glass-tv-installing');checks.push('Force update appears for failure; indeterminate green installation travels off the right edge and resets left');
 assert.deepEqual(errors,[]);assert.deepEqual(externalRequests,[]);
 const report={passed:true,sourceVersion:'0.1.58',checks:checks.length,scenarios:checks,quick,themeOrder,geometry,install,sweep,errors,externalRequests,scope:'isolated service-free browser adaptation; sample fixture states and synthetic clock; no TV or native system operations'};
 await writeFile(path.join(project,'validation.json'),JSON.stringify(report,null,2)+'\n');process.stdout.write(JSON.stringify(report));
}finally{try{if(socket?.readyState===WebSocket.OPEN)await Promise.race([call('Browser.close'),delay(1500)]);}catch{}socket?.close();browser.kill();}
