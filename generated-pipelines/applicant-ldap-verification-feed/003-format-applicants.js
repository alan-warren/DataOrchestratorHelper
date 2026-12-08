/**
 * FITTING METADATA
 * Type: dataConnect.javaScript
 * Inputs: message.payload.applicationsResponse (from 002-applicants-by-term.graphql)
 * Outputs: message.payload.applicants[], message.payload.applicationCounts
 * 
 * Transforms GraphQL response into applicant records for LDAP feed.
 * Deduplicates by applicant ID, extracts Colleague ID and home postal code,
 * and surfaces count diagnostics (returned vs total results relative to limit).
 */

function transform(message, context) {
  const response = message.payload.applicationsResponse;
  if (!response || (response.errors != null &&
      (!Array.isArray(response.errors) || response.errors.length))) {
    throw new Error('Applications GraphQL response is missing or contains errors');
  }

  const applications = response.data && response.data.admissionApplications16;
  if (!applications || !Array.isArray(applications.edges) ||
      (applications.totalCount != null && !Number.isInteger(applications.totalCount))) {
    throw new Error('Applications response has invalid edges or totalCount');
  }
  if (!context || context.initLimit == null) {
    throw new Error('initLimit is missing from context');
  }

  const people = new Map();
  for (const edge of applications.edges) {
    const person = edge && edge.node && edge.node.applicant12;
    if (!person || !person.id) {
      throw new Error('Application is missing its applicant or applicant ID');
    }
    if (people.has(person.id)) continue;

    let colleagueId = '';
    let postalCode = '';
    for (const credential of person.credentials || []) {
      if (credential && credential.type === 'colleaguePersonId') {
        colleagueId = credential.value || '';
      }
    }
    for (const address of person.addresses || []) {
      if (address && address.type && address.type.addressType === 'home') {
        const country = address.address11 && address.address11.place &&
          address.address11.place.country;
        postalCode = (country && country.postalCode) || '';
      }
    }
    people.set(person.id, {
      colleagueId,
      dateOfBirth: person.dateOfBirth || '',
      postalCode
    });
  }

  const totalCount = applications.totalCount == null ? null : applications.totalCount;
  message.payload = {
    applicants: Array.from(people.values()),
    applicationCounts: {
      returned: applications.edges.length,
      total: totalCount,
      initLimit: context.initLimit,
      countMatchesTotal: totalCount == null ? null : applications.edges.length === totalCount
    }
  };
  return message;
}
