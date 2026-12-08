/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Inputs:
 *   - context.syncConfig: Validated configuration
 *   - context.stagedEquivalencies: Filtered equivalencies from 003
 *   - context.syncReport: Report from 003
 *   - payload.colleagueInstitutionsResponse: GraphQL institutions from 004
 *   - payload.colleagueCoursesResponse: GraphQL courses from 005
 *   - payload.existingEquivalencies: Existing transfer-equivalencies from 006
 *
 * Outputs:
 *   - payload.postItems: Equivalencies to create (POST)
 *   - payload.putItems: Equivalencies to update (PUT)
 *   - context.putItems: Same as payload.putItems for access after forEach blocks
 *   - payload.syncReport: Updated with plan details and sample writes
 *
 * Builds the write plan by matching staged equivalencies against existing records
 * and determining which are new (POST) vs. updates (PUT).
 */

function transform(message, context) {
  const config = context && context.syncConfig;
  const staged = context && context.stagedEquivalencies;
  const report = context && context.syncReport;
  if (!config || !Array.isArray(staged) || !report) {
    throw new Error('Staged ONTCS data is missing; run 001 and 003 first');
  }

  function setContext(key, value) {
    if (typeof context.set === 'function') {
      context.set(key, value);
    } else {
      context[key] = value;
    }
  }

  const MAX_ISSUES = 500;
  function issue(stage, reason, tcsId, detail) {
    report.issueCounts[reason] = (report.issueCounts[reason] || 0) + 1;
    if (report.issues.length < MAX_ISSUES) {
      report.issues.push({ stage, reason, tcsId: tcsId == null ? null : tcsId, detail: detail || '' });
    } else {
      report.issuesTruncated = true;
    }
  }

  const payload = message.payload || {};

  function connection(responseKey, rootName) {
    const response = payload[responseKey];
    if (!response || (response.errors != null &&
        (!Array.isArray(response.errors) || response.errors.length))) {
      throw new Error(rootName + ' GraphQL response is missing or contains errors');
    }
    const root = response.data && response.data[rootName];
    if (!root || !Array.isArray(root.edges) ||
        (root.totalCount != null && !Number.isInteger(root.totalCount))) {
      throw new Error(rootName + ' response has invalid edges or totalCount');
    }
    const total = root.totalCount == null ? null : root.totalCount;
    report.counts[rootName] = {
      returned: root.edges.length,
      total,
      initLimit: config.initLimit,
      countMatchesTotal: total == null ? null : root.edges.length === total
    };
    return root.edges.map((edge) => edge && edge.node).filter(Boolean);
  }

  // --- Colleague institutions keyed by the configured system code ---
  const institutionsByKey = new Map();
  for (const node of connection('colleagueInstitutionsResponse', 'educationalInstitutions6')) {
    if (!node.id) continue;
    const credential = (node.credentials || [])
      .find((c) => c && c.type === 'colleaguePersonId' && c.value);
    for (const code of node.systemCodes || []) {
      if (!code || code.name !== config.institutionSystemCodeName || !code.value) continue;
      const key = String(code.value).trim().toUpperCase();
      const list = institutionsByKey.get(key) || [];
      if (!list.some((i) => i.id === node.id)) {
        list.push({ id: node.id, colleagueId: credential ? String(credential.value) : '', title: node.title || '' });
      }
      institutionsByKey.set(key, list);
    }
  }

  // --- Colleague courses keyed by SUBJ<delimiter>NUMBER ---
  const delimiter = config.courseNameDelimiter;
  const coursesByName = new Map();
  for (const node of connection('colleagueCoursesResponse', 'courses16')) {
    const subject = node.subject6 && node.subject6.abbreviation;
    if (!node.id || !subject || !node.number) continue;
    const name = (subject + delimiter + node.number).toUpperCase();
    const level = (node.courseLevels6 || []).find((l) => l && l.code);
    const list = coursesByName.get(name) || [];
    list.push({ id: node.id, levelCode: level ? level.code : '' });
    coursesByName.set(name, list);
  }

  // --- Existing Colleague transfer equivalencies ---
  let existing = payload.existingEquivalencies;
  if (typeof existing === 'string') {
    try {
      existing = JSON.parse(existing);
    } catch (e) {
      throw new Error('transfer-equivalencies response is not valid JSON');
    }
  }
  if (!Array.isArray(existing)) {
    throw new Error('transfer-equivalencies response is missing or is not an array');
  }
  report.counts.existingEquivalenciesReturned = existing.length;

  const TAG = /^TCS:(\d+)$/;
  function tagOf(record) {
    for (const comment of record.comments || []) {
      const match = TAG.exec(String(comment).trim());
      if (match) return Number(match[1]);
    }
    return null;
  }
  function names(list, field) {
    return (list || []).map((x) => String((x && x[field]) || '').toUpperCase()).sort().join(',');
  }
  function naturalKey(institutionId, external, equivalent) {
    return [institutionId || '', names(external, 'name'), names(equivalent, 'courseName')].join('|');
  }

  const byTag = new Map();
  const byNaturalKey = new Map();
  let untaggedExisting = 0;
  for (const record of existing) {
    if (!record || !record.id) continue;
    const tcsId = tagOf(record);
    const index = tcsId == null ? byNaturalKey : byTag;
    const key = tcsId == null
      ? naturalKey(record.educationalInstitutionId, record.externalCourses, record.equivalentCourses)
      : tcsId;
    if (tcsId == null) untaggedExisting++;
    const list = index.get(key) || [];
    list.push(record);
    index.set(key, list);
  }

  // --- Body construction ---
  function truncate(value, max, tcsId, reason) {
    const text = String(value || '').trim();
    if (text.length <= max) return text;
    issue('mapping', reason, tcsId, text);
    return text.slice(0, max).trim();
  }
  function stripMetadata(value) {
    if (Array.isArray(value)) return value.map(stripMetadata);
    if (value && typeof value === 'object') {
      const copy = {};
      for (const key of Object.keys(value)) {
        if (key !== 'metadata') copy[key] = stripMetadata(value[key]);
      }
      return copy;
    }
    return value;
  }
  function withIds(items, previous, field) {
    const ids = new Map((previous || [])
      .filter((p) => p && p.id && p[field])
      .map((p) => [String(p[field]).toUpperCase(), p.id]));
    return items.map((item) => {
      const id = ids.get(String(item[field]).toUpperCase());
      return id ? Object.assign({ id }, item) : item;
    });
  }
  function projection(body) {
    const num = (v) => (v == null || v === '' ? null : Number(v));
    return JSON.stringify({
      institution: body.educationalInstitutionId || '',
      title: body.title || '',
      startDate: body.startDate || null,
      endDate: body.endDate || null,
      external: (body.externalCourses || [])
        .map((c) => [String(c.name || '').toUpperCase(), c.title || '', num(c.credit)]).sort(),
      equivalent: (body.equivalentCourses || [])
        .map((c) => [String(c.courseName || '').toUpperCase(), c.courseLevelCode || '', num(c.credit)]).sort(),
      tag: tagOf(body)
    });
  }

  const institutionReport = {};
  const claimed = new Set();
  const postItems = [];
  const putItems = [];
  let unchanged = 0;

  for (const row of staged) {
    const key = config.tcsInstitutionKey === 'code' ? row.sndrInstitutionCode : String(row.sndrInstitutionId);
    const instStats = institutionReport[key] ||
      (institutionReport[key] = { tcsName: row.sndrInstitutionName, rows: 0, colleagueId: null, status: '' });
    instStats.rows++;

    const candidates = institutionsByKey.get(key) || [];
    if (candidates.length !== 1 || !candidates[0].colleagueId) {
      instStats.status = !candidates.length ? 'notMapped'
        : candidates.length > 1 ? 'ambiguous' : 'colleagueIdMissing';
      issue('institution', 'institution' + instStats.status.charAt(0).toUpperCase() + instStats.status.slice(1),
        row.tcsId, key + ' ' + row.sndrInstitutionName);
      continue;
    }
    const institution = candidates[0];
    instStats.status = 'mapped';
    instStats.colleagueId = institution.colleagueId;

    let invalid = false;
    const equivalentCourses = row.rcvrCourses.map((c) => {
      const name = c.subjectCode + delimiter + c.courseNumber;
      const matches = coursesByName.get(name.toUpperCase()) || [];
      if (matches.length !== 1) {
        issue('course', matches.length ? 'courseAmbiguous' : 'courseNotFound', row.tcsId, name);
        invalid = true;
        return null;
      }
      const item = { courseName: name };
      if (matches[0].levelCode) item.courseLevelCode = matches[0].levelCode;
      if (c.credit != null) item.credit = c.credit;
      return item;
    });
    const externalCourses = row.sndrCourses.map((c) => {
      const name = c.subjectCode + delimiter + c.courseNumber;
      if (name.length > 15) {
        issue('mapping', 'externalCourseNameTooLong', row.tcsId, name);
        invalid = true;
      }
      const item = { name, title: truncate(c.title, 30, row.tcsId, 'externalTitleTruncated') };
      if (c.credit != null) item.credit = c.credit;
      return item;
    });
    if (invalid) continue;

    const managed = {
      educationalInstitution: { id: institution.id },
      educationalInstitutionId: institution.colleagueId,
      // Already truncated and reported as externalTitleTruncated.
      title: externalCourses[0].title || externalCourses[0].name,
      startDate: row.startDate,
      externalCourses,
      equivalentCourses
    };
    if (row.endDate) managed.endDate = row.endDate;
    const tag = 'TCS:' + row.tcsId;

    let match = null;
    const tagged = byTag.get(row.tcsId) || [];
    if (tagged.length > 1) {
      issue('match', 'existingTagDuplicate', row.tcsId, tagged.map((r) => r.id).join(','));
      continue;
    } else if (tagged.length === 1) {
      match = tagged[0];
    } else {
      const natural = (byNaturalKey.get(naturalKey(institution.colleagueId, externalCourses, equivalentCourses)) || [])
        .filter((r) => !claimed.has(r.id));
      if (natural.length > 1) {
        issue('match', 'naturalKeyAmbiguous', row.tcsId, natural.map((r) => r.id).join(','));
        continue;
      }
      match = natural[0] || null;
    }

    if (!match) {
      const body = Object.assign({ id: '00000000-0000-0000-0000-000000000000' }, managed, {
        academicLevelCode: config.academicLevelCode,
        defaultStatusCode: config.defaultStatusCode,
        comments: [tag]
      });
      if (config.creditCategoryId) body.creditCategory = { id: config.creditCategoryId };
      if (config.gradeSchemeCode || config.minimumGradeCode) {
        body.transferGradeRequirement = {};
        if (config.gradeSchemeCode) body.transferGradeRequirement.gradeSchemeCode = config.gradeSchemeCode;
        if (config.minimumGradeCode) body.transferGradeRequirement.minimumGradeCode = config.minimumGradeCode;
      }
      postItems.push(body);
      continue;
    }

    claimed.add(match.id);
    // Preserve locally maintained fields; only ONTCS-managed fields and the TCS tag are replaced.
    const body = stripMetadata(match);
    delete body.creditCategoryCode;
    delete body.endDate;
    Object.assign(body, managed);
    body.id = match.id;
    body.externalCourses = withIds(externalCourses, match.externalCourses, 'name');
    body.equivalentCourses = withIds(equivalentCourses, match.equivalentCourses, 'courseName');
    body.comments = (match.comments || []).filter((c) => !TAG.test(String(c).trim())).concat([tag]);
    if (!body.academicLevelCode) body.academicLevelCode = config.academicLevelCode;
    if (!body.defaultStatusCode) body.defaultStatusCode = config.defaultStatusCode;
    if (!body.creditCategory && config.creditCategoryId) body.creditCategory = { id: config.creditCategoryId };

    if (projection(body) === projection(match)) {
      unchanged++;
    } else {
      putItems.push(body);
    }
  }

  let orphans = null;
  if (config.syncMode === 'full') {
    if (config.initLimit > 0) {
      report.orphanCheck = 'skipped because initLimit is positive';
    } else {
      const returned = new Set(context.ontcsReturnedIds || []);
      orphans = [];
      for (const [tcsId, records] of byTag) {
        if (!returned.has(tcsId)) {
          for (const record of records) orphans.push({ id: record.id, tcsId });
        }
      }
      for (const orphan of orphans) {
        issue('orphan', 'colleagueTaggedNotInOntcs', orphan.tcsId, orphan.id);
      }
      report.orphanCheck = 'reported only; no records were deleted';
    }
  }

  report.counts.untaggedExistingEquivalencies = untaggedExisting;
  report.counts.plannedPosts = postItems.length;
  report.counts.plannedPuts = putItems.length;
  report.counts.unchanged = unchanged;
  report.counts.orphanedTagged = orphans ? orphans.length : null;
  report.institutions = institutionReport;
  report.planSample = { posts: postItems.slice(0, 5), puts: putItems.slice(0, 5) };

  setContext('syncReport', report);
  setContext('putItems', config.dryRun ? [] : putItems);
  message.payload = {
    postItems: config.dryRun ? [] : postItems,
    syncReport: report
  };
  return message;
}
