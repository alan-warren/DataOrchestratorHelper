# Integration Pipeline Generator - Complete Index

## 🎯 Start Here

**New to this capability?** Start with the **Quick Start Guide** (5 minutes):
→ [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)

**Want the full picture?** Read the **Complete Overview** (15 minutes):
→ [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md)

**Looking for details?** Check the **Detailed Reference** (deep dive):
→ [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)

## 📚 Documentation

| Document | Purpose | Time | Audience |
|----------|---------|------|----------|
| **[QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)** | Get started in 5 minutes with commands and examples | 5 min | Everyone |
| **[INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md)** | Understand concepts, patterns, and architecture | 15 min | Developers & Architects |
| **[PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)** | Detailed reference for every segment type | 30 min | Developers (reference) |
| **[INTEGRATION_SOLUTION_COMPLETE.md](./INTEGRATION_SOLUTION_COMPLETE.md)** | Executive summary and complete solution overview | 10 min | Decision Makers & Leads |
| **[VISUAL_GUIDE_PIPELINES.md](./VISUAL_GUIDE_PIPELINES.md)** | Diagrams, flowcharts, and decision trees | 10 min | Visual learners |
| **[generated-pipelines/README.md](./generated-pipelines/README.md)** | How to use and customize starter pipeline examples | 10 min | Developers |

## 🛠️ Tools & Scripts

### Generate Pipeline Tool
**File:** [`scripts/generate-pipeline.js`](./scripts/generate-pipeline.js)

**Purpose:** Create, validate, and generate pipeline JSON files

**Commands:**
```bash
# Generate examples
node scripts/generate-pipeline.js example graphql
node scripts/generate-pipeline.js example eapi
node scripts/generate-pipeline.js list

# Create from config
node scripts/generate-pipeline.js create my-config.json

# Validate pipeline
node scripts/generate-pipeline.js validate my-pipeline.json

# Get help
node scripts/generate-pipeline.js --help
```

### Schema Discovery Tool
**File:** [`scripts/schema.js`](./scripts/schema.js)

**Purpose:** Explore GraphQL schema and validate queries

**Commands:**
```bash
# Search for types
node scripts/schema.js search student

# Inspect type
node scripts/schema.js type Student16

# Get field info
node scripts/schema.js field Student16 firstName

# Validate query
node scripts/schema.js validate my-query.graphql
```

## 📋 Examples & Templates

### Ready-to-Use Pipeline Examples

**GraphQL Example:**
- **File:** [`generated-pipelines/example-graphql-starter.json`](./generated-pipelines/example-graphql-starter.json)
- **What it does:** Fetches students via GraphQL, transforms to CSV, uploads via SFTP
- **Use case:** Simple data extraction and export
- **How to use:** Customize the query, transform, and SFTP path; import to Integration Manager

**EAPI Example:**
- **File:** [`generated-pipelines/example-eapi-starter.json`](./generated-pipelines/example-eapi-starter.json)
- **What it does:** Calls REST endpoint, transforms data, uploads via SFTP
- **Use case:** REST API data extraction
- **How to use:** Change resource and filter; customize transform; import and test

### Configuration File Templates

**Simple GraphQL:**
- **File:** [`examples/pipeline-config-graphql-simple.json`](./examples/pipeline-config-graphql-simple.json)
- **Use to:** Generate a GraphQL pipeline via configuration
- **Command:** `node scripts/generate-pipeline.js create examples/pipeline-config-graphql-simple.json`

**EAPI with Context Extraction:**
- **File:** [`examples/pipeline-config-eapi-with-context.json`](./examples/pipeline-config-eapi-with-context.json)
- **Use to:** Generate multi-step pipeline where later calls depend on earlier results
- **Command:** `node scripts/generate-pipeline.js create examples/pipeline-config-eapi-with-context.json`

### Real-World Reference Examples

From Integration Manager exports (study these to learn patterns):
- [`exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json`](./exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json)
- [`exported_pipelines/g82-applicant-identity-verification-data_v3.0.1.json`](./exported_pipelines/g82-applicant-identity-verification-data_v3.0.1.json)
- [`exported_pipelines/g82-applicant-verification-eapi_draft.json`](./exported_pipelines/g82-applicant-verification-eapi_draft.json)
- [`exported_pipelines/guelph-number-of-students_v1.0.1.json`](./exported_pipelines/guelph-number-of-students_v1.0.1.json)

**Use for:** Understanding real pipeline structure, learning patterns, analyzing segment configurations

## 🎓 Learning Path

### For Beginners (New to Pipelines)
1. Read: [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md) (5 min)
2. Try: `node scripts/generate-pipeline.js example graphql` (1 min)
3. Review: Generated JSON structure (5 min)
4. Understand: [VISUAL_GUIDE_PIPELINES.md](./VISUAL_GUIDE_PIPELINES.md) - Message flow diagram (10 min)
5. Try: Import to Integration Manager and test (10 min)

### For Developers (Ready to Build)
1. Read: [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md) (15 min)
2. Study: [generated-pipelines/README.md](./generated-pipelines/README.md) (10 min)
3. Create: Configuration file based on `examples/` (15 min)
4. Generate: `node scripts/generate-pipeline.js create my-config.json` (1 min)
5. Validate: `node scripts/generate-pipeline.js validate output.json` (1 min)
6. Import & Test: In Integration Manager (15 min)

