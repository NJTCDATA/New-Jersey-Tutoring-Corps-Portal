/**
 * NJTC HR Email Notification Script — v8
 * CHANGES FROM v7:
 *   Second concern form — "NJTC Employee Performance Concern Form" (the copy
 *   with the image-upload question), which saves to the "Portal Performance
 *   Concern" tab. Nothing about the original form, its tab or the portal's
 *   built-in form changes.
 *
 *   When the NEW form is submitted:
 *     • The response is copied into the "Performance Concern Form" tab — the tab
 *       the portal reads — with every answer in the same column the original
 *       form uses. Uploaded images are NOT written into that tab.
 *     • Each uploaded file is moved into the HR-only attachments folder (the
 *       same folder portal "📎 Attach" uploads use), made private to that
 *       folder's viewers, and listed on the "Concern Attachments" tab — so it
 *       shows under 📎 in the portal exactly like an HR upload.
 *     • HR / Regional PM emails and the submitter receipt go out as before,
 *       with the uploaded files listed.
 *     • If the submitter later edits the response, the copied row is updated in
 *       place (its timestamp is kept so resolutions and attachments stay linked)
 *       — never copied twice.
 *   The original tab gets one new column at the far right, "Submitted Via":
 *       Central portal · New form · Google Form (old) · ⚠ Old Google Form
 *   Portal submissions are recognised by the "[email]" the portal adds to the
 *   submitter's name (and the blank email column). This was checked against all
 *   160 existing concerns.
 *   Old-form alerts: once launchNewForm() has been run, any submission made
 *   directly on the OLD Google Form (not through the portal) is marked
 *   "⚠ Old Google Form" and OLD_FORM_ALERT_EMAILS are emailed. Nothing is
 *   flagged or emailed before launchNewForm() is run.
 *   Fixes:
 *     • "Historical Details" in the emails now reads the historical-details
 *       question (column P). v7 read column Q, an older question that is blank
 *       on every concern since early 2025, so the emails showed "N/A".
 *     • Portal submissions: the submitter's email is now read from the
 *       "[email]" in their name, so they get a receipt and their Regional PM
 *       partner is copied (as the portal intended); the "[email]" is no longer
 *       shown in the emails' "Submitted By".
 *   Mysti and Scott added to ATTACH_VIEWERS (run setupAttachments() once).
 *   New editor functions: selfCheckV8() (read-only check), launchNewForm(),
 *   undoLaunchNewForm().
 *   Questions are matched to sheet columns by title, with the column position
 *   as the fallback — so a question can be renamed on either form safely.
 *
 * DEPLOYING v8 (keeps the portal's existing web-app URL):
 *   1. Paste this file over the old code and Save.
 *   2. Run selfCheckV8 → View → Execution log. It changes nothing; it shows
 *      how each question was matched and how recent concerns are classified.
 *   3. Run setupAttachments once (shares the folder with Mysti and Scott).
 *   4. Deploy → Manage deployments → ✏️ Edit the EXISTING deployment →
 *      Version: "New version" → Deploy.  (Do NOT use "New deployment".)
 *   5. When the new form is shared with staff, run launchNewForm once.
 *   The form-submit trigger already covers both forms (it is set on the
 *   spreadsheet) — do NOT run installTrigger again.
 *
 * CHANGES FROM v6:
 *   "Concern Resolutions" tab now says which concern each resolution belongs to.
 *   Four columns are added after the existing five (nothing existing moves):
 *     Concern Row #  — the concern's row number on the "Performance Concern Form" tab
 *     Employee       — employee named in the concern
 *     Concern        — concern type, exactly as the portal's Support Log shows it
 *     Submitted By   — who submitted the concern
 *   doPost() fills them on every new Resolve (looked up from the concern tab by
 *   the concern's timestamp — the same key the portal uses).
 *   backfillResolutionDetails() — run ONCE from the editor to fill them in on
 *   the resolutions already saved. Safe to run again; it only fills blanks and
 *   never changes columns A–E.
 *
 * DEPLOYING v7 (keeps the portal's existing web-app URL):
 *   1. Paste this file over the old code and Save.
 *   2. Deploy → Manage deployments → ✏️ Edit the EXISTING deployment →
 *      Version: "New version" → Deploy.  (Do NOT use "New deployment".)
 *   3. Select backfillResolutionDetails in the function menu → Run.
 *      Check View → Logs (Execution log) for the summary.
 *
 * CHANGES FROM v5:
 *   Concern attachments (screenshots / photos / PDFs).
 *   doPost() with { action: 'attach' } saves an uploaded file to the HR-only
 *   Drive folder and records it on the "Concern Attachments" tab (created on
 *   first use). Any other doPost body is still treated as an HR resolution,
 *   exactly as in v5.
 *   doGet() supports ?tab=attachments → Concern Attachments tab.
 *   onFormSubmit() lists any files uploaded through the form's
 *   "Supporting Documentation (Screenshots/Photos)" question in the HR email.
 *   setupAttachments() — run ONCE from the editor after pasting v6 (see below).
 *
 * CHANGES FROM v4:
 *   doGet() now supports ?tab=resolutions → Concern Resolutions sheet tab.
 *   doPost() added — receives HR resolution payloads from the portal and
 *   appends them to the "Concern Resolutions" tab (creates tab if needed).
 *   This powers the Support Log index resolution workflow.
 *
 * DEPLOYING v6 (keeps the portal's existing web-app URL):
 *   1. Paste this file over the old code and Save.
 *   2. Run setupAttachments() once and approve the new Google Drive permission.
 *   3. Deploy → Manage deployments → ✏️ Edit the EXISTING deployment →
 *      Version: "New version" → Deploy.  (Do NOT use "New deployment" — that
 *      creates a different URL and the portal would not see the change.)
 */

// ── Spreadsheet config ────────────────────────────────────────────────────────
const SPREADSHEET_ID    = '1IZSYmLgMddPtn5Ei9mehqTWJAbpcm5Tx1GL-YytLj0k';
const CONCERN_SHEET_GID = 274671201;   // "Performance Concern Form" tab
const REVIEWS_SHEET_GID = 63958401;   // "Monthly Site Leader Reviews" tab

// ── Core HR Recipient ────────────────────────────────────────────────────────
const HR_EMAIL = 'dalitza@njtutoringcorps.org';

// ── Management Recipients ─────────────────────────────────────────────────────
const MANAGEMENT_EMAILS = [
  'mariely@njtutoringcorps.org',
  'pettya@njtutoringcorps.org',
];

// ── Regional Program Manager Pairs ───────────────────────────────────────────
const REGIONS = {
  NE: ['taneisha@njtutoringcorps.org', 'jenny@njtutoringcorps.org'],
  SW: ['tierney@njtutoringcorps.org',  'andrea@njtutoringcorps.org'],
};

// ── Concern Attachments ───────────────────────────────────────────────────────
// Files uploaded from the portal's Support Log ("📎 Attach") are saved to one
// Drive folder owned by the account that deploys this script. Only the people
// in ATTACH_VIEWERS (plus the owner) can open them. Edit the list as needed and
// re-run setupAttachments() to share the folder with anyone added.
const ATTACH_SHEET_NAME    = 'Concern Attachments';
const ATTACH_HEADERS       = ['upload_id', 'concern_ts', 'employee', 'file_id', 'file_name',
                              'mime_type', 'size_bytes', 'uploaded_by', 'uploaded_by_dept',
                              'note', 'uploaded_at'];
const ATTACH_FOLDER_NAME   = 'NJTC HR — Performance Concern Attachments';
const ATTACH_FOLDER_PROP   = 'ATTACH_FOLDER_ID';
const ATTACH_MAX_BYTES     = 10 * 1024 * 1024;   // 10 MB per file
const ATTACH_ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp',
                              'image/heic', 'image/heif', 'application/pdf'];
const ATTACH_VIEWERS       = [HR_EMAIL].concat(MANAGEMENT_EMAILS, REGIONS.NE, REGIONS.SW,
                              ['mysti@njtutoringcorps.org', 'scott@njtutoringcorps.org']);
// Title of the optional file-upload question on the Google Form (matched loosely).
const FORM_UPLOAD_QUESTION = 'Supporting Documentation (Screenshots/Photos)';

// ── New concern form (v8) ─────────────────────────────────────────────────────
// The copy of the form with the image-upload question saves to this tab.
const NEW_CONCERN_SHEET_GID  = 2050401207;                  // "Portal Performance Concern" tab
const NEW_CONCERN_SHEET_NAME = 'Portal Performance Concern';
// Link to the NEW form (the "Send" → link). Shown in old-form alerts and in the
// receipt of anyone who used the old form after launch. Leave '' to leave it out.
const NEW_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe5EqNAqy4C2TCJ0mjyJXx6TBgMl5W5pmt80n2yO-lsxBRUMA/viewform';
// Column added at the far right of the original tab.
const VIA_HEADER        = 'Submitted Via';
const VIA_PORTAL        = 'Central portal';
const VIA_NEW_FORM      = 'New form';
const VIA_OLD_FORM      = 'Google Form (old)';     // before launchNewForm()
const VIA_OLD_FORM_FLAG = '⚠ Old Google Form';     // after launchNewForm()
const LAUNCH_PROP       = 'NEW_FORM_LAUNCHED_AT';
// Who is emailed when the old form is used after launch.
const OLD_FORM_ALERT_EMAILS = ['amir@njtutoringcorps.org', HR_EMAIL,
                               'mysti@njtutoringcorps.org', 'scott@njtutoringcorps.org']
                              .concat(REGIONS.NE, REGIONS.SW);
// Who is emailed if a new-form response could not be copied automatically.
const ADMIN_EMAILS = ['amir@njtutoringcorps.org', HR_EMAIL];

