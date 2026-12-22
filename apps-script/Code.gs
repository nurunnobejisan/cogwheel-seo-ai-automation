/**
 * SEO & AI Visibility Baseline Report Automation (v2.0 - Production Hardened)
 * 100% Free Semi-Auto Workflow:
 *   Google Drive PDFs -> Gemini Free API Extraction -> 14-Tab Google Sheets Review
 *   -> Strict Validation Engine -> Google Slides Population -> Final PDF Export
 */

const TABS = [
  { name: 'Dashboard', headers: ['Metric', 'Value', 'Status', 'Notes'] },
  { name: 'Client_Info', headers: ['Key', 'Value', 'Notes'] },
  { name: 'PDF_Inventory', headers: ['Filename', 'File ID', 'Identified Source', 'Reporting Period', 'Pages', 'Extraction Status', 'Data Quality', 'Last Processed', 'Raw JSON Notes'] },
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
    .createMenu('Report Automation')
    .addItem('1. Setup 14-Tab Workbook', 'setupWorkbook')
    .addItem('2. Inventory PDFs from Drive', 'inventoryPdfs')
    .addItem('3. Extract PDFs with Gemini (Free API)', 'extractPdfsWithGemini')
    .addItem('4. Run Strict Validation Checks', 'runValidationChecks')
    .addItem('5. Sync Slide_Content Placeholders', 'syncSlideContent')
    .addItem('6. Generate Baseline Report (Slides + PDF)', 'generateBaselineReport')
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
      ['MASTER_TEMPLATE_ID', '1wv4027VtcrWSAf3SCIzcG13V9nwLOmzm-fpw2CoUVy4', 'Placeholder-ready copy of the 14-slide template'],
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
      ['INCLUDE_APPENDIX_A3', 'FALSE', 'Set TRUE only if both Brand.com and Vanity exist'],
      ['REMOVE_TEAM_NOTES', 'TRUE', 'Removes [TEAM: ...] instructions in final copy']
    ];
    clientSheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
  }

  updateDashboard_('Workbook Setup', 'Ready', 'VERIFIED', '14 tabs initialized');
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

function updateDashboard_(metric, value, status, notes) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Dashboard');
  if (!sheet) return;
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === metric) {
      sheet.getRange(i + 1, 2, 1, 3).setValues([[value, status, notes]]);
      return;
    }
  }
  sheet.appendRow([metric, value, status, notes]);
}

/**
 * Step 2: Inventories all PDFs in the configured Google Drive folder (avoids duplicates).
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
  const existingIds = new Set(
    invSheet.getLastRow() > 1
      ? invSheet.getRange(2, 2, invSheet.getLastRow() - 1, 1).getValues().flat().map(String)
      : []
  );

  const now = new Date().toISOString();
  let added = 0;

  while (files.hasNext()) {
    const file = files.next();
    if (existingIds.has(file.getId())) continue;
    invSheet.appendRow([
      file.getName(),
      file.getId(),
      'REVIEW REQUIRED',
      '',
      '',
      'PENDING_EXTRACTION',
      'REVIEW REQUIRED',
      now,
      ''
    ]);
    added++;
  }

  updateDashboard_('PDF Inventory', added + ' new PDFs', 'VERIFIED', 'Checked folder ' + folderId);
  SpreadsheetApp.getUi().alert(`PDF Inventory updated! Added ${added} new PDF(s).`);
}

/**
 * Step 3: Extracts structured data from pending PDFs using Gemini Free Tier API.
 * Set GEMINI_API_KEY in Project Settings -> Script Properties.
 */
