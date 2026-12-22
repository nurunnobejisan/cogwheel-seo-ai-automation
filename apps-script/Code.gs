/**
 * Cogwheel Marketing — SEO & AI Visibility Baseline Report Automation
 * 100% Free Semi-Auto Workflow: Google Drive PDFs -> Google Sheets Review -> Google Slides + PDF
 */

const TABS = [
  { name: 'Dashboard', headers: ['Metric', 'Value', 'Status', 'Notes'] },
  { name: 'Client_Info', headers: ['Key', 'Value', 'Notes'] },
  { name: 'PDF_Inventory', headers: ['Filename', 'File ID', 'Identified Source', 'Reporting Period', 'Pages', 'Extraction Status', 'Data Quality', 'Last Processed'] },
  { name: 'Organic_Data', headers: ['Month', 'Original Value', 'Cleaned Value', 'Ranking Keywords', 'Source', 'Source Doc', 'Source Page', 'Status'] },
  { name: 'Keyword_Data', headers: ['Keyword', 'Monthly Searches', 'Position', 'Ranking Page', 'Brand/Non-Brand', 'Include Top10', 'Source Doc', 'Source Page', 'Status'] },
  { name: 'Keyword_Summary', headers: ['Metric', 'Original Value', 'Cleaned Value', 'Calculated Value', 'Validation Status', 'Source Doc', 'Source Page'] },
  { name: 'Backlink_Data', headers: ['Metric/Domain', 'Authority Score', 'Category', 'Count', 'First Seen', 'Last Seen', 'Source Doc', 'Source Page', 'Status'] },
  { name: 'Competitor_Data', headers: ['Hotel', 'Est. Traffic/Mo', 'Ranking Keywords', 'Top-10 Keywords', 'Referring Domains', 'Total Backlinks', 'AI Visibility %', 'Is Client', 'Source Doc', 'Status'] },
  { name: 'AI_Visibility', headers: ['Platform', 'Visibility %', 'Mentions', 'Sentiment', 'vs 30% Target', 'Source Doc', 'Source Page', 'Status'] },
  { name: 'Prompt_Data', headers: ['Topic', 'Prompt Text', 'Prompt Count', 'Visibility %', 'Source Doc', 'Source Page', 'Status'] },
  { name: 'Share_of_Voice', headers: ['Type', 'Name/Domain', 'Value/Citations', 'Share %', 'Rank', 'Source Doc', 'Status'] },
  { name: 'Validation', headers: ['Check Name', 'Severity', 'Status', 'Expected / Rule', 'Actual', 'Action Needed'] },
  { name: 'Slide_Content', headers: ['Slide', 'Placeholder', 'Value', 'Format Rule', 'Status'] },
  { name: 'Generation_Log', headers: ['Timestamp', 'Action', 'Output Slides URL', 'Output PDF URL', 'Status', 'Details'] }
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Cogwheel Automation')
    .addItem('1. Setup 14-Tab Workbook', 'setupWorkbook')
    .addItem('2. Inventory PDFs from Drive', 'inventoryPdfs')
    .addItem('3. Run Validation Checks', 'runValidationChecks')
    .addItem('4. Generate Baseline Report', 'generateBaselineReport')
    .addToUi();
}

/**
 * Step 1: Creates all 14 tabs with structured headers and starter Client_Info keys.
 */
function setupWorkbook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  TABS.forEach(tab => {
    let sheet = ss.getSheetByName(tab.name);
    if (!sheet) {
      sheet = ss.insertSheet(tab.name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, tab.headers.length).setValues([tab.headers]);
      sheet.getRange(1, 1, 1, tab.headers.length)
        .setFontWeight('bold')
        .setBackground('#1E2761')
        .setFontColor('#FFFFFF');
      sheet.setFrozenRows(1);
    }
  });

  const clientSheet = ss.getSheetByName('Client_Info');
  if (clientSheet.getLastRow() === 1) {
    const defaults = [
      ['MASTER_TEMPLATE_ID', '19IvnNeoqFvyUl_hTrhfDJ9mYlhG1td8cYtS7caHa8sU', 'Original Google Slides template ID'],
      ['INPUT_PDF_FOLDER_ID', '', 'Google Drive folder ID with client PDFs'],
      ['OUTPUT_FOLDER_ID', '', 'Google Drive folder ID for generated Slides & PDF'],
      ['HOTEL_NAME', '', 'Client / Hotel Name'],
      ['WEBSITE_URL', '', 'Primary Website URL or folder'],
      ['SITE_TYPE', '', 'Brand.com · [Brand] / Vanity / Independent'],
      ['BASELINE_DATE', '', 'Month DD, YYYY'],
      ['COMPETITOR_1', '', 'Tracked in Visibility Suite'],
      ['COMPETITOR_2', '', 'Tracked in Visibility Suite'],
      ['COMPETITOR_3', '', 'Tracked in Visibility Suite'],
      ['INCLUDE_SLIDE_10', 'TRUE', 'Set FALSE to hide optional Share of Voice slide'],
      ['INCLUDE_APPENDIX_A3', 'FALSE', 'Set TRUE only if both Brand.com and Vanity exist']
    ];
    clientSheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
  }

  SpreadsheetApp.getUi().alert('14-Tab Master Workbook is ready! Fill Client_Info next.');
}

function getClientConfig_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Client_Info');
  const rows = sheet.getDataRange().getValues().slice(1);
  const cfg = {};
  rows.forEach(r => {
    if (r[0]) cfg[String(r[0]).trim()] = String(r[1] || '').trim();
  });
  return cfg;
}

