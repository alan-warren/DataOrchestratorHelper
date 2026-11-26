# Colleague Data Access

- Use the `colleague-data-access` skill for schema exploration and GraphQL or DataConnect work in this workspace.
- The local introspection result is large and may change at any time. Never load or dump the complete JSON into the conversation; use `node scripts\schema.js` for bounded, targeted discovery. Do not rely on an old schema summary.
- Validate every proposed GraphQL document against the current local schema and distinguish schema validity from actual Data Access execution, performance, permissions, and pagination.
- DataConnect JavaScript fittings use `function transform(message, context)` and return `message`. GraphQL fitting results are available under the configured payload target. Preserve errors and explicitly identify assumptions or unknown runtime behavior.
- For each generated pipeline, use its own folder under `generated-pipelines`, number fitting files with three-digit prefixes in execution order, and include a `README.md` describing the pipeline and fitting types, order, and payload targets. Suggest a name and confirm it with the user when no folder name is specified; also confirm the target folder before adjusting an existing pipeline.
- Add `limit: {{context.initLimit}}` and `sort: {id: ASC}` to generated query roots, checking that the current schema supports them. Validate the limit before interpolation. Document that the limit default must be `0` for an integration pipeline or any run requiring complete results.
- Transforms must account for `context.initLimit` and must not throw merely because the number of returned rows differs from `totalCount`. Surface count mismatches and the limit in the output or another visible diagnostic; explain that incomplete results and cross-page deduplication still require runtime verification.
- Treat student and schema data as sensitive; do not send local data to external services.