function extractPdfsWithGemini() {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    SpreadsheetApp.getUi().alert(
      'Missing GEMINI_API_KEY.\nGo to Project Settings -> Script Properties and add GEMINI_API_KEY (free from Google AI Studio).'
    );
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const invSheet = ss.getSheetByName('PDF_Inventory');
  if (invSheet.getLastRow() <= 1) {
    SpreadsheetApp.getUi().alert('No PDFs in PDF_Inventory. Run Step 2 first.');
    return;
  }

  const rows = invSheet.getRange(2, 1, invSheet.getLastRow() - 1, 9).getValues();
  let processed = 0;

  const promptText = [
    'Analyze this SEO/AI Visibility PDF report.',
    'Return ONLY valid JSON with these exact keys (use null if not present, NEVER invent or guess numbers):',
    '{',
    '  "identified_source": "string (e.g. SEMrush Organic Research, SEMrush Backlinks, Visibility Suite, GA4, GSC, Unknown)",',
    '  "reporting_period": "string or null",',
    '  "organic_trend": { "current_monthly_traffic": number|null, "yoy_prev_traffic": number|null, "yoy_change_pct": number|null },',
    '  "keywords": { "total": number|null, "brand": number|null, "non_brand": number|null, "rank_1_3": number|null, "rank_4_10": number|null, "rank_11_20": number|null, "rank_21_100": number|null },',
    '  "backlinks": { "referring_domains": number|null, "total_backlinks": number|null, "authority_score": number|null },',
    '  "competitors": [ { "hotel": "string", "est_traffic": number|null, "ranking_keywords": number|null, "top10_keywords": number|null, "referring_domains": number|null, "total_backlinks": number|null, "ai_visibility_pct": number|null, "is_client": boolean } ],',
    '  "ai_visibility": [ { "platform": "string", "visibility_pct": number|null, "mentions": number|null, "sentiment": "string|null" } ],',
    '  "share_of_voice": [ { "type": "comp_set|cited_domain", "name": "string", "value": number|null, "share_pct": number|null, "rank": number|null } ],',
    '  "notes": "short summary of data quality or unreadable tables"',
    '}'
  ].join('\n');

  rows.forEach((row, idx) => {
    const [filename, fileId, , , , status] = row;
    if (status === 'EXTRACTED' || !fileId) return;

    try {
      const pdfBlob = DriveApp.getFileById(String(fileId)).getBlob();
      const base64Pdf = Utilities.base64Encode(pdfBlob.getBytes());

      const payload = {
        contents: [{
          parts: [
            { text: promptText },
            { inline_data: { mime_type: 'application/pdf', data: base64Pdf } }
          ]
        }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
      };

      const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
      const res = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        headers: { 'x-goog-api-key': apiKey },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });

      if (res.getResponseCode() !== 200) {
        invSheet.getRange(idx + 2, 6, 1, 2).setValues([['EXTRACTION FAILED', 'REVIEW REQUIRED']]);
        invSheet.getRange(idx + 2, 9).setValue(`HTTP ${res.getResponseCode()}: ${res.getContentText().slice(0, 300)}`);
        return;
      }

      const json = JSON.parse(res.getContentText());
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const data = JSON.parse(rawText);

      // Update inventory row
      invSheet.getRange(idx + 2, 3).setValue(data.identified_source || 'Unknown');
      invSheet.getRange(idx + 2, 4).setValue(data.reporting_period || '');
      invSheet.getRange(idx + 2, 6, 1, 2).setValues([['EXTRACTED', 'REVIEW REQUIRED']]);
      invSheet.getRange(idx + 2, 8).setValue(new Date().toISOString());
      invSheet.getRange(idx + 2, 9).setValue(data.notes || '');

      // Organic trend summary
      if (data.organic_trend && data.organic_trend.current_monthly_traffic !== null) {
        const orgSheet = ss.getSheetByName('Organic_Data');
        orgSheet.appendRow([
          data.reporting_period || 'Current',
          data.organic_trend.current_monthly_traffic,
          data.organic_trend.current_monthly_traffic,
          data.keywords?.total ?? '',
          data.identified_source || 'AI Extract',
          filename,
          'AI Extract',
          'REVIEW REQUIRED'
        ]);
      }

      // Append extracted keyword summary rows (preserve original values)
      if (data.keywords) {
        const kwSheet = ss.getSheetByName('Keyword_Summary');
        const map = {
          'Total': data.keywords.total,
          'Brand': data.keywords.brand,
          'Non-brand': data.keywords.non_brand,
          'Rank #1-3': data.keywords.rank_1_3,
          'Rank #4-10': data.keywords.rank_4_10,
          'Rank #11-20': data.keywords.rank_11_20,
          'Rank #21-100': data.keywords.rank_21_100
        };
        Object.keys(map).forEach(k => {
          if (map[k] !== null && map[k] !== undefined) {
            kwSheet.appendRow([k, map[k], map[k], '', 'REVIEW REQUIRED', filename, 'AI Extract']);
          }
        });
      }

      // Backlink summary
      if (data.backlinks) {
        const blSheet = ss.getSheetByName('Backlink_Data');
        if (data.backlinks.referring_domains !== null && data.backlinks.referring_domains !== undefined) {
          blSheet.appendRow(['Referring Domains', data.backlinks.authority_score ?? '', 'Summary', data.backlinks.referring_domains, '', '', filename, 'AI Extract', 'REVIEW REQUIRED']);
        }
        if (data.backlinks.total_backlinks !== null && data.backlinks.total_backlinks !== undefined) {
          blSheet.appendRow(['Total Backlinks', data.backlinks.authority_score ?? '', 'Summary', data.backlinks.total_backlinks, '', '', filename, 'AI Extract', 'REVIEW REQUIRED']);
        }
      }

      // Competitors
      if (Array.isArray(data.competitors) && data.competitors.length > 0) {
        const compSheet = ss.getSheetByName('Competitor_Data');
        data.competitors.forEach(c => {
          if (!c.hotel) return;
          compSheet.appendRow([
            c.hotel,
            c.est_traffic ?? '',
            c.ranking_keywords ?? '',
            c.top10_keywords ?? '',
            c.referring_domains ?? '',
            c.total_backlinks ?? '',
            c.ai_visibility_pct ?? '',
            c.is_client ? 'TRUE' : 'FALSE',
            filename,
            'REVIEW REQUIRED'
          ]);
        });
      }

      // Append extracted AI visibility rows
      if (Array.isArray(data.ai_visibility) && data.ai_visibility.length > 0) {
        const aiSheet = ss.getSheetByName('AI_Visibility');
        data.ai_visibility.forEach(item => {
          if (!item.platform) return;
          const pct = item.visibility_pct;
          const vsTarget = (pct !== null && pct !== undefined) ? (pct >= 30 ? 'Meets' : 'Below') : 'MISSING';
          aiSheet.appendRow([item.platform, pct ?? '', item.mentions ?? '', item.sentiment ?? '', vsTarget, filename, 'AI Extract', 'REVIEW REQUIRED']);
        });
      }

      // Share of Voice & Cited Domains
      if (Array.isArray(data.share_of_voice) && data.share_of_voice.length > 0) {
        const sovSheet = ss.getSheetByName('Share_of_Voice');
        data.share_of_voice.forEach(s => {
          if (!s.name) return;
          sovSheet.appendRow([s.type || 'comp_set', s.name, s.value ?? '', s.share_pct ?? '', s.rank ?? '', filename, 'REVIEW REQUIRED']);
        });
      }

      processed++;
    } catch (e) {
      invSheet.getRange(idx + 2, 6, 1, 2).setValues([['EXTRACTION FAILED', 'REVIEW REQUIRED']]);
      invSheet.getRange(idx + 2, 9).setValue(String(e).slice(0, 300));
    }
  });

  updateDashboard_('PDF Extraction', `${processed} extracted`, 'REVIEW REQUIRED', 'Verify values before Step 4');
  SpreadsheetApp.getUi().alert(`Extraction finished! Processed ${processed} PDF(s). Please review extracted rows.`);
}

