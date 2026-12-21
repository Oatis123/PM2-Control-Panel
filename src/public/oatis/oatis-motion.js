/* oatis-style v4.0 · oatis-motion.js
   Compositor-friendly precision indicator for .toggle / .tabs, accessible [role="tablist"] + hidden="until-found"
   wiring, light-locked rotary knob helper, anchored .pop-dropdown fallback, and top-layer close helper.
   Usage:
     <div class="toggle"><button aria-pressed="true">Auto</button><button aria-pressed="false">Carbon</button></div>
     <div class="tabs" role="tablist" aria-label="Views">...</div>
     <div class="knob" data-knob data-value="65" aria-label="Gain"></div>
     <script src="oatis-motion.js"></script>
*/
(function (root) {
  'use strict';
  var SEL = '.toggle, .tabs';

  function reduced() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isOn(el) {
    return el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true' ||
      el.getAttribute('aria-current') === 'page' || el.classList.contains('on');
  }

  function items(host) {
    return Array.prototype.filter.call(host.children, function (c) { return !c.classList.contains('seg-ind'); });
  }

  function segmented(host) {
    if (host._oatisSeg) return host._oatisSeg;
    var ind = document.createElement('span');
    ind.className = 'seg-ind';
    ind.setAttribute('aria-hidden', 'true');
    host.insertBefore(ind, host.firstChild);
    host.classList.add('seg-js');

    function place(animate) {
      var on = items(host).filter(isOn)[0];
      if (!on || !host.clientWidth) { ind.style.opacity = '0'; return; }
      var hw = Math.max(host.clientWidth, host.scrollWidth);
      var hh = Math.max(host.clientHeight, host.scrollHeight);
      var l = on.offsetLeft, t = on.offsetTop;
      var r = Math.max(0, hw - (l + on.offsetWidth));
      var b = Math.max(0, hh - (t + on.offsetHeight));
      var skipAnim = !animate || reduced();
      if (skipAnim) ind.style.transition = 'none';
      ind.style.width = hw + 'px';
      ind.style.height = hh + 'px';
      ind.style.clipPath = 'inset(' + t + 'px ' + r + 'px ' + b + 'px ' + l + 'px round 4px)';
      ind.style.opacity = '1';
      if (skipAnim) { void ind.offsetWidth; ind.style.transition = ''; }
      if (animate && on.scrollIntoView) {
        try { on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
      }
    }

    var mo = new MutationObserver(function () { place(true); });
    mo.observe(host, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'aria-current', 'class'] });
    if (root.ResizeObserver) new ResizeObserver(function () { place(false); }).observe(host);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
    place(false);

    host._oatisSeg = { place: place, indicator: ind };
    return host._oatisSeg;
  }

  function initTabs(tablist) {
    if (tablist._oatisTabs) return tablist._oatisTabs;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return null;

    function panelFor(tab) {
      var id = tab.getAttribute('data-panel') || tab.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    }

    function select(next, focusTab) {
      tabs.forEach(function (t) {
        var on = t === next;
        t.setAttribute('aria-selected', String(on));
        t.setAttribute('tabindex', on ? '0' : '-1');
        var p = panelFor(t);
        if (p) {
          if (on) {
            p.removeAttribute('hidden');
            if (!p.querySelector('a[href], button, input, select, textarea, [tabindex]')) p.setAttribute('tabindex', '0');
          } else {
            p.setAttribute('hidden', 'until-found');
            p.removeAttribute('tabindex');
          }
        }
      });
      if (focusTab) next.focus();
      if (tablist._oatisSeg) tablist._oatisSeg.place(true);
    }

    tabs.forEach(function (tab, i) {
      var p = panelFor(tab);
      if (p) {
        p.addEventListener('beforematch', function () { select(tab, false); });
      }
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var dir = document.dir === 'rtl' ? -1 : 1;
        var idx = -1;
        if (e.key === 'ArrowRight') idx = (i + dir + tabs.length) % tabs.length;
        else if (e.key === 'ArrowLeft') idx = (i - dir + tabs.length) % tabs.length;
        else if (e.key === 'Home') idx = 0;
        else if (e.key === 'End') idx = tabs.length - 1;
        if (idx >= 0) {
          e.preventDefault();
          select(tabs[idx], true);
        }
      });
    });

    var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    select(initial, false);
    tablist._oatisTabs = { select: select };
    return tablist._oatisTabs;
  }

  function knob(el, onChange) {
    if (el._oatisKnob) return el._oatisKnob;
    var val = parseFloat(el.getAttribute('data-value') || '50');
    var dragging = false, sy = 0, sv = val;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');

    function set(v) {
      val = Math.max(0, Math.min(100, v));
      var r = Math.round(val);
      el.setAttribute('data-value', r);
      el.setAttribute('aria-valuenow', r);
      el.style.setProperty('--knob-angle', (-135 + val * 2.7).toFixed(1) + 'deg');
      if (onChange) onChange(val);
    }
    set(val);
    el.addEventListener('pointerdown', function (e) { dragging = true; sy = e.clientY; sv = val; el.setPointerCapture(e.pointerId); el.focus(); });
    el.addEventListener('pointermove', function (e) { if (dragging) set(sv + (sy - e.clientY) * 0.7); });
    el.addEventListener('pointerup', function () { dragging = false; });
    el.addEventListener('pointercancel', function () { dragging = false; });
    el.addEventListener('wheel', function (e) { e.preventDefault(); set(val + (e.deltaY < 0 ? 5 : -5)); }, { passive: false });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); set(val + 5); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); set(val - 5); }
      else if (e.key === 'Home') { e.preventDefault(); set(0); }
      else if (e.key === 'End') { e.preventDefault(); set(100); }
    });
    el._oatisKnob = { set: set, get: function () { return val; } };
    return el._oatisKnob;
  }

  // Top-layer exit animation helper for <dialog> / [popover] on browsers without discrete display+overlay transitions
  var _canDiscrete;
  function supportsTopLayerExit() {
    if (!root.CSS || !root.CSS.supports || !root.CSS.supports('overlay', 'auto')) return false;
    if (_canDiscrete !== undefined) return _canDiscrete;
    if (!document.body) return false;
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 200ms allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    root.getComputedStyle(probe).display;
    probe.style.display = 'none';
    _canDiscrete = root.getComputedStyle(probe).display === 'block';
    probe.remove();
    return _canDiscrete;
  }

  function closeTopLayer(el) {
    if (!el) return Promise.resolve();
    if (reduced() || supportsTopLayerExit() || !el.getAnimations) {
      if (typeof el.close === 'function' && el.open) el.close();
      else if (typeof el.hidePopover === 'function') el.hidePopover();
      return Promise.resolve();
    }
    el.setAttribute('data-closing', '');
    var anims = el.getAnimations({ subtree: true });
    var done = anims.length
      ? Promise.race([Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })), new Promise(function (r) { setTimeout(r, 400); })])
      : Promise.resolve();
    return done.then(function () {
      if (!el.hasAttribute('data-closing')) return;
      el.removeAttribute('data-closing');
      if (typeof el.close === 'function' && el.open) el.close();
      else if (typeof el.hidePopover === 'function') el.hidePopover();
    });
  }

  function auto(scope) {
    var rootEl = scope || document;
    Array.prototype.forEach.call(rootEl.querySelectorAll(SEL), function (h) {
      if (!h.hasAttribute('data-no-ind')) segmented(h);
      if (h.getAttribute('role') === 'tablist') initTabs(h);
    });
    Array.prototype.forEach.call(rootEl.querySelectorAll('[role="tablist"]:not(.tabs)'), function (t) { initTabs(t); });
    Array.prototype.forEach.call(rootEl.querySelectorAll('[data-knob]'), function (k) { knob(k); });
    // Progressive anchor positioning fallback for [popover].pop.pop-dropdown when CSS position-area is unsupported
    if (!root.CSS || !root.CSS.supports || !root.CSS.supports('position-area', 'bottom')) {
      Array.prototype.forEach.call(rootEl.querySelectorAll('[popover].pop.pop-dropdown'), function (pop) {
        if (pop._oatisAnchor) return;
        pop._oatisAnchor = true;
        pop.addEventListener('beforetoggle', function (e) {
          if (e.newState !== 'open' || !pop.id) return;
          var trigger = document.querySelector('[popovertarget="' + pop.id + '"]');
          if (!trigger) return;
          var r = trigger.getBoundingClientRect();
          pop.style.position = 'fixed';
          pop.style.top = (r.bottom + 6) + 'px';
          pop.style.left = Math.min(r.left, Math.max(8, window.innerWidth - 240)) + 'px';
        });
      });
    }
    // Progressive closedby="any" fallback for <dialog> where unsupported
    if (root.HTMLDialogElement && !('closedBy' in root.HTMLDialogElement.prototype)) {
      Array.prototype.forEach.call(rootEl.querySelectorAll('dialog[closedby="any"]'), function (dlg) {
        if (dlg._oatisOutside) return;
        dlg._oatisOutside = true;
        var pressedOutside = false;
        function isOut(e) {
          var r = dlg.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        }
        dlg.addEventListener('pointerdown', function (e) { pressedOutside = isOut(e); });
        dlg.addEventListener('pointerup', function (e) { if (pressedOutside && isOut(e)) closeTopLayer(dlg); });
      });
    }
  }

  root.OatisMotion = { segmented: segmented, tabs: initTabs, knob: knob, closeTopLayer: closeTopLayer, auto: auto };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { auto(); });
  else auto();
})(typeof window !== 'undefined' ? window : this);