// ── Site → Region Mapping ─────────────────────────────────────────────────────
// Used to route a concern email to the right Regional Program Manager pair when
// the submitter is not one of them. Matched against the form's
// "Employee Site/Location" answer (lower-cased, "contains"). The FIRST match wins,
// so specific names come before short or generic ones. A site that matches
// nothing still reaches HR, and the email goes to all four Regional PMs.
//
// Matches the portal's SY 26-27 school list (33 schools in 13 districts, plus
// Asbury Park) and its regions: South-West = Andrea's districts, North-East =
// Taneisha's. Older sites from past years are kept at the end of each region.
const SITE_REGION_MAP = [
  // ── South-West · SY 26-27 ──
  { match: 'berlin',                  region: 'SW' },  // Berlin Borough — Berlin Community School
  { match: 'global leadership',       region: 'SW' },  // Global Leadership Academy Charter Schools
  { match: 'glaw',                    region: 'SW' },
  { match: 'gla-',                    region: 'SW' },  // "GLA- West"
  { match: 'gla -',                   region: 'SW' },
  { match: 'gloucester',              region: 'SW' },  // Gloucester Township School District
  { match: 'blackwood',               region: 'SW' },  //   Blackwood ES
  { match: 'erial elementary',        region: 'SW' },  //   Erial ES
  { match: 'erial es',                region: 'SW' },
  { match: 'lilley',                  region: 'SW' },  //   JW Lilley ES
  { match: 'loring flemming',         region: 'SW' },  //   Loring Flemming ES
  { match: 'haddon',                  region: 'SW' },  // Haddon Township
  { match: 'clyde s jennings',        region: 'SW' },  //   Clyde S Jennings ES
  { match: 'clyde s. jennings',       region: 'SW' },
  { match: 'jennings elementary',     region: 'SW' },
  { match: 'stoy elementary',         region: 'SW' },  //   Stoy ES
  { match: 'stoy es',                 region: 'SW' },
  { match: 'strawbridge',             region: 'SW' },  //   Strawbridge ES
  { match: 'thomas edison',           region: 'SW' },  //   Thomas Edison ES
  { match: 'van sciver',              region: 'SW' },  //   Van Sciver ES
  { match: 'hamilton',                region: 'SW' },  // Hamilton Township
  { match: 'greenwood',               region: 'SW' },  //   Greenwood ES
  { match: 'leap academy',            region: 'SW' },  // LEAP Academy University Charter School-Camden
  { match: 'lawrence',                region: 'SW' },  // Lawrence Township — Lawrence Intermediate
  { match: 'pemberton',               region: 'SW' },  // Pemberton Township
  { match: 'denbo',                   region: 'SW' },  //   Denbo-Crichton School
  { match: 'crichton',                region: 'SW' },
  { match: 'penns grove',             region: 'SW' },  // Penns Grove - Carneys Point
  { match: 'carneys point',           region: 'SW' },
  { match: 'field street',            region: 'SW' },  //   Field Street ES
  { match: 'string theory',           region: 'SW' },  // String Theory Schools
  { match: 'philadelphia charter',    region: 'SW' },  //   The Philadelphia Charter School for Arts & Sciences
  // ── South-West · earlier years ──
  { match: 'p.w. carleton',           region: 'SW' },
  { match: 'carleton',                region: 'SW' },
  { match: 'american paradigm',       region: 'SW' },
  { match: 'first philadelphia',      region: 'SW' },
  { match: 'first philly',            region: 'SW' },
  { match: 'waterford',               region: 'SW' },
  { match: 'atco',                    region: 'SW' },
  { match: 'monmouth',                region: 'SW' },
  { match: 'riverton',                region: 'SW' },
  { match: 'salem',                   region: 'SW' },
  { match: 'clinton township',        region: 'SW' },

  // ── North-East · SY 26-27 ──
  { match: 'ilearn',                  region: 'NE' },  // iLearn CMO — Bergen ES/MS, Clifton ES/MS/HS,
  { match: 'i-learn',                 region: 'NE' },  //   Hudson ES/MS, Passaic ES/MS, Paterson ES/MS,
  { match: 'silk city',               region: 'NE' },  //   Paterson Silk City
  { match: 'lyndhurst',               region: 'NE' },  // Lyndhurst — Lyndhurst Middle School
  { match: 'vernon',                  region: 'NE' },  // Vernon Township
  { match: 'glen meadow',             region: 'NE' },  //   Glen Meadow
  { match: 'lounsberry',              region: 'NE' },  //   Lounsberry Hollow
  { match: 'asbury park',             region: 'NE' },  // Asbury Park
  // ── North-East · earlier years ──
  { match: 'paterson',                region: 'NE' },
  { match: 'pcsst',                   region: 'NE' },
  { match: 'hoboken',                 region: 'NE' },
  { match: 'middlesex',               region: 'NE' },
  { match: 'central jersey',          region: 'NE' },
  // Short names last, so they never win over a longer match above.
  { match: 'hudson',                  region: 'NE' },  // iLearn campus written without "iLearn"
  { match: 'bergen',                  region: 'NE' },
  { match: 'passaic',                 region: 'NE' },
  { match: 'clifton',                 region: 'NE' },
  { match: 'hola',                    region: 'NE' },
  { match: 'clinton',                 region: 'SW' },
];

