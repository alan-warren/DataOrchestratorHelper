# Integration Pipeline Generator

## Overview

The **Integration Pipeline Generator** is a comprehensive toolset for creating, validating, and exporting importable pipeline JSON files for the Ellucian Integration Manager. This capability enables you to:

✅ **Generate pipelines programmatically** using the `PipelineBuilder` API  
✅ **Define pipelines via configuration files** in JSON format  
✅ **Validate pipeline structure** before importing  
✅ **Analyze exported pipelines** to understand patterns and best practices  
✅ **Combine GraphQL and YAML API approaches** in a single pipeline  

## What Problem Does This Solve?

The Integration Manager's visual designer is excellent for interactive pipeline design, but it's not ideal for:

- **Version control**: Tracking pipeline changes in Git
- **Documentation**: Explaining complex pipeline logic in comments
- **Automation**: Generating pipelines from requirements programmatically
- **Reusability**: Creating pipeline templates and patterns
- **Testing**: Validating pipeline structure before importing

This generator bridges that gap by allowing you to:
1. Design pipelines as code or configuration
2. Version control them in Git
3. Validate them locally before importing
4. Generate them from requirements automatically
5. Build reusable pipeline components

## Quick Start

### 1. Generate a Sample Pipeline

```bash
# Generate and display a GraphQL example
node scripts/generate-pipeline.js example graphql

# Generate and display an EAPI example  
node scripts/generate-pipeline.js example eapi

# Save to a file
node scripts/generate-pipeline.js example graphql > my-pipeline.json
```

### 2. Validate an Existing Pipeline

```bash
# Validate one of the exported examples
node scripts/generate-pipeline.js validate exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json

# Check all exported pipelines
for /f %f in ('dir /b exported_pipelines\*.json') do (
  node scripts/generate-pipeline.js validate exported_pipelines\%f
)
```

### 3. Import into Integration Manager

1. Generate your pipeline JSON file
2. In Integration Manager, navigate to your pipeline library
3. Click the **Import/Export** button (or similar)
4. Select **Import** and choose your `.json` file
5. The pipeline loads into the designer
6. Review, edit if needed, save, and schedule

## Directory Structure

```
response/
├── scripts/
│   ├── generate-pipeline.js         ← Main generator script
│   ├── schema.js                    ← GraphQL schema explorer
│   └── download-schema.js           ← Fetch current schema
├── examples/
│   ├── pipeline-config-graphql-simple.json    ← Simple GraphQL example config
│   └── pipeline-config-eapi-with-context.json  ← EAPI with context example config
├── exported_pipelines/              ← Real-world pipeline examples
│   ├── g82-applicant-id-verification-graphql_v2.0.4.json
│   ├── g82-applicant-identity-verification-data_v3.0.1.json
│   ├── g82-applicant-verification-eapi_draft.json
│   └── guelph-number-of-students_v1.0.1.json
├── generated-pipelines/             ← Generated pipeline folders (can generate here)
├── PIPELINE_GENERATOR_GUIDE.md      ← Detailed usage guide
└── README.md                        ← (this file)
```

## Core Concepts

### Message Flow

Every pipeline processes messages through a series of segments:

```
Entry Message { payload: {...}, context: {...parameters...} }
        ↓
    [Segment 1]  → modifies payload
        ↓
    [Segment 2]  → modifies payload based on Segment 1's output
        ↓
   [Segment N]   → produces final payload or transfers data
        ↓
   Exit: File transferred, database updated, or HTTP response sent
```

### Three Ways to Create Pipelines

#### Approach 1: Programmatic (Node.js API)

```javascript
const { PipelineBuilder } = require('./scripts/generate-pipeline.js');

const builder = new PipelineBuilder('my-pipeline', 'My Pipeline');

builder
  .addParameter('ethosApiKey', 'string', { sensitive: true })
  .addParameter('termCode', 'string', { default: 'F26' })
  .addGraphQLSegment('Query Students', 'query { students { ... } }')
  .addJavaScriptTransform('Transform', 'function transform(m,c) { ... }')
  .addSFTPPut('Upload', { fileName: '/data/output.csv' });

const json = builder.toJSON();
```

**Best for:** Building pipelines dynamically, integrating with other tools

#### Approach 2: JSON Configuration

Create a `.json` configuration file:

