/**
 * 微光星球 Google 試算表公開資料 API
 * 只回傳「網站公開」欄位已勾選的六類幸福文字，不回傳姓名、Email 或其他欄位。
 */
const SPREADSHEET_ID = '1PDZiuJiU0pFEu50Nmiq3pDWKEH-RGx9kjZKWe9q_otI';
const SOURCE_SHEET_GID = 1681027082;
const APPROVAL_HEADER = '網站公開';

const FIELD_HEADERS = {
  '幸福時刻': ['你覺得幸福是甚麼？', '你覺得幸福是什麼？'],
  '看見': ['看到會很幸福的是甚麼？', '看到會很幸福的是什麼？'],
  '聽見': ['聽到會很幸福的是甚麼？', '聽到會很幸福的是什麼？'],
  '聞到': ['聞到會很幸福的是甚麼？', '聞到會很幸福的是什麼？'],
  '嚐到': ['吃到會很幸福的是甚麼？', '吃到會很幸福的是什麼？'],
  '摸到': ['摸到會很幸福的是甚麼？', '摸到會很幸福的是什麼？']
};

/**
 * 第一次設定時，在指定的表單回覆工作表最右側新增「網站公開」核准欄，
 * 並將整欄設定為核取方塊。空白／未勾選代表不公開。
 */
function setupLittleLight() {
  const sheet = getSourceSheet_();
  let lastColumn = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  let approvalIndex = headers.findIndex(value => normalizeHeader_(value) === normalizeHeader_(APPROVAL_HEADER));

  if (approvalIndex === -1) {
    approvalIndex = lastColumn;
    sheet.getRange(1, approvalIndex + 1).setValue(APPROVAL_HEADER);
  }

  sheet.getRange(1, approvalIndex + 1)
    .setNote('勾選代表同意將此列六種幸福回答公開顯示於「微光星球」。請先確認內容不含姓名、電話、帳號或其他可識別個人資訊。');

  const rowsToFormat = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, approvalIndex + 1, rowsToFormat, 1).insertCheckboxes();

  SpreadsheetApp.getUi().alert(
    '微光星球核准欄已設定完成！\n請檢查每筆學生回答，只有適合公開的列才勾選「網站公開」。'
  );
}

/** 網站讀取入口。支援 JSONP（網站跨網域讀取）及純 JSON（方便測試）。 */
function doGet(e) {
  const callback = e && e.parameter ? String(e.parameter.callback || '') : '';
  if (callback && !/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return jsonOutput_({ ok: false, message: 'Invalid callback.' });
  }

  try {
    const sheet = getSourceSheet_();
    const values = sheet.getDataRange().getValues();
    if (!values || values.length < 2) {
      return respond_({ ok: true, updatedAt: new Date().toISOString(), data: emptyData_() }, callback);
    }

    const headers = values[0].map(normalizeHeader_);
    const approvalIndex = headers.indexOf(normalizeHeader_(APPROVAL_HEADER));
    if (approvalIndex === -1) {
      throw new Error('找不到「網站公開」欄，請先在 Apps Script 執行 setupLittleLight()。');
    }

    const columnIndexes = {};
    Object.keys(FIELD_HEADERS).forEach(category => {
      const aliases = FIELD_HEADERS[category].map(normalizeHeader_);
      columnIndexes[category] = headers.findIndex(header => aliases.indexOf(header) !== -1);
      if (columnIndexes[category] === -1) {
        throw new Error('找不到「' + FIELD_HEADERS[category][0] + '」欄位，請確認表單欄位標題。');
      }
    });

    const data = emptyData_();
    const seen = {};
    Object.keys(data).forEach(category => { seen[category] = {}; });

    for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
      const row = values[rowIndex];
      if (!isApproved_(row[approvalIndex])) continue;

      Object.keys(FIELD_HEADERS).forEach(category => {
        const text = cleanAnswer_(row[columnIndexes[category]]);
        if (!text) return;

        // 完全相同或只差空白／常見標點的內容只顯示一次。
        const key = text.toLocaleLowerCase().replace(/[\s，。！？、,.!?；;：:“”‘’「」『』]/g, '');
        if (!key || seen[category][key]) return;
        seen[category][key] = true;
        data[category].push(text);
      });
    }

    return respond_({
      ok: true,
      updatedAt: new Date().toISOString(),
      data: data
    }, callback);
  } catch (error) {
    return respond_({
      ok: false,
      message: String(error && error.message ? error.message : error)
    }, callback);
  }
}

function getSourceSheet_() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = spreadsheet.getSheets().find(item => item.getSheetId() === SOURCE_SHEET_GID);
  if (!sheet) {
    throw new Error('找不到 gid=' + SOURCE_SHEET_GID + ' 的工作表，請確認試算表分頁。');
  }
  return sheet;
}

function normalizeHeader_(value) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, '')
    .replace(/[？?]/g, '')
    .replace(/什麼/g, '甚麼');
}

function cleanAnswer_(value) {
  if (value == null) return '';
  return String(value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

function isApproved_(value) {
  if (value === true) return true;
  const normalized = String(value == null ? '' : value).trim().toUpperCase();
  return normalized === 'TRUE' || normalized === '是' || normalized === '公開';
}

function emptyData_() {
  return {
    '幸福時刻': [],
    '看見': [],
    '聽見': [],
    '聞到': [],
    '嚐到': [],
    '摸到': []
  };
}

function respond_(payload, callback) {
  if (callback) {
    // 避免學生文字中的 HTML／特殊行分隔字元影響 JSONP 輸出。
    const serialized = JSON.stringify(payload)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    return ContentService.createTextOutput(callback + '(' + serialized + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return jsonOutput_(payload);
}

function jsonOutput_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
