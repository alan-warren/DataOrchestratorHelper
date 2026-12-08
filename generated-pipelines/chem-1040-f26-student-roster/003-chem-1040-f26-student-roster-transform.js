/**
 * FITTING METADATA
 * Type: dataConnect.javaScript
 * Inputs: message.payload.registrationsResponse (from 002-chem-1040-f26-student-roster.graphql)
 * Outputs: message.payload.students[], message.payload.registrationCounts
 * 
 * Transforms GraphQL section registrations into student roster records.
 * Prioritizes legal/preferred names over favored names, extracts chosen first name,
 * and surfaces count diagnostics (returned vs total results relative to limit).
 */

function transform(message, context) {
  const response = message.payload.registrationsResponse;
  if (!response || (response.errors != null &&
      (!Array.isArray(response.errors) || response.errors.length))) {
    throw new Error('Registrations GraphQL response is missing or contains errors');
  }

  const registrations = response.data && response.data.sectionRegistrations16;
  if (!registrations || !Array.isArray(registrations.edges) ||
      (registrations.totalCount != null &&
       !Number.isInteger(registrations.totalCount))) {
    throw new Error('Registrations response has invalid edges or totalCount');
  }
  if (!context || context.initLimit == null) {
    throw new Error('initLimit is missing from context');
  }

  const students = registrations.edges.map((edge) => {
    const registration = edge && edge.node;
    const person = registration && registration.registrant12;
    const section = registration && registration.section16;
    if (!person) {
      throw new Error('Registration is missing its registrant');
    }
    if (!section) {
      throw new Error('Registration is missing its section');
    }

    const names = Array.isArray(person.names) ? person.names.filter(Boolean) : [];
    const primaryName =
      names.find((name) =>
        name.type && name.type.category === 'legal' &&
        name.preference === 'preferred') ||
      names.find((name) => name.type && name.type.category === 'legal') ||
      names.find((name) =>
        name.type && name.type.category === 'personal' &&
        name.preference === 'preferred') ||
      names.find((name) => name.type && name.type.category === 'personal') ||
      {};
    const chosenName =
      names.find((name) =>
        name.type && name.type.category === 'favored' &&
        name.preference === 'preferred') ||
      names.find((name) => name.type && name.type.category === 'favored') ||
      primaryName;
    const title = (Array.isArray(section.titles) ? section.titles : [])
      .find((item) => item && typeof item.value === 'string' && item.value);

    return {
      firstName: primaryName.firstName || '',
      chosenFirstName: chosenName.firstName || '',
      middleName: primaryName.middleName || '',
      lastName: primaryName.lastName || '',
      sectionName: (title && title.value) || section.code || section.number || '',
      sectionCode: section.code || ''
    };
  });

  const totalCount = registrations.totalCount == null
    ? null
    : registrations.totalCount;
  message.payload = {
    students,
    registrationCounts: {
      returned: registrations.edges.length,
      total: totalCount,
      initLimit: context.initLimit,
      countMatchesTotal: totalCount == null
        ? null
        : registrations.edges.length === totalCount
    }
  };
  return message;
}