// ── Web App: CSV endpoint ─────────────────────────────────────────────────────
// Serves sheet tabs as CSV, bypassing Google Workspace pub?output=csv restrictions.
// Deploy as: Execute as Me / Who has access: Anyone (even anonymous)
//
// Usage:
//   ?tab=concerns    → Performance Concern Form tab (gid 274671201)  [default]
//   ?tab=reviews     → Monthly Site Leader Reviews tab (gid 63958401)
//   ?tab=resolutions → Concern Resolutions tab (created by doPost on first resolve)
//   ?tab=attachments → Concern Attachments tab (created on first upload)
function doGet(e) {
  try {
    var tab = (e && e.parameter && e.parameter.tab) || 'concerns';
    var ss  = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet;

    if (tab === 'attachments') {
      sheet = ss.getSheetByName(ATTACH_SHEET_NAME);
      if (!sheet) {
        return ContentService.createTextOutput(ATTACH_HEADERS.join(','))
          .setMimeType(ContentService.MimeType.CSV);
      }
    } else if (tab === 'resolutions') {
      sheet = ss.getSheetByName('Concern Resolutions');
      if (!sheet) {
        // Return empty CSV with headers if the tab doesn't exist yet
        return ContentService.createTextOutput('concern_ts,resolved_by,resolved_by_email,reason,resolved_at')
          .setMimeType(ContentService.MimeType.CSV);
      }
    } else if (tab === 'reviews') {
      sheet = ss.getSheets().filter(function(s) { return s.getSheetId() === REVIEWS_SHEET_GID; })[0];
    } else {
      sheet = ss.getSheets().filter(function(s) { return s.getSheetId() === CONCERN_SHEET_GID; })[0];
    }

    if (!sheet) {
      return ContentService.createTextOutput('Sheet not found: ' + tab)
        .setMimeType(ContentService.MimeType.TEXT);
    }

    var tz   = Session.getScriptTimeZone();
    var data = sheet.getDataRange().getValues();

    var csv = data.map(function(row) {
      return row.map(function(cell) {
        var str = cell instanceof Date
          ? Utilities.formatDate(cell, tz, 'M/d/yyyy HH:mm:ss')
          : String(cell);
        if (str.indexOf(',') !== -1 || str.indexOf('"') !== -1 || str.indexOf('\n') !== -1) {
          return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
      }).join(',');
    }).join('\n');

    return ContentService.createTextOutput(csv)
      .setMimeType(ContentService.MimeType.CSV);

  } catch (err) {
    return ContentService.createTextOutput('Error: ' + err.toString())
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

// ── Web App: Resolution POST endpoint ────────────────────────────────────────
// Receives HR resolution payloads from the portal Support Log index.
// Body: JSON string with { concern_ts, resolved_by, resolved_by_email, reason, resolved_at }
// Portal uses mode:'no-cors' so response is opaque — portal updates UI optimistically.
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);

    // Concern attachment upload (portal "📎 Attach"). Everything else below is
    // the unchanged v5 resolution handler.
    if (payload && payload.action === 'attach') {
      return ContentService.createTextOutput(JSON.stringify(handleAttach_(payload)))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var ss      = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet   = ss.getSheetByName(RES_SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(RES_SHEET_NAME);
      sheet.appendRow(RES_BASE_HEADERS);
      sheet.setFrozenRows(1);
    }

    // Which concern is this? Looked up on the concern tab by its timestamp.
    // If the lookup fails for any reason, the details the portal sent are used,
    // and the resolution itself is still saved exactly as before.
    var cols = ensureResolutionColumns_(sheet);
    var info = null;
    try { info = buildConcernIndex_(ss)[String(payload.concern_ts || '').trim()] || null; }
    catch (lookupErr) { Logger.log('Concern lookup failed: ' + lookupErr); }
    if (!info) {
      info = {
        row:          String(payload.concern_row  || ''),
        employee:     String(payload.employee     || ''),
        concern:      String(payload.concern      || ''),
        submitted_by: String(payload.submitted_by || '')
      };
    }

    var record = {};
    record['concern_ts']        = payload.concern_ts        || '';
    record['resolved_by']       = payload.resolved_by       || '';
    record['resolved_by_email'] = payload.resolved_by_email || '';
    record['reason']            = payload.reason            || '';
    record['resolved_at']       = payload.resolved_at       || new Date().toISOString();
    record[RES_COL_ROW]       = rowNumber_(info.row);
    record[RES_COL_EMPLOYEE]  = asText_(info.employee);
    record[RES_COL_CONCERN]   = asText_(info.concern);
    record[RES_COL_SUBMITTER] = asText_(info.submitted_by);

    var rowOut = [];
    for (var c = 0; c < cols.width; c++) rowOut.push('');
    Object.keys(record).forEach(function(k) { rowOut[cols.pos[k]] = record[k]; });
    sheet.appendRow(rowOut);

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    Logger.log('doPost error: ' + err.toString());
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ── Concern Resolutions: which concern each row belongs to ───────────────────
var RES_SHEET_NAME    = 'Concern Resolutions';
var RES_BASE_HEADERS  = ['concern_ts', 'resolved_by', 'resolved_by_email', 'reason', 'resolved_at'];
var RES_COL_ROW       = 'Concern Row #';
var RES_COL_EMPLOYEE  = 'Employee';
var RES_COL_CONCERN   = 'Concern';
var RES_COL_SUBMITTER = 'Submitted By';
var RES_INFO_HEADERS  = [RES_COL_ROW, RES_COL_EMPLOYEE, RES_COL_CONCERN, RES_COL_SUBMITTER];

// Finds every column by its header in row 1. Any of the four new headers that
// is missing is added after the last used column, so nothing existing moves.
// Returns { pos: { header: 0-based column }, width: number of columns }.
function ensureResolutionColumns_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var hdr = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function(h) { return String(h == null ? '' : h).trim(); });
  var pos = {};
  hdr.forEach(function(h, i) { if (h && !(h in pos)) pos[h] = i; });

  // The original five columns (A–E). If a header was ever renamed, keep the
  // position the script has always written it to.
  RES_BASE_HEADERS.forEach(function(h, i) { if (!(h in pos)) pos[h] = i; });

  var width = hdr.length;
  RES_INFO_HEADERS.forEach(function(h) {
    if (!(h in pos)) {
      pos[h] = width;
      sheet.getRange(1, width + 1).setValue(h).setFontWeight('bold');
      width++;
    }
  });
  return { pos: pos, width: Math.max(width, RES_BASE_HEADERS.length) };
}

// A leading apostrophe makes Sheets store the value as plain text exactly as
// given (the apostrophe itself is not stored), so a name or concern is never
// turned into a date, number or formula.
function asText_(v) {
  var s = String(v == null ? '' : v).trim();
  return s ? "'" + s : '';
}

function rowNumber_(v) {
  var n = parseInt(String(v == null ? '' : v), 10);
  return n > 0 ? n : '';
}

// Same text the web app serves for a cell (see doGet), so timestamps compare
// exactly as the portal sees them.
function cellText_(cell, tz) {
  return cell instanceof Date ? Utilities.formatDate(cell, tz, 'M/d/yyyy HH:mm:ss') : String(cell == null ? '' : cell);
}

// timestamp → { row, employee, concern, submitted_by } for every concern on the
// "Performance Concern Form" tab. Columns and rules match the portal's
// Support Log exactly (Timestamp = A, Submitted By = C, Employee = F,
// Concern type = N, "Other" explanation = O). If two rows ever share a
// timestamp, the first one wins — as in the portal.
function buildConcernIndex_(ss) {
  var sheet = ss.getSheets().filter(function(s) { return s.getSheetId() === CONCERN_SHEET_GID; })[0];
  if (!sheet) throw new Error('Performance Concern Form tab not found (gid ' + CONCERN_SHEET_GID + ').');
  var tz   = Session.getScriptTimeZone();
  var data = sheet.getDataRange().getValues();
  var TS_RE = /^\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}:\d{2}$/;
  var index = {};
  for (var i = 0; i < data.length; i++) {
    var r  = data[i];
    var ts = cellText_(r[0], tz).trim().replace(/"/g, '');
    if (!TS_RE.test(ts)) continue;
    var emp = cellText_(r[5], tz).trim();
    if (!emp || index[ts]) continue;
    var cType  = cellText_(r[13], tz).trim();
    var cOther = cellText_(r[14], tz).trim();
    index[ts] = {
      row:          String(i + 1),
      employee:     emp,
      concern:      (cType === 'Other (please explain below)' && cOther) ? cOther : cType,
      submitted_by: cellText_(r[2], tz).trim()
    };
  }
  return index;
}

// Run ONCE from the Apps Script editor after deploying v7. Fills the four new
// columns on resolutions saved before v7. Only blank cells (or a row marked
// "Not found") are filled; columns A–E are never changed. Safe to run again.
function backfillResolutionDetails() {
  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(RES_SHEET_NAME);
  if (!sheet) { Logger.log('No "' + RES_SHEET_NAME + '" tab yet — nothing to fill.'); return; }

  var cols  = ensureResolutionColumns_(sheet);
  var last  = sheet.getLastRow();
  if (last < 2) { Logger.log('No resolutions yet — nothing to fill.'); return; }

  var tz    = Session.getScriptTimeZone();
  var index = buildConcernIndex_(ss);
  var data  = sheet.getRange(2, 1, last - 1, cols.width).getValues();
  var tsCol = cols.pos['concern_ts'];

  var filled = 0, already = 0, notFound = [];
  // Writes one cell of the new columns (sheet row r, header h). Only cells
  // that are being filled are touched; everything else is left as it is.
  function put(r, h, v) { sheet.getRange(r, cols.pos[h] + 1).setValue(v); }

  for (var i = 0; i < data.length; i++) {
    var sheetRow = i + 2;
    var current = {};
    RES_INFO_HEADERS.forEach(function(h) {
      var v = data[i][cols.pos[h]];
      current[h] = String(v == null ? '' : v).trim();
    });
    var ts = cellText_(data[i][tsCol], tz).trim();
    if (!ts) continue;                                   // blank line in the tab
    if (current[RES_COL_ROW] && current[RES_COL_ROW] !== 'Not found') { already++; continue; }

    var info = index[ts];
    if (!info) {
      notFound.push('row ' + sheetRow + ' (' + ts + ')');
      if (current[RES_COL_ROW] !== 'Not found') put(sheetRow, RES_COL_ROW, 'Not found');
      continue;
    }
    filled++;
    put(sheetRow, RES_COL_ROW, rowNumber_(info.row));
    if (!current[RES_COL_EMPLOYEE])  put(sheetRow, RES_COL_EMPLOYEE,  asText_(info.employee));
    if (!current[RES_COL_CONCERN])   put(sheetRow, RES_COL_CONCERN,   asText_(info.concern));
    if (!current[RES_COL_SUBMITTER]) put(sheetRow, RES_COL_SUBMITTER, asText_(info.submitted_by));
  }
  SpreadsheetApp.flush();

  Logger.log('Resolutions checked: ' + data.length);
  Logger.log('Filled in now:       ' + filled);
  Logger.log('Already filled:      ' + already);
  Logger.log('Concern not found:   ' + notFound.length + (notFound.length ? ' → ' + notFound.join('; ') : ''));
}

// ── Concern Attachments ───────────────────────────────────────────────────────
// Payload from the portal:
//   { action:'attach', upload_id, concern, employee, file_name, mime_type, data (base64),
//     uploaded_by, uploaded_by_dept, note }
// `concern` is the concern's Timestamp exactly as the portal shows it
// (M/d/yyyy HH:mm:ss). It is deliberately NOT called concern_ts so that an
// older deployment can never mistake an upload for a resolution.
function handleAttach_(p) {
  var concernTs  = String(p.concern || '').trim();
  var employee   = String(p.employee || '').trim();
  var fileName   = String(p.file_name || '').trim();
  var mimeType   = String(p.mime_type || '').trim().toLowerCase();
  var uploadedBy = String(p.uploaded_by || '').trim();
  var dept       = String(p.uploaded_by_dept || '').trim();
  var note       = String(p.note || '').trim().slice(0, 1000);
  var uploadId   = String(p.upload_id || '').trim();

  if (!/^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}:\d{2}$/.test(concernTs)) return { ok: false, error: 'Missing or invalid concern timestamp.' };
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(uploadId)) return { ok: false, error: 'Missing upload id.' };
  if (!uploadedBy)                               return { ok: false, error: 'Please enter your name.' };
  if (!fileName)                                 return { ok: false, error: 'Missing file name.' };
  if (ATTACH_ALLOWED_TYPES.indexOf(mimeType) === -1) return { ok: false, error: 'File type not allowed: ' + (mimeType || 'unknown') + '. Use an image (PNG, JPG, GIF, WEBP, HEIC) or a PDF.' };
  if (typeof p.data !== 'string' || !p.data)     return { ok: false, error: 'The file was empty.' };

  var bytes;
  try { bytes = Utilities.base64Decode(p.data); }
  catch (err) { return { ok: false, error: 'The file could not be read.' }; }
  if (!bytes.length)                   return { ok: false, error: 'The file was empty.' };
  if (bytes.length > ATTACH_MAX_BYTES) return { ok: false, error: 'File is larger than 10 MB.' };

  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var lock  = LockService.getScriptLock();
  lock.waitLock(30000);
  var record, file, duplicate = false;
  try {
    var sheet = getAttachSheet_(ss);
    var last  = sheet.getLastRow();

    // A retry of the same upload (e.g. the browser lost the response) returns
    // the row already saved instead of creating a second copy.
    if (last > 1) {
      var rows = sheet.getRange(2, 1, last - 1, ATTACH_HEADERS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) === uploadId) {
          record = rowToAttachment_(rows[i]);
          duplicate = true;
          break;
        }
      }
    }

    if (!record) {
      var folder   = getAttachFolder_();
      var datePart = concernTs.split(' ')[0].replace(/\//g, '-');
      var safeName = cleanFileName_((employee || 'Concern') + ' — ' + datePart + ' — ' + fileName);
      file = folder.createFile(Utilities.newBlob(bytes, mimeType, safeName));
      file.setDescription('Performance concern attachment\n'
        + 'Employee: ' + employee + '\nConcern submitted: ' + concernTs
        + '\nUploaded by: ' + uploadedBy + (dept ? ' (' + dept + ')' : '')
        + (note ? '\nNote: ' + note : ''));

      var row = [uploadId, concernTs, employee, file.getId(), fileName, mimeType,
                 String(bytes.length), uploadedBy, dept, note, new Date().toISOString()];
      var r = sheet.getLastRow() + 1;
      sheet.getRange(r, 1, 1, row.length)
        .setNumberFormat('@')
        .setValues([row.map(textSafe_)]);
      SpreadsheetApp.flush();
      record = rowToAttachment_(row);
    }
  } finally {
    lock.releaseLock();
  }

  if (!duplicate) {
    try {
      GmailApp.sendEmail(HR_EMAIL,
        '[NJTC HR] New attachment added — ' + (employee || 'Performance Concern'),
        'A file was attached to a performance concern in the NJTC Staff Portal.\n\n'
        + 'Employee:          ' + (employee || 'N/A') + '\n'
        + 'Concern submitted: ' + concernTs + '\n'
        + 'File:              ' + fileName + '\n'
        + 'Uploaded by:       ' + uploadedBy + (dept ? ' (' + dept + ')' : '') + '\n'
        + (note ? 'Note:              ' + note + '\n' : '')
        + '\nOpen file: ' + file.getUrl() + '\n\n'
        + 'It also appears under 📎 Attachments in the concern\'s "Read full entry" view in the portal.');
    } catch (mailErr) {
      Logger.log('Attachment email failed: ' + mailErr);
    }
  }

  return { ok: true, duplicate: duplicate, attachment: record };
}

