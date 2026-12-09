/**
 * NJTC HR Email Notification Script — v7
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
const ATTACH_VIEWERS       = [HR_EMAIL].concat(MANAGEMENT_EMAILS, REGIONS.NE, REGIONS.SW);
// Title of the optional file-upload question on the Google Form (matched loosely).
const FORM_UPLOAD_QUESTION = 'Supporting Documentation (Screenshots/Photos)';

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

// ── Main Form Submit Handler ──────────────────────────────────────────────────
function onFormSubmit(e) {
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
