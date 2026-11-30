# Integration Pipeline Generator - Visual Guide

## At a Glance

```
┌─────────────────────────────────────────────────────────────────┐
│                   Integration Pipeline Generator                │
│                                                                 │
│  Combines GraphQL & YAML API Knowledge to Create Pipelines    │
└─────────────────────────────────────────────────────────────────┘

                       Three Ways to Create

    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
    │  Examples    │    │ Configuration│    │ Programmatic │
    │  (Fastest)   │    │   File JSON   │    │   Node.js    │
    └──────┬───────┘    └──────┬───────┘    └──────┬───────┘
           │                   │                   │
           └───────────┬───────┴───────┬───────────┘
                       │               │
            ┌──────────▼─────────────────▼──────────┐
            │   Pipeline JSON File                  │
            │   (Importable to Integration Manager) │
            └──────────┬────────────────────────────┘
                       │
            ┌──────────▼────────────────────┐
            │  Validate (Local Checking)   │
            └──────────┬────────────────────┘
                       │
            ┌──────────▼────────────────────┐
            │   Import to Colleague         │
            │   Integration Manager         │
            └──────────┬────────────────────┘
                       │
            ┌──────────▼────────────────────┐
            │  Test & Schedule              │
            └───────────────────────────────┘
```

## Pipeline Message Flow

```
START
  │
  ├─ Input Parameters
  │   • termCode: "F26"
  │   • ethosApiKey: "..."
  │   • initLimit: 0
  │
  ▼
┌─────────────────────────────────────┐
│ [1] JavaScript Transform (Validate) │  
│ ─────────────────────────────────── │
│ ✓ Check termCode format             │
│ ✓ Check initLimit is valid integer  │
│ ✓ Throw errors if invalid           │
└────────────┬────────────────────────┘
             │
             ▼
        (Payload: empty)
             │
             ▼
┌─────────────────────────────────────┐
│ [2] GraphQL Query (Data Fetch)      │
│ ─────────────────────────────────── │
│ ✓ Query Data Access API             │
│ ✓ Filter by termCode                │
│ ✓ Limit by initLimit                │
│ ✓ Sort by ID                        │
└────────────┬────────────────────────┘
             │
             ▼
   (Payload: GraphQL response)
        {
          data: {
            students: {
              totalCount: 500,
              edges: [...]
            }
          }
        }
             │
             ▼
┌─────────────────────────────────────┐
│ [3] JavaScript Transform (Process)  │
│ ─────────────────────────────────── │
│ ✓ Extract student records           │
│ ✓ Deduplicate by ID                 │
│ ✓ Format as CSV                     │
│ ✓ Log pagination info               │
└────────────┬────────────────────────┘
             │
             ▼
   (Payload: CSV string)
   "StudentID|Name|Email\n
    12345|John Doe|john@example.com\n
    67890|Jane Smith|jane@example.com\n"
             │
             ▼
┌─────────────────────────────────────┐
│ [4] SFTP Put (Upload File)          │
│ ─────────────────────────────────── │
│ ✓ Connect to SFTP server            │
│ ✓ Create file on server             │
│ ✓ Write CSV payload                 │
│ ✓ Disconnect                        │
└────────────┬────────────────────────┘
             │
             ▼
          END
   File exists on SFTP server:
   /data/students-F26.csv
```

## Segment Types Overview

```
┌──────────────────────────────────────────────────────────────┐
│                      SEGMENT TYPES                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  JavaScriptTransform (ethosGraphql, addToContext, etc.)     │
│  ├─ What: Run custom JavaScript code                        │
│  ├─ Input: Message with payload & context                  │
│  ├─ Output: Modified message                               │
│  └─ Use for: Validation, transform, extract, dedupe       │
│                                                              │
│  ethosGraphql                                               │
│  ├─ What: Query Colleague Data Access API                 │
│  ├─ Input: GraphQL query string                            │
│  ├─ Output: GraphQL response in payload                    │
│  └─ Use for: Fetch students, applicants, etc.             │
│                                                              │
│  ethosProxyGetFilter                                        │
│  ├─ What: Call Colleague REST API endpoint                │
│  ├─ Input: Resource name & filter parameters              │
│  ├─ Output: REST response in payload                       │
│  └─ Use for: Get academic periods, applications           │
│                                                              │
│  addToContext                                               │
│  ├─ What: Extract data to context                         │
│  ├─ Input: Payload with data to extract                   │
│  ├─ Output: Context updated for later segments            │
│  └─ Use for: Pass data between segments                   │
│                                                              │
│  sftpPut                                                    │
│  ├─ What: Transfer file via SFTP                          │
│  ├─ Input: Payload (buffer/string to write)               │
│  ├─ Output: File written to SFTP server                   │
│  └─ Use for: Upload CSV, XML, or any text file            │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## Common Pipeline Patterns

### Pattern 1: Simple GraphQL Export
```
Diagram:    Validate → GraphQL → Transform → SFTP
Purpose:    Export student data to CSV
Data Flow:  Parameters → Students → CSV → File
```

### Pattern 2: EAPI with Context Chain
```
Diagram:    Get Period → Extract ID → Get Apps → Transform → SFTP
Purpose:    Multi-step query where later queries depend on earlier data
Data Flow:  Term Code → Period ID → Applications → CSV → File
```

### Pattern 3: Deduplication Pipeline
```
Diagram:    Query → Deduplicate → Format → SFTP
Purpose:    Remove duplicate records before export
Data Flow:  Raw Data → Unique IDs → Formatted → File
```

### Pattern 4: Merge & Aggregate
```
Diagram:    Query1 → Query2 → Merge → Aggregate → SFTP
Purpose:    Combine data from multiple sources
Data Flow:  Source1 + Source2 → Combined → Grouped → File
```

## Step-by-Step: Create & Import Pipeline

```
STEP 1: Generate
└─ node scripts/generate-pipeline.js example graphql
   ✓ Produces valid JSON
   ✓ Ready to customize

