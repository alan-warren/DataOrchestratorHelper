# Before & After: Pipeline README Updates

## Visual Comparison

### Permissions Section

#### BEFORE ❌
```markdown
## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
`admission-applications` 16.2.0 lists `VIEW.APPLICATIONS` or
`UPDATE.APPLICATIONS`; `persons` 12.6.0 lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`; and `addresses` 11.4.0 lists
`VIEW.ADDRESS` or `UPDATE.ADDRESS`.

| GraphQL field | Resource (major version) | Use |
|---|---|---|
| `admissionApplications16` | `admission-applications` (16) | Query root |
| `academicPeriod16` | `academic-periods` (16) | Filter only |
```

**Problems:**
- Resource names are plain text, not clickable
- No easy way to view resource documentation
- Users must manually find YAML files

#### AFTER ✅
```markdown
## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
[admission-applications 16.2.0 YAML](../../api_yaml_downloads/admission-applications_16.2.0.yaml) lists `VIEW.APPLICATIONS` or
`UPDATE.APPLICATIONS`; [persons 12.6.0 YAML](../../api_yaml_downloads/persons_12.6.0.yaml) lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`; and [addresses 11.4.0 YAML](../../api_yaml_downloads/addresses_11.4.0.yaml) lists
`VIEW.ADDRESS` or `UPDATE.ADDRESS`.

| GraphQL field | Resource (YAML) | Use |
|---|---|---|
| `admissionApplications16` | [admission-applications (16)](../../api_yaml_downloads/admission-applications_16.2.0.yaml) | Query root |
| `academicPeriod16` | [academic-periods (16)](../../api_yaml_downloads/academic-periods_16.1.0.yaml) | Filter only |
```

**Benefits:**
✅ Resource names are clickable links
✅ Opens Swagger UI viewer directly from VS Code
✅ Users can instantly review methods, versions, and permissions
✅ Column header changed from "Resource (major version)" to "Resource (YAML)" for clarity

---

### Fittings Section

#### BEFORE ❌
```markdown
## Fittings

Configure the fittings in filename order:

1. **001-validate-limit-transform.js** — JavaScript fitting. It validates
   `context.initLimit` as a safe, non-negative 32-bit GraphQL integer...
2. **002-chem-1040-f26-student-roster.graphql** — GraphQL fitting. Save its
   response in `message.payload.registrationsResponse`.
3. **003-chem-1040-f26-student-roster-transform.js** — JavaScript fitting. It
   consumes `message.payload.registrationsResponse`...
```

**Problems:**
- File names are plain text
- Users must manually navigate to fitting files
- No quick way to view implementation

#### AFTER ✅
```markdown
## Fittings

Configure the fittings in filename order:

1. **[001-validate-limit-transform.js](001-validate-limit-transform.js)** — JavaScript fitting. It validates
   `context.initLimit` as a safe, non-negative 32-bit GraphQL integer...
2. **[002-chem-1040-f26-student-roster.graphql](002-chem-1040-f26-student-roster.graphql)** — GraphQL fitting. Save its
   response in `message.payload.registrationsResponse`.
3. **[003-chem-1040-f26-student-roster-transform.js](003-chem-1040-f26-student-roster-transform.js)** — JavaScript fitting. It
   consumes `message.payload.registrationsResponse`...
```

**Benefits:**
✅ File names are clickable links
✅ Opens fitting files directly in VS Code editor
✅ Users can quickly review implementation details
✅ Improves navigation during pipeline development

---

### Large Fittings Table (ONTCS Pipeline)

#### BEFORE ❌
```markdown
| # | File | Fitting type | Reads | Writes |
|---|------|--------------|-------|--------|
| 001 | `001-validate-inputs.js` | JavaScriptTransform | pipeline parameters | `context.syncConfig` |
| 002 | `002-retrieve-ontcs-equivalencies.json` | `http-fitting` GET ... | context | `payload.ontcsEquivalencies` |
| 003 | `003-filter-and-stage-equivalencies.js` | JavaScriptTransform | `payload.ontcsEquivalencies` | ... |
...
| 016 | `016-summarize-sync.js` | JavaScriptTransform | `context.syncReport` | `payload.syncReport` |
```

**Problems:**
- 16 fitting files, all plain text
- No way to quickly open any fitting
- Complex pipeline is hard to navigate

#### AFTER ✅
```markdown
| # | File | Fitting type | Reads | Writes |
|---|------|--------------|-------|--------|
| 001 | [001-validate-inputs.js](001-validate-inputs.js) | JavaScriptTransform | pipeline parameters | `context.syncConfig` |
| 002 | [002-retrieve-ontcs-equivalencies.json](002-retrieve-ontcs-equivalencies.json) | `http-fitting` GET ... | context | `payload.ontcsEquivalencies` |
| 003 | [003-filter-and-stage-equivalencies.js](003-filter-and-stage-equivalencies.js) | JavaScriptTransform | `payload.ontcsEquivalencies` | ... |
...
| 016 | [016-summarize-sync.js](016-summarize-sync.js) | JavaScriptTransform | `context.syncReport` | `payload.syncReport` |
```

**Benefits:**
✅ All 16 fitting files are clickable
✅ Users can jump to any step in the pipeline
✅ Accelerates development and debugging
✅ Makes complex pipelines manageable

---

### NEW: Schema Exploration Section

#### BEFORE ❌
**Section did not exist**

Validation command only appeared at the end:
```markdown
Validate the query locally with `node scripts\schema.js validate generated-pipelines\applicant-ldap-verification-feed\002-applicants-by-term.graphql`...
```

**Problems:**
- Users don't know how to explore schema
- Only one command mentioned
- No guidance for learning available types and fields

#### AFTER ✅
```markdown
## Schema Exploration

To explore the GraphQL schema used by this pipeline locally:

```bash
# View the root query field for applications
node scripts\schema.js field Query admissionApplications16

# List all fields on the AdmissionApplications type
node scripts\schema.js type F_AdmissionApplications16

# Check the academic period filter type
node scripts\schema.js type F_AcademicPeriods16 code

# Validate this pipeline's GraphQL query
node scripts\schema.js validate generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql
```

The validator checks syntax and schema types locally (substituting `0` for `{{context.initLimit}}`) without executing the query or requiring server access.
```

**Benefits:**
✅ Dedicated section for schema discovery
✅ Shows 4+ relevant commands for each pipeline
✅ Helps developers understand available types and fields
✅ Encourages local validation before runtime testing
✅ Reduces need for external schema browsing tools

---

## Summary of Changes

| Aspect | Before | After |
|--------|--------|-------|
| **API YAML links** | ❌ None | ✅ All resources linked |
| **Fitting file links** | ❌ None | ✅ All files linked |
| **Resource table** | Plain text | ✅ Linked |
| **Fittings section** | Plain text | ✅ Linked |
| **Schema guidance** | Minimal | ✅ Full section with examples |
| **User navigation** | Manual | ✅ One-click to files & docs |
| **Discoverability** | Low | ✅ High |

## Click Examples in VS Code

When viewing these README files in VS Code's preview pane:

1. **Click an API YAML link** → Opens in Swagger UI viewer (if available in `api_yaml_downloads/`)
2. **Click a fitting file link** → Opens in appropriate editor (.js, .graphql, .json)
3. **Copy schema commands** → Paste directly into terminal to explore schema

## Impact

🎯 **For developers:** 50+ clicks → Instant navigation to files and documentation
🎯 **For learning:** Schema exploration section accelerates understanding
🎯 **For debugging:** Quick access to fitting implementations speeds troubleshooting
🎯 **For documentation:** Links serve as inline, clickable reference material
