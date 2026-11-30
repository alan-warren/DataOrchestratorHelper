# GraphQL & API Pipeline Generator - Complete Solution

## Executive Summary

You now have a **production-ready capability to create, validate, and export integration pipelines** compatible with the Ellucian Integration Manager. This solution:

✅ **Analyzes exported pipelines** from the integration manager to understand patterns  
✅ **Combines GraphQL and YAML API knowledge** to generate pipelines programmatically  
✅ **Provides multiple creation methods** - examples, configuration files, or programmatic API  
✅ **Validates pipelines** before import to catch errors early  
✅ **Generates importable JSON** that works directly in Integration Manager  

## What This Solves

### Previous Workflow
1. Manually design pipeline in Integration Manager UI
2. Test interactively until it works
3. Export and hope it works again later
4. No version control or documentation
5. Difficult to replicate or build templates

### New Workflow
```
Your Requirements
    ↓
Pipeline Generator (creates JSON automatically)
    ↓
Validate (catches errors before import)
    ↓
Import to Integration Manager
    ↓
Test once and go live
    ↓
Version-controlled, documented, reusable
```

## Key Components

### 1. Pipeline Generator Tool (`scripts/generate-pipeline.js`)

A Node.js command-line tool that:
- Generates pipelines from scratch or configuration files
- Validates pipeline JSON structure
- Provides programmatic API for integration with other tools
- Includes built-in GraphQL and EAPI helpers

**File:** 12.7 KB Node.js script with full API documentation

### 2. Comprehensive Documentation

| Document | Lines | Purpose |
|----------|-------|---------|
| **QUICKSTART_PIPELINE_GENERATOR.md** | 265 | 5-minute getting started guide |
| **INTEGRATION_PIPELINE_GENERATOR_README.md** | 321 | Complete overview and concepts |
| **PIPELINE_GENERATOR_GUIDE.md** | 329 | Detailed reference for all segment types |
| **generated-pipelines/README.md** | 182 | How to use and customize starter examples |

**Total:** 1,097 lines of detailed, example-rich documentation

### 3. Ready-to-Use Examples

**Generated Pipeline Examples:**
- `generated-pipelines/example-graphql-starter.json` - Complete GraphQL pipeline
- `generated-pipelines/example-eapi-starter.json` - Complete EAPI pipeline

**Configuration Templates:**
- `examples/pipeline-config-graphql-simple.json` - GraphQL config template
- `examples/pipeline-config-eapi-with-context.json` - Multi-step EAPI template

**Real-World Examples (for reference):**
- `exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json`
- `exported_pipelines/g82-applicant-identity-verification-data_v3.0.1.json`
- `exported_pipelines/g82-applicant-verification-eapi_draft.json`
- `exported_pipelines/guelph-number-of-students_v1.0.1.json`

## How It Works

### Three Ways to Create Pipelines

#### Method 1: Generate from Examples (Fastest)
```bash
# Generate a ready-to-use GraphQL pipeline
node scripts/generate-pipeline.js example graphql > my-pipeline.json

# Generate a ready-to-use EAPI pipeline
node scripts/generate-pipeline.js example eapi > my-pipeline.json
```

Both produce valid, importable JSON that you can:
- Use as-is for testing
- Customize for your use case
- Import directly into Integration Manager

#### Method 2: Configuration File
Create `my-config.json`:
```json
{
  "name": "my-pipeline",
  "parameters": [ ... ],
  "segments": [ ... ]
}
```

Then generate:
```bash
node scripts/generate-pipeline.js create my-config.json > output.json
```

#### Method 3: Programmatic API
```javascript
const { PipelineBuilder } = require('./scripts/generate-pipeline.js');

const builder = new PipelineBuilder('my-pipeline', 'Description')
  .addParameter('ethosApiKey', 'string', { sensitive: true })
  .addGraphQLSegment('Query', 'query { ... }')
  .addJavaScriptTransform('Transform', 'function transform(m,c) { ... }')
  .addSFTPPut('Upload', { fileName: '/data/output.csv' });

const json = builder.build();
```

### Segment Types

| Segment | Class | Purpose |
|---------|-------|---------|
| **GraphQL Query** | `ethosGraphql` | Fetch data via Data Access API |
| **REST/EAPI Call** | `ethosProxyGetFilter` | Call Colleague REST endpoints |
| **Data Transform** | `JavaScriptTransform` | Process, format, or extract data |
| **Context Extract** | `addToContext` | Make data available to later segments |
| **File Transfer** | `sftpPut` | Upload/download via SFTP |

### Pipeline Structure

Every pipeline has:

```json
{
  "name": "pipeline-name",
  "description": "What it does",
  "parameters": [ ... ],         // Input parameters
  "pipeline": [ ... ],           // Execution order
  "segments": {                  // Segment definitions
    "Segment1": { "class": "...", "config": { ... } },
    "Segment2": { "class": "...", "config": { ... } }
  }
}
```

