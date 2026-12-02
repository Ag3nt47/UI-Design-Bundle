/* Authored GlassOS energy-bar presentation. Supplied values only; no audio API. */
(function (root) {
  'use strict';
  function create(options) {
    options = options || {};
    var container = options.container || document.body;
    var view = document.createElement('div'), timer = null, previous = null, destroyed = false;
    view.className = 'glass-tv-volume'; view.setAttribute('aria-hidden', 'true');
    view.innerHTML = '<svg class="glass-tv-volume-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12h6l8-7v22l-8-7H4z"/><path class="glass-tv-volume-waves" d="M22 10q7 6 0 12M25 6q12 10 0 20"/><path class="glass-tv-volume-cross" d="M23 12l7 8m0-8l-7 8"/></svg><div class="glass-tv-volume-track" role="progressbar" aria-label="Sample volume" aria-valuemin="0" aria-valuemax="100"><span class="glass-tv-volume-fill"><i class="glass-tv-volume-pulse"></i></span></div><span class="glass-tv-volume-value"></span><small>VOLUME FIXTURE</small>';
    var track = view.querySelector('.glass-tv-volume-track'), fill = view.querySelector('.glass-tv-volume-fill'), label = view.querySelector('.glass-tv-volume-value');
    container.appendChild(view);
    function hide() {
      if (timer !== null) root.clearTimeout(timer); timer = null;
      view.classList.remove('is-visible'); view.classList.remove('pulse-up'); view.classList.remove('pulse-down');
      view.setAttribute('aria-hidden', 'true');
    }
    function update(status) {
      if (destroyed) return false;
      if (!status || typeof status.volume !== 'number' || !isFinite(status.volume) || status.volume < 0 || status.volume > 100 || status.volume % 1 || typeof status.muted !== 'boolean') { hide(); return false; }
      var direction = previous === null || status.muted ? '' : status.volume > previous ? 'pulse-up' : status.volume < previous ? 'pulse-down' : '';
      view.classList.remove('pulse-up'); view.classList.remove('pulse-down');
      if (direction) { void view.offsetWidth; view.classList.add(direction); }
      if (status.muted) view.classList.add('is-muted'); else view.classList.remove('is-muted');
      fill.style.width = status.volume + '%'; label.textContent = status.muted ? 'Muted' : String(status.volume);
      track.setAttribute('aria-valuenow', String(status.volume));
      track.setAttribute('aria-valuetext', status.muted ? 'Muted; saved sample volume ' + status.volume : 'Sample volume ' + status.volume);
      previous = status.volume; view.classList.add('is-visible'); view.setAttribute('aria-hidden', 'false');
      if (timer !== null) root.clearTimeout(timer); timer = root.setTimeout(hide, 4400);
      return true;
    }
    function destroy() { if (destroyed) return; destroyed = true; hide(); if (view.parentNode) view.parentNode.removeChild(view); }
    return {update: update, hide: hide, destroy: destroy, getElement: function () { return view; }};
  }
  root.GlassTVVolume = {create: create};
}(window));
