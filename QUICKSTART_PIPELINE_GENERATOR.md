# Integration Pipeline Generator - Quick Start

## What You Can Do Now

You have a **complete capability to create, validate, and export integration pipelines** compatible with the Ellucian Integration Manager. This builds on your GraphQL and YAML API knowledge to programmatically generate importable pipeline JSON files.

## Three Quick Ways to Get Started

### 1. Generate a Sample Pipeline (Fastest)

```bash
# Generate a GraphQL example pipeline
node scripts/generate-pipeline.js example graphql > my-pipeline.json

# Generate an EAPI example pipeline
node scripts/generate-pipeline.js example eapi > my-pipeline.json
```

Both output valid, importable JSON that you can immediately use in Integration Manager.

### 2. Validate Your Pipelines

```bash
# Check if your pipeline JSON is valid
node scripts/generate-pipeline.js validate my-pipeline.json

# Validate all exported examples to see the pattern
node scripts/generate-pipeline.js validate exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json
```

### 3. Create from Configuration

Create a simple JSON config file, then generate the full pipeline:

```bash
# Use an example config
node scripts/generate-pipeline.js create examples/pipeline-config-graphql-simple.json > output.json

# Or your own config
node scripts/generate-pipeline.js create my-config.json > output.json
```

## Directory Layout

```
├── INTEGRATION_PIPELINE_GENERATOR_README.md  ← Overview & concepts
├── PIPELINE_GENERATOR_GUIDE.md                ← Detailed reference
├── QUICKSTART_PIPELINE_GENERATOR.md          ← This file
│
├── scripts/
│   └── generate-pipeline.js                  ← Main tool
│
├── examples/
│   ├── pipeline-config-graphql-simple.json   ← GraphQL config template
│   └── pipeline-config-eapi-with-context.json ← EAPI config template
│
├── generated-pipelines/
│   ├── README.md                             ← How to use generated examples
│   ├── example-graphql-starter.json          ← GraphQL starter pipeline
│   └── example-eapi-starter.json             ← EAPI starter pipeline
│
└── exported_pipelines/                       ← Real-world examples from Colleague
    ├── g82-applicant-id-verification-graphql_v2.0.4.json
    ├── g82-applicant-identity-verification-data_v3.0.1.json
    ├── g82-applicant-verification-eapi_draft.json
    └── guelph-number-of-students_v1.0.1.json
```

## 5-Minute Walkthrough

### Step 1: Generate an Example Pipeline

```bash
node scripts/generate-pipeline.js example graphql > my-first-pipeline.json
```

This creates a valid pipeline JSON file with:
- ✅ Parameter validation
- ✅ GraphQL query segment
- ✅ Data transformation
- ✅ SFTP upload

### Step 2: Examine the Structure

```bash
# View the generated file (Windows)
type my-first-pipeline.json

# Or use VS Code
code my-first-pipeline.json
```

You'll see:
- `name` - Pipeline identifier
- `description` - Human-readable description  
- `parameters` - Input parameters with types and defaults
- `pipeline` - Execution order of segments
- `segments` - Definition of each segment (validation, query, transform, etc.)

### Step 3: Validate It

```bash
node scripts/generate-pipeline.js validate my-first-pipeline.json
```

You should see:
```
✓ Valid pipeline: my-first-pipeline.json
  Name: example-graphql-pipeline
  Segments: 4
  Parameters: 4
```

### Step 4: Import into Integration Manager

1. In Ellucian Colleague, open **Integration Manager**
2. Navigate to your pipeline library
3. Click **Import** (or Import/Export)
4. Select `my-first-pipeline.json`
5. Review the segments and click **Import**
6. Test with sample data
7. Save and schedule

### Step 5: Customize for Your Use Case

Edit `my-first-pipeline.json`:

**To change what data you fetch:**
- Modify the GraphQL query in the "GQ - Query Data" segment
- Use `node scripts/schema.js search <term>` to find available types

**To change how data is formatted:**
- Edit the JavaScript in the "JT - Transform Data" segment
- Change the CSV format, field extraction, filtering, etc.

**To change where data goes:**
- Modify the fileName in the "SFTP Put" segment

## Understanding Pipelines

A pipeline is a sequence of segments that process data:

```
INPUT
  ↓
[Segment 1: Validate]       ← Check parameters are valid
  ↓
[Segment 2: Query]          ← Fetch data from API (GraphQL or REST)
  ↓
[Segment 3: Transform]      ← Process/format the data
  ↓
[Segment 4: Upload]         ← Transfer to destination (SFTP, etc.)
  ↓
OUTPUT (File on SFTP server)
```

Each segment has a **config** that defines what it does. The `class` determines the segment type:

- `JavaScriptTransform` - Run custom JavaScript code
- `ethosGraphql` - Execute GraphQL query
- `ethosProxyGetFilter` - Call REST API endpoint  
- `sftpPut` - Upload/download files
- `addToContext` - Extract data for later segments

## Common Use Cases

### Use Case 1: "Export students to CSV"

```bash
node scripts/generate-pipeline.js example graphql > export-students.json
```

