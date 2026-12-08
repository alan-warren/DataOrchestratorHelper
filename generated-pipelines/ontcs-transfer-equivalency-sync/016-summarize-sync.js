/**
 * FITTING METADATA
 * Type: JavaScriptTransform
 * Inputs:
 *   - context.syncReport: Accumulated sync report from earlier stages
 *   - payload.postResults: Results from the POST loop (from 010-collect-post-results)
 *   - payload.putResults: Results from the PUT loop (from 015-collect-put-results)
 *
 * Outputs:
 *   - payload.syncReport: Final sync report with all results and diagnostics
 *
 * Finalizes the sync report by aggregating all POST and PUT results,
 * updating completion status, and including any error details.
 */

function transform(message, context) {
  const report = context && context.syncReport;
  if (!report) {
    throw new Error('syncReport is missing');
  }

  const results = message.payload && message.payload.putResults;
  report.counts.putsCompleted = Array.isArray(results) ? results.length : 0;
  report.writesSkippedForDryRun = report.dryRun;
  report.complete = !report.dryRun &&
    report.counts.postsCompleted === report.counts.plannedPosts &&
    report.counts.putsCompleted === report.counts.plannedPuts;

  message.payload = { syncReport: report };
  return message;
}