/**
 * Step 4: Strict validation engine (Keywords, Rank Buckets, AI 30% Target, Required Client Info).
 */
function runValidationChecks() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = getClientConfig_();
  const valSheet = ss.getSheetByName('Validation');
  if (valSheet.getLastRow() > 1) {
    valSheet.getRange(2, 1, valSheet.getLastRow() - 1, 6).clearContent();
  }

  const checks = [];
  let criticalCount = 0;

  // 1. Required Client_Info
  ['MASTER_TEMPLATE_ID', 'OUTPUT_FOLDER_ID', 'HOTEL_NAME', 'WEBSITE_URL', 'BASELINE_DATE'].forEach(key => {
    if (!cfg[key]) {
      criticalCount++;
      checks.push([`Client_Info: ${key}`, 'CRITICAL', 'MISSING', 'Non-empty value required', '(blank)', `Fill ${key} in Client_Info`]);
    }
  });

  // 2. Keyword totals & rank buckets
  const kwSumRows = ss.getSheetByName('Keyword_Summary').getDataRange().getValues().slice(1);
  const kwMap = {};
  kwSumRows.forEach(r => {
    if (r[0]) kwMap[String(r[0]).trim().toLowerCase()] = Number(r[2] !== '' ? r[2] : r[1]);
  });

  if (!isNaN(kwMap['total']) && !isNaN(kwMap['brand']) && !isNaN(kwMap['non-brand'])) {
    const sum = kwMap['brand'] + kwMap['non-brand'];
    const ok = sum === kwMap['total'];
    if (!ok) criticalCount++;
    checks.push([
      'Keyword Total Reconciliation',
      ok ? 'INFO' : 'CRITICAL',
      ok ? 'VERIFIED' : 'CONFLICT',
      `Brand + Non-brand (${sum}) == Total (${kwMap['total']})`,
      `Brand: ${kwMap['brand']}, Non-brand: ${kwMap['non-brand']}, Total: ${kwMap['total']}`,
      ok ? 'None' : 'Re-export from single SEMrush report'
    ]);
  } else {
    checks.push(['Keyword Total Reconciliation', 'WARNING', 'MISSING', 'Total, Brand, Non-brand required', 'Incomplete values', 'Fill Keyword_Summary']);
  }

  const bKeys = ['rank #1-3', 'rank #4-10', 'rank #11-20', 'rank #21-100'];
  if (bKeys.every(k => !isNaN(kwMap[k])) && !isNaN(kwMap['total'])) {
    const bSum = bKeys.reduce((acc, k) => acc + kwMap[k], 0);
    const ok = bSum === kwMap['total'];
    checks.push([
      'Rank Bucket Reconciliation',
      ok ? 'INFO' : 'WARNING',
      ok ? 'VERIFIED' : 'REVIEW REQUIRED',
      `Buckets sum (${bSum}) == Total (${kwMap['total']})`,
      `Sum: ${bSum}`,
      ok ? 'None' : 'Check multi-page export continuation'
    ]);
  }

  // 3. AI Visibility 30% Target Check
  const aiRows = ss.getSheetByName('AI_Visibility').getDataRange().getValues().slice(1);
  aiRows.forEach(r => {
    if (!r[0]) return;
    const vis = parseFloat(r[1]);
    if (!isNaN(vis)) {
      const targetStatus = vis >= 30 ? 'Meets' : 'Below';
      checks.push([`AI Target Check (${r[0]})`, 'INFO', 'VERIFIED', '>= 30% interim target', `${vis}% (${targetStatus})`, 'None']);
    }
  });

  if (checks.length > 0) {
    valSheet.getRange(2, 1, checks.length, 6).setValues(checks);
  }

  updateDashboard_(
    'Validation Status',
    `${criticalCount} critical, ${checks.length} total checks`,
    criticalCount === 0 ? 'VERIFIED' : 'CONFLICT',
    criticalCount === 0 ? 'Safe to generate report' : 'Fix CRITICAL issues before delivery'
  );

  SpreadsheetApp.getUi().alert(`Validation complete!\nTotal checks: ${checks.length}\nCritical errors: ${criticalCount}`);
}