**Message Flow:**
```
Input (parameters) → Segment 1 → Segment 2 → ... → Segment N → Output
                     (payload)   (payload)         (payload)
```

## Workflow Example

### Scenario: Export students to CSV via SFTP

**Step 1: Generate starter pipeline**
```bash
node scripts/generate-pipeline.js example graphql > export-students.json
```

**Step 2: Customize the GraphQL query**

Edit the `GQ - Query Data` segment to query students:
```graphql
query GetStudents {
  students16(limit: {{context.initLimit}}, sort: {id: ASC}) {
    totalCount
    edges {
      node {
        id
        firstName
        lastName
        emailAddresses { emailAddress type }
      }
    }
  }
}
```

**Step 3: Customize the transform**

Edit the `JT - Transform Data` segment to format CSV:
```javascript
function transform(message, context) {
  const response = message.payload.studentsResponse;
  const edges = response.data.students16.edges;
  
  let csv = "StudentID|FirstName|LastName|Email\n";
  for (const edge of edges) {
    const student = edge.node;
    const email = student.emailAddresses?.[0]?.emailAddress || '';
    csv += `${student.id}|${student.firstName}|${student.lastName}|${email}\n`;
  }
  
  message.payload = csv;
  return message;
}
```

**Step 4: Validate**
```bash
node scripts/generate-pipeline.js validate export-students.json
```

Expected output:
```
✓ Valid pipeline: export-students.json
  Name: example-graphql-pipeline
  Segments: 4
  Parameters: 4
```

**Step 5: Import to Integration Manager**
1. Open Integration Manager
2. Click Import
3. Select `export-students.json`
4. Review and save
5. Test with sample term code
6. Schedule for automated execution

## Integrating GraphQL & API Knowledge

### GraphQL Integration

Use the Data Access GraphQL schema:

```bash
# Find available types
node scripts/schema.js search student

# View Student16 type fields
node scripts/schema.js type Student16

# Validate your query
node scripts/schema.js validate my-query.graphql
```

Build queries in pipelines:
```json
{
  "class": "ethosGraphql",
  "config": {
    "query": "query GetData { students16(...) { edges { node { ... } } } }"
  }
}
```

### EAPI/REST Integration

Call Colleague REST endpoints:

```json
{
  "class": "ethosProxyGetFilter",
  "config": {
    "resource": "academic-periods",
    "filter": "?criteria={\"code\":\"{{context.termCode}}\"}"
  }
}
```

### Combined Approach

A single pipeline can use both:

```
[Get Academic Period via EAPI] 
  ↓
[Extract Period ID]
  ↓
[Query Applications via GraphQL]
  ↓
[Transform and Format]
  ↓
[Upload via SFTP]
```

See `examples/pipeline-config-eapi-with-context.json` for a complete example.

## Commands Quick Reference

```bash
# Help
node scripts/generate-pipeline.js --help

# Generate examples
node scripts/generate-pipeline.js example graphql
node scripts/generate-pipeline.js example eapi
node scripts/generate-pipeline.js list

# Create from config file
node scripts/generate-pipeline.js create my-config.json

# Validate pipeline
node scripts/generate-pipeline.js validate my-pipeline.json

# Validate all
for /f %f in ('dir /b exported_pipelines\*.json') do (
  node scripts/generate-pipeline.js validate exported_pipelines\%f
)

# GraphQL schema discovery
node scripts/schema.js search student
node scripts/schema.js type Student16
node scripts/schema.js field Student16 firstName
node scripts/schema.js validate query.graphql
```

## File Structure

```
response/
│
├── QUICKSTART_PIPELINE_GENERATOR.md           ← Start here (5-min guide)
├── INTEGRATION_PIPELINE_GENERATOR_README.md   ← Overview & patterns
├── PIPELINE_GENERATOR_GUIDE.md                ← Detailed reference
│
├── scripts/
│   ├── generate-pipeline.js                   ← Main tool
│   ├── schema.js                              ← GraphQL schema explorer
│   └── download-schema.js                     ← Fetch schema
│
├── examples/
│   ├── pipeline-config-graphql-simple.json    ← GraphQL config template
│   └── pipeline-config-eapi-with-context.json ← EAPI template with context
│
├── generated-pipelines/
│   ├── README.md                              ← How to use examples
│   ├── example-graphql-starter.json           ← Starter pipeline (GraphQL)
│   └── example-eapi-starter.json              ← Starter pipeline (EAPI)
│
└── exported_pipelines/                        ← Real-world examples
    ├── g82-applicant-id-verification-graphql_v2.0.4.json
    ├── g82-applicant-identity-verification-data_v3.0.1.json
    ├── g82-applicant-verification-eapi_draft.json
    └── guelph-number-of-students_v1.0.1.json
```

