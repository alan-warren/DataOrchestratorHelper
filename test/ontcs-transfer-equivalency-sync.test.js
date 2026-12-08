'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dir = path.join(__dirname, '..', 'generated-pipelines', 'ontcs-transfer-equivalency-sync');
const load = (file) => vm.runInNewContext(`${fs.readFileSync(path.join(dir, file), 'utf8')}\ntransform`);
const validate = load('001-validate-inputs.js');
const stage = load('003-filter-and-stage-equivalencies.js');
const plan = load('007-build-write-plan.js');
const setPutId = load('013-set-put-id.js');
// Transforms run in a separate vm realm, so normalize prototypes before deep comparison.
const deepEqual = (actual, expected) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);

const INST_GUID = 'f4dea255-23d0-4cf6-aadf-2d2141a5fdfe';
const EXISTING_GUID = '11111111-2222-3333-4444-555555555555';

function params(overrides = {}) {
  return Object.assign({
    syncMode: 'full',
    initLimit: 0,
    ontcsInstitutionId: '10221',
    ontcsBaseUrl: 'https://tcs-api-sandbox.ontransfer.ca/tcs/system/v2',
    institutionSystemCodeName: 'Other ID',
    academicLevelCode: 'UG',
    defaultStatusCode: 'NE',
    dryRun: 'false'
  }, overrides);
}

function course(subjectCode, courseNumber, courseTitle, courseCreditValue = 0.5) {
  return { subjectCode, courseNumber, courseTitle, courseCreditValue, presentation: `${subjectCode} ${courseNumber}` };
}

function tcsRow(id, overrides = {}) {
  return Object.assign({
    id,
    sndrInstitutionId: 10172,
    sndrInstitutionCode: 'CARL',
    sndrInstitutionName: 'Carleton University',
    rcvrInstitutionId: 10221,
    startDate: '2010-01-01',
    endDate: null,
    publishDate: '20261201',
    sndrCourses: [course('SPAN', String(1000 + id), 'First-Year Spanish I')],
    rcvrCourses: [course('SPAN', '1100', 'Introductory Spanish I')]
  }, overrides);
}

function runToPlan(rows, existing, overrides = {}) {
  const context = params(overrides);
  validate({ payload: {} }, context);
  const message = { payload: { ontcsEquivalencies: rows } };
  stage(message, context);
  message.payload.colleagueInstitutionsResponse = { data: { educationalInstitutions6: { totalCount: 1, edges: [{ node: {
    id: INST_GUID,
    title: 'Carleton University',
    credentials: [{ type: 'colleaguePersonId', value: '0001234' }],
    systemCodes: [{ name: 'Other ID', value: 'carl' }]
  } }] } } };
  message.payload.colleagueCoursesResponse = { data: { courses16: { totalCount: 1, edges: [{ node: {
    id: 'course-1', number: '1100', subject6: { abbreviation: 'SPAN' }, courseLevels6: [{ code: '100' }]
  } }] } } };
  message.payload.existingEquivalencies = existing;
  plan(message, context);
  return { message, context };
}

test('validation rejects unsafe template values and limited writes', () => {
  assert.equal(validate({ payload: {} }, params()).payload !== undefined, true);
  for (const bad of [
    { syncMode: 'delta' },
    { ontcsInstitutionId: '10221&x=1' },
    { ontcsBaseUrl: 'https://host/path/' },
    { ontcsBaseUrl: 'http://host/path' },
    { institutionSystemCodeName: 'Other" } }' },
    { initLimit: '-1' },
    { creditCategoryId: 'not-a-guid' }
  ]) {
    assert.throws(() => validate({ payload: {} }, params(bad)));
  }
  assert.throws(() => validate({ payload: {} }, params({ initLimit: 5 })), /duplicates/);
  const context = params({ initLimit: 5, dryRun: undefined });
  validate({ payload: {} }, context);
  assert.equal(context.syncConfig.dryRun, true);
});

test('partial mode keeps publish dates within the lookback window and applies the limit after filtering', () => {
  const context = params({
    syncMode: 'partial', initLimit: 1, dryRun: 'true', partialAsOf: '2026-12-02T15:00:00Z'
  });
  validate({ payload: {} }, context);
  const message = { payload: { ontcsEquivalencies: [
    tcsRow(30, { publishDate: '20261130' }),
    tcsRow(20, { publishDate: '20261129' }),
    tcsRow(10, { publishDate: 'bad' }),
    tcsRow(40, { publishDate: '20261202' }),
    tcsRow(50, { sndrCourses: [course('AP/ADMS', '1000'), course('ANTHROPO', '1000A')] })
  ] } };
  stage(message, context);
  deepEqual(context.stagedEquivalencies.map((r) => r.tcsId), [30]);
  assert.equal(context.syncReport.partialWindow.publishDateOnOrAfter, '20261130');
  assert.equal(context.syncReport.counts.ontcsValid, 3);
  assert.equal(context.syncReport.counts.ontcsExcludedByLimit, 2);
  assert.equal(context.syncReport.counts.ontcsOutsidePartialWindow, 1);
  assert.equal(context.syncReport.issueCounts.publishDateInvalid, 1);
});