/**
 * Step 5: Syncs key Client_Info & Keyword_Summary values into Slide_Content placeholders.
 */
function syncSlideContent() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = getClientConfig_();
  const slideSheet = ss.getSheetByName('Slide_Content');

  const entries = [
    ['Slide 1', '{{HOTEL_NAME}}', cfg.HOTEL_NAME || '', 'Text', cfg.HOTEL_NAME ? 'VERIFIED' : 'MISSING'],
    ['Slide 1', '{{WEBSITE_URL}}', cfg.WEBSITE_URL || '', 'URL', cfg.WEBSITE_URL ? 'VERIFIED' : 'MISSING'],
    ['Slide 1', '{{SITE_TYPE}}', cfg.SITE_TYPE || '', 'Text', cfg.SITE_TYPE ? 'VERIFIED' : 'MISSING'],
    ['Slide 1', '{{BASELINE_DATE}}', cfg.BASELINE_DATE || '', 'Date', cfg.BASELINE_DATE ? 'VERIFIED' : 'MISSING']
  ];

  const kwSumRows = ss.getSheetByName('Keyword_Summary').getDataRange().getValues().slice(1);
  const kwMap = {};
  kwSumRows.forEach(r => {
    if (r[0]) kwMap[String(r[0]).trim().toLowerCase()] = r[2] !== '' ? r[2] : r[1];
  });

  if (kwMap['total'] !== undefined) entries.push(['Slide 2/4', '{{TOTAL_KW}}', kwMap['total'], 'Integer', 'VERIFIED']);
  if (kwMap['brand'] !== undefined) entries.push(['Slide 2/4', '{{BRAND_KW}}', kwMap['brand'], 'Integer', 'VERIFIED']);
  if (kwMap['non-brand'] !== undefined) entries.push(['Slide 2/4', '{{NON_BRAND_KW}}', kwMap['non-brand'], 'Integer', 'VERIFIED']);
  if (kwMap['rank #1-3'] !== undefined) entries.push(['Slide 4', '{{RANK_1_3}}', kwMap['rank #1-3'], 'Integer', 'VERIFIED']);
  if (kwMap['rank #4-10'] !== undefined) entries.push(['Slide 4', '{{RANK_4_10}}', kwMap['rank #4-10'], 'Integer', 'VERIFIED']);
  if (kwMap['rank #11-20'] !== undefined) entries.push(['Slide 4', '{{RANK_11_20}}', kwMap['rank #11-20'], 'Integer', 'VERIFIED']);
  if (kwMap['rank #21-100'] !== undefined) entries.push(['Slide 4', '{{RANK_21_100}}', kwMap['rank #21-100'], 'Integer', 'VERIFIED']);

  if (slideSheet.getLastRow() > 1) {
    slideSheet.getRange(2, 1, slideSheet.getLastRow() - 1, 5).clearContent();
  }
  slideSheet.getRange(2, 1, entries.length, 5).setValues(entries);

  updateDashboard_('Slide_Content Sync', `${entries.length} tokens`, 'VERIFIED', 'Ready for report generation');
  SpreadsheetApp.getUi().alert(`Synced ${entries.length} placeholders into Slide_Content.`);
}

