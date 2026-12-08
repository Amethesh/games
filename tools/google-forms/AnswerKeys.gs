/**
 * The 10X School — copy the answer keys and marks out of Google Forms quizzes.
 *
 * For each form listed in FORMS, this makes one tab in a new Google Sheet with every question:
 * section, question, answer type, marks, choices, correct answer(s), feedback and picture files.
 * Pictures in the questions and choices are saved to a Drive folder "10X exam images".
 *
 * It only READS the forms: nothing in them is changed, and no responses are read.
 * See README.md in this folder for step-by-step instructions.
 * Links.gs holds the form links; this file holds the code.
 */

// The form links are in the separate file Links.gs (const FORMS = [...]), so this file can be replaced
// with a newer version without losing them.

// Save the pictures used in the questions and choices to Drive (true / false).
const SAVE_IMAGES = true;
// Google stops a script after 6 minutes. After this many minutes the script saves its place and stops;
// press Run again and it carries on in the same spreadsheet.
const MINUTES_PER_RUN = 4.5;
const STATE_KEY = 'tenxAnswerKeysExport';

// Choose exportAnswerKeys in the toolbar and press Run (again, until the log says "All done").
function exportAnswerKeys() {
  if (typeof FORMS === 'undefined') throw new Error('No form links found. Make a script file named Links with: const FORMS = [ \'https://docs.google.com/forms/d/…/edit\', ];');
  const links = FORMS.map(function (l) { return String(l || '').trim(); }).filter(function (l) { return l !== ''; });
  if (!links.length) throw new Error('Paste at least one form link into FORMS in the Links file first.');

  const props = PropertiesService.getUserProperties();
  let state = null;
  try { state = JSON.parse(props.getProperty(STATE_KEY) || 'null'); } catch (e) { state = null; }
  const sig = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, links.join('\n')));
  let ss, folder;
  if (state && state.sig === sig) {
    try { ss = SpreadsheetApp.openById(state.ssId); folder = state.folderId ? DriveApp.getFolderById(state.folderId) : null; }
    catch (e) { state = null; }
  } else state = null;
  if (!state) {
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    ss = SpreadsheetApp.create('10X exams – answer keys ' + stamp);
    folder = SAVE_IMAGES ? DriveApp.createFolder('10X exam images ' + stamp) : null;
    state = { sig: sig, ssId: ss.getId(), folderId: folder ? folder.getId() : '', next: 0, summary: [] };
    ss.getSheets()[0].setName('Summary');
  }

  const t0 = Date.now();
  while (state.next < links.length) {
    if (Date.now() - t0 > MINUTES_PER_RUN * 60000) break;
    const n = state.next + 1;
    state.summary.push(exportOne_(ss, folder, links[state.next], n));
    state.next++;
    props.setProperty(STATE_KEY, JSON.stringify(state));
  }
  writeSummary_(ss, state, links.length, folder);
  if (state.next < links.length) {
    Logger.log('Done ' + state.next + ' of ' + links.length + ' forms. Press Run again to continue (same spreadsheet).');
    Logger.log('Answer keys so far: ' + ss.getUrl());
  } else {
    props.deleteProperty(STATE_KEY);
    Logger.log('All done: ' + links.length + ' forms.');
    Logger.log('Answer keys: ' + ss.getUrl());
    if (folder) Logger.log('Pictures: ' + folder.getUrl());
  }
}

// Run this to throw away a half-finished export and start a new spreadsheet next time.
function startOver() {
  PropertiesService.getUserProperties().deleteProperty(STATE_KEY);
  Logger.log('The next Run starts a new spreadsheet.');
}

let apiWorks_ = true;

