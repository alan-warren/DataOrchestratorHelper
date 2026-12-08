/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Inputs:
 *   - payload.id: The transfer-equivalencies GUID to update
 *
 * Outputs:
 *   - context.putEquivalencyId: The ID, used by the following PUT fitting
 *
 * Extracts and validates the GUID from the current PUT item and stores it in context
 * for use by the ethosProxyPut fitting that follows.
 */

function transform(message, context) {
  const id = message.payload && message.payload.id;
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ||
      /^0{8}(-0{4}){3}-0{12}$/.test(id)) {
    throw new Error('PUT item is missing a valid transfer-equivalencies GUID');
  }
  if (typeof context.set === 'function') {
    context.set('putEquivalencyId', id);
  } else {
    context.putEquivalencyId = id;
  }
  return message;
}