STEP 2: Customize
└─ Edit the JSON file
   ✓ Change query to fetch your data
   ✓ Change transform to format output
   ✓ Change SFTP path and credentials

STEP 3: Validate
└─ node scripts/generate-pipeline.js validate my-pipeline.json
   ✓ Checks JSON structure
   ✓ Verifies all segments defined
   ✓ Checks segment classes

STEP 4: Import
└─ In Integration Manager:
   ✓ Click Import
   ✓ Select JSON file
   ✓ Review segments

STEP 5: Test
└─ In Integration Designer:
   ✓ Set test parameters
   ✓ Click Run
   ✓ Monitor each segment

STEP 6: Schedule
└─ In Integration Manager:
   ✓ Save to library
   ✓ Set schedule
   ✓ Configure notifications
```

## Decision Tree: Which Method?

```
                    Need to Create a Pipeline?
                           │
                ┌──────────┴──────────┐
                │                     │
        "Show me an example"      "I know what I want"
                │                     │
                ▼                     ▼
         ┌────────────┐         ┌──────────────┐
         │ Examples   │         │ Config File? │
         │ (Fastest)  │         └──────┬───────┘
         │            │                │
         │ Run:       │         ┌──────┴──────┐
         │ $ example  │         │             │
         │            │      Yes │          No │
         │ Output:    │         ▼             ▼
         │ JSON       │      Config JSON  Programmatic
         │ Ready to   │      API (.js)
         │ customize  │
         └────┬───────┘
              │
              ▼
         Customize
         (edit JSON)
              │
              ▼
         Validate
         ($ validate)
              │
              ▼
         Import to
         Integration Manager
```

## Command Reference - Visual

```
╔══════════════════════════════════════════════════════════════╗
║                GENERATE PIPELINE                             ║
╠══════════════════════════════════════════════════════════════╣
║ $ node scripts/generate-pipeline.js example graphql         ║
║ $ node scripts/generate-pipeline.js example eapi            ║
║ ✓ Outputs JSON to stdout (pipe to file)                     ║
║ ✓ Ready to import to Integration Manager                    ║
╚══════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════╗
║                VALIDATE PIPELINE                             ║
╠══════════════════════════════════════════════════════════════╣
║ $ node scripts/generate-pipeline.js validate pipeline.json  ║
║ ✓ Checks JSON structure                                     ║
║ ✓ Validates segment references                             ║
║ ✓ Reports errors before import                             ║
╚══════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════╗
║                EXPLORE SCHEMA                                ║
╠══════════════════════════════════════════════════════════════╣
║ $ node scripts/schema.js search student                     ║
║ $ node scripts/schema.js type Student16                     ║
║ $ node scripts/schema.js field Student16 firstName          ║
║ $ node scripts/schema.js validate query.graphql            ║
║ ✓ Find types and fields                                     ║
║ ✓ Validate GraphQL queries                                  ║
╚══════════════════════════════════════════════════════════════╝
```

## File Organization

```
response/
│
├── 📄 QUICKSTART_PIPELINE_GENERATOR.md           [Start Here! 5 mins]
├── 📄 INTEGRATION_PIPELINE_GENERATOR_README.md   [Overview & Concepts]
├── 📄 PIPELINE_GENERATOR_GUIDE.md                [Detailed Reference]
├── 📄 INTEGRATION_SOLUTION_COMPLETE.md           [Complete Solution]
│
├── 📁 scripts/
│   ├── 🔧 generate-pipeline.js                   [Main Tool]
│   ├── 🔍 schema.js                              [Schema Explorer]
│   └── 📥 download-schema.js                     [Fetch Schema]
│
├── 📁 examples/
│   ├── 📋 pipeline-config-graphql-simple.json    [Template: GraphQL]
│   └── 📋 pipeline-config-eapi-with-context.json [Template: EAPI]
│
├── 📁 generated-pipelines/
│   ├── 📄 README.md                              [How to Use]
│   ├── 📋 example-graphql-starter.json           [Ready-to-Use]
│   └── 📋 example-eapi-starter.json              [Ready-to-Use]
│
└── 📁 exported_pipelines/                        [Real Examples]
    ├── 📋 g82-applicant-id-verification-graphql_v2.0.4.json
    ├── 📋 g82-applicant-identity-verification-data_v3.0.1.json
    ├── 📋 g82-applicant-verification-eapi_draft.json
    └── 📋 guelph-number-of-students_v1.0.1.json
