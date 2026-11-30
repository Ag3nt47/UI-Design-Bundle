(function () {
  'use strict';

  var stage = document.getElementById('glass-tv-stage');
  var screen = document.getElementById('glass-tv-screen');
  var home = document.getElementById('glass-tv-home');
  var control = document.getElementById('glass-tv-control');
  var updates = document.getElementById('glass-tv-updates');
  var notice = document.getElementById('glass-tv-notice');
  var noticeText = document.getElementById('glass-tv-notice-text');
  var currentScope = home;
  var currentTile = null;
  var noticeTimer = 0;
  var updateTimer = 0;
  var backgroundView = false;
  var themes = ['aurora', 'ocean', 'sunset', 'graphite', 'forest', 'aquarium', 'aerial'];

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
    return Array.prototype.slice.call(scope.querySelectorAll('.glass-tv-tile'));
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
    window.clearTimeout(noticeTimer);
    noticeText.textContent = message;
    notice.classList.remove('is-hidden');
    noticeTimer = window.setTimeout(function () { notice.classList.add('is-hidden'); }, 2200);
  }

  function applyTheme(name) {
    var i;
    if (themes.indexOf(name) < 0) name = 'aurora';
    for (i = 0; i < themes.length; i += 1) screen.classList.remove('glass-tv-theme-' + themes[i]);
    screen.classList.add('glass-tv-theme-' + name);
    savePreference('glass-tv-theme', name);
    showNotice((name === 'aerial' ? 'Aerial Scenery' : name.charAt(0).toUpperCase() + name.slice(1)) + ' theme active');
  }

  function openPanel(panel) {
    control.classList.add('is-hidden');
    updates.classList.add('is-hidden');
    control.setAttribute('aria-hidden', 'true');
    updates.setAttribute('aria-hidden', 'true');
    panel.classList.remove('is-hidden');
    panel.setAttribute('aria-hidden', 'false');
    currentScope = panel;
    restoreFocus(panel);
  }

  function closePanels() {
    control.classList.add('is-hidden');
    updates.classList.add('is-hidden');
    control.setAttribute('aria-hidden', 'true');
    updates.setAttribute('aria-hidden', 'true');
    currentScope = home;
    restoreFocus(home);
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
    var action = tile.getAttribute('data-action');
    if (action === 'control') openPanel(control);
    else if (action === 'updates') openPanel(updates);
    else if (action === 'theme') { applyTheme(tile.getAttribute('data-theme')); closePanels(); }
    else if (action === 'background') { closePanels(); setBackgroundView(true); }
    else if (action === 'demo-update') runUpdateDemo();
    else if (action === 'close') closePanels();
    else showNotice(tile.getAttribute('data-message') || 'Preview action');
  }

  function onKey(event) {
    var code = event.keyCode;
    if (backgroundView) {
      event.preventDefault();
      setBackgroundView(false);
      return;
    }
    if (code === 37) moveFocus(-1, 0);
    else if (code === 39) moveFocus(1, 0);
    else if (code === 38) moveFocus(0, -1);
    else if (code === 40) moveFocus(0, 1);
    else if (code === 13 || code === 32) activate(currentTile);
    else if (code === 27 || code === 8 || code === 461) closePanels();
    else if (code === 66) setBackgroundView(true);
    else return;
    event.preventDefault();
  }

  document.addEventListener('keydown', onKey);
  document.addEventListener('click', function (event) {
    var tile = event.target;
    while (tile && tile !== document.body && !tile.classList.contains('glass-tv-tile')) tile = tile.parentNode;
    if (tile && tile.classList.contains('glass-tv-tile')) { setFocus(tile); activate(tile); }
  });
  window.addEventListener('resize', scalePreview);
  applyTheme(readPreference('glass-tv-theme', 'aurora'));
  updateClock();
  window.setInterval(updateClock, 30000);
  scalePreview();
  restoreFocus(home);
}());