```json
{
  "name": "my-pipeline",
  "description": "My Pipeline",
  "parameters": [ ... ],
  "segments": [ ... ]
}
```

Then generate:

```bash
node scripts/generate-pipeline.js create my-config.json > output.json
```

**Best for:** Version-controlled pipeline definitions, documentation

#### Approach 3: Manual JSON

Write the pipeline JSON directly following the structure defined in `PIPELINE_GENERATOR_GUIDE.md`.

**Best for:** Small pipelines, fine-grained control

## Segment Types

| Type | Class | Purpose |
|------|-------|---------|
| **GraphQL** | `ethosGraphql` | Query Colleague Data Access API using GraphQL |
| **EAPI/REST** | `ethosProxyGetFilter` | Call Colleague REST API endpoints |
| **Transform** | `JavaScriptTransform` | Process, map, or transform data |
| **Context** | `addToContext` | Extract data to make available to later segments |
| **SFTP** | `sftpPut` | Transfer files to/from SFTP server |

See `PIPELINE_GENERATOR_GUIDE.md` for detailed configuration for each segment type.

## Example: GraphQL Pipeline

Here's a complete example that fetches students and exports to CSV:

```json
{
  "name": "export-students-graphql",
  "description": "Fetch students via GraphQL and export to CSV",
  "parameters": [
    { "name": "ethosApiKey", "type": "string", "sensitive": true },
    { "name": "termCode", "type": "string", "default": "F26" },
    { "name": "initLimit", "type": "number", "default": 0 },
    { "name": "privateKey", "type": "string", "required": true, "multiline": true, "sensitive": true }
  ],
  "pipeline": ["Validate", "Query", "Transform", "Upload"],
  "segments": {
    "Validate": {
      "class": "JavaScriptTransform",
      "config": {
        "code": "function transform(m, c) { if (!/^[A-Z]\\d{2}$/.test(c.termCode)) throw new Error('Invalid term'); return m; }"
      }
    },
    "Query": {
      "class": "ethosGraphql",
      "config": {
        "query": "query { students(limit: {{context.initLimit}}, sort: {id: ASC}, filter: {academicPeriod: {code: {EQ: \\\"{{context.termCode}}\\\"}}}) { edges { node { id firstName lastName } } } }",
        "target": "result"
      }
    },
    "Transform": {
      "class": "JavaScriptTransform",
      "config": {
        "code": "function transform(m, c) { const rows = m.payload.result.data.students.edges; let csv = \\\"ID|Name\\\\n\\\"; rows.forEach(r => csv += r.node.id + \\\"|\\\" + r.node.firstName + \\\" \\\" + r.node.lastName + \\\"\\\\n\\\"); m.payload = csv; return m; }"
      }
    },
    "Upload": {
      "class": "sftpPut",
      "config": {
        "privateKey": "privateKey",
        "fileName": "/data/students-{{context.termCode}}.csv"
      }
    }
  }
}
```

## Example: EAPI Pipeline with Context

Here's an example that uses context extraction to pass data between segments:

```json
{
  "name": "get-applicants-eapi",
  "description": "Fetch academic period then applications via EAPI",
  "parameters": [ ... ],
  "pipeline": ["GetPeriod", "ExtractPeriodId", "GetApplications", "Transform", "Upload"],
  "segments": {
    "GetPeriod": {
      "class": "ethosProxyGetFilter",
      "config": {
        "resource": "academic-periods",
        "filter": "?criteria={\\\"code\\\":\\\"{{context.termCode}}\\\"}",
        "payloadTargetPath": "periods"
      }
    },
    "ExtractPeriodId": {
      "class": "addToContext",
      "config": {
        "source": "periods[0].id",
        "target": "periodId"
      }
    },
    "GetApplications": {
      "class": "ethosProxyGetFilter",
      "config": {
        "resource": "admission-applications",
        "filter": "?criteria={\\\"academicPeriod\\\":{\\\"id\\\":\\\"{{context.periodId}}\\\"}}\",
        "payloadTargetPath": "applications"
      }
    },
    "Transform": {
      "class": "JavaScriptTransform",
      "config": {
        "code": "function transform(m, c) { let csv = \\\"ID|Name|Email\\\\n\\\"; m.payload.applications.forEach(a => csv += a.id + \\\"|\\\" + a.firstName + \\\"|\\\" + a.email + \\\"\\\\n\\\"); m.payload = csv; return m; }"
      }
    },
    "Upload": {
      "class": "sftpPut",
      "config": { "fileName": "/data/applications.csv" }
    }
  }
}
```

