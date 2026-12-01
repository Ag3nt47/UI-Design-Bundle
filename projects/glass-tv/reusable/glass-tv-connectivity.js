/* Service-free preview adapter. Every reply below is synthetic, never a TV call. */
(function(root){
  'use strict';
  function create(options){
    options=options||{};var screen=options.container,closing=false,target=null,checks=0,cancelled=false;
    var networks=[{networkId:'aaaaaaaaaaaaaaaaaaaaaaaa',ssid:'Sample Home',security:'psk',saved:false,connected:false,signal:84,canConnect:true},{networkId:'bbbbbbbbbbbbbbbbbbbbbbbb',ssid:'Sample Saved Wi-Fi',security:'psk',saved:true,connected:false,signal:65,canConnect:true},{networkId:'cccccccccccccccccccccccc',ssid:'Sample Guest',security:'none',saved:false,connected:false,signal:72,canConnect:true}];
    var steps=['Check Wi-Fi radio','Read connection','Check router','Check internet','Check DNS','Read available networks','Check saved connection','Confirm connection'].map(function(label){return {label:label,status:'passed',detail:'Synthetic preview result. No network test was performed.'};});
    function call(method,params,reply){
      var result={returnValue:false,errorCode:'NATIVE_UNAVAILABLE'};
      if(method==='wifiStatus')result={returnValue:true,available:true,radioEnabled:true,connected:!!target,ssid:target?target.ssid:null,signal:target?target.signal:null};
      else if(method==='wifiScan')result={returnValue:true,source:'cached',networks:networks};
      else if(method==='wifiConnect'){target=networks.filter(function(n){return n.networkId===params.networkId;})[0]||null;result={returnValue:true,accepted:true};}
      else if(method==='wifiTroubleshoot'){
        if(params.action==='start'){cancelled=false;checks=2;}else if(params.action==='cancel')cancelled=true;else checks=Math.min(8,checks+2);
        result={returnValue:true,jobId:'offline-preview',running:checks<8&&!cancelled,cancelled:cancelled,completed:checks,total:8,steps:steps.map(function(step,at){return {label:step.label,status:at<checks?'passed':at===checks?'running':'pending',detail:step.detail};})};
      }else if(method==='screenShare')result=params.action==='status'?{returnValue:true,receivers:{airplay:{canOpen:true},miracast:{canOpen:true}}}:{returnValue:true,opened:true};
      // No credential is copied, logged, serialized, stored, or used by this adapter.
      root.setTimeout(function(){reply(result);},30);
    }
    function closed(){if(!closing&&typeof options.onClose==='function')options.onClose();}
    var wifi=root.GlassTVWifiPanel.create({enabled:true,container:screen,call:call,onClose:closed});
    var share=root.GlassTVScreenShare.create({enabled:true,container:screen,call:call,close:closed});
    [wifi,share].forEach(function(sheet){var note=document.createElement('p');note.className='glass-tv-connectivity-fixture';note.textContent='OFFLINE FIXTURE · no network or receiver operation';sheet.getElement().appendChild(note);});
    function close(){closing=true;wifi.close();share.close();closing=false;}
    return {wifi:wifi,share:share,open:function(kind){close();(kind==='wifi'?wifi:share).open();},close:close,isOpen:function(){return wifi.isOpen()||share.isOpen();},key:function(event){return wifi.isOpen()?wifi.key(event):share.key(event);}};
  }
  root.GlassTVConnectivity={create:create};
})(window);
