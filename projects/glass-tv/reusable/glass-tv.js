(function () {
  'use strict';

  var stage = document.getElementById('glass-tv-stage');
  var screen = document.getElementById('glass-tv-screen');
  var home = document.getElementById('glass-tv-home');
  var control = document.getElementById('glass-tv-control');
  var updates = document.getElementById('glass-tv-updates');
  var settings = document.getElementById('glass-tv-settings');
  var remote = document.getElementById('glass-tv-remote');
  var connectivity = window.GlassTVConnectivity.create({container: screen, onClose: function () { closePanels(); }});
  var wifi = connectivity.wifi.getElement(), share = connectivity.share.getElement();
  var panels = [control, updates, settings, remote, wifi, share];
  var notifications = window.GlassTVNotifications.create({container: screen});
  var volume = window.GlassTVVolume.create({container: screen}), sampleVolume = 32, sampleMuted = false;
  var currentScope = home;
  var currentTile = null;
  var updateTimer = 0;
  var bootTimer = 0, lastHomeTile = null, panelParent = null;
  var usage = {}, noticeSerial = 0, networkFixture = 0, sampleCompletionShown = false;
  try { usage = JSON.parse(readPreference('glass-tv-usage', '{}')); if (!usage || typeof usage !== 'object') usage = {}; } catch (ignored) { usage = {}; }
  var backgroundView = false;
  var themes = ['aurora', 'ocean', 'sunset', 'graphite', 'forest', 'aquarium', 'aerial', 'undersea'];

  function readPreference(key, fallback) {
    try { return window.localStorage.getItem(key) || fallback; } catch (error) { return fallback; }
  }

  function savePreference(key, value) {
    try { window.localStorage.setItem(key, value); } catch (error) { /* storage is optional */ }
  }

  function scalePreview() {
    var scale = Math.min(stage.clientWidth / 1920, stage.clientHeight / 1080);
    var left = Math.max(0, (stage.clientWidth - 1920 * scale) / 2);
    var top = Math.max(0, (stage.clientHeight - 1080 * scale) / 2);
    screen.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
  }

  // Leaf sheets own their list scroll. Focusing an input must never pan the
  // fixed television canvas or clip its opposite edge in a desktop browser.
  function pinCanvasScroll() {
    stage.scrollLeft = stage.scrollTop = screen.scrollLeft = screen.scrollTop = 0;
    var scrolling = document.scrollingElement || document.documentElement;
    if (scrolling) scrolling.scrollLeft = scrolling.scrollTop = 0;
  }
  document.addEventListener('focus', function () {
    pinCanvasScroll();
    window.setTimeout(pinCanvasScroll, 0);
    if (window.requestAnimationFrame) window.requestAnimationFrame(pinCanvasScroll);
  }, true);

  function updateClock() {
    var now = new Date();
    var hours = now.getHours();
    var minutes = now.getMinutes();
    var suffix = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    document.getElementById('glass-tv-time').textContent = hours + ':' + (minutes < 10 ? '0' : '') + minutes + ' ' + suffix;
    document.getElementById('glass-tv-date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  }

  function tiles(scope) {
    return Array.prototype.slice.call(scope.querySelectorAll('.glass-tv-tile')).filter(function (tile) { return !tile.classList.contains('is-hidden'); });
  }

  function updateFade(box) {
    var row = box.parentNode, last = box.lastElementChild, shift = box._glassShift || 0;
    if (!row.classList.contains('glass-tv-row')) return;
    var end = last ? last.offsetLeft + last.offsetWidth - shift : 0;
    row.setAttribute('data-row-left-fade', shift > 0.5 ? 'true' : 'false');
    row.setAttribute('data-row-right-fade', end > box.clientWidth + 0.5 ? 'true' : 'false');
  }

  function revealTile(tile) {
    var box = tile.parentNode;
    if (!box || !box.parentNode.classList.contains('glass-tv-row')) return;
    var shift = box._glassShift || 0, left = tile.offsetLeft, right = left + tile.offsetWidth;
    if (left < shift) shift = left;
    else if (right > shift + box.clientWidth) shift = right - box.clientWidth;
    box._glassShift = Math.max(0, shift);
    box.style.transform = 'translateX(' + (-box._glassShift) + 'px)';
    updateFade(box);
  }

  function usageKey(tile) { return (tile.getAttribute('data-action') + ':' + tile.textContent.replace(/\s+/g, ' ').trim()).slice(0, 128); }
  function rankHome() {
    var rows = home.querySelectorAll('.glass-tv-tiles');
    for (var i = 0; i < rows.length; i++) {
      var box = rows[i], items = Array.prototype.slice.call(box.children);
      items.forEach(function (tile, at) { if (typeof tile._sourceOrder !== 'number') tile._sourceOrder = at; });
      var score = function (tile) { var value = usage[usageKey(tile)]; return typeof value === 'number' && isFinite(value) && value >= 0 && value <= 100000 ? value : 0; };
      items.sort(function (a, b) { return score(b) - score(a) || a._sourceOrder - b._sourceOrder; });
      items.forEach(function (tile) { box.appendChild(tile); });
      box._glassShift = 0; box.style.transform = 'translateX(0px)'; updateFade(box);
    }
  }

  function rowFor(tile) {
    return tile && tile.parentNode ? parseInt(tile.parentNode.getAttribute('data-focus-row'), 10) : 0;
  }

  function setFocus(tile) {
    if (!tile) return;
    var all = document.querySelectorAll('.glass-tv-tile.is-focused');
    var i;
    for (i = 0; i < all.length; i += 1) all[i].classList.remove('is-focused');
    tile.classList.add('is-focused');
    currentTile = tile;
    revealTile(tile);
    savePreference('glass-tv-focus', tile.textContent.replace(/\s+/g, ' ').trim());
  }

  function restoreFocus(scope) {
    var available = tiles(scope);
    var saved = readPreference('glass-tv-focus', '');
    var i;
    for (i = 0; i < available.length; i += 1) {
      if (available[i].textContent.replace(/\s+/g, ' ').trim() === saved) return setFocus(available[i]);
    }
    setFocus(available[0]);
  }

  function moveFocus(dx, dy) {
    var available = tiles(currentScope);
    if (!available.length) return;
    var index = Math.max(0, available.indexOf(currentTile));
    var current = available[index];
    var row = rowFor(current);
    var rowItems = available.filter(function (tile) { return rowFor(tile) === row; });
    var column = Math.max(0, rowItems.indexOf(current));
    var target;
    if (dx) {
      target = rowItems[Math.max(0, Math.min(rowItems.length - 1, column + dx))];
    } else {
      var nextRow = row + dy;
      var nextItems = available.filter(function (tile) { return rowFor(tile) === nextRow; });
      if (nextItems.length) target = nextItems[Math.min(column, nextItems.length - 1)];
    }
    setFocus(target || current);
  }

  function showNotice(message) {
    notifications.show({key: 'preview-' + (++noticeSerial), title: 'GlassOS', message: message, persistent: false});
  }

  function applyTheme(name, silent) {
    var i;
    if (themes.indexOf(name) < 0) name = 'aurora';
    for (i = 0; i < themes.length; i += 1) screen.classList.remove('glass-tv-theme-' + themes[i]);
    screen.classList.add('glass-tv-theme-' + name);
    savePreference('glass-tv-theme', name);
    if (!silent) showNotice((name === 'aerial' ? 'Live 4K' : name === 'undersea' ? 'Under the Sea' : name.charAt(0).toUpperCase() + name.slice(1)) + ' theme active');
  }

  function openPanel(panel) {
    if (currentScope === home) lastHomeTile = currentTile;
    panelParent = (panel === updates || panel === wifi || panel === share) && currentScope === settings ? settings : null;
    connectivity.close();
    screen.classList.remove('glass-tv-connectivity-open');
    panels.forEach(function (item) { item.classList.add('is-hidden'); item.setAttribute('aria-hidden', 'true'); });
    panel.classList.remove('is-hidden');
    panel.setAttribute('aria-hidden', 'false');
    currentScope = panel;
    screen.classList.toggle('glass-tv-connectivity-open', panel === wifi || panel === share);
    if (panel === wifi || panel === share) connectivity.open(panel === wifi ? 'wifi' : 'share');
    else restoreFocus(panel);
  }

  function closePanels(forceHome) {
    connectivity.close();
    screen.classList.remove('glass-tv-connectivity-open');
    if (!forceHome && currentScope !== settings && panelParent === settings) { openPanel(settings); return; }
    panels.forEach(function (item) { item.classList.add('is-hidden'); item.setAttribute('aria-hidden', 'true'); });
    currentScope = home;
    rankHome();
    if (lastHomeTile && home.contains(lastHomeTile)) setFocus(lastHomeTile); else restoreFocus(home);
  }

  function finishBoot() {
    window.clearTimeout(bootTimer);
    screen.removeAttribute('data-home-loading');
    document.getElementById('glass-tv-boot-screen').classList.add('is-hidden');
    document.getElementById('glass-tv-boot-screen').setAttribute('aria-hidden', 'true');
  }

  function previewBoot() {
    closePanels(true); screen.setAttribute('data-home-loading', 'true');
    document.getElementById('glass-tv-boot-screen').classList.remove('is-hidden');
    document.getElementById('glass-tv-boot-screen').setAttribute('aria-hidden', 'false');
    bootTimer = window.setTimeout(finishBoot, 1800);
  }

  function remoteState(state) {
    var pairing = state === 'pairing', connected = state !== 'stopped' && !pairing, downloading = state === 'downloading', installing = state === 'installing', failed = state === 'failed', complete = state === 'complete';
    document.getElementById('glass-tv-remote-state').textContent = complete ? 'GlassOS update complete' : pairing ? 'Waiting for a computer' : downloading ? 'Downloading GlassOS update' : installing ? 'Installing GlassOS update' : failed ? 'Remote Update needs attention' : connected ? 'Computer paired' : 'Remote Update stopped';
    document.getElementById('glass-tv-remote-detail').textContent = pairing ? 'Sample pairing code — no actual pairing session is created.' : installing ? 'Sample install phase; no percentage is reported.' : 'Offline sample state only. No application or device is changed.';
    var code = document.getElementById('glass-tv-pair-code'); code.textContent = pairing ? '042691' : ''; code.classList.toggle('is-hidden', !pairing);
    document.getElementById('glass-tv-connected').classList.toggle('is-hidden', !connected);
    var progress = document.getElementById('glass-tv-remote-progress'); progress.classList.toggle('is-hidden', !downloading && !installing && !complete);
    if (downloading || complete) progress.setAttribute('aria-valuenow', complete ? '100' : '70'); else progress.removeAttribute('aria-valuenow');
    progress.classList.toggle('is-indeterminate', installing);
    document.getElementById('glass-tv-remote-fill').style.width = complete ? '100%' : downloading ? '70%' : '40%';
    document.getElementById('glass-tv-remote-percent').textContent = complete ? '100%' : downloading ? '70%' : installing ? 'Working' : '';
    document.getElementById('glass-tv-remote-error').textContent = failed ? 'Sample installation failed. Your downloaded package is kept. Force update releases GlassOS display memory before retrying in a TV integration.' : '';
    document.getElementById('glass-tv-force-update').classList.toggle('is-hidden', !failed);
    notifications.resolve('sample-download'); notifications.resolve('sample-failure'); notifications.resolve('sample-pairing');
    if (downloading) notifications.show({key: 'sample-download', title: 'GlassOS update downloading', message: 'Sample download state · 70%', progress: 70, downloading: true, persistent: true, reopen: true});
    if (failed) notifications.show({key: 'sample-failure', title: 'GlassOS update failed', message: 'Sample failure · open Remote Update and choose Force update.', level: 'error', persistent: true, reopen: true});
    if (complete && !sampleCompletionShown && readPreference('glass-tv-completion-fixture', '') !== 'sample-070') {
      var accepted = notifications.show({key: 'sample-complete-066', title: 'GlassOS update complete', message: 'Sample completion · installed and verified presentation only.', progress: 100, level: 'success', persistent: false, durationMs: 5000});
      if (accepted !== null) { sampleCompletionShown = true; savePreference('glass-tv-completion-fixture', 'sample-070'); }
    }
    if (pairing) notifications.show({key: 'sample-pairing', title: 'Pair your computer with GlassOS', message: 'Sample code 042691 · offline fixture only', persistent: true, reopen: true});
  }

  function setBackgroundView(active) {
    backgroundView = active;
    screen.classList.toggle('glass-tv-background-view', active);
    document.getElementById('glass-tv-background-help').setAttribute('aria-hidden', active ? 'false' : 'true');
  }

  function runUpdateDemo() {
    window.clearInterval(updateTimer);
    var activity = document.getElementById('glass-tv-activity');
    var label = document.getElementById('glass-tv-activity-label');
    var phase = document.getElementById('glass-tv-update-phase');
    var fill = document.getElementById('glass-tv-progress-fill');
    var status = document.getElementById('glass-tv-update-status');
    var progress = 0;
    activity.classList.remove('is-hidden');
    status.textContent = 'Updating apps… 1 left';
    label.textContent = 'Updating Sample Stream…';
    phase.textContent = 'Download 0%';
    fill.style.width = '0%';
    updateTimer = window.setInterval(function () {
      progress += 9;
      if (progress < 100) {
        phase.textContent = 'Download ' + progress + '%';
        fill.style.width = progress + '%';
      } else if (progress < 118) {
        phase.textContent = 'Verifying…';
        fill.style.width = '100%';
      } else if (progress < 145) {
        phase.textContent = 'Installing…';
      } else {
        window.clearInterval(updateTimer);
        phase.textContent = 'Updated';
        status.textContent = 'Updates finished · visual demonstration only';
        activity.classList.add('is-hidden');
        showNotice('Sample update complete');
      }
    }, 170);
  }

  function activate(tile) {
    if (!tile) return;
    if (home.contains(tile)) { var key = usageKey(tile), value = usage[key]; usage[key] = typeof value === 'number' && isFinite(value) && value >= 0 && value < 100000 ? value + 1 : 1; savePreference('glass-tv-usage', JSON.stringify(usage)); }
    var action = tile.getAttribute('data-action');
    if (action === 'control') openPanel(control);
    else if (action === 'updates') openPanel(updates);
    else if (action === 'settings') openPanel(settings);
    else if (action === 'remote') openPanel(remote);
    else if (action === 'wifi') openPanel(wifi);
    else if (action === 'share') openPanel(share);
    else if (action.indexOf('volume-') === 0) {
      if (action === 'volume-up') sampleVolume = Math.min(100, sampleVolume + 1);
      else if (action === 'volume-down') sampleVolume = Math.max(0, sampleVolume - 1);
      else if (action === 'volume-mute') sampleMuted = !sampleMuted;
      volume.update({volume: sampleVolume, muted: sampleMuted});
    }
    else if (action.indexOf('remote-') === 0) { var states = {'remote-pair': 'pairing', 'remote-connect': 'connected', 'remote-download': 'downloading', 'remote-failed': 'failed', 'remote-retry': 'installing', 'remote-stop': 'stopped', 'remote-complete': 'complete'}; remoteState(states[action] || 'stopped'); if (action === 'remote-retry') setFocus(tiles(remote)[0]); }
    else if (action === 'network-fixture') { var labels = ['Acquiring network address', 'Screen sharing active', 'Offline network fixture']; var badge = document.querySelector('.glass-tv-network-badge'), at = (networkFixture++) % labels.length; badge.querySelector('small').textContent = labels[at] + ' · fixture'; badge.setAttribute('data-network-state', ['acquiring', 'sharing', 'healthy'][at]); }
    else if (action === 'loading') previewBoot();
    else if (action === 'theme') { applyTheme(tile.getAttribute('data-theme')); closePanels(true); }
    else if (action === 'background') { closePanels(true); setBackgroundView(true); }
    else if (action === 'demo-update') runUpdateDemo();
    else if (action === 'close') closePanels();
    else showNotice(tile.getAttribute('data-message') || 'Preview action');
  }

  function onKey(event) {
    var code = event.keyCode;
    if (screen.hasAttribute('data-home-loading')) { event.preventDefault(); finishBoot(); return; }
    if (backgroundView) {
      event.preventDefault();
      setBackgroundView(false);
      return;
    }
    if (connectivity.isOpen()) { connectivity.key(event); return; }
    if (code === 37) moveFocus(-1, 0);
    else if (code === 39) moveFocus(1, 0);
    else if (code === 38) moveFocus(0, -1);
    else if (code === 40) moveFocus(0, 1);
    else if (code === 13 || code === 32) activate(currentTile);
    else if (code === 27 || code === 8 || code === 461) closePanels();
    else if (code === 66) setBackgroundView(true);
    else if (code === 83) openPanel(settings);
    else if (code === 73) { closePanels(true); setFocus(home.querySelector('[data-focus-row="1"] .glass-tv-tile')); }
    else return;
    event.preventDefault();
  }

  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { volume.hide(); if (connectivity.isOpen()) closePanels(); } });
  document.addEventListener('click', function (event) {
    var tile = event.target;
    while (tile && tile !== document.body && !tile.classList.contains('glass-tv-tile')) tile = tile.parentNode;
    if (tile && tile.classList.contains('glass-tv-tile')) { setFocus(tile); activate(tile); }
  });
  window.addEventListener('resize', scalePreview);
  applyTheme(readPreference('glass-tv-theme', 'aurora'), true);
  updateClock();
  window.setInterval(updateClock, 30000);
  scalePreview();
  rankHome();
  restoreFocus(home);
  if (window.location.search.indexOf('state=loading') < 0) {
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(finishBoot); });
    else bootTimer = window.setTimeout(finishBoot, 50);
  }
}());