/** One form → one tab. Returns its Summary row; a bad link or an unreadable form is noted, not fatal. */
function exportOne_(ss, folder, link, n) {
  let id;
  try { id = formId_(link); } catch (e) { return ['(link ' + n + ')', '', '', 'Skipped', String(e.message || e).slice(0, 200)]; }
  let title, rows, full = true, note = '';
  try {
    if (!apiWorks_) throw new Error('Forms API not available');
    const form = getFormFromApi_(id);
    title = form.info.title || form.info.documentTitle || ('Form ' + n);
    rows = rowsFromApi_(form, folder, n);
  } catch (e) {
    // Forms API not available: FormApp still gives sections, choices, correct choices and marks,
    // but not the accepted answers of short-answer questions.
    full = false; apiWorks_ = false;   // don't try the API again for the other forms in this run
    note = 'Short-answer keys not readable (no Forms API).';
    try {
      const form = FormApp.openById(id);
      title = form.getTitle() || ('Form ' + n);
      rows = rowsFromFormApp_(form, folder, n);
    } catch (e2) {
      return ['(link ' + n + ') ' + link.slice(0, 80), '', '', 'Skipped', 'Could not open this form: ' + String(e2.message || e2).slice(0, 160)];
    }
  }
  const name = sheetName_(title, n);
  const old = ss.getSheetByName(name);
  if (old) ss.deleteSheet(old);          // a form that was half done when the last run stopped
  const sheet = ss.insertSheet(name);
  const head = ['Section', 'No.', 'Question', 'Answer type', 'Marks', 'Choices', 'Correct answer(s)', 'Feedback', 'Picture files', 'Required'];
  const data = [head].concat(rows.map(function (r) {
    return [r.section, r.no, r.title, r.type, r.points, r.choices, r.correct, r.feedback, r.images, r.required];
  }));
  sheet.getRange(1, 1, data.length, head.length).setValues(data);
  sheet.getRange(1, 1, 1, head.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, data.length, head.length).setWrap(true).setVerticalAlignment('top');
  [140, 40, 320, 120, 50, 260, 220, 180, 200, 70].forEach(function (w, i) { sheet.setColumnWidth(i + 1, w); });
  const questions = rows.filter(function (r) { return r.no !== ''; });
  const marks = questions.reduce(function (t, r) { return t + (Number(r.points) || 0); }, 0);
  return [n + '. ' + title, questions.length, marks, full ? 'Yes' : 'Choices and marks only', note];
}

function writeSummary_(ss, state, total, folder) {
  const sh = ss.getSheetByName('Summary') || ss.insertSheet('Summary', 0);
  sh.clear();
  const rows = [['Form', 'Questions', 'Total marks', 'Answer keys read', 'Note']].concat(state.summary);
  sh.getRange(1, 1, rows.length, 5).setValues(rows);
  sh.getRange(1, 1, 1, 5).setFontWeight('bold');
  sh.setColumnWidth(1, 320); sh.setColumnWidth(4, 170); sh.setColumnWidth(5, 460);
  const extra = [['Forms done', state.next + ' of ' + total + (state.next < total ? ' (press Run again to continue)' : '')]];
  if (folder) extra.push(['Pictures folder', folder.getUrl()]);
  sh.getRange(rows.length + 2, 1, extra.length, 2).setValues(extra);
}