function rowToAttachment_(r) {
  var o = {};
  ATTACH_HEADERS.forEach(function(h, i) { o[h] = String(r[i] == null ? '' : r[i]); });
  return o;
}

// Sheets would read a leading = + - @ as a formula; a leading apostrophe keeps
// the text literal (the apostrophe itself is not stored in the value).
function textSafe_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function cleanFileName_(name) {
  return String(name).replace(/[\\\/:*?"<>|\r\n\t]+/g, '_').slice(0, 180);
}

function getAttachSheet_(ss) {
  var sheet = ss.getSheetByName(ATTACH_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ATTACH_SHEET_NAME);
    sheet.getRange(1, 1, 1, ATTACH_HEADERS.length).setValues([ATTACH_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  // Plain-text columns: stops Sheets turning the concern timestamp into a date.
  sheet.getRange(1, 1, sheet.getMaxRows(), ATTACH_HEADERS.length).setNumberFormat('@');
  return sheet;
}

function getAttachFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(ATTACH_FOLDER_PROP);
  if (id) {
    try {
      var existing = DriveApp.getFolderById(id);
      if (!existing.isTrashed()) return existing;
    } catch (err) { /* folder deleted or inaccessible — make a new one */ }
  }
  var folder = DriveApp.createFolder(ATTACH_FOLDER_NAME);
  folder.setDescription('Screenshots, photos and PDFs attached to performance concerns in the NJTC Staff Portal. HR-restricted — do not share more widely.');
  props.setProperty(ATTACH_FOLDER_PROP, folder.getId());
  shareAttachFolder_(folder);
  return folder;
}

function shareAttachFolder_(folder) {
  var me = normalizeEmail(Session.getEffectiveUser().getEmail());
  ATTACH_VIEWERS.forEach(function(email) {
    var e = normalizeEmail(email);
    if (!e || e === me || e.indexOf('@') === -1) return;
    try { folder.addViewer(e); } catch (err) { Logger.log('Could not share with ' + e + ': ' + err); }
  });
}

// Run ONCE from the Apps Script editor after pasting v6 (approves Drive access,
// creates the folder + tab, shares the folder with ATTACH_VIEWERS). Safe to run
// again: it re-uses the same folder and tab and re-applies the sharing list.
function setupAttachments() {
  var folder = getAttachFolder_();
  shareAttachFolder_(folder);
  getAttachSheet_(SpreadsheetApp.openById(SPREADSHEET_ID));
  Logger.log('Attachments folder: ' + folder.getUrl());
  Logger.log('Shared (view only) with: ' + ATTACH_VIEWERS.join(', '));
}

// File-upload answers from the Google Form, as a list of Drive links.
function formUploadLinks_(namedValues) {
  var want = FORM_UPLOAD_QUESTION.toLowerCase();
  var keys = Object.keys(namedValues || {});
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i].replace(/\s+/g, ' ').trim().toLowerCase();
    if (k === want || k.indexOf('supporting documentation') !== -1) {
      return (namedValues[keys[i]] || []).join(',').split(/\s*,\s*/)
        .map(function(u) { return u.trim(); })
        .filter(function(u) { return /^https:\/\/drive\.google\.com\//.test(u); });
    }
  }
  return [];
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function detectRegion(site) {
  if (!site) return null;
  var lower = site.toLowerCase();
  for (var i = 0; i < SITE_REGION_MAP.length; i++) {
    if (lower.indexOf(SITE_REGION_MAP[i].match) !== -1) return SITE_REGION_MAP[i].region;
  }
  return null;
}

function normalizeEmail(e) {
  return (e || '').trim().toLowerCase();
}

function isKnownPM(email) {
  var e = normalizeEmail(email);
  return REGIONS.NE.map(normalizeEmail).indexOf(e) !== -1 ||
         REGIONS.SW.map(normalizeEmail).indexOf(e) !== -1;
}

function getRegionForPM(email) {
  var e = normalizeEmail(email);
  if (REGIONS.NE.map(normalizeEmail).indexOf(e) !== -1) return 'NE';
  if (REGIONS.SW.map(normalizeEmail).indexOf(e) !== -1) return 'SW';
  return null;
}

function getPartner(submitterEmail) {
  var e = normalizeEmail(submitterEmail);
  var keys = Object.keys(REGIONS);
  for (var i = 0; i < keys.length; i++) {
    var pair = REGIONS[keys[i]];
    var lc   = pair.map(normalizeEmail);
    if (lc.indexOf(e) !== -1) return pair.filter(function(p) { return normalizeEmail(p) !== e; })[0];
  }
  return null;
}

// ── Trigger Install ───────────────────────────────────────────────────────────
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onFormSubmit')
    .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
    .onFormSubmit()
    .create();
  Logger.log('Trigger installed successfully.');
}

// ── v7 Form Submit Handler (unchanged) ────────────────────────────────────────
// v8's onFormSubmit (below) handles the original concern form and the new form.
// This exact v7 handler is still used for a submission from any OTHER form
// linked to this spreadsheet, so nothing changes for those.
function legacyOnFormSubmitV7_(e) {
  try {
    var nv   = e.namedValues;
    var vals = e.values;   // positional fallback — same order as sheet columns

    // Read by question title for fields whose titles are stable and confirmed working
    function v(title) {
      return (nv[title] && nv[title][0]) ? nv[title][0].trim() : '';
    }

    var submittedAt = vals[0] || 'N/A';

    // These three read by column index — question titles have minor mismatches
    // that cause v() to return empty. Indices confirmed from portal CSV parser:
    //   col C (2) = submitter name, col F (5) = employee name, col Q (16) = history
    var submitterName   = (vals[2]  || '').trim() || 'N/A';
    var empName         = (vals[5]  || '').trim() || '[Name Not Provided]';
    var history         = (vals[16] || '').trim() || 'N/A';

    // Submitter email: col U (20) — manual "Please provide your email" field
    var submitterEmail  = (vals[20] || '').trim();
    if (!submitterEmail) {
      try { submitterEmail = e.response.getRespondentEmail() || ''; } catch (_) {}
    }

    var onBehalf        = v('Are you completing this form on behalf of someone else?') || 'No';
    var onBehalfOf      = v('Please provide the name (and role) of the person you are completing this form on behalf of.') || '';

    var empRole         = v('Employee Role')           || 'N/A';
    var empSite         = v('Employee Site/Location')  || 'N/A';
    var todayDate       = v("Today's Date")            || 'N/A';
    var convDate        = v('Date Conversation Occurred') || 'N/A';
    var firstOccurrence = v('Is this the first time you have documented an occurrence for this employee?') || 'N/A';

    var supportType  = v('What type of support are you documenting?') || 'N/A';
    var supportOther = v('If you chose "other", please describe:')    || '';
    var delivery     = v('How was this conversation delivered?')      || 'N/A';
    var concernType  = v('Please indicate the type of concern that led you to have this conversation.') || 'N/A';
    var concernOther = v('Explain context of concern if "Other" was chosen above') || '';

    var hrNextSteps   = v('Next Steps Requested From HR')         || 'N/A';
    var nextStepsDesc = v('Please describe any relevant next steps') || '';

    var uploadLinks   = formUploadLinks_(nv);
    var attachBlock   = uploadLinks.length
      ? 'Attachments (' + uploadLinks.length + '):\n' + uploadLinks.map(function(u) { return '  ' + u; }).join('\n') + '\n'
      : '';

    var concernLabel = concernType;
    if (concernOther) concernLabel = concernType + ' — ' + concernOther;

    var supportLabel = supportType;
    if (supportOther) supportLabel = supportType + ' — ' + supportOther;

    var region = getRegionForPM(submitterEmail);
    if (!region) region = detectRegion(empSite);

    // ── HR notification ───────────────────────────────────────────────────────
    var subject = '[NJTC HR] New Performance Concern — ' + empName + ' (' + hrNextSteps + ')';

    var body = 'A new performance concern has been submitted via the NJTC Staff Portal.\n\n'
      + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'SUBMISSION DETAILS\n'
      + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'Submitted:        ' + submittedAt + '\n'
      + 'Submitted By:     ' + submitterName + '\n'
      + 'Submitter Email:  ' + (submitterEmail || 'N/A') + '\n'
      + (onBehalf === 'Yes' ? 'On Behalf Of:     ' + onBehalfOf + '\n' : '')
      + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'EMPLOYEE INFORMATION\n'
      + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'Employee Name:      ' + empName + '\n'
      + 'Role:               ' + empRole + '\n'
      + 'Site:               ' + empSite + '\n'
      + 'Today\'s Date:       ' + todayDate + '\n'
      + 'Conversation Date:  ' + convDate + '\n'
      + 'First Occurrence:   ' + firstOccurrence + '\n'
      + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'CONCERN DETAILS\n'
      + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'Support Type:   ' + supportLabel + '\n'
      + 'Delivered Via:  ' + delivery + '\n'
      + 'Concern Type:   ' + concernLabel + '\n\n'
      + 'Historical Details:\n' + history + '\n'
      + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'REQUESTED NEXT STEPS\n'
      + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'HR Next Steps: ' + hrNextSteps + '\n'
      + (nextStepsDesc ? 'Additional Notes:\n' + nextStepsDesc + '\n' : '')
      + (attachBlock ? '\n' + attachBlock : '')
      + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
      + 'View all submissions in the Google Sheet linked to this form.';

    GmailApp.sendEmail(HR_EMAIL, subject, body);

    if (region && REGIONS[region]) {
      REGIONS[region].forEach(function(recipient) {
        if (normalizeEmail(recipient) !== normalizeEmail(submitterEmail) && recipient.indexOf('@') !== -1) {
          GmailApp.sendEmail(recipient, subject, body);
        }
      });
    } else {
      Logger.log('Region unknown for site: ' + empSite + '. Sending to all PMs.');
      [].concat(REGIONS.NE, REGIONS.SW).forEach(function(recipient) {
        if (normalizeEmail(recipient) !== normalizeEmail(submitterEmail) && recipient.indexOf('@') !== -1) {
          GmailApp.sendEmail(recipient, subject, body);
        }
      });
    }

    // ── Submitter receipt ─────────────────────────────────────────────────────
    var sEmail = submitterEmail.trim();
    if (sEmail && sEmail.indexOf('@') !== -1) {
      var partnerEmail = isKnownPM(sEmail) ? getPartner(sEmail) : null;

      var confirmSubject = '[NJTC] Your concern submission has been received';
      var confirmBody = 'Hi ' + submitterName + ',\n\n'
        + 'Your performance concern form has been successfully submitted and HR has been notified.\n\n'
        + 'Summary of your submission:\n'
        + '• Employee:                   ' + empName + ' (' + empRole + ') at ' + empSite + '\n'
        + '• Date Conversation Occurred: ' + convDate + '\n'
        + '• First Documented Occurrence:' + firstOccurrence + '\n'
        + '• Support Type:               ' + supportLabel + '\n'
        + '• Delivery Method:            ' + delivery + '\n'
        + '• Concern Type:               ' + concernLabel + '\n'
        + '• Relevant Details:           ' + history + '\n'
        + '• HR Next Steps Requested:    ' + hrNextSteps + '\n'
        + (nextStepsDesc ? '• Additional Context for HR:  ' + nextStepsDesc + '\n' : '')
        + (onBehalf === 'Yes' ? '• Submitted on behalf of:     ' + onBehalfOf + '\n' : '')
        + (uploadLinks.length ? '• Attachments:                ' + uploadLinks.length + ' file(s)\n' : '')
        + '• Submitted: ' + submittedAt + '\n\n'
        + 'HR will follow up with you regarding next steps. If this concern requires immediate '
        + 'attention or escalation, please contact the Executive Director of Programming (EDP) directly.\n\n'
        + 'Thank you,\nNJTC Program Administration';

      GmailApp.sendEmail(sEmail, confirmSubject, confirmBody);

      if (partnerEmail && partnerEmail.indexOf('@') !== -1) {
        GmailApp.sendEmail(partnerEmail, confirmSubject, confirmBody);
      }
    }

    Logger.log('Notifications sent — Employee: ' + empName + ' | Region: ' + (region || 'UNKNOWN') + ' | Next Steps: ' + hrNextSteps);

  } catch(err) {
    Logger.log('Error in onFormSubmit: ' + err.toString());
    GmailApp.sendEmail(
      HR_EMAIL,
      '[NJTC] Form submission notification error',
      'A form was submitted but the notification script encountered an error:\n\n' +
      err.toString() +
      '\n\nPlease check the Google Sheet directly.'
    );
  }
}

// ══════════════════════════════════════════════════════════════════════════════
//  v8 — two concern forms
// ══════════════════════════════════════════════════════════════════════════════
// The form-submit trigger fires for every form linked to this spreadsheet. The
// tab a response landed on says which form it came from.
function onFormSubmit(e) {
  var sheet = null;
  try { sheet = e && e.range ? e.range.getSheet() : null; } catch (err) { sheet = null; }
  var kind = cfSheetKind_(sheet);
  if (kind === 'new') return cfHandleNewForm_(e, sheet);
  if (kind === 'old') return cfHandleOldForm_(e, sheet);
  return legacyOnFormSubmitV7_(e);
}

// Usual column of each question (0-based: A = 0). Used only when a question's
// title is not found in the tab's header row — e.g. after it was renamed.
var CF_OLD_POS = { ts: 0, submitter: 2, onBehalf: 3, onBehalfOf: 4, emp: 5, role: 6, today: 7,
  conv: 8, support: 9, supportOther: 10, delivery: 11, site: 12, concern: 13, concernOther: 14,
  history: 15, legacyDetails: 16, hrNext: 17, nextDesc: 18, firstTime: 19, email: 20 };
var CF_NEW_POS = { ts: 0, email: 1, submitter: 2, onBehalf: 3, onBehalfOf: 4, emp: 5, role: 6,
  today: 7, conv: 8, firstTime: 9, support: 10, supportOther: 11, delivery: 12, site: 13,
  concern: 14, concernOther: 15, history: 16, upload: 17, hrNext: 18, nextDesc: 19 };

// How each question's title starts (compared lower-case, spaces collapsed,
// curly quotes straightened).
var CF_TITLES = {
  ts:            ['timestamp'],
  email:         ['please provide your email address'],
  submitter:     ['njtc employee completing form'],
  onBehalf:      ['are you completing this form on behalf'],
  onBehalfOf:    ['please provide the name (and role)'],
  emp:           ['employee name'],
  role:          ['employee role'],
  today:         ["today's date"],
  conv:          ['date conversation occurred'],
  firstTime:     ['is this the first time'],
  support:       ['what type of support'],
  supportOther:  ['if you chose "other"'],
  delivery:      ['how was this conversation delivered'],
  site:          ['employee site/location'],
  concern:       ['please indicate the type of concern'],
  concernOther:  ['explain context of concern'],
  history:       ['please provide any relevant historical details'],
  legacyDetails: ['please add important details'],
  upload:        ['please upload any applicable images'],
  hrNext:        ['next steps requested from hr'],
  nextDesc:      ['please describe any relevant next steps']
};

// Answers copied from the new form into the original tab (all but the upload).
var CF_COPY_FIELDS = ['ts', 'email', 'submitter', 'onBehalf', 'onBehalfOf', 'emp', 'role', 'today',
  'conv', 'firstTime', 'support', 'supportOther', 'delivery', 'site', 'concern', 'concernOther',
  'history', 'hrNext', 'nextDesc'];

// The portal's built-in form adds the submitter's email to their name:
// "Jane Smith, PM [jane@njtutoringcorps.org]".
var CF_PORTAL_RE = /\s*\[([^\]\s]+@[^\]\s]+)\]\s*$/;

function cfNorm_(h) {
  return String(h == null ? '' : h)
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

function cfColLetter_(i) {
  var s = '', n = i + 1;
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function cfSheetByGid_(ss, gid) {
  return ss.getSheets().filter(function(s) { return s.getSheetId() === gid; })[0] || null;
}

function cfNewSheet_(ss) {
  return cfSheetByGid_(ss, NEW_CONCERN_SHEET_GID) || ss.getSheetByName(NEW_CONCERN_SHEET_NAME);
}

function cfSheetKind_(sheet) {
  if (!sheet) return 'other';
  var gid = sheet.getSheetId();
  if (gid === CONCERN_SHEET_GID) return 'old';
  if (gid === NEW_CONCERN_SHEET_GID || sheet.getName() === NEW_CONCERN_SHEET_NAME) return 'new';
  return 'other';
}

// Row number (1-based) of the header row: the first of the top 5 rows whose
// column A reads "Timestamp". 0 if there is none.
function cfHeaderRow_(sheet) {
  var n = Math.min(5, sheet.getLastRow());
  if (n < 1) return 0;
  var a = sheet.getRange(1, 1, n, 1).getValues();
  for (var i = 0; i < n; i++) if (cfNorm_(a[i][0]) === 'timestamp') return i + 1;
  return 0;
}

function cfHeader_(sheet, hRow) {
  var w = Math.max(sheet.getLastColumn(), 1);
  return sheet.getRange(hRow, 1, 1, w).getValues()[0].map(function(h) { return String(h == null ? '' : h); });
}

// Finds each question's column. By title first; if the title is not there (it
// was renamed), by its usual column — unless that column now holds a different
// question. Anything that cannot be placed with certainty is a "problem", and
// nothing is written while there is one.
function cfResolveColumns_(hdr, posMap) {
  var norm = hdr.map(cfNorm_);
  var out = { cols: {}, renamed: [], problems: [] };
  function titled(i, key) {
    return !!norm[i] && CF_TITLES[key].some(function(p) { return norm[i].indexOf(p) === 0; });
  }
  function ownerOf(i) {
    var keys = Object.keys(CF_TITLES);
    for (var k = 0; k < keys.length; k++) if (titled(i, keys[k])) return keys[k];
    return null;
  }
  Object.keys(posMap).forEach(function(key) {
    var pos = posMap[key], hits = [];
    for (var i = 0; i < norm.length; i++) if (titled(i, key)) hits.push(i);
    if (hits.length === 1) { out.cols[key] = hits[0]; return; }
    if (hits.length > 1) {
      if (hits.indexOf(pos) !== -1) { out.cols[key] = pos; return; }
      out.problems.push('"' + CF_TITLES[key][0] + '…" is the title of more than one column ('
        + hits.map(cfColLetter_).join(', ') + ').');
      return;
    }
    if (key === 'legacyDetails') return;   // retired question — optional
    if (pos >= norm.length || !norm[pos]) {
      out.problems.push('No column is titled "' + CF_TITLES[key][0] + '…", and column '
        + cfColLetter_(pos) + ' (where it usually is) has no title.');
      return;
    }
    var other = ownerOf(pos);
    if (other && other !== key) {
      out.problems.push('No column is titled "' + CF_TITLES[key][0] + '…", and column '
        + cfColLetter_(pos) + ' (where it usually is) now holds "' + hdr[pos] + '".');
      return;
    }
    out.cols[key] = pos;
    out.renamed.push('Column ' + cfColLetter_(pos) + ' "' + hdr[pos] + '" is used for the question that was titled "'
      + CF_TITLES[key][0] + '…".');
  });
  return out;
}

// Plain text of every answer, as the emails show it.
function cfConcernFromRow_(d, cols) {
  function g(k) { return cols[k] == null ? '' : String(d[cols[k]] == null ? '' : d[cols[k]]).trim(); }
  var subRaw = g('submitter');
  var m = subRaw.match(CF_PORTAL_RE);
  var supportType  = g('support') || 'N/A', supportOther = g('supportOther');
  var concernType  = g('concern') || 'N/A', concernOther = g('concernOther');
  return {
    submittedAt:     g('ts') || 'N/A',
    submitterName:   (m ? subRaw.replace(CF_PORTAL_RE, '').trim() : subRaw) || 'N/A',
    submitterEmail:  g('email') || (m ? m[1] : ''),
    viaPortal:       !!m && !g('email'),
    onBehalf:        g('onBehalf') || 'No',
    onBehalfOf:      g('onBehalfOf'),
    employee:        g('emp'),
    empName:         g('emp') || '[Name Not Provided]',
    empRole:         g('role') || 'N/A',
    empSite:         g('site') || 'N/A',
    todayDate:       g('today') || 'N/A',
    convDate:        g('conv') || 'N/A',
    firstOccurrence: g('firstTime') || 'N/A',
    supportLabel:    supportOther ? supportType + ' — ' + supportOther : supportType,
    delivery:        g('delivery') || 'N/A',
    concernLabel:    concernOther ? concernType + ' — ' + concernOther : concernType,
    history:         g('history') || g('legacyDetails') || 'N/A',
    hrNextSteps:     g('hrNext') || 'N/A',
    nextStepsDesc:   g('nextDesc')
  };
}

// Value to write into the original tab. Text gets a leading apostrophe so Sheets
// stores it exactly as typed (never turned into a date, number or formula);
// dates and numbers are written as they are.
function cfCellOut_(v) {
  if (v instanceof Date || typeof v === 'number' || typeof v === 'boolean') return v;
  var s = String(v == null ? '' : v);
  return s === '' ? '' : "'" + s;
}

// 0-based column of "Submitted Via" on the original tab; added at the far right
// (after every existing column) the first time it is needed.
function cfEnsureViaColumn_(sheet, hRow) {
  var hdr = cfHeader_(sheet, hRow);
  for (var i = 0; i < hdr.length; i++) if (cfNorm_(hdr[i]) === cfNorm_(VIA_HEADER)) return i;
  var col = sheet.getLastColumn();   // 0-based index of the column after the last one
  sheet.getRange(hRow, col + 1).setValue(VIA_HEADER).setFontWeight('bold');
  return col;
}

// Row (1-based) on `sheet` whose timestamp and employee match, searching from
// the bottom. 0 if none.
function cfFindRow_(sheet, hRow, cols, tsText, emp, tz) {
  var last = sheet.getLastRow();
  if (last <= hRow) return 0;
  var w = Math.max(cols.ts, cols.emp) + 1;
  var data = sheet.getRange(hRow + 1, 1, last - hRow, w).getValues();
  var want = cfNorm_(emp);
  for (var i = data.length - 1; i >= 0; i--) {
    if (cellText_(data[i][cols.ts], tz).trim() === tsText && cfNorm_(data[i][cols.emp]) === want) return hRow + 1 + i;
  }
  return 0;
}

// Copies one new-form response into the original tab. Safe to run more than
// once for the same response: a response that is already there is never added
// again, and an edited response updates its earlier copy (timestamp kept).
function cfCopyToOriginal_(newSheet, newRow, raw, nCols, oldSheet, oldHRow, oCols) {
  var tz     = Session.getScriptTimeZone();
  var tsText = cellText_(raw[nCols.ts], tz).trim();
  var emp    = String(raw[nCols.emp] == null ? '' : raw[nCols.emp]).trim();
  if (!/^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}:\d{2}$/.test(tsText)) throw new Error('The response has no valid timestamp ("' + tsText + '").');
  if (!emp) throw new Error('The response has no employee name.');

  var props = PropertiesService.getScriptProperties();
  var key   = 'CF_COPY_' + newSheet.getSheetId() + '_' + newRow;
  var lock  = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var viaCol = cfEnsureViaColumn_(oldSheet, oldHRow);
    var saved  = props.getProperty(key);

    if (saved) {
      // This response was copied before, so this is an edit of it.
      saved = JSON.parse(saved);
      var r = cfFindRow_(oldSheet, oldHRow, oCols, saved.ts, saved.emp, tz);
      if (!r) throw new Error('This response was edited, but its earlier copy (timestamp ' + saved.ts + ', '
        + saved.emp + ') is no longer on the "Performance Concern Form" tab. Nothing was changed there.');
      // Google sometimes runs the trigger twice for one response. If no answer
      // differs from the copy, there is nothing to do (and no emails go out).
      var current = oldSheet.getRange(r, 1, 1, oldSheet.getLastColumn()).getValues()[0];
      var changed = CF_COPY_FIELDS.some(function(f) {
        return f !== 'ts' && cfSame_(current[oCols[f]], raw[nCols[f]]) === false;
      });
      if (!changed) return { ok: true, oldRow: r, concernTs: saved.ts, isEdit: false, duplicate: true };
      CF_COPY_FIELDS.forEach(function(f) {
        if (f === 'ts') return;   // keep the original timestamp: resolutions and attachments use it
        oldSheet.getRange(r, oCols[f] + 1).setValue(cfCellOut_(raw[nCols[f]]));
      });
      oldSheet.getRange(r, viaCol + 1).setValue(VIA_NEW_FORM + ' (edited ' + Utilities.formatDate(new Date(), tz, 'M/d/yyyy') + ')');
      if (cfNorm_(saved.emp) !== cfNorm_(emp)) cfRenameAttachmentEmployee_(saved.ts, saved.emp, emp);
      SpreadsheetApp.flush();
      saved.oldRow = r;
      saved.emp = emp;   // the edit may have corrected the employee's name
      props.setProperty(key, JSON.stringify(saved));
      return { ok: true, oldRow: r, concernTs: saved.ts, isEdit: true };
    }

    // Already on the original tab (e.g. the trigger ran twice)? Then don't add it again.
    var existing = cfFindRow_(oldSheet, oldHRow, oCols, tsText, emp, tz);
    if (existing) {
      props.setProperty(key, JSON.stringify({ oldRow: existing, ts: tsText, emp: emp }));
      return { ok: true, oldRow: existing, concernTs: tsText, isEdit: false };
    }

    var width = Math.max(oldSheet.getLastColumn(), viaCol + 1);
    var out = [];
    for (var c = 0; c < width; c++) out.push('');
    CF_COPY_FIELDS.forEach(function(f) { out[oCols[f]] = cfCellOut_(raw[nCols[f]]); });
    out[viaCol] = VIA_NEW_FORM;
    oldSheet.appendRow(out);
    SpreadsheetApp.flush();

    var at = cfFindRow_(oldSheet, oldHRow, oCols, tsText, emp, tz);
    if (!at) throw new Error('The row was added to the "Performance Concern Form" tab but could not be read back. Please check the bottom of that tab.');
    props.setProperty(key, JSON.stringify({ oldRow: at, ts: tsText, emp: emp }));
    return { ok: true, oldRow: at, concernTs: tsText, isEdit: false };
  } finally {
    lock.releaseLock();
  }
}

// Same answer? Dates compare by moment, everything else as trimmed text.
function cfSame_(a, b) {
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  return String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim();
}

// When an edit corrects the employee's name, files already listed for that
// concern on "Concern Attachments" follow it (the portal matches on both).
function cfRenameAttachmentEmployee_(concernTs, fromEmp, toEmp) {
  var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(ATTACH_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return;
  var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();   // upload_id, concern_ts, employee
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][1]).trim() === concernTs && cfNorm_(data[i][2]) === cfNorm_(fromEmp)) {
      sheet.getRange(i + 2, 3).setNumberFormat('@').setValue(textSafe_(toEmp));
    }
  }
}

