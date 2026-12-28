/**
 * Megarise Football Academy — Registration Backend (Google Apps Script)
 *
 * Saves every player registration submitted from register.html into:
 *   1. A Google Sheet tab ("Registrations")
 *   2. A Google Drive folder ("Megarise Player Photos") if a photo was uploaded
 *   3. An automatic notification email to ADMIN_EMAIL (optional)
 *
 * See GOOGLE_SHEETS_SETUP.md for the 5-minute setup guide.
 */

// ====== CONFIGURATION ======
const ADMIN_EMAIL = ''; // e.g. 'megarisefa@gmail.com' (leave blank to skip email notifications)
const SHEET_NAME = 'Registrations';
const DRIVE_FOLDER_NAME = 'Megarise Player Photos';
// ===========================

const HEADERS = [
  'Timestamp',
  'Reg ID',
  'Full Name',
  'Date of Birth',
  'Sex',
  'Nationality',
  'Height',
  'Recommended Squad',
  'Playing Position',
  'Special Features',
  'Home Address',
  "Father's Name",
  "Mother's Name",
  'Guardian Phone',
  'Passport Photo URL'
];

/**
 * Simple health-check endpoint so you can test the Web App URL in a browser.
 */
function doGet() {
  return jsonResponse({
    status: 'ok',
    service: 'Megarise Football Academy Registration API'
  });
}

/**
 * Receives registration JSON sent via POST (text/plain avoids CORS preflight).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const sheet = getOrCreateSheet_();
    let photoUrl = '';

    if (data.photoBase64 && String(data.photoBase64).indexOf('data:image/') === 0) {
      try {
        photoUrl = savePhotoToDrive_(data.photoBase64, data.regId, data.fullName);
      } catch (photoErr) {
        photoUrl = 'Photo upload failed: ' + photoErr.message;
      }
    }

    const timestamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || 'Africa/Lagos',
      'dd/MM/yyyy HH:mm:ss'
    );

    const row = [
      timestamp,
      data.regId || '',
      data.fullName || '',
      data.dob || '',
      data.sex || '',
      data.nationality || '',
      data.height || '',
      data.recommendedSquad || '',
      data.playingPosition || '',
      data.specialFeatures || '',
      data.homeAddress || '',
      data.fatherName || '',
      data.motherName || '',
      data.guardianPhone || '',
      photoUrl
    ];

    sheet.appendRow(row);

    if (ADMIN_EMAIL && ADMIN_EMAIL.indexOf('@') !== -1) {
      sendAdminEmail_(data, timestamp, photoUrl);
    }

    return jsonResponse({
      status: 'success',
      regId: data.regId || '',
      photoUrl: photoUrl
    });
  } catch (err) {
    return jsonResponse({
      status: 'error',
      message: err.message || String(err)
    });
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#09172e');
    headerRange.setFontColor('#f3d068');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function savePhotoToDrive_(dataUrl, regId, fullName) {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return '';

  const mimeType = match[1];
  const base64Data = match[2];
  const ext = mimeType.indexOf('png') !== -1 ? 'png' : 'jpg';
  const safeName = String(fullName || 'player').replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '_');
  const fileName = (regId || 'MFA') + '_' + safeName + '.' + ext;

  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);

  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function sendAdminEmail_(data, timestamp, photoUrl) {
  const subject = 'New Registration: ' + (data.fullName || 'Player') + ' (' + (data.regId || 'MFA') + ')';
  const photoRow = photoUrl && photoUrl.indexOf('http') === 0
    ? '<tr><td style="padding:6px 8px;font-weight:bold;">Passport Photo:</td><td style="padding:6px 8px;"><a href="' + photoUrl + '">View Photo in Google Drive</a></td></tr>'
    : '<tr><td style="padding:6px 8px;font-weight:bold;">Passport Photo:</td><td style="padding:6px 8px;">Not uploaded</td></tr>';

  const htmlBody =
    '<div style="font-family:Arial,sans-serif;max-width:600px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">' +
    '<div style="background:#09172e;color:#f3d068;padding:16px 20px;">' +
    '<h2 style="margin:0;font-size:18px;">New Player Registration — Megarise Football Academy</h2>' +
    '<p style="margin:4px 0 0 0;color:#cbd5e1;font-size:12px;">Submitted: ' + timestamp + ' | Ref: ' + escapeHtml_(data.regId) + '</p>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:13px;color:#0f172a;">' +
    emailRow_('Full Name', data.fullName) +
    emailRow_('Date of Birth', data.dob) +
    emailRow_('Recommended Squad', data.recommendedSquad) +
    emailRow_('Sex', data.sex) +
    emailRow_('Nationality', data.nationality) +
    emailRow_('Height', data.height) +
    emailRow_('Playing Position', data.playingPosition) +
    emailRow_('Special Features', data.specialFeatures) +
    emailRow_('Home Address', data.homeAddress) +
    emailRow_("Father's Name", data.fatherName) +
    emailRow_("Mother's Name", data.motherName) +
    emailRow_('Guardian Phone', data.guardianPhone) +
    photoRow +
    '</table>' +
    '<div style="background:#f8fafc;padding:12px 20px;font-size:11px;color:#64748b;">' +
    'A copy of this registration has also been added to your Google Sheet.' +
    '</div></div>';

  const plainBody =
    'New Player Registration — Megarise Football Academy\n' +
    'Ref: ' + (data.regId || '') + '\n' +
    'Submitted: ' + timestamp + '\n\n' +
    'Full Name: ' + (data.fullName || '') + '\n' +
    'DOB: ' + (data.dob || '') + '\n' +
    'Recommended Squad: ' + (data.recommendedSquad || '') + '\n' +
    'Sex: ' + (data.sex || '') + '\n' +
    'Nationality: ' + (data.nationality || '') + '\n' +
    'Height: ' + (data.height || '') + '\n' +
    'Playing Position: ' + (data.playingPosition || '') + '\n' +
    'Special Features: ' + (data.specialFeatures || '') + '\n' +
    'Home Address: ' + (data.homeAddress || '') + '\n' +
    "Father's Name: " + (data.fatherName || '') + '\n' +
    "Mother's Name: " + (data.motherName || '') + '\n' +
    'Guardian Phone: ' + (data.guardianPhone || '') + '\n' +
    'Passport Photo: ' + (photoUrl || 'Not uploaded');

  MailApp.sendEmail({
    to: ADMIN_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody
  });
}

function emailRow_(label, value) {
  return '<tr style="border-bottom:1px solid #e2e8f0;">' +
    '<td style="padding:6px 12px;font-weight:bold;width:36%;color:#334155;">' + escapeHtml_(label) + ':</td>' +
    '<td style="padding:6px 12px;">' + escapeHtml_(value || 'N/A') + '</td>' +
    '</tr>';
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
