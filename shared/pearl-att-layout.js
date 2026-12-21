/* ============================================================================
   NJTC PEARL — ATTENDANCE TAB COLUMNS BY NAME (single rule for every portal)
   ============================================================================
   The per-attendee attendance tab ("Missed Reasons") is read by column
   POSITION everywhere (User = A … Pearl User ID = N). Pearl's export adds
   columns without notice: on 12/18/2026 it inserted "Subject" at column I,
   which moved Grade, Sex, Race, School, District and Pearl User ID one column
   to the right. Read by position, Central counted districts as scholars
   ("14 active scholars"), school/district totals shifted, and the Onsite
   dashboard matched no tutor.

   canonAttRows(rows) takes the parsed tab INCLUDING its header row and
   returns it in the fixed layout every portal expects:

     0 User · 1 Role · 2 Session · 3 Session Status · 4 Planned Session Start
     5 Session Date · 6 Attendance Status · 7 Attendance Missed Reason
     8 Grade · 9 Sex · 10 Race · 11 School · 12 District · 13 Pearl User ID

   Columns are found by header text, so any order and any added columns work.
   If the header row is missing, or any of the 14 names cannot be found, the
   rows are returned UNCHANGED (the old positional reading) and a warning is
   logged naming what is missing - nothing is ever guessed.

   Loaded by: central/index.html (Pearl Ops), onsite/index.html (pearl-data.js),
   partner/index.html, scripts/build-partner-data.js (nightly partner bundles).
   ============================================================================ */
(function (root) {
  'use strict';

  const CANON = ['user', 'role', 'session', 'session status', 'planned session start', 'session date',
    'attendance status', 'attendance missed reason', 'grade', 'sex', 'race', 'school', 'district', 'pearl user id'];
  const norm = h => String(h == null ? '' : h).replace(/\s+/g, ' ').trim().toLowerCase();

  // Positions of the 14 canonical columns in this header, or null if any is missing.
  function columnMap(header) {
    const h = (header || []).map(norm);
    const pos = CANON.map(name => h.indexOf(name));
    return pos.every(i => i >= 0) ? pos : null;
  }

  function canonAttRows(rows, tag) {
    if (!rows || !rows.length) return rows;
    const pos = columnMap(rows[0]);
    if (!pos) {
      const h = (rows[0] || []).map(norm);
      const looksLikeHeader = h.indexOf('role') >= 0 || h.indexOf('user') >= 0;
      if (looksLikeHeader) {
        const missing = CANON.filter(n => h.indexOf(n) < 0);
        (root.console || console).warn((tag || '[Pearl]') + ' attendance tab: column(s) not found by name — ' +
          missing.join(', ') + '. Reading by position; check the Pearl export.');
      }
      return rows;
    }
    // Already in the canonical order (nothing inserted)? Return as is.
    if (pos.every((p, i) => p === i)) return rows;
    return rows.map(r => pos.map(p => (r && r[p] != null) ? r[p] : ''));
  }

  const API = { CANON, columnMap, canonAttRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) root.NJTC_PEARL_ATT = API;
})(typeof window !== 'undefined' ? window : this);
