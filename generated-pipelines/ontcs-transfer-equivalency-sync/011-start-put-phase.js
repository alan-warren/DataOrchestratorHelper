/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Inputs:
 *   - payload.postResults: Results from the forEach/POST loop (008-010)
 *   - context.putItems: PUT items from 007-build-write-plan
 *
 * Outputs:
 *   - payload.putItems: Array of PUT items for the forEach block
 *
 * Transitions from the POST loop to the PUT loop by moving putItems into the payload
 * for processing by the forEach block.
 */

function transform(message, context) {
  const report = context && context.syncReport;
  const putItems = context && context.putItems;
  if (!report || !Array.isArray(putItems)) {
    throw new Error('Write plan is missing; run 007-build-write-plan first');
  }

  const results = message.payload && message.payload.postResults;
  report.counts.postsCompleted = Array.isArray(results) ? results.length : 0;
  if (typeof context.set === 'function') {
    context.set('syncReport', report);
  } else {
    context.syncReport = report;
  }

  message.payload = { putItems };
  return message;
}