// Drive file IDs in a Forms file-upload answer.
function cfDriveIds_(text) {
  var out = [];
  String(text == null ? '' : text).replace(/(?:[?&]id=|\/d\/)([A-Za-z0-9_-]{10,})/g, function(m, id) {
    if (out.indexOf(id) === -1) out.push(id);
    return m;
  });
  return out;
}

// Moves each uploaded file into the HR attachments folder, makes it private to
// that folder's viewers, and lists it on the "Concern Attachments" tab (once per
// file — its upload_id is "form_" + the Drive file ID). Returns [{name, url}].
function cfFileUploads_(cell, concernTs, c, problems) {
  var ids = cfDriveIds_(cell);
  if (!ids.length) return [];
  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var files = [];
  var lock  = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = getAttachSheet_(ss);
    var last  = sheet.getLastRow();
    var have  = {};
    if (last > 1) sheet.getRange(2, 1, last - 1, 1).getValues().forEach(function(r) { have[String(r[0])] = true; });
    var folder = null;

    ids.forEach(function(id) {
      var uploadId = 'form_' + id;
      var file;
      try { file = DriveApp.getFileById(id); }
      catch (err) {
        problems.push('Uploaded file ' + id + ' could not be opened: ' + err);
        files.push({ name: 'Uploaded file', url: 'https://drive.google.com/open?id=' + id });
        return;
      }
      var name = file.getName();
      if (!have[uploadId]) {
        try { folder = folder || getAttachFolder_(); file.moveTo(folder); }
        catch (err) { problems.push('"' + name + '" could not be moved into the HR attachments folder (' + err + '). It is still in the form\'s upload folder.'); }
        try { file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); }
        catch (err) { problems.push('"' + name + '": its link sharing could not be turned off (' + err + ').'); }
        try {
          file.setName(cleanFileName_((c.employee || 'Concern') + ' — ' + concernTs.split(' ')[0].replace(/\//g, '-') + ' — ' + name));
          file.setDescription('Performance concern attachment (uploaded with the concern form)\n'
            + 'Employee: ' + c.employee + '\nConcern submitted: ' + concernTs + '\nUploaded by: ' + c.submitterName);
        } catch (err) { Logger.log('Could not rename ' + id + ': ' + err); }
        var row = [uploadId, concernTs, c.employee, id, name, file.getMimeType(), String(file.getSize()),
                   c.submitterName, 'Concern form', '', new Date().toISOString()];
        var r = sheet.getLastRow() + 1;
        sheet.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row.map(textSafe_)]);
        have[uploadId] = true;
      }
      files.push({ name: name, url: file.getUrl() });
    });
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return files;
}