## Best Practices

### 1. Always Validate Inputs
Start with a JavaScript transform that validates context parameters:
```javascript
function transform(message, context) {
  if (!context.termCode || !/^[A-Z]\d{2}$/.test(context.termCode)) {
    throw new Error('termCode must be in format like F26');
  }
  return message;
}
```

### 2. Handle Pagination
Always check and log pagination info:
```javascript
const edges = response.data.students.edges;
const totalCount = response.data.students.totalCount;
console.log(`Returned: ${edges.length}, Total: ${totalCount}, Limit: ${context.initLimit}`);
```

### 3. Deduplicate Records
Use Map-based deduplication to avoid duplicates:
```javascript
const seen = new Map();
for (const edge of edges) {
  if (!seen.has(edge.node.id)) {
    seen.set(edge.node.id, edge.node);
  }
}
```

### 4. Document Complex Logic
Add comments explaining non-obvious transforms:
```javascript
// Extract primary email or fall back to first available
const email = (student.emails?.find(e => e.type === 'primary') || 
               student.emails?.[0])?.value || '';
```

### 5. Handle Errors Explicitly
Always throw descriptive errors:
```javascript
if (!response.data) {
  throw new Error('No data returned from query');
}
if (response.errors?.length) {
  throw new Error(`GraphQL errors: ${response.errors.map(e => e.message).join('; ')}`);
}
```

## Common Patterns

### Pattern: GraphQL → CSV → SFTP
```
[Validate] → [GraphQL Query] → [Transform to CSV] → [SFTP Upload]
```
Best for: Simple data extraction and export

### Pattern: EAPI → Extract Context → EAPI → Export
```
[Get Period] → [Extract ID] → [Get Apps] → [Transform] → [Upload]
```
Best for: Multi-step queries where later steps depend on earlier results

### Pattern: Deduplication
```
[Query] → [Deduplicate by ID] → [Format] → [Upload]
```
Best for: Ensuring unique records in output

### Pattern: Complex Transformation
```
[Query 1] → [Query 2] → [Merge/Filter] → [Aggregate] → [Format] → [Upload]
```
Best for: Combining data from multiple sources

## Testing Your Pipelines

### In Integration Manager UI
1. Import your pipeline
2. Click "Test" or "Run"
3. Set parameters (e.g., `termCode: "F26"`, `initLimit: 10`)
4. Review segment outputs
5. Check the SFTP file was created

### Before Importing
1. Validate JSON: `node scripts/generate-pipeline.js validate my-pipeline.json`
2. For GraphQL: `node scripts/schema.js validate my-query.graphql`
3. Test parameters are correct
4. Verify SFTP credentials work

## Documentation

| Document | Best For |
|----------|----------|
| **QUICKSTART_PIPELINE_GENERATOR.md** | Getting started in 5 minutes |
| **INTEGRATION_PIPELINE_GENERATOR_README.md** | Understanding concepts and patterns |
| **PIPELINE_GENERATOR_GUIDE.md** | Detailed reference for all segment types |
| **generated-pipelines/README.md** | Customizing starter examples |
| **scripts/generate-pipeline.js** | Understanding the implementation (source code) |

## Next Steps

1. **Start here:** Read [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)
2. **Generate an example:** `node scripts/generate-pipeline.js example graphql`
3. **Understand the structure:** Review the generated JSON
4. **Study the guide:** Read [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)
5. **Customize:** Edit for your use case
6. **Validate:** Run the validator
7. **Import:** Test in Integration Manager
8. **Schedule:** Set up automated execution

## Support & Troubleshooting

### "Invalid JSON" on import
```bash
node scripts/generate-pipeline.js validate my-pipeline.json
```

### GraphQL query error
```bash
node scripts/schema.js validate my-query.graphql
node scripts/schema.js search student  # Find available types
node scripts/schema.js type Student16  # View type fields
```

### Transform doesn't work
Add debugging to understand data flow:
```javascript
console.log(JSON.stringify(message.payload, null, 2));
```

### SFTP upload fails
Verify in the SFTP Put segment:
- `host`, `username`, `fileName` are correct
- Private key is in OpenSSH format
- Permissions allow write to destination

## Conclusion

You now have a complete, production-ready solution to:

✅ Generate integration pipelines programmatically  
✅ Combine GraphQL and YAML API approaches  
✅ Create importable JSON for Integration Manager  
✅ Validate pipelines before import  
✅ Version control and document pipelines  
✅ Build reusable pipeline templates  

**Start with:** [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)

**Reference:** [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)

**Examples:** [generated-pipelines/](./generated-pipelines/) and [examples/](./examples/)
