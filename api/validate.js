/**
 * Vercel Serverless Function: /api/validate
 * Strict validation engine for SEO & AI Visibility Baseline metrics.
 * Usage: POST /api/validate
 */

import { setCorsHeaders } from './crawl.js';

export function validateMetrics(body = {}) {
  const checks = [];
  let criticalCount = 0;

  const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

  const total = num(body.total);
  const brand = num(body.brand);
  const nonBrand = num(body.nonBrand);
  const aiVis = num(body.aiVisibility);
  const yoyPct = num(body.yoyChangePct);

  // 1. Keyword Total Reconciliation
  if (!Number.isNaN(total) && !Number.isNaN(brand) && !Number.isNaN(nonBrand)) {
    const sum = brand + nonBrand;
    const ok = sum === total;
    if (!ok) criticalCount++;
    checks.push({
      name: 'Keyword Total Reconciliation',
      severity: ok ? 'INFO' : 'CRITICAL',
      status: ok ? 'VERIFIED' : 'CONFLICT',
      expected: `Brand + Non-brand (${sum}) == Total (${total})`,
      actual: `Brand=${brand}, Non-brand=${nonBrand}, Total=${total}`,
      action: ok ? 'None' : 'Re-export from a single SEMrush report.'
    });
  } else {
    checks.push({
      name: 'Keyword Total Reconciliation',
      severity: 'WARNING',
      status: 'MISSING',
      expected: 'Total, Brand, and Non-brand values',
      actual: 'Incomplete input',
      action: 'Provide all three metrics to reconcile.'
    });
  }

  // 2. Rank Bucket Reconciliation (optional)
  if (body.rankBuckets && typeof body.rankBuckets === 'object') {
    const b1 = num(body.rankBuckets.r1_3);
    const b2 = num(body.rankBuckets.r4_10);
    const b3 = num(body.rankBuckets.r11_20);
    const b4 = num(body.rankBuckets.r21_100);
    if (![b1, b2, b3, b4, total].some(Number.isNaN)) {
      const bSum = b1 + b2 + b3 + b4;
      const ok = bSum === total;
      checks.push({
        name: 'Rank Bucket Reconciliation',
        severity: ok ? 'INFO' : 'WARNING',
        status: ok ? 'VERIFIED' : 'REVIEW REQUIRED',
        expected: `Buckets sum (${bSum}) == Total (${total})`,
        actual: `r1_3=${b1}, r4_10=${b2}, r11_20=${b3}, r21_100=${b4}`,
        action: ok ? 'None' : 'Verify multi-page table continuation.'
      });
    }
  }

  // 3. AI Visibility 30% Interim Target
  if (!Number.isNaN(aiVis)) {
    const meets = aiVis >= 30;
    checks.push({
      name: 'AI Visibility Interim Target',
      severity: 'INFO',
      status: 'VERIFIED',
      expected: '>= 30% interim target',
      actual: `${aiVis}% (${meets ? 'Meets — GREEN' : 'Below — ORANGE'})`,
      action: meets ? 'None' : 'Flag below 30% interim target on Slide 2 & Slide 8.'
    });
  }

  // 4. YoY Organic Traffic Trend Rule
  if (!Number.isNaN(yoyPct)) {
    let direction = 'flat';
    if (yoyPct > 5) direction = 'up';
    else if (yoyPct < -5) direction = 'down';
    checks.push({
      name: 'YoY Organic Trend Direction',
      severity: 'INFO',
      status: 'VERIFIED',
      expected: '> +5% up | < -5% down | else flat',
      actual: `${yoyPct}% -> ${direction}`,
      action: 'Use this label on Slide 3 headline.'
    });
  }

  // 5. Competitor Completeness Check (optional)
  if (Array.isArray(body.competitors)) {
    const expected = 3;
    const ok = body.competitors.filter(Boolean).length === expected;
    if (!ok) {
      checks.push({
        name: 'Competitor Set Completeness',
        severity: 'WARNING',
        status: 'MISSING',
        expected: '3 competitors for Slide 7 benchmark',
        actual: `${body.competitors.filter(Boolean).length} provided`,
        action: 'Add all 3 tracked Visibility Suite competitors.'
      });
    } else {
      checks.push({
        name: 'Competitor Set Completeness',
        severity: 'INFO',
        status: 'VERIFIED',
        expected: '3 competitors',
        actual: '3 provided',
        action: 'None'
      });
    }
  }

  return {
    ok: true,
    safeToGenerate: criticalCount === 0,
    criticalCount,
    checks
  };
}

export default async function handler(req, res) {
  setCorsHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST with a JSON body.' });
  }
  return res.status(200).json(validateMetrics(req.body || {}));
}
