/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Outputs:
 *   - context.syncConfig: Validated configuration object with all pipeline parameters
 *
 * Validates all pipeline parameters and constructs the syncConfig context object
 * that will be used by all subsequent fittings. Throws if any validation fails.
 */

function transform(message, context) {
  if (!context) {
    throw new Error('Pipeline context is missing');
  }

  function setContext(key, value) {
    if (typeof context.set === 'function') {
      context.set(key, value);
    } else {
      context[key] = value;
    }
  }

  function flag(name, defaultValue) {
    const value = context[name];
    if (value === undefined || value === null || value === '') return defaultValue;
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    throw new Error(name + ' must be true or false');
  }

  function optionalCode(name, pattern) {
    const value = context[name];
    if (value === undefined || value === null || value === '') return '';
    if (typeof value !== 'string' || !pattern.test(value)) {
      throw new Error(name + ' has an invalid format');
    }
    return value;
  }

  function requiredCode(name, pattern) {
    const value = optionalCode(name, pattern);
    if (!value) throw new Error(name + ' is required');
    return value;
  }

  const syncMode = context.syncMode;
  if (syncMode !== 'full' && syncMode !== 'partial') {
    throw new Error('syncMode must be "full" or "partial"');
  }

  // These values are interpolated into fitting templates, so allow only safe characters.
  const limit = context.initLimit;
  if ((typeof limit !== 'number' && typeof limit !== 'string') ||
      !/^(0|[1-9][0-9]*)$/.test(String(limit)) ||
      Number(limit) > 2147483647) {
    throw new Error('initLimit must be a non-negative GraphQL integer');
  }
  if (!/^[1-9][0-9]{0,9}$/.test(String(context.ontcsInstitutionId))) {
    throw new Error('ontcsInstitutionId must be a positive integer');
  }
  if (typeof context.ontcsBaseUrl !== 'string' ||
      !/^https:\/\/[A-Za-z0-9.-]+(:[0-9]{1,5})?(\/[A-Za-z0-9._~-]+)*$/.test(context.ontcsBaseUrl)) {
    throw new Error('ontcsBaseUrl must be an https URL without a trailing slash, query, or special characters');
  }
  const institutionSystemCodeName = requiredCode('institutionSystemCodeName', /^[A-Za-z0-9 ._-]{1,40}$/);
  if (institutionSystemCodeName.trim() !== institutionSystemCodeName) {
    throw new Error('institutionSystemCodeName must not have leading or trailing spaces');
  }

  const tcsInstitutionKey = context.tcsInstitutionKey == null || context.tcsInstitutionKey === ''
    ? 'code'
    : context.tcsInstitutionKey;
  if (tcsInstitutionKey !== 'code' && tcsInstitutionKey !== 'id') {
    throw new Error('tcsInstitutionKey must be "code" or "id"');
  }

  const lookback = context.lookbackHours == null || context.lookbackHours === ''
    ? 48
    : context.lookbackHours;
  if (!/^[1-9][0-9]{0,3}$/.test(String(lookback)) || Number(lookback) > 8760) {
    throw new Error('lookbackHours must be an integer from 1 to 8760');
  }

  let asOf = new Date();
  if (context.partialAsOf != null && context.partialAsOf !== '') {
    asOf = new Date(String(context.partialAsOf));
    if (!/^\d{4}-\d{2}-\d{2}T/.test(String(context.partialAsOf)) || isNaN(asOf.getTime())) {
      throw new Error('partialAsOf must be an ISO 8601 date-time');
    }
  }

  const timeZone = context.timeZone == null || context.timeZone === ''
    ? 'America/Toronto'
    : context.timeZone;
  if (typeof timeZone !== 'string' || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(timeZone)) {
    throw new Error('timeZone must be an IANA time zone name');
  }

  const creditCategoryId = optionalCode('creditCategoryId',
    /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
  const delimiter = context.courseNameDelimiter == null || context.courseNameDelimiter === ''
    ? '*'
    : context.courseNameDelimiter;
  if (!/^[*_. -]$/.test(delimiter)) {
    throw new Error('courseNameDelimiter must be one of * - _ . or space');
  }

  const dryRun = flag('dryRun', true);
  const allowLimitedWrites = flag('allowLimitedWrites', false);
  if (!dryRun && Number(limit) > 0 && !allowLimitedWrites) {
    throw new Error('Writes with a positive initLimit can miss existing Colleague equivalencies ' +
      'and create duplicates; use initLimit 0, dryRun true, or allowLimitedWrites true');
  }

  setContext('syncConfig', {
    syncMode,
    initLimit: Number(limit),
    ontcsInstitutionId: String(context.ontcsInstitutionId),
    institutionSystemCodeName,
    tcsInstitutionKey,
    lookbackHours: Number(lookback),
    asOf: asOf.toISOString(),
    timeZone,
    academicLevelCode: requiredCode('academicLevelCode', /^[A-Za-z0-9]{1,5}$/),
    defaultStatusCode: requiredCode('defaultStatusCode', /^[A-Za-z0-9]{1,2}$/),
    creditCategoryId,
    gradeSchemeCode: optionalCode('gradeSchemeCode', /^[A-Za-z0-9]{1,5}$/),
    minimumGradeCode: optionalCode('minimumGradeCode', /^[A-Za-z0-9+-]{1,10}$/),
    courseNameDelimiter: delimiter,
    dryRun,
    allowLimitedWrites
  });
  return message;
}