## Commands Reference

### generate-pipeline.js

```bash
# Display help
node scripts/generate-pipeline.js --help
node scripts/generate-pipeline.js -h

# Generate example pipelines
node scripts/generate-pipeline.js example graphql
node scripts/generate-pipeline.js example eapi
node scripts/generate-pipeline.js list

# Create from configuration file
node scripts/generate-pipeline.js create my-pipeline.config.json

# Validate pipeline JSON
node scripts/generate-pipeline.js validate my-pipeline.json
node scripts/generate-pipeline.js validate exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json

# Validate all exported pipelines
for /f %f in ('dir /b exported_pipelines\*.json') do @(
  echo Validating %f...
  node scripts/generate-pipeline.js validate exported_pipelines\%f
)
```

### schema.js

For GraphQL validation and schema exploration:

```bash
# Search for types and query roots
node scripts/schema.js search student

# Inspect a type
node scripts/schema.js type Student16

# Get a specific field
node scripts/schema.js field Student16 firstName

# Validate a GraphQL query
node scripts/schema.js validate my-query.graphql
```

## Best Practices

### 1. Always Validate Inputs
Start every pipeline with a validation segment that checks parameters.

### 2. Handle Errors Explicitly
Use `stopOnError: false` and explicitly throw descriptive errors:

```javascript
function transform(message, context) {
  if (!message.payload) {
    throw new Error('Payload is empty; check previous segment');
  }
  return message;
}
```

### 3. Document Pagination
Always check and log pagination info:

```javascript
const data = response.data.students;
console.log(`Returned: ${data.edges.length}, Total: ${data.totalCount}, Limit: ${context.initLimit}`);
```

### 4. Use Deduplication
Map-based deduplication prevents duplicate records:

```javascript
const seen = new Map();
for (const edge of data.edges) {
  const id = edge.node.id;
  if (!seen.has(id)) {
    seen.set(id, edge.node);
  }
}
```

### 5. Comment Complex Logic
```javascript
// Extract primary email or fall back to first available
const email = (student.emails?.find(e => e.type === 'primary') || 
               student.emails?.[0])?.value || '';
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| JSON parsing errors | Ensure all JSON keys are quoted, strings are escaped properly |
| GraphQL validation fails | Use `node scripts/schema.js validate` to check query syntax |
| "Parameter not found" in context | Make sure parameter is defined in `parameters` array |
| Payload is undefined after segment | Check that the target path is correct and segment completes |
| SFTP transfer fails | Verify host, username, private key, and file path are correct |

## Integration with Colleague Data Access

The generator works with the Colleague Data Access GraphQL schema:

1. Use `node scripts/schema.js search <term>` to find query roots
2. Build GraphQL queries using the schema discovery
3. Use `node scripts/schema.js validate query.graphql` to check syntax
4. Include queries in pipeline segments
5. Add `limit: {{context.initLimit}}` and `sort: {id: ASC}` to all query roots

See `PIPELINE_GENERATOR_GUIDE.md` for more details on GraphQL and EAPI integration.

## Exporting to Integration Manager

After creating and validating your pipeline JSON:

1. **In Ellucian Colleague:**
   - Open Integration Manager
   - Navigate to your pipeline library
   - Find the Import/Export or Import option
   - Select your `.json` file
   - Review the imported segments
   - Save to library
   - Schedule for execution

2. **In the visual designer:**
   - Edit segments as needed
   - Test with sample data
   - Validate segment mappings
   - Save and schedule

## Next Steps

1. **Explore examples**: Review `examples/` for configuration templates
2. **Examine exported pipelines**: Study `exported_pipelines/` for real-world patterns
3. **Read the full guide**: See `PIPELINE_GENERATOR_GUIDE.md` for comprehensive documentation
4. **Create your first pipeline**: Start with a simple GraphQL or EAPI example
5. **Validate and import**: Use the validator and import into Integration Manager

## See Also

- [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - Comprehensive usage guide with detailed examples
- [examples/](./examples/) - Configuration file examples
- [exported_pipelines/](./exported_pipelines/) - Real-world pipeline examples from Colleague
- [scripts/schema.js](./scripts/schema.js) - GraphQL schema explorer and validator
- Ellucian Integration Manager documentation (in Colleague system)