// HR + Regional PM notification and the submitter's receipt — the same emails
// as v7. opt: { files: [{name, url}], updated: bool, receiptExtra: string }
function cfSendConcernEmails_(c, opt) {
  opt = opt || {};
  var files = opt.files || [];
  var attachBlock = files.length
    ? 'Attachments (' + files.length + '):\n' + files.map(function(f) { return '  ' + f.name + ' — ' + f.url; }).join('\n') + '\n'
    : '';
  var submitterEmail = c.submitterEmail;
  var region = getRegionForPM(submitterEmail);
  if (!region) region = detectRegion(c.empSite === 'N/A' ? '' : c.empSite);

  var subject = '[NJTC HR] ' + (opt.updated ? 'Updated' : 'New') + ' Performance Concern — ' + c.empName + ' (' + c.hrNextSteps + ')';
  var body = (opt.updated
      ? 'A performance concern was edited by the person who submitted it. The updated answers are below.\n\n'
      : 'A new performance concern has been submitted via the NJTC Staff Portal.\n\n')
    + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'SUBMISSION DETAILS\n'
    + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'Submitted:        ' + c.submittedAt + '\n'
    + 'Submitted By:     ' + c.submitterName + '\n'
    + 'Submitter Email:  ' + (submitterEmail || 'N/A') + '\n'
    + (c.onBehalf === 'Yes' ? 'On Behalf Of:     ' + c.onBehalfOf + '\n' : '')
    + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'EMPLOYEE INFORMATION\n'
    + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'Employee Name:      ' + c.empName + '\n'
    + 'Role:               ' + c.empRole + '\n'
    + 'Site:               ' + c.empSite + '\n'
    + 'Today\'s Date:       ' + c.todayDate + '\n'
    + 'Conversation Date:  ' + c.convDate + '\n'
    + 'First Occurrence:   ' + c.firstOccurrence + '\n'
    + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'CONCERN DETAILS\n'
    + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'Support Type:   ' + c.supportLabel + '\n'
    + 'Delivered Via:  ' + c.delivery + '\n'
    + 'Concern Type:   ' + c.concernLabel + '\n\n'
    + 'Historical Details:\n' + c.history + '\n'
    + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'REQUESTED NEXT STEPS\n'
    + '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'HR Next Steps: ' + c.hrNextSteps + '\n'
    + (c.nextStepsDesc ? 'Additional Notes:\n' + c.nextStepsDesc + '\n' : '')
    + (attachBlock ? '\n' + attachBlock : '')
    + '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
    + 'View all submissions in the Google Sheet linked to this form.';

  GmailApp.sendEmail(HR_EMAIL, subject, body);

  var pms = (region && REGIONS[region]) ? REGIONS[region] : [].concat(REGIONS.NE, REGIONS.SW);
  if (!(region && REGIONS[region])) Logger.log('Region unknown for site: ' + c.empSite + '. Sending to all PMs.');
  pms.forEach(function(recipient) {
    if (normalizeEmail(recipient) !== normalizeEmail(submitterEmail) && recipient.indexOf('@') !== -1) {
      GmailApp.sendEmail(recipient, subject, body);
    }
  });

  var sEmail = String(submitterEmail || '').trim();
  if (sEmail && sEmail.indexOf('@') !== -1) {
    var partnerEmail = isKnownPM(sEmail) ? getPartner(sEmail) : null;
    var confirmSubject = opt.updated
      ? '[NJTC] Your updated concern submission has been received'
      : '[NJTC] Your concern submission has been received';
    var confirmBody = 'Hi ' + c.submitterName + ',\n\n'
      + (opt.updated
          ? 'Your edits to your performance concern form have been saved and HR has been notified.\n\n'
          : 'Your performance concern form has been successfully submitted and HR has been notified.\n\n')
      + 'Summary of your submission:\n'
      + '• Employee:                   ' + c.empName + ' (' + c.empRole + ') at ' + c.empSite + '\n'
      + '• Date Conversation Occurred: ' + c.convDate + '\n'
      + '• First Documented Occurrence:' + c.firstOccurrence + '\n'
      + '• Support Type:               ' + c.supportLabel + '\n'
      + '• Delivery Method:            ' + c.delivery + '\n'
      + '• Concern Type:               ' + c.concernLabel + '\n'
      + '• Relevant Details:           ' + c.history + '\n'
      + '• HR Next Steps Requested:    ' + c.hrNextSteps + '\n'
      + (c.nextStepsDesc ? '• Additional Context for HR:  ' + c.nextStepsDesc + '\n' : '')
      + (c.onBehalf === 'Yes' ? '• Submitted on behalf of:     ' + c.onBehalfOf + '\n' : '')
      + (files.length ? '• Attachments:                ' + files.length + ' file(s)\n' : '')
      + '• Submitted: ' + c.submittedAt + '\n\n'
      + (opt.receiptExtra ? opt.receiptExtra + '\n\n' : '')
      + 'HR will follow up with you regarding next steps. If this concern requires immediate '
      + 'attention or escalation, please contact the Executive Director of Programming (EDP) directly.\n\n'
      + 'Thank you,\nNJTC Program Administration';

    GmailApp.sendEmail(sEmail, confirmSubject, confirmBody);
    if (partnerEmail && partnerEmail.indexOf('@') !== -1) GmailApp.sendEmail(partnerEmail, confirmSubject, confirmBody);
  }

  Logger.log('Notifications sent — Employee: ' + c.empName + ' | Region: ' + (region || 'UNKNOWN') + ' | Next Steps: ' + c.hrNextSteps);
}