test('plan POSTs new equivalencies and PUTs tagged or natural-key matches, preserving local fields', () => {
  const longTitle = 'A Very Long Spanish Course Title Over Thirty';
  const existing = [
    {
      id: EXISTING_GUID,
      educationalInstitutionId: '0001234',
      title: 'Old',
      startDate: '2009-01-01',
      endDate: '2020-01-01',
      academicLevelCode: 'GR',
      creditCategoryCode: 'TR',
      academicPrograms: [{ programCode: 'BA.SPAN' }],
      comments: ['Local note', 'TCS:1'],
      externalCourses: [{ id: 'ext-1', name: 'SPAN*1001', title: 'Old', metadata: { createdBy: 'x' } }],
      equivalentCourses: [{ courseName: 'SPAN*1100' }]
    },
    {
      id: '22222222-2222-3333-4444-555555555555',
      educationalInstitutionId: '0001234',
      comments: ['Manual'],
      externalCourses: [{ name: 'SPAN*1002' }],
      equivalentCourses: [{ courseName: 'SPAN*1100' }]
    },
    {
      id: '33333333-2222-3333-4444-555555555555',
      educationalInstitutionId: '0001234',
      comments: ['TCS:999'],
      externalCourses: [],
      equivalentCourses: []
    }
  ];
  const rows = [
    tcsRow(1),
    tcsRow(2),
    tcsRow(3, { sndrCourses: [course('SPAN', '1003', longTitle)] }),
    tcsRow(4, { sndrInstitutionCode: 'XXXX' }),
    tcsRow(5, { rcvrCourses: [course('SPAN', '9210', 'Unassigned')] })
  ];
  const { message, context } = runToPlan(rows, existing);
  const report = message.payload.syncReport;

  assert.equal(message.payload.postItems.length, 1);
  const post = message.payload.postItems[0];
  assert.equal(post.id, '00000000-0000-0000-0000-000000000000');
  assert.equal(post.educationalInstitutionId, '0001234');
  deepEqual(post.educationalInstitution, { id: INST_GUID });
  assert.equal(post.title.length, 30);
  deepEqual(post.comments, ['TCS:3']);
  assert.equal(post.academicLevelCode, 'UG');
  deepEqual(post.equivalentCourses, [{ courseName: 'SPAN*1100', courseLevelCode: '100', credit: 0.5 }]);

  deepEqual(context.putItems.map((p) => p.id), [EXISTING_GUID, '22222222-2222-3333-4444-555555555555']);
  const tagged = context.putItems[0];
  assert.equal(tagged.academicLevelCode, 'GR');
  assert.equal(tagged.creditCategoryCode, undefined);
  assert.equal(tagged.endDate, undefined);
  deepEqual(tagged.academicPrograms, [{ programCode: 'BA.SPAN' }]);
  deepEqual(tagged.comments, ['Local note', 'TCS:1']);
  deepEqual(tagged.externalCourses, [{ id: 'ext-1', name: 'SPAN*1001', title: 'First-Year Spanish I', credit: 0.5 }]);
  deepEqual(context.putItems[1].comments, ['Manual', 'TCS:2']);

  assert.equal(report.issueCounts.institutionNotMapped, 1);
  assert.equal(report.issueCounts.courseNotFound, 1);
  assert.equal(report.issueCounts.externalTitleTruncated, 1);
  assert.equal(report.counts.orphanedTagged, 1);
  assert.equal(report.issueCounts.colleagueTaggedNotInOntcs, 1);
});

test('unchanged matches are not written, dry run writes nothing, and count mismatches do not throw', () => {
  const unchanged = {
    id: EXISTING_GUID,
    educationalInstitutionId: '0001234',
    title: 'First-Year Spanish I',
    startDate: '2010-01-01',
    comments: ['TCS:1'],
    externalCourses: [{ name: 'SPAN*1001', title: 'First-Year Spanish I', credit: 0.5 }],
    equivalentCourses: [{ courseName: 'SPAN*1100', courseLevelCode: '100', credit: 0.5 }]
  };
  const { message, context } = runToPlan([tcsRow(1)], [unchanged]);
  assert.equal(message.payload.syncReport.counts.unchanged, 1);
  assert.equal(context.putItems.length, 0);

  const dry = runToPlan([tcsRow(1), tcsRow(2)], [unchanged], { dryRun: 'true', initLimit: 1 });
  deepEqual(dry.message.payload.postItems, []);
  deepEqual(dry.context.putItems, []);
  assert.equal(dry.message.payload.syncReport.counts.ontcsSelected, 1);
  assert.match(dry.message.payload.syncReport.orphanCheck, /skipped/);
});

test('plan rejects GraphQL errors and PUT id fitting rejects nil GUIDs', () => {
  const context = params();
  validate({ payload: {} }, context);
  const message = { payload: { ontcsEquivalencies: [] } };
  stage(message, context);
  message.payload.colleagueInstitutionsResponse = { errors: [{ message: 'denied' }] };
  assert.throws(() => plan(message, context), /contains errors/);

  const putContext = {};
  assert.throws(() => setPutId({ payload: { id: '00000000-0000-0000-0000-000000000000' } }, putContext));
  setPutId({ payload: { id: EXISTING_GUID } }, putContext);
  assert.equal(putContext.putEquivalencyId, EXISTING_GUID);
});
