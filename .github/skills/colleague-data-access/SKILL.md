---
name: colleague-data-access
description: Explore the local Colleague Data Access GraphQL schema and author or validate GraphQL queries and DataConnect JavaScript transforms, using bounded output and accounting for schema changes and pagination.
---

# Colleague Data Access

The source of truth is `coll_api_introspection.json` at the workspace root. It can change without notice. The helper reads it afresh each time; do not paste or read the whole file into context, and do not assume familiar fields or filters exist.

## Workflow

1. Use `node scripts\schema.js search <term>` to find candidate query roots and types. Use narrower terms or an explicit limit when needed.
2. Use `node scripts\schema.js field Query <root>` to inspect root arguments, then `node scripts\schema.js type <type> [field-text]` and `field <type> <field>` to follow only relevant output, input, and filter types. `search` is case-insensitive; exact type and field names are case-sensitive. `type` output is capped; filter it rather than dumping broad types.
3. Check all nested selection fields and filter operators in the current schema. A relationship or filter being present does not prove that the backend pushes it down or executes it efficiently.
4. Save the proposed query and run `node scripts\schema.js validate <query.graphql>`. Validation is local and checks syntax and schema types, not server permissions, data semantics, interpolation, runtime behavior, execution, or performance.
5. Describe fittings in execution order, naming payload targets and showing how context or previous payload output is consumed. A JavaScript fitting has `function transform(message, context)` and returns `message`. Never assume GraphQL errors, nulls, pagination, or duplicate rows are harmless.
6. For templated GraphQL, establish how runtime values are supplied and escaped; do not interpolate untrusted strings without a safe encoding or input constraint. Call out assumptions about page aggregation and cross-page deduplication, and verify them in the actual runtime.
7. Prefer fewer queries when appropriate, but compare real performance and correctness over simplicity. Keep returned fields minimal, and avoid sending schema or student data to external services.

## Pipeline deliverables

- Suggest a descriptive pipeline name and confirm the folder name with the user if none was specified. For an adjustment to an existing pipeline, confirm which pipeline folder to change before editing.
- Put each pipeline in its own `generated-pipelines\<pipeline-name>\` folder. Prefix each fitting file with a three-digit execution sequence, such as `001-`, `002-`, and `003-`. The per-pipeline `README.md` is the unnumbered exception: explain the query, ordered fitting types and names, payload targets, runtime inputs, and limitations.
- Add `limit: {{context.initLimit}}` and `sort: {id: ASC}` to every generated query root. Confirm support in the current schema and ask how to proceed if a root does not support either argument or sort. Validate `context.initLimit` as a safe non-negative GraphQL integer before unquoted interpolation. The local validator substitutes `0` for this placeholder only; this does not verify runtime substitution.
- Explain in each pipeline README that the limit default parameter must be `0` when the pipeline runs as an integration pipeline or otherwise needs all results. A positive limit permits interactive testing within the two-minute timeout, but limits application rows rather than necessarily unique people.
- Make transforms aware of `context.initLimit`; never throw merely because the returned count differs from `totalCount`. Surface the returned count, total count, and limit or an equivalent visible diagnostic. A mismatch can be expected during limited testing, but can also mean incomplete results; document and verify pagination, `0` semantics, and cross-page deduplication in the runtime.

See `README.md` for commands and `examples\` for the starter pipeline and its limitations.
