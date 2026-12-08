# Generated Pipeline Examples

This directory contains starter pipeline examples that can be:

1. **Used as templates** - Copy and modify for your use case
2. **Imported directly** - Import into Integration Manager as-is to test
3. **Extended** - Add more segments or combine with other approaches
4. **Referenced** - Study to understand pipeline structure

## Permissions for the starter examples

- **EAPI starter:** Its `admission-applications` v16 GET uses the
  `ethosApiKey`. The local Colleague EEDM catalog for version 16.2.0 lists
  MRPR permissions `VIEW.APPLICATIONS` or `UPDATE.APPLICATIONS`; prefer
  `VIEW.APPLICATIONS` for this read-only call. Authorize the direct Ethos
  `admission-applications` resource for GET on the application associated with
  the key. It has no GraphQL fitting.
- **GraphQL starter:** The bundled query uses `students`, which is not a
  current local schema root. Replace and validate it before use; the current
  schema exposes `students16`, but that alone does not validate the starter's
  selected fields. After choosing a valid query, identify and authorize its
  root and linked resources for GraphQL in Ethos Integration Management and
  confirm their GET permissions on MRPR.

Confirm the required MRPR assignments, resource versions, and deployed Ethos
permissions in the target environment. SFTP credentials are separate.

## Files

### example-graphql-starter.json
A complete GraphQL pipeline that:
- Validates input parameters
- Executes a GraphQL query against Data Access
- Transforms the response to extract specific fields
- Uploads the results via SFTP

**Use this if:** You need to fetch data via GraphQL and export it.

**To use it:**
1. Import into Integration Manager
2. Edit the query to fetch your specific data
3. Modify the transform to extract the fields you need
4. Set the SFTP upload path and credentials
5. Test and schedule

### example-eapi-starter.json
A complete EAPI pipeline that:
- Validates input parameters
- Executes a REST call to a Colleague API endpoint
- Transforms the response to extract specific fields
- Uploads the results via SFTP

**Use this if:** You need to fetch data via REST API and export it.

**To use it:**
1. Import into Integration Manager
2. Edit the resource and filter to match your endpoint
3. Modify the transform to extract the fields you need
4. Set the SFTP upload path and credentials
5. Test and schedule

## Importing into Integration Manager

For any of these pipeline JSON files:

1. In Ellucian Colleague, open **Integration Manager**
2. Navigate to your pipeline library
3. Click **Import** or **Import/Export**
4. Select the `.json` file from this directory
5. Review the imported segments
6. Test with sample data
7. Save to your library
8. Schedule for automated execution

## Modifying the Examples

### Change the GraphQL Query

In `example-graphql-starter.json`, find this segment:

```json
"GQ - Query Data": {
  "class": "ethosGraphql",
  "config": {
    "query": "query GetData { ... }"
  }
}
```

Replace the `query` with your own. Use `node scripts/schema.js` to explore available types and queries:

```bash
# Find types related to your data
node scripts/schema.js search student

# Inspect a type to see available fields
node scripts/schema.js type Student16

# Validate your query
node scripts/schema.js validate my-query.graphql
```

### Change the EAPI Endpoint

In `example-eapi-starter.json`, find this segment:

```json
"Get from EAPI": {
  "class": "ethosProxyGetFilter",
  "config": {
    "resource": "admission-applications",
    "filter": "..."
  }
}
```

Change:
- `resource`: The Colleague API endpoint name
- `filter`: The query parameters and filter criteria
- `acceptVersions`: The API versions to accept

### Customize the Transform

Both examples include a transform segment that processes the data. Modify the JavaScript code to:
- Extract different fields
- Format data differently
- Filter records
- Aggregate or summarize data

Example customizations:

```javascript
// Extract specific fields
message.payload = data.edges.map(e => ({
  id: e.node.id,
  name: e.node.firstName + ' ' + e.node.lastName
}));

// Filter records
const filtered = data.edges.filter(e => e.node.status === 'active');

// Generate CSV with specific format
let csv = "ID|Name\n";
data.forEach(d => csv += d.id + "|" + d.name + "\n");

// Aggregate by grouping
const grouped = new Map();
for (const record of data) {
  const key = record.type;
  if (!grouped.has(key)) grouped.set(key, []);
  grouped.get(key).push(record);
}
```

## Validating Your Changes

After editing a pipeline, validate it:

```bash
# Check the JSON is valid and has required segments
node scripts/generate-pipeline.js validate generated-pipelines/example-graphql-starter.json

# For GraphQL queries, validate against the current schema
node scripts/schema.js validate my-query.graphql
```

## Common Patterns

### Pattern 1: GraphQL Query → CSV Export

```
[Validate Inputs] → [GraphQL Query] → [Transform to CSV] → [SFTP Upload]
```

**Use when:** You need to extract data via GraphQL and export to a file.

### Pattern 2: EAPI Call → Data Transform → Export

```
[Get Data] → [Extract Context Values] → [Transform] → [SFTP Upload]
```

**Use when:** You need to call REST endpoints and process the results.

### Pattern 3: Multi-Step Query

```
[Get Period ID] → [Extract & Store ID] → [Get Applications] → [Transform] → [Upload]
```

**Use when:** You need multiple API calls where later calls depend on earlier results.

### Pattern 4: Deduplication

```
[Query Data] → [Deduplicate by ID] → [Format Output] → [Upload]
```

**Use when:** Data might contain duplicates that need to be removed.

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Invalid JSON" on import | Use `node scripts/generate-pipeline.js validate` to check for JSON errors |
| GraphQL query fails | Use `node scripts/schema.js validate` to check query syntax |
| Transform doesn't work as expected | Add `console.log()` statements to debug; check the actual data structure |
| No data returned | Check filter criteria; use `initLimit=10` during testing to verify queries work |
| SFTP upload fails | Verify privateKey, host, and fileName are correct |

## See Also

- [PIPELINE_GENERATOR_GUIDE.md](../PIPELINE_GENERATOR_GUIDE.md) - Comprehensive guide with all segment types
- [INTEGRATION_PIPELINE_GENERATOR_README.md](../INTEGRATION_PIPELINE_GENERATOR_README.md) - Quick start and examples
- [../exported_pipelines/](../exported_pipelines/) - Real-world pipeline examples from Colleague
- [../examples/](../examples/) - Configuration file examples
