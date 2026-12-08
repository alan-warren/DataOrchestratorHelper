# Applicant LDAP Verification Feed (Updated Example with Editor Links)

This pipeline selects applications whose academic-period code matches `context.currentApplTerm` (for example `F26`). One GraphQL query follows each application to the applicant, credentials, birthdate, and home-address postal code. It includes all application statuses and deduplicates applicants by person GUID in the response received by the transform. It does not itself write to LDAP.

## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml) lists `VIEW.APPLICATIONS` or
`UPDATE.APPLICATIONS`; [persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml) lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`; and [addresses 11.4.0 YAML](api_yaml_downloads/addresses_11.4.0.yaml) lists
`VIEW.ADDRESS` or `UPDATE.ADDRESS`. Prefer the view permissions for this
read-only pipeline. `UPDATE.ADDRESS` is spelled that way in the catalog;
confirm its actual MRPR name before using it. The [academic-periods 16.1.0 YAML](api_yaml_downloads/academic-periods_16.1.0.yaml)
GET specification does not state an MRPR permission; confirm requirements on
MRPR rather than assuming none is needed.

**Ethos Integration Management:** Load these resources into Data Access and
authorize them for GraphQL on the application associated with the pipeline's
Ethos API key:

| GraphQL field | Resource (YAML) | Use |
|---|---|---|
| `admissionApplications16` | [admission-applications (16)](api_yaml_downloads/admission-applications_16.2.0.yaml) | Query root |
| `academicPeriod16` | [academic-periods (16)](api_yaml_downloads/academic-periods_16.1.0.yaml) | Filter only |
| `applicant12` | [persons (12)](api_yaml_downloads/persons_12.6.0.yaml) | Linked applicant |
| `address11` | [addresses (11)](api_yaml_downloads/addresses_11.4.0.yaml) | Linked address |

These are resource dependencies inferred from the current query and schema, not
proof that a particular deployment enforces each one. Confirm versions,
resource loading, MRPR assignments, and linked/filter authorization in the
target environment.

## Data Orchestrator / Data Connect fittings

Enter the fittings in this order:

1. **JavaScript transform — Validate inputs:** [001-validate-inputs.js](generated-pipelines/applicant-ldap-verification-feed/001-validate-inputs.js). Checks the term code and the non-negative GraphQL integer `context.initLimit`; leaves the message unchanged. Run this before the GraphQL fitting so unquoted limit interpolation is safe.

2. **GraphQL — Get applicants:** [002-applicants-by-term.graphql](generated-pipelines/applicant-ldap-verification-feed/002-applicants-by-term.graphql). Set the output target to `applicationsResponse`. It filters by `academicPeriod16.code`, sorts applications by `id` ascending, and uses `limit: {{context.initLimit}}`. The limit applies to application rows, not distinct people.

3. **JavaScript transform — Format applicants:** [003-format-applicants.js](generated-pipelines/applicant-ldap-verification-feed/003-format-applicants.js). Reads `message.payload.applicationsResponse` and replaces the payload with `applicants` and `applicationCounts`. A missing birthdate, colleague ID, or postal code becomes an empty string. If several matching credentials or home addresses exist, the last matching value is used, including a missing postal code on the last home address.

Example output (fictional data):

```json
{
  "applicants": [
    { "colleagueId": "1234567", "dateOfBirth": "2000-01-01", "postalCode": "12345" }
  ],
  "applicationCounts": {
    "returned": 1,
    "total": 25,
    "initLimit": 1,
    "countMatchesTotal": false
  }
}
```

`applicationCounts.returned` counts applications before person deduplication. `total` is the response's `totalCount` (or `null` if absent); `countMatchesTotal` is `null` if the total is unavailable. The transform does not fail on a count mismatch, including when `initLimit` is `0`. It still fails on GraphQL errors, malformed responses, or missing applicant GUIDs.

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

## Runtime inputs and completeness

Set `context.currentApplTerm` to the desired term code. The input validator accepts only ASCII letters, digits, `_`, and `-`; use a runtime-supported GraphQL string encoder if actual codes require other characters.

Use a positive `context.initLimit` for interactive testing within Data Connect's two-minute timeout. **Set the limit default parameter to `0` for an integration pipeline or any run that must process complete query results.** Verify that the runtime actually treats `0` as unlimited: this has not yet been tested.

Pagination and page aggregation are also unverified. The transform deduplicates only the edges supplied to one invocation. A mismatch can be expected with a positive test limit but can also indicate incomplete results, including with a limit of `0`. A matching count alone does not prove complete processing. Verify the runtime's `totalCount` semantics, page aggregation, and cross-page deduplication before using the feed for complete results. Validate the query locally with `node scripts\schema.js validate generated-pipelines\applicant-ldap-verification-feed\002-applicants-by-term.graphql`; local validation substitutes `0` for the limit placeholder and does not test Mustache interpolation, permissions, server execution, or performance.

---

## Key Improvements in This Example

✅ **Fitting files are linked:** Each `.js` and `.graphql` file is clickable and opens in the editor
✅ **API YAML is linked:** All Colleague EEDM resources link to their YAML documentation for quick reference
✅ **Schema exploration included:** `Schema Exploration` section shows how to use `node scripts\schema.js` to explore types and validate queries
✅ **Cross-platform paths:** All links use forward slashes for compatibility on Windows, Mac, and Linux
✅ **Permissions table enhanced:** Resource links in the table allow users to quickly review YAML while reading permissions
