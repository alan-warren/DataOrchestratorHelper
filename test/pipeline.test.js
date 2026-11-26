'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadTransform(...segments) {
  const source = fs.readFileSync(path.join(__dirname, '..', ...segments), 'utf8');
  return vm.runInNewContext(`${source}\ntransform`);
}

function address(type, postalCode) {
  return { type: { addressType: type }, address11: { place: { country: { postalCode } } } };
}

function messageFor(people, totalCount = people.length) {
  return {
    payload: {
      applicationsResponse: {
        data: {
          admissionApplications16: {
            totalCount,
            edges: people.map(person => ({ node: { applicant12: person } }))
          }
        }
      }
    }
  };
}

const variants = [
  ['example', ['examples', 'validate-term-transform.js'], ['examples', 'applicants-by-term-transform.js']],
  ['generated', ['generated-pipelines', 'applicant-ldap-verification-feed', '001-validate-inputs.js'],
    ['generated-pipelines', 'applicant-ldap-verification-feed', '003-format-applicants.js']]
];

for (const [name, validationFile, transformFile] of variants) {
  const transform = loadTransform(...transformFile);
  const validateInputs = loadTransform(...validationFile);

  test(`${name}: one row per applicant, last home address, and missing values`, () => {
    const person = {
      id: 'person-1',
      dateOfBirth: '2000-01-01',
      credentials: [{ type: 'colleaguePersonId', value: '100' }],
      addresses: [address('home', '11111'), address('work', '22222'), address('home', '33333')]
    };
    const message = messageFor([person, person, {
      id: 'person-2',
      dateOfBirth: null,
      credentials: null,
      addresses: [address('home', '44444'), { type: { addressType: 'home' }, address11: null }]
    }]);
    assert.equal(transform(message, { initLimit: 0 }), message);
    assert.deepEqual(JSON.parse(JSON.stringify(message.payload)), {
      applicants: [
        { colleagueId: '100', dateOfBirth: '2000-01-01', postalCode: '33333' },
        { colleagueId: '', dateOfBirth: '', postalCode: '' }
      ],
      applicationCounts: { returned: 3, total: 3, initLimit: 0, countMatchesTotal: true }
    });
  });

  test(`${name}: count mismatches and missing totals do not throw`, () => {
    for (const limit of [1, 0, '0']) {
      const message = messageFor([{ id: 'person-1' }], 2);
      transform(message, { initLimit: limit });
      assert.equal(message.payload.applicants.length, 1);
      assert.equal(message.payload.applicationCounts.returned, 1);
      assert.equal(message.payload.applicationCounts.total, 2);
      assert.equal(message.payload.applicationCounts.initLimit, limit);
      assert.equal(message.payload.applicationCounts.countMatchesTotal, false);
    }
    const noTotal = messageFor([], null);
    transform(noTotal, { initLimit: 0 });
    assert.equal(noTotal.payload.applicationCounts.countMatchesTotal, null);
    assert.equal(noTotal.payload.applicationCounts.total, null);
  });

  test(`${name}: rejects GraphQL errors, malformed edges, and missing applicant IDs`, () => {
    const errored = messageFor([]);
    errored.payload.applicationsResponse.errors = [{ message: 'denied' }];
    assert.throws(() => transform(errored, { initLimit: 0 }), /contains errors/);
    const malformed = messageFor([]);
    malformed.payload.applicationsResponse.data.admissionApplications16.edges = null;
    assert.throws(() => transform(malformed, { initLimit: 0 }), /invalid edges/);
    assert.throws(() => transform(messageFor([{ id: null }]), { initLimit: 0 }), /missing its applicant/);
    assert.throws(() => transform(messageFor([null]), { initLimit: 0 }), /missing its applicant/);
  });

  test(`${name}: validates term and limit before Mustache interpolation`, () => {
    const message = { payload: {} };
    for (const limit of [0, 10, '0', '10', 2147483647]) {
      assert.equal(validateInputs(message, { currentApplTerm: 'F26', initLimit: limit }), message);
    }
    for (const term of ['', 'F26" }', 'F26\n', null, 26]) {
      assert.throws(() => validateInputs(message, { currentApplTerm: term, initLimit: 0 }), /currentApplTerm/);
    }
    for (const limit of [null, undefined, '', '01', '-1', -1, 1.5, '1 }', 2147483648]) {
      assert.throws(() => validateInputs(message, { currentApplTerm: 'F26', initLimit: limit }), /initLimit/);
    }
  });
}