function cfUnique_(list) {
  var seen = {}, out = [];
  list.forEach(function(e) {
    var k = normalizeEmail(e);
    if (k && k.indexOf('@') !== -1 && !seen[k]) { seen[k] = true; out.push(e); }
  });
  return out;
}

function cfAdminEmail_(subject, body) {
  try { GmailApp.sendEmail(cfUnique_(ADMIN_EMAILS).join(','), subject, body); }
  catch (err) { Logger.log('Admin email failed: ' + err + '\n' + subject + '\n' + body); }
}

// Sends a notice only the first time this exact notice comes up (e.g. a
// question was renamed), so admins are not emailed on every submission.
function cfNoticeOnce_(subject, lines) {
  if (!lines.length) return;
  var text = subject + '\n' + lines.join('\n');
  var key  = 'CF_NOTE_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text)).slice(0, 22);
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty(key)) return;
  props.setProperty(key, new Date().toISOString());
  cfAdminEmail_(subject, lines.join('\n') + '\n\nNothing needs to be done if this was intended. '
    + 'Answers are still matched to the right columns. This notice is sent once.');
}

// ── New form ─────────────────────────────────────────────────────────────────
function cfHandleNewForm_(e, sheet) {
  var problems = [];
  var row = e.range.getRow();
  var ss  = sheet.getParent();
  var c   = null, copy = { ok: false }, files = [], raw = [], nCols = null;
  try {
    var nH = cfHeaderRow_(sheet);
    if (!nH) throw new Error('No "Timestamp" header was found on the "' + sheet.getName() + '" tab.');
    var nRes = cfResolveColumns_(cfHeader_(sheet, nH), CF_NEW_POS);
    nCols = nRes.cols;
    nRes.problems.forEach(function(p) { problems.push('"' + sheet.getName() + '" tab: ' + p); });

    var oldSheet = cfSheetByGid_(ss, CONCERN_SHEET_GID);
    var oH = oldSheet ? cfHeaderRow_(oldSheet) : 0;
    if (!oldSheet) problems.push('The "Performance Concern Form" tab (gid ' + CONCERN_SHEET_GID + ') was not found.');
    else if (!oH) problems.push('No "Timestamp" header was found on the "Performance Concern Form" tab.');
    var oRes = oH ? cfResolveColumns_(cfHeader_(oldSheet, oH), CF_OLD_POS) : { cols: {}, renamed: [], problems: [] };
    oRes.problems.forEach(function(p) { problems.push('"Performance Concern Form" tab: ' + p); });

    var width = sheet.getLastColumn();
    raw = sheet.getRange(row, 1, 1, width).getValues()[0];
    var disp = sheet.getRange(row, 1, 1, width).getDisplayValues()[0];
    c = cfConcernFromRow_(disp, nCols);

    if (!problems.length) {
      try { copy = cfCopyToOriginal_(sheet, row, raw, nCols, oldSheet, oH, oRes.cols); }
      catch (err) { problems.push('Copying to the "Performance Concern Form" tab failed: ' + err.message); }
    }
    if (nCols.upload != null) {
      if (copy.ok) {
        try { files = cfFileUploads_(raw[nCols.upload], copy.concernTs, c, problems); }
        catch (err) { problems.push('Uploaded files: ' + err.message); }
      } else {
        // Not copied, so the files are left where the form put them; HR still gets the links.
        files = cfDriveIds_(raw[nCols.upload]).map(function(id, i) {
          return { name: 'Uploaded file ' + (i + 1), url: 'https://drive.google.com/open?id=' + id };
        });
      }
    }
    cfNoticeOnce_('[NJTC] Concern form: a question title changed',
      nRes.renamed.map(function(s) { return '"' + sheet.getName() + '" tab: ' + s; })
        .concat(oRes.renamed.map(function(s) { return '"Performance Concern Form" tab: ' + s; })));
  } catch (err) {
    problems.push(err.message || String(err));
  }

  if (copy.duplicate) {
    Logger.log('Row ' + row + ' of "' + sheet.getName() + '" was already handled and nothing changed — no emails sent.');
  } else if (c) {
    try { cfSendConcernEmails_(c, { files: files, updated: !!copy.isEdit }); }
    catch (err) { problems.push('Emails could not be sent: ' + err.message); }
  } else {
    legacyOnFormSubmitV7_(e);   // could not read the answers — send what v7 would
  }

  if (problems.length) {
    cfAdminEmail_('[NJTC] New concern form — please check row ' + row + ' of "' + sheet.getName() + '"',
      'A response on the NEW performance concern form needs attention.\n\n'
      + 'Row:        ' + row + ' of the "' + sheet.getName() + '" tab\n'
      + 'Submitted:  ' + (c ? c.submittedAt : 'unknown') + '\n'
      + 'Employee:   ' + (c ? c.empName : 'unknown') + '\n'
      + 'Submitter:  ' + (c ? c.submitterName : 'unknown') + '\n'
      + 'Copied to the "Performance Concern Form" tab: '
      + (copy.ok ? 'yes, row ' + copy.oldRow : 'NO — it will not show in the portal until it is copied there by hand') + '\n\n'
      + 'What went wrong:\n• ' + problems.join('\n• '));
  }
}

