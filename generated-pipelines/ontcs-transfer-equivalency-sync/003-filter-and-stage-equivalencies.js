/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Inputs:
 *   - payload.ontcsEquivalencies: Raw ONTCS equivalency data array
 *   - context.syncConfig: Validated configuration from 001-validate-inputs
 *
 * Outputs:
 *   - context.stagedEquivalencies: Filtered and staged ONTCS equivalencies
 *   - context.ontcsReturnedIds: All returned ONTCS IDs (full mode only)
 *   - context.syncReport: Report with counts, issues, and partial window info
 *   - payload: Replaced with counts and partial window (drops 20MB raw response)
 *
 * Filters ONTCS equivalencies by partial window (if applicable), validates data integrity,
 * and stages records for processing. Drops the large raw response to reduce payload size.
 */

function transform(message, context) {
  const config = context && context.syncConfig;
  if (!config) {
    throw new Error('syncConfig is missing; run 001-validate-inputs first');
  }

  function setContext(key, value) {
    if (typeof context.set === 'function') {
      context.set(key, value);
    } else {
      context[key] = value;
    }
  }

  const MAX_ISSUES = 500;
  const report = {
    syncMode: config.syncMode,
    dryRun: config.dryRun,
    initLimit: config.initLimit,
    counts: {},
    issueCounts: {},
    issues: [],
    issuesTruncated: false
  };
  function issue(reason, tcsId, detail) {
    report.issueCounts[reason] = (report.issueCounts[reason] || 0) + 1;
    if (report.issues.length < MAX_ISSUES) {
      report.issues.push({ stage: 'ontcs', reason, tcsId: tcsId == null ? null : tcsId, detail: detail || '' });
    } else {
      report.issuesTruncated = true;
    }
  }

  let rows = message.payload && message.payload.ontcsEquivalencies;
  if (typeof rows === 'string') {
    try {
      rows = JSON.parse(rows);
    } catch (e) {
      throw new Error('ONTCS response is not valid JSON');
    }
  }
  if (!Array.isArray(rows)) {
    throw new Error('ONTCS response is missing or is not an array of equivalencies');
  }

  function datePartsIn(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type).value;
    return get('year') + get('month') + get('day');
  }

  let cutoff = null;
  let windowTimeZone = config.timeZone;
  if (config.syncMode === 'partial') {
    // publishDate has day precision, so include the whole calendar day containing (asOf - lookback).
    const start = new Date(new Date(config.asOf).getTime() - config.lookbackHours * 3600000);
    try {
      cutoff = datePartsIn(start, config.timeZone);
    } catch (e) {
      windowTimeZone = 'UTC';
      cutoff = start.toISOString().slice(0, 10).replace(/-/g, '');
    }
  }

  const isoDate = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  // Sending institutions use codes such as AP/ADMS or 8-letter subjects; these values are
  // never interpolated into templates. Receiving courses must match home-institution codes.
  const patterns = {
    sending: { subject: /^[A-Za-z0-9&\/ .-]{1,12}$/, number: /^[A-Za-z0-9.\/-]{1,10}$/ },
    receiving: { subject: /^[A-Za-z0-9]{1,7}$/, number: /^[A-Za-z0-9]{1,7}$/ }
  };

  function course(raw, tcsId, side) {
    if (!raw || !patterns[side].subject.test(String(raw.subjectCode || '')) ||
        !patterns[side].number.test(String(raw.courseNumber || ''))) {
      issue(side + 'CourseInvalid', tcsId, raw && raw.presentation);
      return null;
    }
    const credit = raw.courseCreditValue;
    if (credit != null && (typeof credit !== 'number' || !isFinite(credit) || credit < 0)) {
      issue(side + 'CreditInvalid', tcsId, raw.presentation);
      return null;
    }
    return {
      subjectCode: String(raw.subjectCode).toUpperCase(),
      courseNumber: String(raw.courseNumber).toUpperCase(),
      title: typeof raw.courseTitle === 'string' ? raw.courseTitle.trim() : '',
      credit: credit == null ? null : credit,
      presentation: raw.presentation || ''
    };
  }

  let outsideWindow = 0;
  const seen = new Set();
  const staged = [];
  for (const row of rows) {
    const tcsId = row && row.id;
    if (!row || !Number.isInteger(tcsId) || tcsId <= 0) {
      issue('tcsIdInvalid', null, row && row.detail);
      continue;
    }
    if (seen.has(tcsId)) {
      issue('tcsIdDuplicate', tcsId, row.detail);
      continue;
    }
    seen.add(tcsId);

    if (config.syncMode === 'partial') {
      const publishDate = String(row.publishDate == null ? '' : row.publishDate);
      if (!/^\d{8}$/.test(publishDate)) {
        issue('publishDateInvalid', tcsId, publishDate);
        continue;
      }
      if (publishDate < cutoff) {
        outsideWindow++;
        continue;
      }
    }
    if (String(row.rcvrInstitutionId) !== config.ontcsInstitutionId) {
      issue('receivingInstitutionMismatch', tcsId, String(row.rcvrInstitutionId));
      continue;
    }
    if (!Number.isInteger(row.sndrInstitutionId) ||
        !/^[A-Za-z0-9_-]{1,20}$/.test(String(row.sndrInstitutionCode || ''))) {
      issue('sendingInstitutionInvalid', tcsId, row.sndrInstitutionName);
      continue;
    }
    if (!isoDate.test(String(row.startDate || ''))) {
      issue('startDateInvalid', tcsId, String(row.startDate));
      continue;
    }
    if (row.endDate != null && row.endDate !== '' && !isoDate.test(String(row.endDate))) {
      issue('endDateInvalid', tcsId, String(row.endDate));
      continue;
    }
    if (!Array.isArray(row.sndrCourses) || !row.sndrCourses.length ||
        !Array.isArray(row.rcvrCourses) || !row.rcvrCourses.length) {
      issue('coursesMissing', tcsId, row.detail);
      continue;
    }
    const sndrCourses = row.sndrCourses.map((c) => course(c, tcsId, 'sending'));
    const rcvrCourses = row.rcvrCourses.map((c) => course(c, tcsId, 'receiving'));
    if (sndrCourses.includes(null) || rcvrCourses.includes(null)) {
      continue;
    }

    staged.push({
      tcsId,
      publishDate: row.publishDate == null ? null : String(row.publishDate),
      startDate: row.startDate,
      endDate: row.endDate || null,
      sndrInstitutionId: row.sndrInstitutionId,
      sndrInstitutionCode: String(row.sndrInstitutionCode).toUpperCase(),
      sndrInstitutionName: row.sndrInstitutionName || '',
      detail: row.detail || '',
      sndrCourses,
      rcvrCourses
    });
  }

  staged.sort((a, b) => a.tcsId - b.tcsId);
  const selected = config.initLimit > 0 ? staged.slice(0, config.initLimit) : staged;

  report.counts.ontcsReturned = rows.length;
  report.counts.ontcsOutsidePartialWindow = outsideWindow;
  report.counts.ontcsValid = staged.length;
  report.counts.ontcsSelected = selected.length;
  report.counts.ontcsExcludedByLimit = staged.length - selected.length;
  report.partialWindow = config.syncMode === 'partial'
    ? { asOf: config.asOf, lookbackHours: config.lookbackHours, publishDateOnOrAfter: cutoff, timeZone: windowTimeZone }
    : null;

  setContext('stagedEquivalencies', selected);
  // Full mode uses every returned ID, including rows skipped above, to avoid false orphan reports.
  setContext('ontcsReturnedIds', config.syncMode === 'full'
    ? rows.filter((r) => r && Number.isInteger(r.id)).map((r) => r.id)
    : null);
  setContext('syncReport', report);
  // Drop the large raw ONTCS response so later fittings do not carry it.
  message.payload = { ontcsCounts: report.counts, partialWindow: report.partialWindow };
  return message;
}