/**
 * Step 6: Copies Master Template, replaces {{PLACEHOLDER}} tokens, hides optional slides, exports PDF.
 */
function generateBaselineReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = getClientConfig_();
  const ui = SpreadsheetApp.getUi();

  if (!cfg.MASTER_TEMPLATE_ID || !cfg.OUTPUT_FOLDER_ID || !cfg.HOTEL_NAME) {
    ui.alert('Set MASTER_TEMPLATE_ID, OUTPUT_FOLDER_ID, and HOTEL_NAME in Client_Info.');
    return;
  }

  // Always run a fresh validation check against current sheet data
  runValidationChecks();

  // Block final generation if critical validation errors exist (explicit user choice for DRAFT)
  const valRows = ss.getSheetByName('Validation').getDataRange().getValues().slice(1);
  const criticals = valRows.filter(r => r[1] === 'CRITICAL' && (r[2] === 'CONFLICT' || r[2] === 'MISSING'));
  const isDraft = criticals.length > 0;
  if (isDraft) {
    const resp = ui.alert(
      'Critical Validation Issues Found',
      `There are ${criticals.length} CRITICAL validation issue(s). Generate a DRAFT copy anyway? (Final status will NOT be marked VERIFIED.)`,
      ui.ButtonSet.YES_NO
    );
    if (resp !== ui.Button.YES) return;
  }

  const copyName = `${isDraft ? '[DRAFT] ' : ''}${cfg.HOTEL_NAME} - SEO & AI Visibility Baseline (${cfg.BASELINE_DATE || 'Draft'})`;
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

  // Hide optional slides only when template matches the documented 14-slide order
  const slides = pres.getSlides();
  if (slides.length === 14) {
    if (String(cfg.INCLUDE_SLIDE_10).toUpperCase() === 'FALSE') {
      slides[9].setSkipped(true);
    }
    if (String(cfg.INCLUDE_APPENDIX_A3).toUpperCase() === 'FALSE') {
      slides[13].setSkipped(true);
    }
  }

  // Auto-clean internal [TEAM: ...] instructions on final client-facing copy
  if (String(cfg.REMOVE_TEAM_NOTES).toUpperCase() === 'TRUE') {
    slides.forEach(slide => {
      slide.getShapes().forEach(shape => {
        try {
          const textRange = shape.getText();
          const txt = textRange.asString();
          if (txt && txt.indexOf('[TEAM:') !== -1) {
            shape.remove();
          }
        } catch (e) {
          // Ignore shapes without text
        }
      });
    });
  }

  const leftoverTokens = findLeftoverTokens_(pres);
  pres.saveAndClose();

  const pdfBlob = DriveApp.getFileById(copyFile.getId()).getAs(MimeType.PDF).setName(`${copyName}.pdf`);
  const pdfFile = outputFolder.createFile(pdfBlob);
  const runStatus = isDraft ? 'DRAFT_WITH_WARNINGS' : (leftoverTokens.length > 0 ? 'REVIEW REQUIRED' : 'VERIFIED');

  ss.getSheetByName('Generation_Log').appendRow([
    new Date().toISOString(),
    'GENERATE_REPORT',
    copyFile.getUrl(),
    pdfFile.getUrl(),
    runStatus,
    `Generated ${copyName}${leftoverTokens.length ? ' | Leftover tokens: ' + leftoverTokens.join(', ') : ''}`
  ]);

  updateDashboard_(
    'Last Generated Report',
    copyFile.getUrl(),
    runStatus,
    leftoverTokens.length ? `Leftover tokens: ${leftoverTokens.length}` : pdfFile.getUrl()
  );
  ui.alert(
    `Report generated! (${runStatus})\n\nSlides: ${copyFile.getUrl()}\nPDF: ${pdfFile.getUrl()}` +
    (leftoverTokens.length ? `\n\nLeftover placeholders (${leftoverTokens.length}): ${leftoverTokens.join(', ')}` : '')
  );
}