// ---------- Forms API (gives everything, including short-answer keys) ----------
function getFormFromApi_(id) {
  const res = UrlFetchApp.fetch('https://forms.googleapis.com/v1/forms/' + encodeURIComponent(id), {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    let msg = res.getContentText();
    try { msg = JSON.parse(msg).error.message; } catch (e) { /* keep text */ }
    throw new Error('HTTP ' + res.getResponseCode() + ': ' + msg);
  }
  return JSON.parse(res.getContentText());
}

function rowsFromApi_(form, folder, formNo) {
  const rows = [];
  let section = (form.info && form.info.title) || '', no = 0;
  (form.items || []).forEach(function (item) {
    if (item.pageBreakItem) { section = item.title || section; return; }
    if (item.textItem) { rows.push(info_(section, 'Text: ' + (item.title || '') + (item.description ? ' — ' + item.description : ''))); return; }
    if (item.imageItem) {
      rows.push(info_(section, 'Picture: ' + (item.title || ''), saveImage_(item.imageItem.image, folder, formNo, 'pic-' + (no + 1))));
      return;
    }
    if (item.videoItem) { rows.push(info_(section, 'Video: ' + (item.title || ''))); return; }
    const title = [item.title, item.description].filter(Boolean).join('\n');

    if (item.questionItem) {
      no++;
      const q = item.questionItem.question, g = q.grading || {};
      const pics = [];
      if (item.questionItem.image) pics.push(saveImage_(item.questionItem.image, folder, formNo, 'Q' + no));
      let type = 'Other', choices = '', correct = '';
      if (q.choiceQuestion) {
        const cq = q.choiceQuestion;
        type = { RADIO: 'Multiple choice', CHECKBOX: 'Checkboxes', DROP_DOWN: 'Drop-down' }[cq.type] || cq.type;
        choices = (cq.options || []).map(function (o, k) {
          if (o.image) pics.push(saveImage_(o.image, folder, formNo, 'Q' + no + '-option' + (k + 1)));
          return o.isOther ? '(Other)' : (o.value || ('Option ' + (k + 1)));
        }).join(' | ');
      } else if (q.textQuestion) {
        type = q.textQuestion.paragraph ? 'Paragraph' : 'Short answer';
      } else if (q.scaleQuestion) {
        type = 'Linear scale ' + q.scaleQuestion.low + '–' + q.scaleQuestion.high;
      } else if (q.dateQuestion) { type = 'Date'; }
      else if (q.timeQuestion) { type = 'Time'; }
      else if (q.fileUploadQuestion) { type = 'File upload'; }
      else if (q.ratingQuestion) { type = 'Rating'; }
      if (g.correctAnswers) correct = (g.correctAnswers.answers || []).map(function (a) { return a.value; }).join(' | ');
      rows.push({
        section: section, no: no, title: title, type: type, points: g.pointValue || 0, choices: choices, correct: correct,
        feedback: feedback_(g), images: pics.filter(Boolean).join('\n'), required: q.required ? 'Yes' : ''
      });
    } else if (item.questionGroupItem) {
      // Grid: one row per grid row, each with its own correct column and marks.
      const grp = item.questionGroupItem, cols = (((grp.grid || {}).columns || {}).options || []).map(function (o) { return o.value; });
      const pic = grp.image ? saveImage_(grp.image, folder, formNo, 'Q' + (no + 1)) : '';
      (grp.questions || []).forEach(function (q, k) {
        no++;
        const g = q.grading || {};
        rows.push({
          section: section, no: no, title: title + '\nRow: ' + ((q.rowQuestion || {}).title || (k + 1)),
          type: (grp.grid || {}).columns && grp.grid.columns.type === 'CHECKBOX' ? 'Tick-box grid' : 'Multiple-choice grid',
          points: g.pointValue || 0, choices: cols.join(' | '),
          correct: g.correctAnswers ? (g.correctAnswers.answers || []).map(function (a) { return a.value; }).join(' | ') : '',
          feedback: feedback_(g), images: k === 0 ? pic : '', required: q.required ? 'Yes' : ''
        });
      });
    }
  });
  return rows;
}

function feedback_(g) {
  const f = [];
  if (g.whenRight && g.whenRight.text) f.push('Right: ' + g.whenRight.text);
  if (g.whenWrong && g.whenWrong.text) f.push('Wrong: ' + g.whenWrong.text);
  if (g.generalFeedback && g.generalFeedback.text) f.push(g.generalFeedback.text);
  return f.join('\n');
}

function info_(section, text, image) {
  return { section: section, no: '', title: text, type: '', points: '', choices: '', correct: '', feedback: '', images: image || '', required: '' };
}

function saveImage_(img, folder, formNo, label) {
  if (!folder || !img || !img.contentUri) return '';
  try {
    let res = UrlFetchApp.fetch(img.contentUri, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) {
      res = UrlFetchApp.fetch(img.contentUri, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    }
    if (res.getResponseCode() !== 200) return '(picture could not be saved)';
    const blob = res.getBlob();
    const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' })[blob.getContentType()] || 'png';
    const name = 'form' + formNo + '-' + label + '.' + ext;
    folder.createFile(blob.setName(name));
    return name;
  } catch (e) {
    return '(picture could not be saved)';
  }
}

// ---------- FormApp fallback (no short-answer keys) ----------
function rowsFromFormApp_(form, folder, formNo) {
  const rows = [];
  let section = form.getTitle(), no = 0;
  form.getItems().forEach(function (item) {
    const T = FormApp.ItemType, type = item.getType();
    const title = [item.getTitle(), item.getHelpText()].filter(Boolean).join('\n');
    if (type === T.PAGE_BREAK) { section = item.getTitle() || section; return; }
    if (type === T.SECTION_HEADER) { rows.push(info_(section, 'Text: ' + title)); return; }
    if (type === T.IMAGE) {
      let name = '';
      if (folder) { name = 'form' + formNo + '-pic-' + (no + 1) + '.png'; folder.createFile(item.asImageItem().getImage().setName(name)); }
      rows.push(info_(section, 'Picture: ' + title, name));
      return;
    }
    if (type === T.VIDEO) { rows.push(info_(section, 'Video: ' + title)); return; }

    const r = { section: section, no: ++no, title: title, type: String(type), points: '', choices: '', correct: '', feedback: '', images: '', required: '' };
    let q = null;
    if (type === T.MULTIPLE_CHOICE) { q = item.asMultipleChoiceItem(); r.type = 'Multiple choice'; }
    else if (type === T.CHECKBOX) { q = item.asCheckboxItem(); r.type = 'Checkboxes'; }
    else if (type === T.LIST) { q = item.asListItem(); r.type = 'Drop-down'; }
    if (q) {
      const ch = q.getChoices();
      r.choices = ch.map(function (c, k) { return c.getValue() || ('Option ' + (k + 1) + ' (picture)'); }).join(' | ');
      r.correct = ch.filter(function (c) { return c.isCorrectAnswer(); }).map(function (c) { return c.getValue() || '(picture option)'; }).join(' | ');
      r.points = q.getPoints(); r.required = q.isRequired() ? 'Yes' : '';
    } else if (type === T.TEXT) {
      const t = item.asTextItem(); r.type = 'Short answer'; r.points = t.getPoints(); r.required = t.isRequired() ? 'Yes' : '';
      r.correct = '(not readable without the Forms API)';
    } else if (type === T.PARAGRAPH_TEXT) {
      const t = item.asParagraphTextItem(); r.type = 'Paragraph'; r.points = t.getPoints(); r.required = t.isRequired() ? 'Yes' : '';
    } else if (type === T.GRID) {
      const gq = item.asGridItem(); r.type = 'Multiple-choice grid';
      r.choices = 'Rows: ' + gq.getRows().join(', ') + '\nColumns: ' + gq.getColumns().join(', ');
      r.correct = '(not readable without the Forms API)';
    } else if (type === T.FILE_UPLOAD) { r.type = 'File upload'; }
    rows.push(r);
  });
  return rows;
}

// ---------- helpers ----------
function formId_(link) {
  if (/forms\.gle\//.test(String(link))) throw new Error('This is a short link for students (forms.gle). Open the form for editing and copy that address instead: ' + link);
  const m = String(link).match(/\/forms\/d\/(?:e\/)?([a-zA-Z0-9_-]{20,})/);
  if (String(link).indexOf('/forms/d/e/') >= 0) throw new Error('This is the link for students (/d/e/…). Open the form for editing and copy that address instead: ' + link);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(String(link).trim())) return String(link).trim();
  throw new Error('Not a Google Form link: ' + link);
}

function sheetName_(title, n) {
  return (n + '. ' + String(title).replace(/[\[\]\*\?\/\\:]/g, ' ')).slice(0, 95);
}
