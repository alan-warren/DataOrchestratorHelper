'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const script = path.join(root, 'scripts', 'schema.js');

function run(...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
}

test('schema search and field lookup expose current roots with bounded output', () => {
  const search = run('search', 'admissionApplications', '3');
  assert.equal(search.status, 0, search.stderr);
  assert.match(search.stdout, /QUERY admissionApplication/);
  assert.match(search.stdout, /Showing [1-3] of \d+ matches/);

  const field = run('field', 'Query', 'admissionApplications16');
  assert.equal(field.status, 0, field.stderr);
  assert.match(field.stdout, /filter: F_AdmissionApplications16/);
});

test('validator accepts the example and rejects an unknown field', () => {
  for (const queryFile of [
    path.join(root, 'examples', 'applicants-by-term.graphql'),
    path.join(root, 'generated-pipelines', 'applicant-ldap-verification-feed', '002-applicants-by-term.graphql')
  ]) {
    const source = fs.readFileSync(queryFile, 'utf8');
    assert.match(source, /limit:\s*\{\{context\.initLimit\}\}/);
    assert.match(source, /sort:\s*\{\s*id:\s*ASC\s*\}/);
    const valid = run('validate', queryFile);
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /placeholder, if present, validated as 0/);
  }

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'colleague-schema-test-'));
  const invalidFile = path.join(directory, 'invalid.graphql');
  try {
    fs.writeFileSync(invalidFile, '{ nonexistentField }');
    const invalid = run('validate', invalidFile);
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /Cannot query field "nonexistentField"/);
  } finally {
    fs.unlinkSync(invalidFile);
    fs.rmdirSync(directory);
  }
});