/**
 * Scans a presentation for any unreplaced {{PLACEHOLDER}} tokens.
 */
function findLeftoverTokens_(pres) {
  const found = new Set();
  pres.getSlides().forEach(slide => {
    slide.getShapes().forEach(shape => {
      try {
        const txt = shape.getText().asString();
        const matches = txt.match(/\{\{[^}]+\}\}/g);
        if (matches) matches.forEach(m => found.add(m));
      } catch (e) {
        // Ignore shapes without text
      }
    });
  });
  return Array.from(found);
}

/**
 * Web App Endpoint (doPost): connects the Vercel UI ("Generate New Copy")
 * directly to Google Slides so a new copy is created from the pasted Template URL.
 * Deploy via Apps Script: Deploy -> New deployment -> Web app.
 */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const templateId = String(body.templateId || '').trim();
    if (!templateId) {
      return jsonResponse_({ ok: false, error: 'Missing required field: templateId' });
    }

    const clientName = String(body.clientName || 'Untitled Client').trim();
    const baselineDate = String(body.baselineDate || new Date().toISOString().slice(0, 10)).trim();
    const copyTitle = String(body.newCopyTitle || `${clientName} — Baseline Report (${baselineDate})`).trim();

    const cfg = getClientConfig_();
    const templateFile = DriveApp.getFileById(templateId);
    const copyFile = cfg.OUTPUT_FOLDER_ID
      ? templateFile.makeCopy(copyTitle, DriveApp.getFolderById(cfg.OUTPUT_FOLDER_ID))
      : templateFile.makeCopy(copyTitle);

    const pres = SlidesApp.openById(copyFile.getId());
    pres.replaceAllText('{{HOTEL_NAME}}', clientName);
    pres.replaceAllText('{{BASELINE_DATE}}', baselineDate);

    // Optional explicit replacements object from UI/API callers
    if (body.replacements && typeof body.replacements === 'object') {
      Object.keys(body.replacements).forEach(token => {
        pres.replaceAllText(token, String(body.replacements[token] ?? ''));
      });
    }

    const leftoverTokens = findLeftoverTokens_(pres);
    pres.saveAndClose();

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const logSheet = ss.getSheetByName('Generation_Log');
    if (logSheet) {
      logSheet.appendRow([
        new Date().toISOString(),
        'WEBAPP_NEW_COPY',
        copyFile.getUrl(),
        '',
        leftoverTokens.length > 0 ? 'REVIEW REQUIRED' : 'DRAFT_CREATED',
        `Template: ${templateId} | Leftover tokens: ${leftoverTokens.length}`
      ]);
    }

    return jsonResponse_({
      ok: true,
      copyTitle,
      slidesUrl: copyFile.getUrl(),
      slidesId: copyFile.getId(),
      leftoverTokens,
      status: leftoverTokens.length > 0 ? 'REVIEW REQUIRED' : 'DRAFT_CREATED'
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