Then customize:
1. Change the GraphQL query to fetch students
2. Modify the transform to output CSV format
3. Set the filename to `/data/students.csv`
4. Import and schedule

### Use Case 2: "Fetch data from EAPI and export"

```bash
node scripts/generate-pipeline.js example eapi > export-eapi-data.json
```

Then customize:
1. Change the resource and filter to your endpoint
2. Modify the transform as needed
3. Set the filename
4. Import and schedule

### Use Case 3: "Multi-step query"

For complex workflows that need multiple API calls, you can chain segments:

```
[Get Academic Period] → [Extract Period ID] → [Get Applications] → [Transform] → [Upload]
```

See `examples/pipeline-config-eapi-with-context.json` for an example.

## Integrating with GraphQL & YAML API Knowledge

The generator combines your two API approaches:

### GraphQL Segments
- Use `ethosGraphql` class
- Write GraphQL queries using the Data Access schema
- Example: `query { students(limit: 2000) { edges { node { id firstName } } } }`

### EAPI/REST Segments
- Use `ethosProxyGetFilter` class
- Specify resource and filter parameters
- Example: `resource: "admission-applications"`, `filter: "?limit=100"`

### Mixing Both
A single pipeline can use:
- GraphQL to fetch student data
- REST to get additional details
- JavaScript to combine and format
- SFTP to export

## Command Reference

```bash
# Help
node scripts/generate-pipeline.js --help
node scripts/generate-pipeline.js -h

# Generate examples
node scripts/generate-pipeline.js example graphql
node scripts/generate-pipeline.js example eapi
node scripts/generate-pipeline.js list

# Create from config
node scripts/generate-pipeline.js create my-config.json

# Validate
node scripts/generate-pipeline.js validate my-pipeline.json

# Validate all exported pipelines
for /f %f in ('dir /b exported_pipelines\*.json') do (
  node scripts/generate-pipeline.js validate exported_pipelines\%f
)
```

## GraphQL Schema Discovery

Before writing GraphQL queries for your pipelines, explore the schema:

```bash
# Search for types related to "student"
node scripts/schema.js search student

# View all fields in Student16 type
node scripts/schema.js type Student16

# Get details of a specific field
node scripts/schema.js field Student16 firstName

# Validate a GraphQL query
node scripts/schema.js validate my-query.graphql
```

## Configuration File Approach

For more control, create a JSON config file:

```json
{
  "name": "my-pipeline",
  "description": "My Pipeline Description",
  "parameters": [
    { "name": "ethosApiKey", "type": "string", "sensitive": true },
    { "name": "term", "type": "string", "default": "F26" }
  ],
  "segments": [
    {
      "type": "javascript",
      "name": "Validate",
      "code": "function transform(m, c) { return m; }"
    },
    {
      "type": "graphql",
      "name": "Query",
      "query": "query { students { edges { node { id } } } }"
    }
  ]
}
```

Then:
```bash
node scripts/generate-pipeline.js create my-config.json > output.json
```

## Programmatic API (Node.js)

For integration with other tools:

```javascript
const { PipelineBuilder } = require('./scripts/generate-pipeline.js');

const builder = new PipelineBuilder('my-pipeline', 'Description');

builder
  .addParameter('ethosApiKey', 'string', { sensitive: true })
  .addGraphQLSegment('Query', 'query { ... }')
  .addJavaScriptTransform('Transform', 'function transform(m, c) { ... }')
  .addSFTPPut('Upload', { fileName: '/data/output.csv' });

const json = builder.build();
console.log(JSON.stringify(json, null, 2));
```

## Documentation

| Document | Purpose |
|----------|---------|
| **INTEGRATION_PIPELINE_GENERATOR_README.md** | Overview, concepts, and patterns |
| **PIPELINE_GENERATOR_GUIDE.md** | Comprehensive reference for all segment types |
| **generated-pipelines/README.md** | How to use and customize the starter examples |
| **examples/pipeline-config-*.json** | Configuration file templates |
| **exported_pipelines/** | Real-world pipeline examples to learn from |

## Next Steps

1. **Run the examples** - `node scripts/generate-pipeline.js example graphql`
2. **Validate them** - `node scripts/generate-pipeline.js validate generated-pipelines/example-graphql-starter.json`
3. **Study the structure** - Open the JSON file and understand each segment
4. **Review the guide** - Read [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)
5. **Create your own** - Start with an example and customize it
6. **Import & test** - Import into Integration Manager and verify it works
7. **Schedule** - Set up automated execution in Colleague

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Invalid JSON" | Validate with: `node scripts/generate-pipeline.js validate my-pipeline.json` |
| GraphQL error | Test with: `node scripts/schema.js validate my-query.graphql` |
| Transform doesn't work | Add debugging: `console.log(JSON.stringify(message.payload))` |
| Import fails | Check all JSON is valid, segment names are unique |

## Support

For more details, see:
- [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md) - Full overview
- [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - Detailed reference
- [generated-pipelines/README.md](./generated-pipelines/README.md) - Starter examples guide
- [scripts/generate-pipeline.js](./scripts/generate-pipeline.js) - Source code with API docs
