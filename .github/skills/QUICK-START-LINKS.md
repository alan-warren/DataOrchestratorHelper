# Quick Start: Editor Links in Pipeline READMEs

## TL;DR

Generated pipeline README.md files now include Markdown links to open files in the editor. This applies to:
1. Fitting component files (`.js` and `.graphql`)
2. API YAML documentation
3. GraphQL schema exploration commands

## Three Link Types

### Type 1: Fitting Files
Point to fitting components in the pipeline folder.

```markdown
[001-validate-inputs.js](generated-pipelines/applicant-ldap-verification-feed/001-validate-inputs.js)
[002-applicants-by-term.graphql](generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql)
[003-format-applicants.js](generated-pipelines/applicant-ldap-verification-feed/003-format-applicants.js)
```

**Where to use:** Fittings section, numbered steps, inline references

### Type 2: API YAML
Point to resource documentation in `api_yaml_downloads/`.

```markdown
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml)
[persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml)
[addresses 11.4.0 YAML](api_yaml_downloads/addresses_11.4.0.yaml)
```

**Where to use:** Permissions section, resource tables, permission references

### Type 3: Schema Exploration
Show how to explore the schema locally.

```bash
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16
node scripts\schema.js type F_AcademicPeriods16 code
node scripts\schema.js validate generated-pipelines/pipeline-name/query.graphql
```

**Where to use:** New "Schema Exploration" section or at the end of the README

## Path Rules

✓ Always use forward slashes (`/`) even on Windows
✓ Paths are relative to workspace root
✓ No `file://` prefix needed in Markdown links
✓ Match resource names and versions exactly

## Example Structure

```markdown
# Pipeline Name

Introduction...

## Data Orchestrator Fittings

1. **Validate inputs:** [001-validate-inputs.js](generated-pipelines/name/001-validate-inputs.js)
2. **Query data:** [002-query.graphql](generated-pipelines/name/002-query.graphql)
3. **Transform:** [003-transform.js](generated-pipelines/name/003-transform.js)

## Permissions

**Resources:**

| GraphQL field | Resource | Use |
|---|---|---|
| `admissionApplications16` | [admission-applications (16)](api_yaml_downloads/admission-applications_16.2.0.yaml) | Query root |
| `applicant12` | [persons (12)](api_yaml_downloads/persons_12.6.0.yaml) | Linked applicant |

## Schema Exploration

```bash
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16
```

...rest of README
```

## VS Code Integration

When you click a link in the README preview:
- `.js` files → JavaScript editor
- `.graphql` files → GraphQL editor
- `.yaml` files in `api_yaml_downloads/` → Swagger UI viewer
- `.yaml` files elsewhere → Text editor

## Full Documentation

📄 See [README-GENERATION-GUIDE.md](README-GENERATION-GUIDE.md) for detailed examples
📄 See [EXAMPLE-README-WITH-LINKS.md](EXAMPLE-README-WITH-LINKS.md) for a complete working example
📄 See [SKILL.md](colleague-data-access/SKILL.md) for the authoritative skill definition
