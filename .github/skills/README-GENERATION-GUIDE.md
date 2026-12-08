# Pipeline README Generation Guide

## Overview

This guide explains the enhancements made to the `colleague-data-access` skill to include editor-friendly links in generated pipeline README.md files.

## Updates to colleague-data-access SKILL.md

The skill has been updated to require that all generated pipeline README.md files include Markdown links to open referenced files in the editor. This improves the developer experience by allowing quick navigation to fitting components, API documentation, and schema exploration tools.

## Link Types to Include

### 1. Fitting Component Files

For each fitting file (`.js` and `.graphql`), include Markdown links in both the overview section and detailed descriptions.

**Format:**
```markdown
[001-validate-inputs.js](generated-pipelines/pipeline-name/001-validate-inputs.js)
[002-applicants-by-term.graphql](generated-pipelines/pipeline-name/002-applicants-by-term.graphql)
[003-format-applicants.js](generated-pipelines/pipeline-name/003-format-applicants.js)
```

**Key Points:**
- Use absolute paths from the workspace root
- Use forward slashes (`/`) in link targets for cross-environment compatibility (even on Windows)
- Reference files in both the pipeline overview and step-by-step fitting descriptions

**Example in README:**

```markdown
## Data Orchestrator / Data Connect fittings

Enter the fittings in this order:

1. **JavaScript transform — Validate inputs:** [001-validate-inputs.js](generated-pipelines/applicant-ldap-verification-feed/001-validate-inputs.js). Checks the term code...
2. **GraphQL — Get applicants:** [002-applicants-by-term.graphql](generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql). Set the output target...
3. **JavaScript transform — Format applicants:** [003-format-applicants.js](generated-pipelines/applicant-ldap-verification-feed/003-format-applicants.js). Reads `message.payload.applicationsResponse`...
```

### 2. API YAML Documentation

When referencing Colleague EEDM resources in the Permissions section, include links to their YAML files for quick reference.

**Format:**
```markdown
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml)
[persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml)
[addresses 11.4.0 YAML](api_yaml_downloads/addresses_11.4.0.yaml)
```

**Key Points:**
- Link to YAML files in the `api_yaml_downloads/` directory
- Match resource name and version exactly
- Use forward slashes in paths for cross-environment compatibility
- Include links in the Permissions table or reference list
- The workspace has a Swagger UI custom editor configured for `.yaml` files, which renders documentation beautifully

**Example in README:**

```markdown
## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml) lists `VIEW.APPLICATIONS` or
`UPDATE.APPLICATIONS`; [persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml) lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`; and [addresses 11.4.0 YAML](api_yaml_downloads/addresses_11.4.0.yaml) lists
`VIEW.ADDRESS` or `UPDATE.ADDRESS`.
```

### 3. GraphQL Introspection Schema Access

Provide users with options to explore the GraphQL schema interactively.

**Format — Local command reference:**
```markdown
To explore the schema locally, use:
- `node scripts\schema.js field Query admissionApplications16` to see root query arguments
- `node scripts\schema.js type F_AdmissionApplications16` to list available fields
- `node scripts\schema.js search academic` to find types related to academic periods
```

**Key Points:**
- Explain how to use `node scripts\schema.js` for local schema exploration
- Provide specific examples relevant to the pipeline's query
- Include type names and field names as they appear in the actual schema
- Mention that `node scripts\schema.js validate <query.graphql>` can validate the query file locally

**Example in README:**

```markdown
## Schema Exploration

To explore the GraphQL schema used by this pipeline:

1. Query the root field: `node scripts\schema.js field Query admissionApplications16`
2. Explore the application type: `node scripts\schema.js type F_AdmissionApplications16`
3. Check academic period filters: `node scripts\schema.js type F_AcademicPeriods16 code`
4. Validate this pipeline's GraphQL query: `node scripts\schema.js validate generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql`

The validator checks syntax and schema types locally (substituting `0` for `{{context.initLimit}}`) without executing the query or requiring server access.
```

## Implementation Example

Here's how to structure links in a pipeline README.md file following the new guidelines:

```markdown
# Pipeline Name

This pipeline does X by using Y.

## Data Orchestrator / Data Connect fittings

Enter the fittings in this order:

1. **JavaScript transform — Validate inputs:** [001-validate-inputs.js](generated-pipelines/pipeline-name/001-validate-inputs.js).
   Checks the term code and validates `context.initLimit` as a non-negative GraphQL integer.

2. **GraphQL — Get applicants:** [002-applicants-by-term.graphql](generated-pipelines/pipeline-name/002-applicants-by-term.graphql).
   Set the output target to `applicationsResponse`. Filters by `academicPeriod16.code`.

3. **JavaScript transform — Format applicants:** [003-format-applicants.js](generated-pipelines/pipeline-name/003-format-applicants.js).
   Reads `message.payload.applicationsResponse` and formats the output.

## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml) lists `VIEW.APPLICATIONS` or
`UPDATE.APPLICATIONS`; [persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml) lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`.

| GraphQL field | Resource (YAML) | Use |
|---|---|---|
| `admissionApplications16` | [admission-applications (16)](api_yaml_downloads/admission-applications_16.2.0.yaml) | Query root |
| `applicant12` | [persons (12)](api_yaml_downloads/persons_12.6.0.yaml) | Linked applicant |

**Ethos Integration Management:** Load these resources into Data Access and authorize them for GraphQL on the application associated with the pipeline's Ethos API key.

## Schema Exploration

To explore the GraphQL schema used by this pipeline:

```bash
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16
node scripts\schema.js type F_AcademicPeriods16
node scripts\schema.js validate generated-pipelines/pipeline-name/002-applicants-by-term.graphql
```
```

## Benefits

✓ **Quick Navigation:** Users can click links to open fitting files, API documentation, and query files directly in the editor
✓ **Cross-Platform:** Forward-slash paths work on Windows, Mac, and Linux
✓ **Self-Documenting:** Links serve as inline documentation while remaining clickable
✓ **Schema Discovery:** Local command examples help users explore the GraphQL schema without leaving the README
✓ **API Reference:** YAML links let users review permissions and methods directly from the resource documentation

## VS Code Integration

The workspace is configured with:
- **Custom Swagger UI editor** for `.yaml` files in `api_yaml_downloads/`
- **Text editor** as fallback for other YAML files
- **Built-in GraphQL support** for `.graphql` files
- **JavaScript support** for `.js` fitting files

Links to these files will open in the appropriate editor when clicked in the README.md preview pane.
