/* Glass Screen Share guide. ES5 / Chromium 53. Public harness supplies labeled offline receiver fixtures. */
(function (root) {
  'use strict';
  var DEVICES = {
    apple: {label:'iPhone · iPad · Mac',receiver:'airplay',title:'Share from iPhone, iPad or Mac',
      steps:['Connect the Apple device and TV to the same home network.','Open AirPlay controls here and check that AirPlay is on.','On iPhone or iPad: open Control Center, choose Screen Mirroring, then select this TV. On Mac: open Control Center, choose Screen Mirroring, then select this TV.','If the TV shows an AirPlay code, enter that code on your Apple device.'],
      note:'Some video apps restrict mirroring. Use their TV app or supported AirPlay option.'},
    windows: {label:'Windows PC',receiver:'miracast',title:'Share from a Windows computer',
      steps:['Choose Open Screen Share here.','Keep Wi-Fi turned on on your computer. Press Windows + K, then choose this TV.','Accept the request on the TV if prompted. Follow any code shown by the native receiver.','Press Windows + P to choose Duplicate or Extend.'],
      note:'The computer and its wireless adapter must support Miracast.'},
    android: {label:'Android phone · tablet',receiver:'miracast',title:'Share from Android',
      steps:['Choose Open Screen Share here.','On the phone or tablet, open its screen mirroring feature, often called Smart View, Screen Share or Wireless Display.','Choose this TV and approve the connection on the TV if prompted.','Follow any pairing instructions shown by the native receiver.'],
      note:'Your device must support Miracast. Devices that only support Google Cast need a compatible external Cast receiver; this TV is not being advertised as a Chromecast.'}
  };
  var ERRORS = {REMOTE_UPDATE_ACTIVE:'Finish the current Remote Update before opening a screen sharing receiver.',CASTING_GUARD_UNAVAILABLE:'Screen sharing could not safely reserve the current connection. Try again shortly.',RECEIVER_UNAVAILABLE:'This receiver is unavailable on this TV right now.',BUSY:'The receiver is still opening.',USER_ACTION_REQUIRED:'Choose Open receiver to continue.',TIMEOUT:'The TV did not confirm the receiver opened. Check the TV before trying again.',OPEN_FAILED:'The receiver could not be opened. Try again.',NATIVE_UNAVAILABLE:'Receiver information is unavailable right now.',INVALID_REQUEST:'The receiver could not be opened.'};
  function create(options) {
    options = options || {};
    var doc = options.document || root.document;
    if (!doc || !doc.body) return null;
    var opened = false, disposed = false, serial = 0, selected = 'apple', busy = false, receivers = null, focused = null, timers = [];
    var later = options.setTimeout || root.setTimeout, clear = options.clearTimeout || root.clearTimeout;
    function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
    function btn(text, action, allowBusy) { var n = el('button','glass-tv-share-button',text); n.type='button'; n.tabIndex=-1; n.addEventListener('click',function(){if(opened&&(!busy||allowBusy)&&!n.disabled){focus(n);action();}}); n.addEventListener('mouseover',function(){if(opened&&!n.disabled)focus(n);}); return n; }
    function focus(n) { if(!opened||!n||n.disabled)return; if(focused){focused.classList.remove('glass-tv-share-focused');focused.tabIndex=-1;} focused=n;n.classList.add('glass-tv-share-focused');n.tabIndex=0;try{n.focus();}catch(ignored){} }
    var page = el('div','glass-tv-panel glass-tv-screenshare-panel is-hidden'); page.id='glass-tv-screenshare-panel';page.setAttribute('role','region');page.setAttribute('aria-labelledby','glass-tv-screenshare-title');page.setAttribute('aria-hidden','true');
    var heading=el('h1','','Screen Share');heading.id='glass-tv-screenshare-title';page.appendChild(heading);
    page.appendChild(el('p','glass-tv-share-intro','Share a phone, tablet or computer on your TV. Choose your device to get started.'));
    var tabs=el('div','glass-tv-share-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Your device');var tabButtons={};
    ['apple','windows','android'].forEach(function(name){var b=btn(DEVICES[name].label,function(){selected=name;draw();});b.id='glass-tv-share-'+name;tabButtons[name]=b;tabs.appendChild(b);});page.appendChild(tabs);
    var guide=el('section','glass-tv-share-guide'),title=el('h2'),steps=el('ol','glass-tv-share-steps'),note=el('p','glass-tv-share-note');guide.appendChild(title);guide.appendChild(steps);guide.appendChild(note);page.appendChild(guide);
    var status=el('p','glass-tv-share-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');page.appendChild(status);
    var error=el('p','glass-tv-share-error');error.setAttribute('role','alert');page.appendChild(error);
    var actions=el('div','glass-tv-share-actions');var openButton=btn('Open receiver',launch),refreshButton=btn('Refresh availability',refresh),closeButton=btn('Close',close,true);openButton.id='glass-tv-share-open';refreshButton.id='glass-tv-share-refresh';closeButton.id='glass-tv-share-close';actions.appendChild(openButton);actions.appendChild(refreshButton);actions.appendChild(closeButton);page.appendChild(actions);
    page.appendChild(el('p','glass-tv-share-footer','Use arrows to move · OK to choose · Back closes this menu'));(options.container || doc.body).appendChild(page);
    function draw() {
      var device=DEVICES[selected], r=receivers&&receivers[device.receiver];title.textContent=device.title;
      while(steps.firstChild)steps.removeChild(steps.firstChild);device.steps.forEach(function(text){steps.appendChild(el('li','',text));});note.textContent=device.note;
      Object.keys(tabButtons).forEach(function(name){tabButtons[name].setAttribute('aria-pressed',name===selected?'true':'false');tabButtons[name].classList.toggle('glass-tv-share-selected',name===selected);});
      openButton.textContent=device.receiver==='airplay'?'Open AirPlay controls':'Open Screen Share';openButton.disabled=busy||!(r&&r.canOpen===true);refreshButton.disabled=busy;
      status.textContent=busy?'Opening receiver…':!receivers?'Checking receiver availability':r&&r.canOpen===true?(device.receiver==='airplay'?'AirPlay controls are available. Open them to check receiver settings.':'Screen Share is available. Open it when you are ready to connect.'):'This receiver is unavailable or its availability could not be confirmed.';
    }
    function request(params, callback) {
      var token=serial,done=false,id;
      function finish(r){if(done)return;done=true;clear(id);var at=timers.indexOf(id);if(at>=0)timers.splice(at,1);if(opened&&!disposed&&token===serial)callback(r||{returnValue:false,errorCode:'NATIVE_UNAVAILABLE'});}
      if(!options.enabled||typeof options.call!=='function'){finish({returnValue:false,errorCode:'NATIVE_UNAVAILABLE'});return;}
      id=later(function(){finish({returnValue:false,errorCode:'TIMEOUT'});},params.action==='launch'?11000:6000);timers.push(id);
      try{options.call('screenShare',params,finish,params.action==='launch'?11500:6500);}catch(ignored){finish({returnValue:false,errorCode:'NATIVE_UNAVAILABLE'});}
    }
    function refresh(){if(!opened||busy)return;receivers=null;error.textContent='';draw();request({action:'status'},function(r){receivers=r&&r.returnValue===true&&r.receivers?r.receivers:{};if(r.returnValue!==true)error.textContent=ERRORS[r.errorCode]||ERRORS.NATIVE_UNAVAILABLE;draw();});}
    function launch(){var name=DEVICES[selected].receiver,r=receivers&&receivers[name];if(!opened||busy||!r||r.canOpen!==true)return;busy=true;error.textContent='';draw();request({action:'launch',receiver:name,confirm:true},function(value){busy=false;draw();if(value.returnValue===true&&value.opened===true){status.textContent='Receiver opened. Follow the connection instructions on the TV and your device.';if(typeof options.onOpened==='function')options.onOpened(name);}else error.textContent=ERRORS[value.errorCode]||ERRORS.OPEN_FAILED;});}
    function rows(){return [[tabButtons.apple,tabButtons.windows,tabButtons.android],[openButton,refreshButton,closeButton]].map(function(row){return row.filter(function(n){return !n.disabled;});}).filter(function(row){return row.length;});}
    function move(dx,dy){var list=rows(),r=0,c=0;for(var i=0;i<list.length;i++){var at=list[i].indexOf(focused);if(at>=0){r=i;c=at;break;}}r=Math.max(0,Math.min(list.length-1,r+dy));c=Math.max(0,Math.min(list[r].length-1,c+dx));focus(list[r][c]);}
    function key(e){if(!opened||disposed||!e)return false;var code=e.keyCode||e.which;if(code===461||code===27||code===8)close();else if(code===37)move(-1,0);else if(code===39)move(1,0);else if(code===38)move(0,-1);else if(code===40)move(0,1);else if(code===13||code===32){if(focused&&focused.click)focused.click();}else return false;if(e.preventDefault)e.preventDefault();if(e.stopPropagation)e.stopPropagation();return true;}
    function open(){if(opened||disposed)return false;opened=true;serial++;busy=false;receivers=null;page.classList.remove('is-hidden');page.setAttribute('aria-hidden','false');draw();focus(tabButtons[selected]);refresh();return true;}
    function close(){if(!opened)return;opened=false;serial++;busy=false;for(var i=0;i<timers.length;i++)clear(timers[i]);timers=[];page.classList.add('is-hidden');page.setAttribute('aria-hidden','true');if(focused){focused.classList.remove('glass-tv-share-focused');focused.tabIndex=-1;}focused=null;if(typeof options.close==='function')options.close();}
    return {open:open,close:close,key:key,refresh:refresh,isOpen:function(){return opened;},getElement:function(){return page;},getState:function(){return {opened:opened,busy:busy,device:selected};},dispose:function(){close();disposed=true;if(page.parentNode)page.parentNode.removeChild(page);}};
  }
  root.GlassTVScreenShare={create:create};if(typeof module!=='undefined'&&module.exports)module.exports=root.GlassTVScreenShare;
})(typeof window!=='undefined'?window:this);
