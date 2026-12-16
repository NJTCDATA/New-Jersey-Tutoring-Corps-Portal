// ══════════════════════════════════════════════════════════════════════════════
//  PAGE LINKS + BACK BUTTON
//  Every page has its own address so staff can bookmark it or send it to a
//  coworker, and the browser / phone Back button goes back a page:
//     #/talent           a page (any sidebar destination)
//     #/talent/dol       a Talent Analytics tab
//     #/profile/<name>   a staff profile (opens over Talent Analytics)
//     #/perf?emp=<name>&role=Tutor&site=<school>
//                        the Performance Concern form, pre-filled (links from
//                        the Program view on the Partner portal)
//  Links never widen access: a page opens only when that department's view can
//  open it (its sidebar link is showing), otherwise the portal stays on Home.
//  "#t=" is the sign-in token (auth.js) — these links always start with "#/".
// ══════════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  const DEEP_KEY = 'njtc_deeplink_v1';      // saved before a sign-in redirect (see index.html <head>)
  let _applying = false;                    // true while we navigate FROM the address bar
  let _ready = false;

  const lens = () => window._currentDept || window.NJTC_VIEW_DEPT || (window.NJTC_SESSION || {}).dept || '';
  const visible = el => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none';
  const canOpenPanel = id => id === 'home' || visible(document.querySelector('.ct-sidebar .sidebar-link[data-panel="' + id + '"]'))
    // a panel the sidebar shows under another name (e.g. Finance's Partnership Risk)
    || [...document.querySelectorAll('.ct-sidebar .sidebar-link')].some(b => visible(b) && b.getAttribute('data-panel') === id);
  const canOpenProfiles = () => lens() !== 'leadership' && canOpenPanel('talent');

  function parse(hash) {
    const raw = (hash || '').replace(/^#/, '');
    if (!raw.startsWith('/')) return null;
    const q = raw.indexOf('?');
    const h = q >= 0 ? raw.slice(0, q) : raw;
    let params = {};
    if (q >= 0) { try { new URLSearchParams(raw.slice(q + 1)).forEach((v, k) => { params[k] = v; }); } catch (e) { params = {}; } }
    const parts = h.slice(1).split('/');
    if (parts[0] === 'profile') return { profile: safeDecode(parts.slice(1).join('/')) };
    return { panel: parts[0] || 'home', tab: parts[1] || '', params };
  }
  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

  // Names from Pearl (Program view) don't always match the HR record exactly
  // (accents, middle names, punctuation, letter case) — find the one profile
  // they mean, or nothing if it's ambiguous.
  const looseName = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ').replace(/[^a-zA-Z\s'-]/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
  const firstLast = v => { const p = looseName(v).split(' ').filter(Boolean); return p.length > 1 ? p[0] + ' ' + p[p.length - 1] : ''; };
  function resolveProfileName(name) {
    const emps = window.HR_EMPS || [];
    if (emps.some(e => e.n === name)) return name;
    for (const key of [looseName, firstLast]) {
      const k = key(name);
      if (!k) continue;
      const hits = [...new Set(emps.filter(e => key(e.n) === k).map(e => e.n))];
      if (hits.length === 1) return hits[0];
      if (hits.length > 1) return null;
    }
    return null;
  }

  // ── Performance Concern form, pre-filled from a link ───────────────────────
  // Only fills empty fields; the person still checks everything and submits.
  const sigWords = v => looseName(v).replace(/[-']/g, ' ').split(' ')
    .filter(w => w && !['school', 'schools', 'elementary', 'middle', 'high', 'academy', 'charter', 'district', 'township', 'the', 'of', 'and', 'sd', 'es', 'ms', 'hs', 'lea'].includes(w));
  function bestSite(select, school) {
    const want = sigWords(school);
    if (!select || !want.length) return '';
    const grade = (looseName(school).match(/\b(es|ms|hs)\b/) || [])[1] || '';
    let best = '', bestScore = 0, tie = false;
    [...select.options].forEach(o => {
      if (!o.value) return;
      const have = new Set(sigWords(o.value));
      const hit = want.filter(w => have.has(w)).length;
      if (!hit || hit < Math.min(2, want.length)) return;
      let score = hit / want.length;
      if (grade) score += (looseName(o.value).match(/\b(es|ms|hs)\b/g) || []).includes(grade) ? 0.5 : -0.5;
      if (score > bestScore) { best = o.value; bestScore = score; tie = false; }
      else if (score === bestScore) tie = true;
    });
    return !tie && bestScore >= 0.6 ? best : '';
  }
  function prefillConcernForm(p) {
    const name = String(p.emp || '').trim().slice(0, 120);
    const site = String(p.site || '').trim().slice(0, 200);
    const role = String(p.role || '').trim();
    if (!name && !site) return;
    const empEl = document.getElementById('f_empName');
    const roleEl = document.getElementById('f_empRole');
    const siteEl = document.getElementById('f_empSite');
    if (!empEl) return;
    const filled = [];
    if (name && !empEl.value.trim()) { empEl.value = name; filled.push('employee <b>' + esc(name) + '</b>'); }
    if (role && roleEl && !roleEl.value) {
      // The form's roles are Tutor / Site leader / Other (typed in). Any other role
      // is pre-filled as Other with its name, so it still reaches the form.
      const opt = [...roleEl.options].find(o => o.value && o.value !== 'Other' && o.value.toLowerCase() === role.toLowerCase());
      const otherEl = document.getElementById('f_empRoleOther');
      if (opt) roleEl.value = opt.value;
      else if (otherEl) { roleEl.value = 'Other'; otherEl.value = role.slice(0, 80); }
      if (roleEl.value) filled.push('role <b>' + esc(role) + '</b>');
    }
    let siteMsg = '';
    if (site && siteEl && !siteEl.value) {
      const match = bestSite(siteEl, site);
      if (match) { siteEl.value = match; filled.push('site <b>' + esc(match) + '</b>'); }
      else siteMsg = ' Pick the site for <b>' + esc(site) + '</b> from the list — it didn\'t match one exactly.';
    }
    [empEl, roleEl, siteEl].forEach(el => { if (el) el.dispatchEvent(new Event('change', { bubbles: true })); });
    const host = document.querySelector('#panel-perf .form-wrapper');
    if (!host) return;
    let note = document.getElementById('njtcPrefillNote');
    if (!note) {
      note = document.createElement('div');
      note.id = 'njtcPrefillNote';
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin-bottom:1rem;padding:.75rem 1rem;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-size:.82rem;line-height:1.5';
      host.insertBefore(note, host.firstChild);
    }
    note.innerHTML = '📝 Opened from the Program view' + (filled.length ? ' — pre-filled ' + filled.join(', ') + '.' : '.') + siteMsg + ' Please check every field before submitting.';
  }
  const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function currentPanel() { const p = document.querySelector('.panel.active'); return p ? p.id.replace(/^panel-/, '') : 'home'; }
  function currentTalentTab() { const t = document.querySelector('.pst-tab.active[id^="talentTab-"]'); return t ? t.id.replace('talentTab-', '') : ''; }

  function setHash(h, replace) {
    if (!_ready || _applying) return;
    if (location.hash === h) return;
    try { history[replace ? 'replaceState' : 'pushState'](null, '', location.pathname + location.search + h); } catch (e) {}
  }

  // ── Record navigation in the address bar ───────────────────────────────────
  function wrap() {
    const sp = window.showPanel;
    if (typeof sp === 'function' && !sp.__njtcLinks) {
      const w = function (id, btn) {
        const r = sp.apply(this, arguments);
        // showPanel can refuse (e.g. Support Log outside HR/Data) — record where we actually are
        setTimeout(() => { const cur = currentPanel(); setHash(cur === 'home' ? '#/' : '#/' + cur); }, 0);
        return r;
      };
      w.__njtcLinks = true;
      window.showPanel = w;
    }
    const st = window.setTalentTab;
    if (typeof st === 'function' && !st.__njtcLinks) {
      const w = function (tab) {
        const r = st.apply(this, arguments);
        if (currentPanel() === 'talent' && tab) setHash('#/talent/' + tab, true);   // a tab switch replaces, not adds
        return r;
      };
      w.__njtcLinks = true;
      window.setTalentTab = w;
    }
    const prof = window._hrShowProfile;
    if (typeof prof === 'function' && !prof.__njtcLinks) {
      const w = function (name) {
        const r = prof.apply(this, arguments);
        const m = document.getElementById('hrEmpModal');
        if (m && m.style.display === 'block') {
          setHash('#/profile/' + encodeURIComponent(name));
          addCopyLink(name);
        }
        return r;
      };
      w.__njtcLinks = true;
      window._hrShowProfile = w;
    }
  }

  // "Copy link" on a profile so it can be sent to a coworker
  function addCopyLink(name) {
    const inner = document.getElementById('hrEmpModalInner');
    if (!inner || inner.querySelector('.njtc-copy-link')) return;
    const close = inner.querySelector('button[onclick*="hrEmpModal"]');
    if (!close || !close.parentElement) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'njtc-copy-link';
    b.textContent = '🔗 Copy link';
    b.title = 'Copy a link to this profile';
    b.style.cssText = 'background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:999px;padding:.2rem .65rem;font:inherit;font-size:.72rem;font-weight:700;cursor:pointer;margin-right:.4rem;white-space:nowrap';
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      const url = location.origin + location.pathname + '#/profile/' + encodeURIComponent(name);
      copyText(url).then(ok => { b.textContent = ok ? '✓ Link copied' : '🔗 Copy link'; if (!ok) window.prompt('Copy this link:', url); setTimeout(() => { b.textContent = '🔗 Copy link'; }, 2000); });
    });
    close.parentElement.insertBefore(b, close);
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => false);
    return Promise.resolve(false);
  }
  window.njtcCopyLink = copyText;

  // Closing a profile (✕ or the dark background) returns the address to the page underneath
  function watchProfileModal() {
    const m = document.getElementById('hrEmpModal');
    if (!m || m.__njtcWatched) return;
    m.__njtcWatched = true;
    new MutationObserver(() => {
      if (m.style.display === 'none' && /^#\/profile\//.test(location.hash) && !_applying) {
        const tab = currentTalentTab();
        setHash(currentPanel() === 'talent' && tab ? '#/talent/' + tab : '#/' + (currentPanel() === 'home' ? '' : currentPanel()), true);
      }
    }).observe(m, { attributes: true, attributeFilter: ['style'] });
  }

  // ── Open what the address says ─────────────────────────────────────────────
  function waitFor(test, ms, step) {
    return new Promise(res => {
      const t0 = Date.now();
      (function poll() { if (test()) return res(true); if (Date.now() - t0 > ms) return res(false); setTimeout(poll, step || 250); })();
    });
  }

  // A link this department view can't open: stay on (or go to) Home and say so in the address
  function refuse() {
    if (currentPanel() !== 'home') window.showPanel('home');
    try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch (e) {}
  }

  async function apply(hash) {
    const r = parse(hash);
    if (!r) return;
    _applying = true;
    try {
      const m = document.getElementById('hrEmpModal');
      if (r.profile) {
        if (!canOpenProfiles()) { refuse(); return; }
        if (currentPanel() !== 'talent') window.showPanel('talent');
        let name = null;
        // Staff list first, then a few seconds for the live HR overlay to add newer staff
        await waitFor(() => (window.HR_EMPS || []).length > 0 && typeof window._hrShowProfile === 'function', 30000);
        await waitFor(() => { name = resolveProfileName(r.profile); return !!name; }, 8000);
        if (name) {
          window._hrShowProfile(name); addCopyLink(name);
        } else if (typeof window.setTalentTab === 'function') {
          // No single matching profile — show Profiles searched by surname instead of nothing.
          // Programming's Profiles view has its own search box (ppSearchInput); others use hrSearchInput.
          window.setTalentTab('profiles');
          const surname = looseName(r.profile).split(' ').filter(Boolean).pop() || r.profile;
          await waitFor(() => !!(document.getElementById('ppSearchInput') || document.getElementById('hrSearchInput')), 5000, 100);
          if (document.getElementById('ppSearchInput') && typeof window._ppSetQ === 'function') window._ppSetQ(surname);
          else if (document.getElementById('hrSearchInput') && typeof window._hrDoSearch === 'function') window._hrDoSearch(surname);
          try { history.replaceState(null, '', location.pathname + location.search + '#/talent/profiles'); } catch (e) {}
        }
        return;
      }
      if (m && m.style.display === 'block') m.style.display = 'none';
      const panel = r.panel === '' ? 'home' : r.panel;
      if (!document.getElementById('panel-' + panel) || !canOpenPanel(panel)) { refuse(); return; }
      if (currentPanel() !== panel) window.showPanel(panel, document.querySelector('.ct-sidebar .sidebar-link[data-panel="' + panel + '"]'));
      if (panel === 'perf' && r.params && (r.params.emp || r.params.site)) {
        await waitFor(() => !!document.getElementById('f_empName'), 10000, 100);
        prefillConcernForm(r.params);
        // keep the address short once the form is filled (no names in history)
        try { history.replaceState(null, '', location.pathname + location.search + '#/perf'); } catch (e) {}
      }
      if (panel === 'talent' && r.tab) {
        await new Promise(res => setTimeout(res, 500));   // Talent picks its default tab ~300ms after opening
        const btn = document.getElementById('talentTab-' + r.tab);
        if (visible(btn) && typeof window.setTalentTab === 'function') window.setTalentTab(r.tab);
      }
    } finally {
      setTimeout(() => { _applying = false; }, 0);
    }
  }

  window.addEventListener('popstate', () => { if (_ready) apply(location.hash || '#/'); });

  // Used by the portal search: go to a page / tab / profile and record it like a click
  window.njtcLinks = {
    go(hash) {
      if (!_ready) return;
      try { history.pushState(null, '', location.pathname + location.search + hash); } catch (e) {}
      apply(hash);
    },
    canOpenPanel, canOpenProfiles,
  };

  // ── Start once the portal has signed in and built Home ─────────────────────
  async function start() {
    await waitFor(() => {
      const lay = document.getElementById('ctLayout');
      return lay && lay.style.display !== 'none' && lens() && typeof window.showPanel === 'function';
    }, 60000, 200);
    wrap();
    watchProfileModal();
    // A link opened before signing in was saved by the <head> snippet
    let target = parse(location.hash) ? location.hash : '';
    if (!target) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(DEEP_KEY) || 'null');
        if (saved && saved.h && Date.now() - saved.ts < 30 * 60000) target = saved.h;
      } catch (e) {}
    }
    try { sessionStorage.removeItem(DEEP_KEY); } catch (e) {}
    _ready = true;
    if (target && target !== '#/') {
      try { history.replaceState(null, '', location.pathname + location.search + target); } catch (e) {}
      await new Promise(res => setTimeout(res, 300));
      await apply(target);
    } else {
      setHash('#/' + (currentPanel() === 'home' ? '' : currentPanel()), true);
    }
    // Late-loading modules can re-wrap showPanel; keep our wrapper on the outside
    setInterval(wrap, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