```

## Key Concepts Map

```
                    GraphQL Query
                        │
                        ▼
            ┌───────────────────────┐
            │ Data Access API       │
            │ (Colleague GraphQL)   │
            └────────────┬──────────┘
                         │
                         ▼
            ┌───────────────────────┐
            │ Pipeline Segment      │
            │ (ethosGraphql)        │
            │ ├─ Query              │
            │ ├─ Target             │
            │ └─ ApiKey             │
            └────────────┬──────────┘
                         │
                         ▼
            ┌───────────────────────┐
            │ Message Payload       │
            │ ├─ GraphQL Response   │
            │ └─ Data               │
            └────────────┬──────────┘
                         │
                         ▼
            ┌───────────────────────┐
            │ Transform Segment     │
            │ (JavaScriptTransform) │
            │ ├─ Extract fields     │
            │ ├─ Format output      │
            │ └─ Deduplicate        │
            └────────────┬──────────┘
                         │
                         ▼
            ┌───────────────────────┐
            │ CSV Buffer            │
            │ (Formatted output)    │
            └────────────┬──────────┘
                         │
                         ▼
            ┌───────────────────────┐
            │ SFTP Segment          │
            │ (sftpPut)             │
            │ ├─ Host               │
            │ ├─ FileName           │
            │ └─ PrivateKey         │
            └────────────┬──────────┘
                         │
                         ▼
            File on SFTP Server
            (Successfully uploaded)
```

## Integration Workflow

```
Your GraphQL & API Knowledge
         │
         ├─ GraphQL Queries
         │  └─ Data Access Schema
         │
         ├─ EAPI/REST Calls
         │  └─ Colleague API Docs
         │
         └─ Transformations
            └─ JavaScript Code
                │
                ▼
      Pipeline Generator
      (Combines all three)
                │
                ├─ Validates JSON
                ├─ Checks structure
                └─ Verifies syntax
                │
                ▼
         Pipeline JSON File
         (Integration Manager format)
                │
                ├─ Import to Colleague
                ├─ Test in Designer
                └─ Schedule Execution
                │
                ▼
         Automated Data Pipeline
         (Runs on schedule)
                │
                ├─ Fetches data
                ├─ Transforms
                └─ Exports to SFTP
```

## Learning Path

```
Minutes:  5          15         30         60+
          │          │          │          │
Beginner: │ ► ► ► ► ► │ ► ► ► ► │ ► ► ► ► │
Path:     │          │          │          │
          └─ Read    └─ Generate └─ Import └─ Schedule
             Quick      Example    to       & Monitor
             Start      Pipeline   Manager  

Skilled:  │          │          │          │
Path:     ├─ Review  ├─ Create  ├─ Deploy ├─ Advanced
          │ Docs     │ Custom   │ Config  │ Patterns
          │ & Ex.    │ Config   │ Mgmt    │
          └─────────┴────────┴────────┴──────
```

## Success Checklist

```
Before Importing:
☐ Generated pipeline JSON file
☐ Validated with: $ validate my-pipeline.json
☐ Reviewed segment names and order
☐ Checked GraphQL query (if using)
☐ Checked SFTP credentials and path
☐ Verified parameters are defined

During Import:
☐ Imported into Integration Manager
☐ Reviewed all segments loaded correctly
☐ Checked segment connections
☐ Verified parameter defaults

After Import:
☐ Tested pipeline with sample data
☐ Checked SFTP file was created
☐ Verified data format/content
☐ Reviewed segment logs
☐ Scheduled for automated execution

Ongoing:
☐ Monitor scheduled runs
☐ Verify SFTP files are created
☐ Check for error notifications
☐ Update if business rules change
```

---

**Start with:** [QUICKSTART_PIPELINE_GENERATOR.md](./QUICKSTART_PIPELINE_GENERATOR.md)

**Generate First Pipeline:** `node scripts/generate-pipeline.js example graphql`

**Reference:** [PIPELINE_GENERATOR_GUIDE.md](./PIPELINE_GENERATOR_GUIDE.md)
