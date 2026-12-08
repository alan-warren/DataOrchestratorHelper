/**
 * FITTING METADATA
 * Type: dataConnect.javaScript
 * Context outputs: context.initLimit
 * 
 * Validates initLimit parameter: must be a non-negative GraphQL integer (0-2147483647).
 * Pass-through validation for roster pagination and test limit configuration.
 */

function transform(message, context) {
  const limit = context && context.initLimit;
  if ((typeof limit !== 'number' && typeof limit !== 'string') ||
      !/^(0|[1-9][0-9]*)$/.test(String(limit)) ||
      Number(limit) > 2147483647) {
    throw new Error('initLimit must be a non-negative GraphQL integer');
  }
  return message;
}