/**
 * Step 2: Inventories all PDFs in the configured Google Drive folder.
 */
function inventoryPdfs() {
  const cfg = getClientConfig_();
  const folderId = cfg.INPUT_PDF_FOLDER_ID;
  if (!folderId) {
    SpreadsheetApp.getUi().alert('Please set INPUT_PDF_FOLDER_ID in Client_Info first.');
    return;
  }

  const folder = DriveApp.getFolderById(folderId);
  const files = folder.getFilesByType(MimeType.PDF);
  const invSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PDF_Inventory');
  const now = new Date().toISOString();

  while (files.hasNext()) {
    const file = files.next();
    invSheet.appendRow([
      file.getName(),
      file.getId(),
      'REVIEW REQUIRED',
      '',
      '',
      'PENDING_EXTRACTION',
      'REVIEW REQUIRED',
      now
    ]);
  }

  SpreadsheetApp.getUi().alert('PDF Inventory updated! Review PDF_Inventory tab.');
}

/**
 * Step 3: Validates Keyword totals and AI Visibility 30% interim target.
 */
function runValidationChecks() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const valSheet = ss.getSheetByName('Validation');
  if (valSheet.getLastRow() > 1) {
    valSheet.getRange(2, 1, valSheet.getLastRow() - 1, 6).clearContent();
  }

  const checks = [];
  const kwSumRows = ss.getSheetByName('Keyword_Summary').getDataRange().getValues().slice(1);
  const kwMap = {};
  kwSumRows.forEach(r => {
    if (r[0]) kwMap[String(r[0]).trim().toLowerCase()] = Number(r[2] !== '' ? r[2] : r[1]);
  });

  if (!isNaN(kwMap['total']) && !isNaN(kwMap['brand']) && !isNaN(kwMap['non-brand'])) {
    const sum = kwMap['brand'] + kwMap['non-brand'];
    const ok = sum === kwMap['total'];
    checks.push([
      'Keyword Total Reconciliation',
      ok ? 'INFO' : 'CRITICAL',
      ok ? 'VERIFIED' : 'CONFLICT',
      `Brand + Non-brand (${sum}) == Total (${kwMap['total']})`,
      `Brand: ${kwMap['brand']}, Non-brand: ${kwMap['non-brand']}, Total: ${kwMap['total']}`,
      ok ? 'None' : 'Re-export from single SEMrush report'
    ]);
  } else {
    checks.push([
      'Keyword Total Reconciliation',
      'WARNING',
      'MISSING',
      'Total, Brand, Non-brand required',
      'Incomplete values in Keyword_Summary',
      'Fill Keyword_Summary before generating'
    ]);
  }

  const aiRows = ss.getSheetByName('AI_Visibility').getDataRange().getValues().slice(1);
  aiRows.forEach(r => {
    if (!r[0]) return;
    const vis = parseFloat(r[1]);
    if (!isNaN(vis)) {
      const targetStatus = vis >= 30 ? 'Meets' : 'Below';
      checks.push([
        `AI Target Check (${r[0]})`,
        'INFO',
        'VERIFIED',
        '>= 30% interim target',
        `${vis}% (${targetStatus})`,
        'None'
      ]);
    }
  });

  if (checks.length > 0) {
    valSheet.getRange(2, 1, checks.length, 6).setValues(checks);
  }
  SpreadsheetApp.getUi().alert(`Validation complete: ${checks.length} checks logged in Validation tab.`);
}

/**
 * Step 4: Copies Master Template, replaces {{PLACEHOLDER}} tokens from Slide_Content, exports PDF.
 */
function generateBaselineReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = getClientConfig_();
  if (!cfg.MASTER_TEMPLATE_ID || !cfg.OUTPUT_FOLDER_ID || !cfg.HOTEL_NAME) {
    SpreadsheetApp.getUi().alert('Set MASTER_TEMPLATE_ID, OUTPUT_FOLDER_ID, and HOTEL_NAME in Client_Info.');
    return;
  }

  const copyName = `${cfg.HOTEL_NAME} - SEO & AI Visibility Baseline (${cfg.BASELINE_DATE || 'Draft'})`;
  const outputFolder = DriveApp.getFolderById(cfg.OUTPUT_FOLDER_ID);
  const copyFile = DriveApp.getFileById(cfg.MASTER_TEMPLATE_ID).makeCopy(copyName, outputFolder);
  const pres = SlidesApp.openById(copyFile.getId());

  const slideContentRows = ss.getSheetByName('Slide_Content').getDataRange().getValues().slice(1);
  slideContentRows.forEach(row => {
    const token = String(row[1] || '').trim();
    const val = String(row[2] !== undefined ? row[2] : '');
    if (token) {
      pres.replaceAllText(token, val);
    }
  });

  pres.saveAndClose();

  const pdfBlob = DriveApp.getFileById(copyFile.getId()).getAs(MimeType.PDF).setName(`${copyName}.pdf`);
  const pdfFile = outputFolder.createFile(pdfBlob);

  ss.getSheetByName('Generation_Log').appendRow([
    new Date().toISOString(),
    'GENERATE_REPORT',
    copyFile.getUrl(),
    pdfFile.getUrl(),
    'VERIFIED',
    `Generated ${copyName}`
  ]);

  SpreadsheetApp.getUi().alert(`Report generated!\nSlides: ${copyFile.getUrl()}\nPDF: ${pdfFile.getUrl()}`);
}
