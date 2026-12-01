/* Public, service-free GlassOS 0.1.58 presentation adaptation. MIT. */
/* GlassOS notifications. ES5 / webOS 4 Chromium 53. Never takes remote focus. */
(function (root) {
  'use strict';
  var active = null, own = Object.prototype.hasOwnProperty;
  var DEFAULT_MS = 5000, ENTER_MS = 380, EXIT_MS = 280, MAX_QUEUE = 32, SOUND_BATCH_MS = 160, SOUND_GLOBAL_MS = 1000, SOUND_SUBJECT_MS = 10000;
  function clean(value, limit) { return typeof value === 'string' ? value.replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, limit) : ''; }
  function finite(value) { return typeof value === 'number' && isFinite(value); }
  function create(options) {
    if (active) return active;
    options = options || {};
    var doc = options.document || root.document;
    if (!doc || !doc.body) return null;
    var records = Object.create(null), history = [], serial = 0, stopped = false;
    var slots = [], queue = [], soundQueue = [], soundTimer = null, lastSoundAt = null;
    var soundAt = Object.create(null), soundOrder = [], onSound = options.onSound, observer = null;
    var host = doc.createElement('div');
    host.id = 'glass-tv-notifications'; host.className = 'glass-tv-notifications';
    host.setAttribute('role', 'region'); host.setAttribute('aria-label', 'GlassOS notifications');
    for (var s = 0; s < 3; s++) {
      var element = doc.createElement('div'); element.className = 'glass-tv-toast-slot';
      host.appendChild(element); slots.push({element: element, current: null});
    }
    (options.container || doc.body).appendChild(host);
    function visible() { return !doc.hidden && (' ' + (options.container || doc.body).className + ' ').indexOf(' glass-tv-background-view ') === -1; }
    function reducedMotion() {
      try { return typeof root.matchMedia === 'function' && root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (ignore) { return false; }
    }
    function layoutSnapshot() {
      var out = [];
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].current && typeof slots[i].element.getBoundingClientRect === 'function') out.push({record: slots[i].current, left: slots[i].element.getBoundingClientRect().left});
      }
      return out;
    }
    function moveLayout(before) {
      var i, j, element, difference, moved = [];
      for (i = 0; i < slots.length; i++) {
        element = slots[i].element; element.style.transition = element.style.webkitTransition = 'none';
        element.style.transform = element.style.webkitTransform = '';
      }
      if (reducedMotion()) return;
      for (i = 0; i < slots.length; i++) {
        element = slots[i].element;
        if (!slots[i].current || typeof element.getBoundingClientRect !== 'function') continue;
        for (j = 0; j < before.length; j++) if (before[j].record === slots[i].current) {
          difference = before[j].left - element.getBoundingClientRect().left;
          if (Math.abs(difference) > 0.5) {
            element.style.transform = element.style.webkitTransform = 'translateX(' + difference + 'px)'; moved.push(element);
          }
          break;
        }
      }
      if (!moved.length) return;
      // Flush the inverse position before transitioning to the new row position.
      host.offsetWidth;
      for (i = 0; i < moved.length; i++) {
        moved[i].style.transition = 'transform 300ms ease-out'; moved[i].style.webkitTransition = '-webkit-transform 300ms ease-out';
        moved[i].style.transform = moved[i].style.webkitTransform = 'translateX(0)';
      }
    }
    function clearTimer(record, pause) {
      if (record.timer !== null) {
        if (pause) record.remaining = Math.max(1, record.remaining - Math.max(0, Date.now() - record.startedAt));
        root.clearTimeout(record.timer);
      }
      record.timer = null; record.startedAt = null;
    }
    function schedule(record) {
      clearTimer(record, true);
      if (!record.shown || record.persistent || !visible() || stopped) return;
      var now = Date.now();
      // The five-second readable period starts after the card finishes entering.
      record.startedAt = Math.max(now, record.enterUntil || 0);
      record.timer = root.setTimeout(function () { record.timer = null; record.startedAt = null; remove(record, 'expired'); }, record.remaining + record.startedAt - now);
    }
    function prune() {
      if (history.length <= 192) return;
      for (var i = 0; i < history.length && history.length > 128; i++) {
        var key = history[i];
        if (records[key] && !records[key].shown && !records[key].queued && !records[key].exiting) { delete records[key]; history.splice(i--, 1); }
      }
    }
    function clearSoundTimer() { if (soundTimer !== null) root.clearTimeout(soundTimer); soundTimer = null; }
    function priority(level) { return level === 'error' ? 3 : level === 'success' ? 2 : level === 'warning' ? 1 : 0; }
    function flushSound() {
      soundTimer = null;
      if (!visible() || stopped) return;
      var pending = soundQueue; soundQueue = [];
      var now = Date.now(), chosen = null;
      if (typeof onSound !== 'function' || (lastSoundAt !== null && now - lastSoundAt < SOUND_GLOBAL_MS)) return;
      for (var i = 0; i < pending.length; i++) {
        // Cap repeated outcomes for a subject while allowing its recovery cue.
        var item = pending[i], record = item.record, subject = item.key + '\n' + item.level;
        if (!record.shown || record.dismissed || record.resolved || record.expired || record.level !== item.level) continue;
        if (own.call(soundAt, subject) && now - soundAt[subject] < SOUND_SUBJECT_MS) continue;
        if (!own.call(soundAt, subject)) soundOrder.push(subject);
        soundAt[subject] = now;
        if (!chosen || priority(item.level) > priority(chosen.level)) chosen = item;
      }
      while (soundOrder.length > 192) delete soundAt[soundOrder.shift()];
      if (!chosen) return;
      lastSoundAt = now;
      try { onSound(chosen.level, chosen.key); } catch (ignore) {}
    }
    function scheduleSound() {
      if (soundTimer === null && soundQueue.length && visible() && !stopped && typeof onSound === 'function') soundTimer = root.setTimeout(flushSound, SOUND_BATCH_MS);
    }
    function requestSound(record) {
      if (typeof onSound !== 'function') return;
      for (var i = soundQueue.length - 1; i >= 0; i--) if (soundQueue[i].record === record) soundQueue.splice(i, 1);
      soundQueue.push({record: record, key: record.key, level: record.level}); scheduleSound();
    }
    function draw(record) {
      var nodes = record.nodes;
      if (!nodes) {
        var card = doc.createElement('div'), content = doc.createElement('div');
        var mark = doc.createElement('span'), title = doc.createElement('strong'), message = doc.createElement('span');
        var bar = doc.createElement('div'), fill = doc.createElement('i'), close = doc.createElement('button'), hint = doc.createElement('small');
        card.setAttribute('data-glass-notification-key', record.key); card.setAttribute('aria-atomic', 'true');
        mark.className = 'glass-tv-toast-mark'; mark.setAttribute('aria-hidden', 'true');
        title.className = 'glass-tv-toast-title'; message.className = 'glass-tv-toast-message';
        content.className = 'glass-tv-toast-content'; content.appendChild(title); content.appendChild(message);
        bar.className = 'glass-tv-toast-progress'; bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.appendChild(fill); content.appendChild(bar);
        close.className = 'glass-tv-toast-dismiss'; close.type = 'button'; close.tabIndex = -1; close.textContent = '\u00d7';
        close.addEventListener('click', function (event) { if (event && event.stopPropagation) event.stopPropagation(); dismiss(record.key); });
        hint.className = 'glass-tv-toast-hint'; hint.textContent = 'Red button: dismiss';
        card.appendChild(mark); card.appendChild(content); card.appendChild(close); card.appendChild(hint);
        nodes = record.nodes = {card: card, mark: mark, title: title, message: message, bar: bar, fill: fill, close: close, hint: hint};
      }
      nodes.card.className = 'glass-tv-toast glass-tv-toast--' + record.level + (record.persistent ? ' glass-tv-toast--persistent' : '') + (record.downloading ? ' glass-tv-toast--downloading' : '');
      nodes.card.setAttribute('role', record.level === 'error' ? 'alert' : 'status');
      nodes.card.setAttribute('aria-live', record.level === 'error' ? 'assertive' : 'polite');
      var markKind = record.downloading ? 'download' : record.level;
      if (nodes.level !== markKind) {
        nodes.mark.textContent = '';
        if (record.level === 'success' && typeof doc.createElementNS === 'function') {
          var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), check = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
          svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('class', 'glass-tv-toast-check'); svg.setAttribute('aria-hidden', 'true');
          check.setAttribute('d', 'M7 16l6 6L25 9'); svg.appendChild(check); nodes.mark.appendChild(svg);
        } else nodes.mark.textContent = record.downloading ? '\u2193' : record.level === 'success' ? '\u2713' : record.level === 'error' || record.level === 'warning' ? '!' : 'i';
        nodes.level = markKind;
      }
      nodes.title.textContent = record.title; nodes.message.textContent = record.message;
      nodes.close.setAttribute('aria-label', 'Dismiss ' + record.title);
      nodes.bar.style.display = record.progress === null ? 'none' : 'block';
      nodes.bar.setAttribute('aria-valuenow', record.progress === null ? '0' : String(record.progress)); nodes.bar.setAttribute('aria-label', record.title);
      nodes.fill.style.width = (record.progress === null ? 0 : record.progress) + '%'; nodes.hint.style.display = record.persistent ? 'block' : 'none';
      if (record.slot && nodes.card.parentNode !== record.slot.element) record.slot.element.appendChild(nodes.card);
    }
    function drain(before) {
      if (!visible() || stopped) return;
      before = before || layoutSnapshot();
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].current) continue;
        var available = queue.length;
        while (queue.length && available-- > 0) {
          var record = queue.shift(), replacingExit = false;
          if (record.dismissed || record.resolved || record.expired) { record.queued = false; continue; }
          for (var si = 0; si < slots.length; si++) {
            if (slots[si].current && slots[si].current.exiting && slots[si].current.key === record.key) { replacingExit = true; break; }
          }
          // A reopening subject waits for its previous card to finish leaving,
          // even when a different slot is free. Other subjects can still enter.
          if (replacingExit) { queue.push(record); continue; }
          record.queued = false;
          slots[i].current = record; record.slot = slots[i]; record.shown = true;
          record.enterUntil = Date.now() + (reducedMotion() ? 0 : ENTER_MS);
          draw(record); schedule(record); requestSound(record); break;
        }
      }
      moveLayout(before);
    }
    function remove(record, reason) {
      if (!record || record.exiting || (!record.shown && !record.queued)) return false;
      var index = queue.indexOf(record); if (index !== -1) queue.splice(index, 1);
      for (var si = soundQueue.length - 1; si >= 0; si--) if (soundQueue[si].record === record) soundQueue.splice(si, 1);
      if (!soundQueue.length) clearSoundTimer();
      clearTimer(record, false); record.queued = false; record.shown = false; record[reason] = true;
      if (record.slot) {
        var card = record.nodes && record.nodes.card;
        record.exiting = true;
        var exitStarted = Date.now();
        var finishExit = function (event) {
          // Ignore the entry animation, child icon animations and premature events.
          if (event && (event.target !== card || event.animationName !== 'glass-tv-toast-exit' || Date.now() - exitStarted < EXIT_MS)) return;
          if (!record.exiting) return;
          record.exiting = false;
          if (record.exitTimer !== null) root.clearTimeout(record.exitTimer);
          record.exitTimer = null;
          if (card) { card.removeEventListener('animationend', finishExit); card.removeEventListener('webkitAnimationEnd', finishExit); }
          record.exitHandler = null;
          var before = layoutSnapshot(), slot = record.slot;
          if (card && card.parentNode) card.parentNode.removeChild(card);
          // The old record owns only its own slot, even after the same key reopens.
          if (slot && slot.current === record) slot.current = null;
          record.slot = null;
          if (!stopped) { drain(before); prune(); }
        };
        record.exitHandler = finishExit;
        if (card) {
          card.setAttribute('aria-hidden', 'true');
          card.className += ' glass-tv-toast--exiting';
          card.addEventListener('animationend', finishExit); card.addEventListener('webkitAnimationEnd', finishExit);
        }
        // Keep the physical slot occupied until the exit ends. A bounded fallback
        // also works when old webOS drops animationend or visibility changes.
        if (!card || reducedMotion() || !visible()) finishExit();
        else record.exitTimer = root.setTimeout(function () { finishExit(); }, EXIT_MS + 40);
      } else {
        drain(); prune();
      }
      return true;
    }
    function show(input) {
      if (stopped || !input) return null;
      var key = clean(input.key, 160); if (!key) return null;
      var level = typeof input.level === 'string' && /^(info|success|warning|error)$/.test(input.level) ? input.level : 'info';
      var title = clean(input.title, 90) || 'GlassOS', message = clean(input.message, 260);
      var persistent = input.persistent === true || (level === 'error' && input.persistent !== false);
      var progress = finite(input.progress) ? Math.round(Math.max(0, Math.min(100, input.progress))) : null;
      var duration = finite(input.durationMs) ? Math.max(5000, Math.min(30000, input.durationMs)) : DEFAULT_MS;
      var downloading = input.downloading === true;
      var signature = [level, title, message, persistent, progress, downloading].join('\n');
      var record = own.call(records, key) ? records[key] : null;
      if (record && record.dismissed && !record.resolved && !input.reopen) return key;
      if (record && !record.resolved && !record.dismissed && record.signature === signature && (!record.expired || !input.reopen)) return key;
      if (!record || record.resolved || record.expired || record.dismissed) {
        // Refuse excess new subjects without evicting any accepted notification.
        if (queue.length >= MAX_QUEUE) return null;
        record = {key: key, order: ++serial, timer: null, startedAt: null, remaining: duration, exitTimer: null, exitHandler: null, exiting: false};
        if (!own.call(records, key)) history.push(key); records[key] = record;
      }
      var finalTransition = record.level !== level && (level === 'success' || level === 'error');
      var becomesTransient = record.persistent && !persistent;
      var changed = record.signature !== signature;
      clearTimer(record, true);
      record.level = level; record.title = title; record.message = message; record.source = clean(input.source, 32);
      record.persistent = persistent; record.progress = progress; record.signature = signature; record.downloading = downloading;
      if (!record.shown || changed || finalTransition || becomesTransient) record.remaining = duration;
      if (record.shown) { draw(record); schedule(record); if (finalTransition) requestSound(record); }
      else if (!record.queued) { record.queued = true; queue.push(record); drain(); }
      prune(); return key;
    }
    function resolve(key) { return own.call(records, key) ? remove(records[key], 'resolved') : false; }
    function dismiss(key) { return own.call(records, key) ? remove(records[key], 'dismissed') : false; }
    function oldest(persistentOnly) {
      var chosen = null;
      for (var i = 0; i < slots.length; i++) {
        var record = slots[i].current;
        if (record && record.shown && !record.exiting && (!persistentOnly || record.persistent) && (!chosen || record.order < chosen.order)) chosen = record;
      }
      return chosen;
    }
    function dismissCurrent() { var record = oldest(true) || oldest(false); return record ? dismiss(record.key) : false; }
    function key(event) {
      var code = event && (event.keyCode || event.which), record = oldest(true);
      if (code !== 403 || !record) return false;
      dismiss(record.key);
      if (event.preventDefault) event.preventDefault();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      if (event.stopPropagation) event.stopPropagation(); return true;
    }
    function visibility() {
      var i;
      if (!visible()) {
        for (i = 0; i < slots.length; i++) if (slots[i].current) clearTimer(slots[i].current, true);
        clearSoundTimer();
      } else {
        drain(); for (i = 0; i < slots.length; i++) if (slots[i].current) schedule(slots[i].current); scheduleSound();
      }
    }
    function setSound(callback) {
      onSound = typeof callback === 'function' ? callback : null;
      if (!onSound) { clearSoundTimer(); soundQueue = []; } else scheduleSound();
    }
    function stop() {
      if (stopped) return;
      stopped = true; clearSoundTimer(); soundQueue = []; queue = [];
      for (var i = 0; i < slots.length; i++) if (slots[i].current) {
        var record = slots[i].current, card = record.nodes && record.nodes.card;
        clearTimer(record, false);
        if (record.exitTimer !== null) root.clearTimeout(record.exitTimer);
        record.exitTimer = null; record.exiting = false;
        if (card && record.exitHandler) { card.removeEventListener('animationend', record.exitHandler); card.removeEventListener('webkitAnimationEnd', record.exitHandler); }
        record.exitHandler = null;
      }
      doc.removeEventListener('visibilitychange', visibility);
      if (observer) observer.disconnect();
      if (host.parentNode) host.parentNode.removeChild(host); active = null;
    }
    doc.addEventListener('visibilitychange', visibility);
    if (typeof root.MutationObserver === 'function') {
      observer = new root.MutationObserver(visibility); observer.observe(options.container || doc.body, {attributes: true, attributeFilter: ['class']});
    }
    active = {show: show, resolve: resolve, dismiss: dismiss, dismissCurrent: dismissCurrent, key: key, setSound: setSound, stop: stop};
    return active;
  }
  root.GlassTVNotifications = {create: create};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GlassTVNotifications;
})(typeof window !== 'undefined' ? window : this);