// ── Original form (also used by the portal's built-in form) ───────────────────
function cfHandleOldForm_(e, sheet) {
  var hRow = cfHeaderRow_(sheet);
  var res  = hRow ? cfResolveColumns_(cfHeader_(sheet, hRow), CF_OLD_POS) : null;
  if (!res || res.problems.length) {
    // The columns could not be matched with certainty — send exactly what v7 sent.
    legacyOnFormSubmitV7_(e);
    cfNoticeOnce_('[NJTC] Concern form: columns on the "Performance Concern Form" tab could not be matched',
      res ? res.problems : ['No "Timestamp" header was found in the top 5 rows.']);
    return;
  }
  try {
    var row   = e.range.getRow();
    var width = sheet.getLastColumn();
    var disp  = sheet.getRange(row, 1, 1, width).getDisplayValues()[0];
    var c     = cfConcernFromRow_(disp, res.cols);
    var launched = !!PropertiesService.getScriptProperties().getProperty(LAUNCH_PROP);
    var flagged  = launched && !c.viaPortal;

    var alreadyFlagged = false;
    try {
      var lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        var viaCol = cfEnsureViaColumn_(sheet, hRow);
        var cell   = sheet.getRange(row, viaCol + 1);
        alreadyFlagged = String(cell.getValue()).indexOf('⚠') === 0;
        cell.setValue(c.viaPortal ? VIA_PORTAL : (flagged || alreadyFlagged ? VIA_OLD_FORM_FLAG : VIA_OLD_FORM));
      } finally { lock.releaseLock(); }
    } catch (err) { Logger.log('Could not fill "' + VIA_HEADER + '" for row ' + row + ': ' + err); }

    var extra = flagged
      ? 'Next time, please use the new Performance Concern Form — it lets you attach screenshots and photos'
        + (NEW_FORM_URL ? ': ' + NEW_FORM_URL : ' (your Program Manager can send you the link).')
      : '';
    cfSendConcernEmails_(c, { receiptExtra: extra });

    if (flagged && !alreadyFlagged) cfOldFormAlert_(c, row);
    cfNoticeOnce_('[NJTC] Concern form: a question title changed',
      res.renamed.map(function(s) { return '"Performance Concern Form" tab: ' + s; }));
  } catch (err) {
    Logger.log('Error in onFormSubmit: ' + err.toString());
    GmailApp.sendEmail(
      HR_EMAIL,
      '[NJTC] Form submission notification error',
      'A form was submitted but the notification script encountered an error:\n\n' +
      err.toString() +
      '\n\nPlease check the Google Sheet directly.'
    );
  }
}

function cfOldFormAlert_(c, row) {
  try {
    GmailApp.sendEmail(cfUnique_(OLD_FORM_ALERT_EMAILS).join(','),
      '[NJTC] Old concern form used — ' + c.submitterName,
      'A performance concern was submitted on the OLD Google Form instead of the new one.\n\n'
      + 'Submitted:     ' + c.submittedAt + '\n'
      + 'Submitted by:  ' + c.submitterName + (c.submitterEmail ? ' (' + c.submitterEmail + ')' : '') + '\n'
      + 'Employee:      ' + c.empName + '\n'
      + 'Site:          ' + c.empSite + '\n'
      + 'Row:           ' + row + ' of the "Performance Concern Form" tab\n\n'
      + 'The concern itself was received normally: HR and the Regional PMs were notified and it is in the portal. '
      + 'This email is only so the submitter can be pointed to the new form'
      + (NEW_FORM_URL ? ':\n' + NEW_FORM_URL : '.') + '\n\n'
      + 'Concerns submitted through the portal are not flagged — the portal uses the old form behind the scenes.');
  } catch (err) {
    Logger.log('Old-form alert failed: ' + err);
  }
}

// ── Editor functions ─────────────────────────────────────────────────────────
// Run ONCE when the new form has been shared with staff. From then on, any
// response made directly on the OLD Google Form is flagged and alerted.
function launchNewForm() {
  var props = PropertiesService.getScriptProperties();
  var at = props.getProperty(LAUNCH_PROP);
  if (!at) { at = new Date().toISOString(); props.setProperty(LAUNCH_PROP, at); }
  Logger.log('New form launched at ' + at + '. Old-form responses are now flagged and alerted.');
}

function undoLaunchNewForm() {
  PropertiesService.getScriptProperties().deleteProperty(LAUNCH_PROP);
  Logger.log('Launch undone. Old-form responses are no longer flagged or alerted.');
}

// Read-only check. Changes nothing, sends nothing. Shows how every question is
// matched on both tabs, how recent concerns are classified, and the setup.
function selfCheckV8() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var tz = Session.getScriptTimeZone();
  var L  = function(s) { Logger.log(s); };

  function report(label, sheet, posMap) {
    if (!sheet) { L('✗ ' + label + ': tab NOT FOUND'); return null; }
    L('── ' + label + ': "' + sheet.getName() + '" (gid ' + sheet.getSheetId() + ')');
    var form = ''; try { form = sheet.getFormUrl() || ''; } catch (err) {}
    L('   Linked form: ' + (form || 'none'));
    var h = cfHeaderRow_(sheet);
    if (!h) { L('   ✗ No "Timestamp" header in the top 5 rows'); return null; }
    var hdr = cfHeader_(sheet, h);
    var res = cfResolveColumns_(hdr, posMap);
    L('   Header row: ' + h + ' · data rows: ' + Math.max(0, sheet.getLastRow() - h));
    Object.keys(posMap).forEach(function(k) {
      var i = res.cols[k];
      L('   ' + (i == null ? '✗ ' : '✓ ') + k + ' → ' + (i == null ? 'not matched' : cfColLetter_(i) + ' "' + hdr[i].slice(0, 60) + '"'));
    });
    res.renamed.forEach(function(s) { L('   ⓘ ' + s); });
    res.problems.forEach(function(s) { L('   ✗ PROBLEM: ' + s); });
    var via = hdr.map(cfNorm_).indexOf(cfNorm_(VIA_HEADER));
    if (label.indexOf('Original') === 0) L('   "' + VIA_HEADER + '" column: ' + (via >= 0 ? cfColLetter_(via) : 'not yet (added on the next submission)'));
    return { sheet: sheet, h: h, res: res, via: via };
  }

  var o = report('Original tab', cfSheetByGid_(ss, CONCERN_SHEET_GID), CF_OLD_POS);
  var n = report('New form tab', cfNewSheet_(ss), CF_NEW_POS);

  if (o && !o.res.problems.length) {
    var last = o.sheet.getLastRow(), first = Math.max(o.h + 1, last - 14);
    if (last >= first) {
      L('── Last ' + (last - first + 1) + ' concerns on the original tab (how v8 classifies them):');
      var w = o.sheet.getLastColumn();
      var d = o.sheet.getRange(first, 1, last - first + 1, w).getDisplayValues();
      d.forEach(function(r, i) {
        var c = cfConcernFromRow_(r, o.res.cols);
        L('   row ' + (first + i) + ' · ' + c.submittedAt + ' · ' + c.empName + ' · '
          + (c.viaPortal ? 'Central portal' : 'Google Form') + (o.via >= 0 && r[o.via] ? ' · now: ' + r[o.via] : ''));
      });
    }
  }

  var props = PropertiesService.getScriptProperties();
  L('── Launch: ' + (props.getProperty(LAUNCH_PROP) ? 'launched ' + props.getProperty(LAUNCH_PROP) + ' (old-form use is flagged)' : 'not launched (nothing is flagged yet)'));
  L('   NEW_FORM_URL: ' + (NEW_FORM_URL || '(blank)'));
  L('   Old-form alerts go to: ' + cfUnique_(OLD_FORM_ALERT_EMAILS).join(', '));
  L('   Problems with a new-form copy go to: ' + cfUnique_(ADMIN_EMAILS).join(', '));
  var copies = props.getKeys().filter(function(k) { return k.indexOf('CF_COPY_') === 0; }).length;
  L('   New-form responses copied so far: ' + copies);

  var fid = props.getProperty(ATTACH_FOLDER_PROP);
  if (!fid) { L('── Attachments folder: not set up yet (run setupAttachments)'); }
  else {
    try {
      var f = DriveApp.getFolderById(fid);
      var viewers = f.getViewers().concat(f.getEditors()).map(function(u) { return normalizeEmail(u.getEmail()); });
      var me = normalizeEmail(Session.getEffectiveUser().getEmail());
      var missing = ATTACH_VIEWERS.filter(function(e) { var x = normalizeEmail(e); return x !== me && viewers.indexOf(x) === -1; });
      L('── Attachments folder: ' + f.getName() + ' · ' + f.getUrl());
      L('   ' + (missing.length ? 'Not shared yet with: ' + missing.join(', ') + ' → run setupAttachments' : 'Shared with everyone in ATTACH_VIEWERS ✓'));
    } catch (err) { L('── Attachments folder: could not open (' + err + ')'); }
  }

  var trig = ScriptApp.getProjectTriggers().filter(function(t) {
    return t.getHandlerFunction() === 'onFormSubmit' && t.getEventType() === ScriptApp.EventType.ON_FORM_SUBMIT;
  });
  L('── Form-submit trigger: ' + (trig.length === 1 ? 'installed ✓' : trig.length + ' found' + (trig.length ? ' (more than one — each response would be handled twice)' : ' — run installTrigger')));
  L('Done. Nothing was changed.');
}