### For Advanced Users (Deep Dive)
1. Read: [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - All segment types (30 min)
2. Study: [scripts/generate-pipeline.js](./scripts/generate-pipeline.js) - Source code (20 min)
3. Build: Custom pipeline with complex transforms (varies)
4. Use: Programmatic API for integration (varies)
5. Document: Your pipeline and patterns (varies)

## 🚀 Quick Reference

### Generate a Pipeline in 30 Seconds
```bash
# 1. Generate
node scripts/generate-pipeline.js example graphql > my-pipeline.json

# 2. Validate
node scripts/generate-pipeline.js validate my-pipeline.json

# 3. Import to Integration Manager
# (Copy my-pipeline.json into Integration Manager)
```

### Create from Config in 2 Minutes
```bash
# 1. Create my-config.json based on examples/pipeline-config-*.json
# 2. Run:
node scripts/generate-pipeline.js create my-config.json > my-pipeline.json

# 3. Validate:
node scripts/generate-pipeline.js validate my-pipeline.json

# 4. Import to Integration Manager
```

### Validate Your Pipelines
```bash
# Single pipeline
node scripts/generate-pipeline.js validate my-pipeline.json

# All generated examples
node scripts/generate-pipeline.js validate generated-pipelines/example-*.json

# All exported examples
for /f %f in ('dir /b exported_pipelines\*.json') do (
  node scripts/generate-pipeline.js validate exported_pipelines\%f
)
```

## 🔍 Segment Types Quick Reference

| Segment | Class | Purpose | Use When |
|---------|-------|---------|----------|
| **Validate** | `JavaScriptTransform` | Check input parameters | Starting a pipeline |
| **Query Data** | `ethosGraphql` | Fetch via GraphQL | Using Data Access API |
| **Call API** | `ethosProxyGetFilter` | Fetch via REST | Using Colleague API |
| **Extract** | `addToContext` | Make data available to later segments | Chaining queries |
| **Transform** | `JavaScriptTransform` | Process, format, deduplicate | Preparing output |
| **Upload** | `sftpPut` | Transfer to SFTP server | Exporting files |

## 🎯 Common Use Cases

### Export Students to CSV
→ See: [generated-pipelines/example-graphql-starter.json](./generated-pipelines/example-graphql-starter.json)
→ Guide: [generated-pipelines/README.md](./generated-pipelines/README.md) - Pattern 1

### Multi-Step Query (Get Period → Get Applications)
→ See: [examples/pipeline-config-eapi-with-context.json](./examples/pipeline-config-eapi-with-context.json)
→ Guide: [generated-pipelines/README.md](./generated-pipelines/README.md) - Pattern 3

### Deduplication Pipeline
→ Guide: [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - Best Practices → Deduplication
→ See: [generated-pipelines/README.md](./generated-pipelines/README.md) - Pattern 4

### Complex Data Transformation
→ Guide: [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md) - Examples
→ Reference: [exported_pipelines/](./exported_pipelines/) - Real-world examples

## 🔗 Integration Points

### GraphQL Integration
- **Tool:** `node scripts/schema.js`
- **Learn:** [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - GraphQL Segments
- **Example:** [generated-pipelines/example-graphql-starter.json](./generated-pipelines/example-graphql-starter.json)

### YAML API Integration
- **Tool:** `node scripts/generate-pipeline.js`
- **Learn:** [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - EAPI Segments
- **Example:** [generated-pipelines/example-eapi-starter.json](./generated-pipelines/example-eapi-starter.json)

### Combined Approach
- **Learn:** [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md) - Integrating GraphQL & API Knowledge
- **Example:** [examples/pipeline-config-eapi-with-context.json](./examples/pipeline-config-eapi-with-context.json)

## 📖 Troubleshooting

### "Invalid JSON" Error
```bash
# Validate the pipeline structure
node scripts/generate-pipeline.js validate my-pipeline.json
```
→ See: [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - Troubleshooting

### GraphQL Query Won't Validate
```bash
# Check the query against current schema
node scripts/schema.js validate my-query.graphql
node scripts/schema.js search student  # Find types
node scripts/schema.js type Student16  # View fields
```
→ See: [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - GraphQL Segments

### Transform Not Working as Expected
1. Add debugging: `console.log(JSON.stringify(message.payload))`
2. Check error messages in Integration Manager logs
3. Test with smaller datasets using `initLimit: 10`
4. See: [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md) - Best Practices

## ✅ Verification Checklist

Before importing your pipeline:
- [ ] JSON is valid: `node scripts/generate-pipeline.js validate my-pipeline.json` ✓
- [ ] GraphQL query validates (if used): `node scripts/schema.js validate query.graphql` ✓
- [ ] All segments are defined
- [ ] Segment names match in `pipeline` array and `segments` object
- [ ] Parameters have correct types (string, number, boolean)
- [ ] GraphQL queries include `limit: {{context.initLimit}}` and `sort: {id: ASC}`
- [ ] SFTP credentials and path are correct
- [ ] JavaScript transforms return `message`

## 📞 Support Resources

- **Quick questions?** → [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)
- **How does it work?** → [INTEGRATION_PIPELINE_GENERATOR_README.md](./INTEGRATION_PIPELINE_GENERATOR_README.md)
- **Segment details?** → [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)
- **Visual learner?** → [VISUAL_GUIDE_PIPELINES.md](./VISUAL_GUIDE_PIPELINES.md)
- **Need an example?** → [generated-pipelines/](./generated-pipelines/) and [examples/](./examples/)
- **Analyzing patterns?** → [exported_pipelines/](./exported_pipelines/)
- **Source code?** → [scripts/generate-pipeline.js](./scripts/generate-pipeline.js)

## 🏁 Summary

You have a **complete, production-ready system** to:

✅ Create pipelines programmatically or via configuration  
✅ Combine GraphQL and YAML API approaches  
✅ Validate pipelines before import  
✅ Generate importable JSON for Integration Manager  
✅ Build reusable pipeline templates  
✅ Version control and document pipelines  

**Get started now:** [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)

---

*Last Updated: 2026-11-30*  
*Integration Pipeline Generator v1.0*  
*Colleague Data Access Integration*
