/**
 * FITTING METADATA
 * Type: dataConnect.javaScript
 * Context outputs: context.currentApplTerm, context.initLimit
 * 
 * Validates required input parameters:
 * - currentApplTerm: must be a valid term identifier (alphanumeric, underscore, hyphen)
 * - initLimit: must be a non-negative GraphQL integer (0-2147483647)
 */

function transform(message, context) {
  if (!context || typeof context.currentApplTerm !== 'string' ||
      !/^[A-Za-z0-9_-]+$/.test(context.currentApplTerm)) {
    throw new Error('currentApplTerm must contain only letters, digits, underscores, or hyphens');
  }
  const limit = context.initLimit;
  if ((typeof limit !== 'number' && typeof limit !== 'string') ||
      !/^(0|[1-9][0-9]*)$/.test(String(limit)) ||
      Number(limit) > 2147483647) {
    throw new Error('initLimit must be a non-negative GraphQL integer');
  }
  return message;
}
