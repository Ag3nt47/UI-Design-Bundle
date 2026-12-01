/* GlassOS Wi-Fi controls. ES5 / Chromium 53. Adapter work starts only on explicit actions; public harness uses labeled offline fixtures. */
(function (root) {
  'use strict';
  var ERRORS = {
    USER_ACTION_REQUIRED: 'Choose a network or action here to continue.',
    INVALID_REQUEST: 'This Wi-Fi request could not be completed.',
    BUSY: 'Another Wi-Fi operation is in progress. Try again when it finishes.',
    NETWORK_STALE: 'The network list changed. Scan again before connecting.',
    PASSWORD_REQUIRED: 'Enter the network password, then choose Connect.',
    UNSUPPORTED_SECURITY: 'This network requires the TV network settings.',
    AUTH_FAILED: 'The network did not accept the password. Enter it again and retry.',
    CONNECTION_FAILED: 'The connection could not be confirmed. Check the network and retry.',
    REMOTE_UPDATE_ACTIVE: 'Stop Remote Update before changing or troubleshooting Wi-Fi.',
    TIMEOUT: 'Wi-Fi did not respond in time. Try again.',
    NATIVE_UNAVAILABLE: 'Wi-Fi controls are unavailable on this TV right now.',
    SCAN_UNAVAILABLE: 'Available networks could not be read. Try scanning again.',
    JOB_UNAVAILABLE: 'This troubleshooting result is no longer available. Start a new check.'
  };
  function clean(value, max) { return typeof value === 'string' ? value.replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, max) : ''; }
  function finite(value) { return typeof value === 'number' && isFinite(value); }
  function create(options) {
    options = options || {};
    var doc = options.document || root.document;
    if (!doc || !doc.body) return null;
    var opened = false, disposed = false, generation = 0, busy = false, networks = [], chosen = null;
    var focused = null, shift = false, symbols = false, job = null, jobStarted = 0, mode = 'networks', timers = [], cancelledJobs = Object.create(null);
    var later = options.setTimeout || root.setTimeout, cancelLater = options.clearTimeout || root.clearTimeout;
    var nodes = {}, keyboardRows = [], networkButtons = [], currentStatus = null;
    function element(tag, className, text) {
      var node = doc.createElement(tag); if (className) node.className = className;
      if (text !== undefined) node.textContent = text; return node;
    }
    function timer(callback, ms) {
      var id = later(function () { var at = timers.indexOf(id); if (at >= 0) timers.splice(at, 1); callback(); }, ms);
      timers.push(id); return id;
    }
    function clearTimers() { for (var i = 0; i < timers.length; i++) cancelLater(timers[i]); timers = []; }
    function clearOne(id) { cancelLater(id); var at = timers.indexOf(id); if (at >= 0) timers.splice(at, 1); }
    function hidden(node, value) { node.classList.toggle('is-hidden', value); node.setAttribute('aria-hidden', value ? 'true' : 'false'); }
    function button(id, text, callback) {
      var node = element('button', 'glass-tv-wifi-button', text); node.id = id; node.type = 'button'; node.tabIndex = -1;
      node.addEventListener('click', function () { if (!opened || node.disabled) return; focus(node); callback(); });
      node.addEventListener('mouseover', function () { if (opened && !node.disabled) focus(node); }); return node;
    }
    var page = element('div', 'glass-tv-panel glass-tv-wifi-panel is-hidden'); page.id = 'glass-tv-wifi-panel';
    page.setAttribute('role', 'region'); page.setAttribute('aria-labelledby', 'glass-tv-wifi-panel-title'); page.setAttribute('aria-hidden', 'true');
    var title = element('h1'); title.id = 'glass-tv-wifi-panel-title';
    var icon = element('span', 'glass-tv-wifi-panel-icon'); icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg viewBox="0 0 32 32"><path d="M3 11a20 20 0 0 1 26 0M7 16a14 14 0 0 1 18 0M11 21a7 7 0 0 1 10 0"/><circle cx="16" cy="26" r="1.5"/></svg>';
    title.appendChild(icon); title.appendChild(element('span', '', 'Wi-Fi')); page.appendChild(title);
    nodes.status = element('p', 'glass-tv-wifi-status', 'Checking Wi-Fi status'); nodes.status.id = 'glass-tv-wifi-status'; nodes.status.setAttribute('role', 'status'); nodes.status.setAttribute('aria-live', 'polite'); page.appendChild(nodes.status);
    nodes.error = element('p', 'glass-tv-wifi-error'); nodes.error.id = 'glass-tv-wifi-error'; nodes.error.setAttribute('role', 'alert'); page.appendChild(nodes.error);
    var actions = element('div', 'glass-tv-wifi-actions');
    nodes.scan = button('glass-tv-wifi-scan', 'Scan Networks', scan); nodes.troubleshoot = button('glass-tv-wifi-troubleshoot', 'Troubleshoot', startJob); nodes.close = button('glass-tv-wifi-close', 'Close', close);
    actions.appendChild(nodes.scan); actions.appendChild(nodes.troubleshoot); actions.appendChild(nodes.close); page.appendChild(actions);
    var content = element('div', 'glass-tv-wifi-content'), catalogue = element('section', 'glass-tv-wifi-catalogue');
    catalogue.appendChild(element('h2', '', 'Available Networks'));
    nodes.listHint = element('p', 'glass-tv-wifi-list-hint', 'Choose Scan Networks to look for nearby Wi-Fi.'); catalogue.appendChild(nodes.listHint);
    nodes.list = element('div', 'glass-tv-wifi-network-list'); nodes.list.id = 'glass-tv-wifi-network-list'; nodes.list.setAttribute('aria-label', 'Available Wi-Fi networks'); catalogue.appendChild(nodes.list); content.appendChild(catalogue);
    var detail = element('section', 'glass-tv-wifi-detail');
    nodes.empty = element('p', 'glass-tv-wifi-empty', 'Choose a network to connect, or Troubleshoot to check the current connection.'); detail.appendChild(nodes.empty);
    nodes.join = element('div', 'glass-tv-wifi-join is-hidden'); nodes.join.id = 'glass-tv-wifi-join'; nodes.join.setAttribute('aria-hidden', 'true');
    nodes.joinTitle = element('h2'); nodes.joinTitle.id = 'glass-tv-wifi-selected-network'; nodes.join.appendChild(nodes.joinTitle); nodes.join.setAttribute('aria-labelledby','glass-tv-wifi-selected-network');
    nodes.joinHint = element('p', 'glass-tv-wifi-join-hint'); nodes.joinHint.id = 'glass-tv-wifi-join-hint'; nodes.join.appendChild(nodes.joinHint);
    nodes.passwordArea = element('div', 'glass-tv-wifi-password-area');
    var label = element('label', 'glass-tv-wifi-password-label', 'Password'); label.setAttribute('for', 'glass-tv-wifi-password'); nodes.passwordArea.appendChild(label);
    var passwordRow = element('div', 'glass-tv-wifi-password-row');
    nodes.password = element('input', 'glass-tv-wifi-password'); nodes.password.id = 'glass-tv-wifi-password'; nodes.password.type = 'password'; nodes.password.maxLength = 64; nodes.password.readOnly = true;
    nodes.password.setAttribute('autocomplete', 'off'); nodes.password.setAttribute('autocapitalize', 'none'); nodes.password.setAttribute('inputmode', 'none'); nodes.password.spellcheck = false; nodes.password.tabIndex = -1;
    nodes.password.addEventListener('click', function () { if (opened && !busy) focus(keyboardRows[0][0]); });
    nodes.reveal = button('glass-tv-wifi-show-password', 'Show password', function () { nodes.password.type = nodes.password.type === 'password' ? 'text' : 'password'; nodes.reveal.textContent = nodes.password.type === 'text' ? 'Hide password' : 'Show password'; nodes.reveal.setAttribute('aria-pressed', nodes.password.type === 'text' ? 'true' : 'false'); });
    nodes.reveal.setAttribute('aria-pressed', 'false'); passwordRow.appendChild(nodes.password); passwordRow.appendChild(nodes.reveal); nodes.passwordArea.appendChild(passwordRow); nodes.join.appendChild(nodes.passwordArea);
    var connectActions = element('div', 'glass-tv-wifi-connect-actions');
    nodes.connect = button('glass-tv-wifi-connect', 'Connect', connect); nodes.cancel = button('glass-tv-wifi-cancel', 'Cancel', cancelSelection); connectActions.appendChild(nodes.connect); connectActions.appendChild(nodes.cancel); nodes.join.appendChild(connectActions);
    nodes.keyboard = element('div', 'glass-tv-wifi-keyboard'); nodes.keyboard.id = 'glass-tv-wifi-keyboard'; nodes.keyboard.setAttribute('role', 'group'); nodes.keyboard.setAttribute('aria-label', 'Password keyboard'); nodes.join.appendChild(nodes.keyboard); detail.appendChild(nodes.join);
    nodes.job = element('div', 'glass-tv-wifi-job is-hidden'); nodes.job.id = 'glass-tv-wifi-job'; nodes.job.setAttribute('aria-hidden', 'true');
    nodes.job.appendChild(element('h2', '', 'Troubleshoot Wi-Fi')); nodes.jobStatus = element('p', 'glass-tv-wifi-job-status'); nodes.jobStatus.setAttribute('role', 'status'); nodes.jobStatus.setAttribute('aria-live', 'polite'); nodes.job.appendChild(nodes.jobStatus);
    nodes.steps = element('ol', 'glass-tv-wifi-steps'); nodes.steps.id = 'glass-tv-wifi-steps'; nodes.steps.tabIndex = -1; nodes.steps.setAttribute('aria-label', 'Wi-Fi troubleshooting checks'); nodes.job.appendChild(nodes.steps);
    nodes.stopJob = button('glass-tv-wifi-stop-troubleshoot', 'Stop troubleshooting', stopJob); nodes.job.appendChild(nodes.stopJob); detail.appendChild(nodes.job);
    content.appendChild(detail); page.appendChild(content); page.appendChild(element('p', 'glass-tv-wifi-hint', 'Arrows to move · OK to choose · Back returns · Connect starts the connection'));
    (options.container || doc.body).appendChild(page);

    function wipePassword() { nodes.password.value = ''; nodes.password.type = 'password'; nodes.reveal.textContent = 'Show password'; nodes.reveal.setAttribute('aria-pressed', 'false'); }
    function error(code) { nodes.error.textContent = ERRORS[code] || 'Wi-Fi could not complete this operation. Try again.'; }
    function request(method, params, callback) {
      var serial = generation, done = false, timedOut = false, jobStart = method === 'wifiTroubleshoot' && params.action === 'start';
      if (!options.enabled || typeof options.call !== 'function') { callback({returnValue:false,errorCode:'NATIVE_UNAVAILABLE'}); return; }
      var timeout = method === 'wifiConnect' ? 45000 : 15000;
      var deadline = timer(function () { timedOut = true; finish({returnValue:false,errorCode:'TIMEOUT'}); }, timeout);
      function finish(reply) {
        var live = opened && !disposed && serial === generation;
        // A late start reply must not leave a recovery job running after Back.
        if ((!live || timedOut) && jobStart && reply && reply.returnValue === true) cancelJobQuietly(reply.jobId);
        if (done) return; done = true; clearOne(deadline);
        if (live) callback(reply || {returnValue:false,errorCode:'NATIVE_UNAVAILABLE'});
      }
      try { options.call(method, params, finish, timeout); } catch (ignored) { finish({returnValue:false,errorCode:'NATIVE_UNAVAILABLE'}); }
    }
    function setBusy(value) {
      busy = value;
      var locked = value || !!(job && job.running);
      page.setAttribute('aria-busy', locked ? 'true' : 'false');
      nodes.scan.disabled = nodes.troubleshoot.disabled = locked;
      nodes.connect.disabled = locked || !chosen || !chosen.canConnect; nodes.reveal.disabled = locked;
      for (var i = 0; i < networkButtons.length; i++) networkButtons[i].disabled = locked;
      for (i = 0; i < keyboardRows.length; i++) for (var j = 0; j < keyboardRows[i].length; j++) keyboardRows[i][j].disabled = locked;
    }
    function renderStatus(reply) {
      currentStatus = reply && reply.returnValue === true ? reply : null;
      if (!currentStatus || currentStatus.available === false) { nodes.status.textContent = 'Wi-Fi status unavailable'; return; }
      if (currentStatus.radioEnabled === false) { nodes.status.textContent = 'Wi-Fi is off'; return; }
      if (currentStatus.connecting === true) { nodes.status.textContent = 'Connecting to Wi-Fi…'; return; }
      if (currentStatus.connected === true) {
        nodes.status.textContent = 'Connected to ' + (clean(currentStatus.ssid, 64) || 'Wi-Fi') + (finite(currentStatus.signal) && currentStatus.signal >= 0 && currentStatus.signal <= 100 ? ' · Signal ' + Math.round(currentStatus.signal) + '%' : '') + (currentStatus.internetAvailable === false ? ' · Internet unavailable' : '');
      } else nodes.status.textContent = currentStatus.connected === false ? 'Wi-Fi is not connected' : 'Checking Wi-Fi connection';
    }
    function refresh() {
      if (!opened || disposed || busy) return;
      request('wifiStatus', {}, function (reply) { renderStatus(reply); });
    }
    function networksFrom(reply) {
      var result = [], seen = {};
      if (!reply || reply.returnValue !== true || !Array.isArray(reply.networks) || reply.networks.length > 128) return null;
      for (var i = 0; i < reply.networks.length && result.length < 64; i++) {
        var n = reply.networks[i], id = n && n.networkId;
        if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id) || seen[id] || typeof n.ssid !== 'string') continue;
        seen[id] = true; var security = /^(psk|wpa-personal|wep|none|unsupported)$/.test(n.security) ? n.security : 'unsupported';
        result.push({networkId:id,ssid:clean(n.ssid,64) || 'Hidden network',security:security,saved:n.saved===true,connected:n.connected===true,signal:finite(n.signal)&&n.signal>=0&&n.signal<=100?Math.round(n.signal):null,canConnect:n.canConnect===true&&security!=='unsupported'});
      }
      return result;
    }
    function drawNetworks() {
      nodes.list.textContent = ''; networkButtons = [];
      networks.forEach(function (n, at) {
        var row = button('glass-tv-wifi-network-' + at, '', function () { select(n); }); row.className += ' glass-tv-wifi-network';
        row.appendChild(element('strong', 'glass-tv-wifi-ssid', n.ssid));
        var labels = [n.security === 'none' ? 'Open' : n.security === 'unsupported' ? 'Additional sign-in required' : 'Secured'];
        if (n.signal !== null) labels.push('Signal ' + n.signal + '%');
        row.appendChild(element('span', 'glass-tv-wifi-network-info', labels.join(' · ')));
        if (n.connected || n.saved) row.appendChild(element('span', 'glass-tv-wifi-network-badge', n.connected ? '✓ Connected' : 'Saved'));
        row.setAttribute('aria-label', n.ssid + ', ' + labels.join(', ') + (n.connected ? ', connected' : n.saved ? ', saved' : ''));
        nodes.list.appendChild(row); networkButtons.push(row);
      });
      setBusy(busy);
    }
    function scan() {
      if (busy) return;
      cancelSelection(true); job = null; showMode('networks'); nodes.error.textContent = ''; nodes.listHint.textContent = 'Scanning for nearby networks…'; setBusy(true);
      request('wifiScan', {confirm:true}, function (reply) {
        setBusy(false); var found = networksFrom(reply);
        if (!found) { nodes.listHint.textContent = 'Choose Scan Networks to try again.'; error(reply && reply.errorCode || 'SCAN_UNAVAILABLE'); focus(nodes.scan); return; }
        networks = found; drawNetworks(); nodes.listHint.textContent = networks.length ? networks.length + ' network' + (networks.length === 1 ? '' : 's') + ' available' : 'No nearby networks found. Scan again to retry.';
        focus(networkButtons[0] || nodes.scan);
      });
    }
    function showMode(value) {
      mode = value; hidden(nodes.join, value !== 'join'); hidden(nodes.job, value !== 'job'); hidden(nodes.empty, value !== 'networks');
    }
    function secure() { return !!(chosen && chosen.security !== 'none' && chosen.security !== 'unsupported'); }
    function select(network) {
      if (busy) return;
      wipePassword(); chosen = network; shift = symbols = false; nodes.error.textContent = ''; showMode('join');
      nodes.joinTitle.textContent = network.ssid;
      nodes.joinHint.textContent = !network.canConnect ? 'This network requires the TV network settings.' : network.security === 'none' ? 'No password is required. Choose Connect to join.' : network.saved ? 'Leave the password blank to use the saved connection, or enter a different password.' : 'Enter the network password using the keyboard, then choose Connect.';
      hidden(nodes.passwordArea, !secure()); hidden(nodes.keyboard, !secure()); renderKeyboard(); setBusy(false); focus(secure() ? nodes.password : network.canConnect ? nodes.connect : nodes.cancel);
    }
    function cancelSelection(silent) {
      if (busy && !silent) { generation++; clearTimers(); setBusy(false); nodes.status.textContent = 'Connection attempt sent. Check Wi-Fi status before retrying.'; }
      var prior = chosen; wipePassword(); chosen = null; shift = symbols = false; showMode('networks');
      if (!silent) { nodes.error.textContent = ''; var at = networks.indexOf(prior); focus(networkButtons[at] || nodes.scan); }
    }
    function validPassword(value) {
      if (!chosen || !secure() || (!value && chosen.saved)) return true;
      if (chosen.security === 'wep') return /^(?:[\x20-\x7e]{5}|[\x20-\x7e]{13}|[a-fA-F0-9]{10}|[a-fA-F0-9]{26})$/.test(value);
      return value.length >= 8 && value.length <= 63 || /^[a-fA-F0-9]{64}$/.test(value);
    }
    function connect() {
      if (busy || !chosen || !chosen.canConnect) return;
      if (!validPassword(nodes.password.value)) { nodes.error.textContent = chosen.security === 'wep' ? 'Enter a valid WEP key: 5 or 13 characters, or 10 or 26 hexadecimal digits.' : 'Enter 8–63 characters, or a 64-digit hexadecimal Wi-Fi key.'; focus(nodes.password); return; }
      var target = chosen, params = {networkId:target.networkId,confirm:true};
      if (secure() && nodes.password.value) params.password = nodes.password.value;
      wipePassword(); nodes.error.textContent = ''; nodes.joinHint.textContent = 'Connecting to ' + target.ssid + '…'; setBusy(true);
      request('wifiConnect', params, function (reply) {
        if (!reply || reply.returnValue !== true) { setBusy(false); error(reply && reply.errorCode); nodes.joinHint.textContent = 'Choose Connect to retry, or Cancel to choose another network.'; focus(secure() ? nodes.password : nodes.connect); return; }
        if (reply.connected === true && reply.unchanged === true) { connected(target); return; }
        confirmConnection(target, 0);
      });
    }
    function connected(target) {
      wipePassword(); setBusy(false); nodes.joinHint.textContent = 'Connected to ' + target.ssid; nodes.status.textContent = 'Connected to ' + target.ssid; nodes.error.textContent = '';
      networks.forEach(function (n) { n.connected = n.networkId === target.networkId; if (n.connected) n.saved = true; }); drawNetworks(); focus(nodes.cancel);
    }
    function confirmConnection(target, attempt) {
      request('wifiStatus', {}, function (reply) {
        renderStatus(reply);
        if (reply && reply.returnValue === true && reply.available !== false && reply.connected === true && reply.ssid === target.ssid) { connected(target); return; }
        if (attempt >= 24) { setBusy(false); nodes.joinHint.textContent = 'Connection not confirmed. Check the network and retry.'; error('CONNECTION_FAILED'); focus(nodes.connect); return; }
        timer(function () { confirmConnection(target, attempt + 1); }, 1000);
      });
    }
    function appendCharacter(text) {
      if (!chosen || !secure() || busy) return;
      if (nodes.password.value.length + text.length <= 64) nodes.password.value += text;
      nodes.error.textContent = '';
    }
    function renderKeyboard() {
      nodes.keyboard.textContent = ''; keyboardRows = [];
      var lines = symbols ? ['!@#$%^&*()', '_-+=[]{}|\\', ';:\'"<>?,./', '`~'] : ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
      lines.forEach(function (line, r) {
        var row = element('div', 'glass-tv-wifi-key-row'), items = [];
        line.split('').forEach(function (character, c) {
          var letter = shift && !symbols ? character.toUpperCase() : character;
          var key = button('glass-tv-wifi-key-' + r + '-' + c, letter, function () { appendCharacter(letter); }); key.className += ' glass-tv-wifi-key'; row.appendChild(key); items.push(key);
        }); nodes.keyboard.appendChild(row); keyboardRows.push(items);
      });
      var utility = element('div', 'glass-tv-wifi-key-row glass-tv-wifi-key-utility'), items = [];
      function utilityKey(id, text, callback) { var key = button(id, text, callback); key.className += ' glass-tv-wifi-key'; utility.appendChild(key); items.push(key); return key; }
      utilityKey('glass-tv-wifi-key-shift', 'Shift', function () { shift = !shift; renderKeyboard(); focus(doc.getElementById('glass-tv-wifi-key-shift')); }).setAttribute('aria-pressed', shift ? 'true' : 'false');
      utilityKey('glass-tv-wifi-key-symbols', symbols ? 'ABC' : 'Symbols', function () { symbols = !symbols; renderKeyboard(); focus(doc.getElementById('glass-tv-wifi-key-symbols')); });
      utilityKey('glass-tv-wifi-key-space', 'Space', function () { appendCharacter(' '); });
      utilityKey('glass-tv-wifi-key-delete', 'Backspace', function () { if (!busy) nodes.password.value = nodes.password.value.slice(0, -1); });
      utilityKey('glass-tv-wifi-key-done', 'Done', function () { focus(nodes.connect); });
      nodes.keyboard.appendChild(utility); keyboardRows.push(items);
    }
    function drawJob(reply) {
      var scroll = nodes.steps.scrollTop; job = reply; nodes.steps.textContent = '';
      var completed = finite(reply.completed) ? Math.max(0, Math.min(8, Math.floor(reply.completed))) : 0;
      nodes.jobStatus.textContent = reply.running ? completed + ' of 8 checks complete' : reply.cancelled ? 'Troubleshooting stopped' : 'Troubleshooting finished · ' + completed + ' of 8 checks complete';
      var steps = Array.isArray(reply.steps) ? reply.steps.slice(0, 8) : [];
      steps.forEach(function (step, at) {
        var state = /^(pending|running|passed|failed|unavailable|skipped|deferred)$/.test(step.status) ? step.status : 'unavailable';
        var item = element('li', 'glass-tv-wifi-step glass-tv-wifi-step--' + state), label = element('strong', '', clean(step.label, 100) || 'Check ' + (at + 1));
        item.appendChild(label); item.appendChild(element('span', 'glass-tv-wifi-step-state', state)); item.appendChild(element('small', '', clean(step.detail, 220))); nodes.steps.appendChild(item);
      });
      nodes.steps.scrollTop = scroll; hidden(nodes.stopJob, !reply.running); setBusy(false);
    }
    function startJob() {
      if (busy || job && job.running) return;
      cancelSelection(true); nodes.error.textContent = ''; showMode('job'); nodes.jobStatus.textContent = 'Starting Wi-Fi checks…'; jobStarted = Date.now(); setBusy(true);
      request('wifiTroubleshoot', {action:'start',confirm:true}, function (reply) {
        setBusy(false);
        if (!reply || reply.returnValue !== true || typeof reply.jobId !== 'string') { error(reply && reply.errorCode); nodes.jobStatus.textContent = 'Troubleshooting could not start'; focus(nodes.troubleshoot); return; }
        drawJob(reply); focus(reply.running ? nodes.stopJob : nodes.troubleshoot); if (reply.running) pollJob(reply.jobId, 0);
      });
    }
    function pollJob(id, attempt) {
      if (attempt >= 80 || Date.now() - jobStarted >= 120000) { interruptJob(id, 'TIMEOUT'); return; }
      timer(function () {
        request('wifiTroubleshoot', {action:'status',jobId:id}, function (reply) {
          if (!reply || reply.returnValue !== true || reply.jobId !== id) { interruptJob(id, reply && reply.errorCode || 'JOB_UNAVAILABLE'); return; }
          drawJob(reply); if (reply.running) pollJob(id, attempt + 1); else { refresh(); focus(nodes.troubleshoot); }
        });
      }, 1500);
    }
    function interruptJob(id, code) {
      generation++; clearTimers(); cancelJobQuietly(id);
      if (job) { job.running = false; drawJob(job); }
      nodes.jobStatus.textContent = 'Troubleshooting interrupted · Stop requested'; error(code); focus(nodes.troubleshoot);
    }
    function stopJob() {
      if (!job || !job.running) return;
      // Invalidate pending status reads before dispatching Stop: an older running
      // response must never restart polling after cancellation was acknowledged.
      generation++; clearTimers(); var id = job.jobId; nodes.stopJob.disabled = true; nodes.jobStatus.textContent = 'Stopping troubleshooting…';
      request('wifiTroubleshoot', {action:'cancel',jobId:id}, function (reply) { nodes.stopJob.disabled = false; if (reply && reply.returnValue === true) { drawJob(reply); focus(nodes.troubleshoot); } else interruptJob(id, reply && reply.errorCode); });
    }
    function cancelJobQuietly(id) {
      if (typeof id !== 'string' || !id || id.length > 128 || cancelledJobs[id] || !options.enabled || typeof options.call !== 'function') return;
      if (Object.keys(cancelledJobs).length >= 32) cancelledJobs = Object.create(null);
      cancelledJobs[id] = true;
      try { options.call('wifiTroubleshoot', {action:'cancel',jobId:id}, function () {}); } catch (ignored) {}
    }
    function rows() {
      var all = [[nodes.scan,nodes.troubleshoot,nodes.close]], i;
      if (mode === 'join') {
        if (secure()) all.push([nodes.password,nodes.reveal]); all.push([nodes.connect,nodes.cancel]);
        if (secure()) for (i = 0; i < keyboardRows.length; i++) all.push(keyboardRows[i]);
      } else if (mode === 'job') { all.push([nodes.steps]); if (job && job.running) all.push([nodes.stopJob]); }
      else for (i = 0; i < networkButtons.length; i++) all.push([networkButtons[i]]);
      return all.map(function (row) { return row.filter(function (node) { return !node.disabled && !node.classList.contains('is-hidden'); }); }).filter(function (row) { return row.length > 0; });
    }
    function focus(node) {
      if (!node || node.disabled || !opened) return;
      if (focused) { focused.classList.remove('glass-tv-wifi-focused'); focused.tabIndex = -1; }
      focused = node; focused.classList.add('glass-tv-wifi-focused'); focused.tabIndex = 0;
      if (focused.focus) { try { focused.focus(); } catch (ignored) {} }
      if (focused.parentNode === nodes.list) {
        var top = focused.offsetTop - (focused.offsetParent === nodes.list ? 0 : nodes.list.offsetTop), bottom = top + focused.offsetHeight;
        if (top - 20 < nodes.list.scrollTop) nodes.list.scrollTop = Math.max(0, top - 20);
        else if (bottom + 20 > nodes.list.scrollTop + nodes.list.clientHeight) nodes.list.scrollTop = bottom + 20 - nodes.list.clientHeight;
      }
      if (nodes.join.contains(focused)) {
        var viewport = nodes.join.getBoundingClientRect(), selected = focused.getBoundingClientRect();
        if (selected.top < viewport.top + 18) nodes.join.scrollTop -= viewport.top + 18 - selected.top;
        else if (selected.bottom > viewport.bottom - 18) nodes.join.scrollTop += selected.bottom - viewport.bottom + 18;
      }
    }
    function move(dx, dy) {
      var list = rows(), r = 0, c = 0, found = false;
      for (var i = 0; i < list.length; i++) { var at = list[i].indexOf(focused); if (at >= 0) { r = i; c = at; found = true; break; } }
      if (!list.length) return;
      if (!found) { focus(list[0][0]); return; }
      r = Math.max(0, Math.min(list.length - 1, r + dy)); c = Math.max(0, Math.min(list[r].length - 1, c + dx)); focus(list[r][c]);
    }
    function key(event) {
      if (!opened || disposed || !event) return false;
      var code = event.keyCode || event.which, text = typeof event.key === 'string' ? event.key : '';
      if (code === 461 || code === 27) { if (mode === 'join' && !busy) cancelSelection(); else close(); }
      else if (code === 8 && mode === 'join' && secure() && !busy) nodes.password.value = nodes.password.value.slice(0,-1);
      else if (code === 8) close();
      else if (code === 37) move(-1,0);
      else if (code === 39) move(1,0);
      else if (code === 38) { if (focused === nodes.steps && nodes.steps.scrollTop > 0) nodes.steps.scrollTop = Math.max(0,nodes.steps.scrollTop-80); else move(0,-1); }
      else if (code === 40) { if (focused === nodes.steps && nodes.steps.scrollTop + nodes.steps.clientHeight < nodes.steps.scrollHeight) nodes.steps.scrollTop += 80; else move(0,1); }
      else if (code === 13 || code === 32 && mode !== 'join') { if (focused === nodes.password) focus(keyboardRows[0][0]); else if (focused && focused.click) focused.click(); }
      else if (mode === 'join' && secure() && !busy && text.length === 1 && text.charCodeAt(0) >= 32) appendCharacter(text);
      else return false;
      if (event.preventDefault) event.preventDefault(); if (event.stopPropagation) event.stopPropagation(); return true;
    }
    function open() {
      if (opened || disposed) return false;
      generation++; opened = true; busy = false; chosen = job = null; networks = []; drawNetworks(); wipePassword(); showMode('networks'); nodes.error.textContent = '';
      nodes.listHint.textContent = 'Choose Scan Networks to look for nearby Wi-Fi.'; page.className = 'glass-tv-panel glass-tv-wifi-panel'; page.setAttribute('aria-hidden','false'); setBusy(false); focus(nodes.scan);
      if (typeof options.onOpen === 'function') options.onOpen(); refresh(); return true;
    }
    function close() {
      if (!opened) { wipePassword(); return false; }
      if (job && job.running) cancelJobQuietly(job.jobId);
      opened = false; generation++; clearTimers(); wipePassword(); chosen = job = null; busy = false; page.className = 'glass-tv-panel glass-tv-wifi-panel is-hidden'; page.setAttribute('aria-hidden','true'); page.setAttribute('aria-busy','false');
      if (focused) { focused.classList.remove('glass-tv-wifi-focused'); focused.tabIndex = -1; } focused = null;
      if (typeof options.onClose === 'function') options.onClose(); return true;
    }
    renderKeyboard();
    return {open:open,close:close,key:key,refresh:refresh,isOpen:function(){return opened;},getElement:function(){return page;},getState:function(){return {opened:opened,busy:busy,mode:mode,networkCount:networks.length,selectedNetworkId:chosen?chosen.networkId:null,jobRunning:!!(job&&job.running)};},dispose:function(){close();disposed=true;clearTimers();if(page.parentNode)page.parentNode.removeChild(page);}};
  }
  root.GlassTVWifiPanel = {create:create};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GlassTVWifiPanel;
})(typeof window !== 'undefined' ? window : this);
