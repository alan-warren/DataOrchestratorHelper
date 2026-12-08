# CHEM 1040 F26 student roster

This pipeline retrieves registered students for every section whose course is
`CHEM 1040` and whose academic period code is `F26`.

## Permissions

**Colleague MRPR:** For GET, the local Colleague EEDM catalog
[section-registrations 16.1.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/section-registrations-16.1.0/section-registrations.yaml) lists `VIEW.REGISTRATIONS` or
`UPDATE.REGISTRATIONS`, and [persons 12.6.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/persons-12.6.0/persons.yaml) lists `VIEW.ANY.PERSON` or
`CREATE.PERSON` or `UPDATE.PERSON`. Prefer the view permissions for this
read-only pipeline. The GET specifications for [sections 16.1.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/sections-16.1.0/sections.yaml),
[academic-periods 16.1.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/academic-periods-16.1.0/academic-periods.yaml), [courses 16.1.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/courses-16.1.0/courses.yaml), [subjects 6.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/subjects-6.0.0/subjects.yaml), and
[section-title-types 1.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/section-title-types-1.0.0/section-title-types.yaml) do not state MRPR permissions. Confirm their
requirements on MRPR; absence of an annotation does not mean none is needed.

**Ethos Integration Management:** Load these resources into Data Access and
authorize them for GraphQL on the application associated with the pipeline's
Ethos API key:

| GraphQL field | Resource (YAML) | Use |
|---|---|---|
| `sectionRegistrations16` | [section-registrations (16)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/section-registrations-16.1.0/section-registrations.yaml) | Query root |
| `registrant12` | [persons (12)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/persons-12.6.0/persons.yaml) | Linked registrant |
| `section16` | [sections (16)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/sections-16.1.0/sections.yaml) | Linked section and filter |
| `academicPeriod16` | [academic-periods (16)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/academic-periods-16.1.0/academic-periods.yaml) | Filter only |
| `course16` | [courses (16)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/courses-16.1.0/courses.yaml) | Filter only |
| `subject6` | [subjects (6)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/subjects-6.0.0/subjects.yaml) | Filter only |
| `titles.type1` | [section-title-types (1)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/section-title-types-1.0.0/section-title-types.yaml) | Linked section title type |

These are resource dependencies inferred from the current query and schema, not
proof that a particular deployment enforces each one. Confirm versions,
resource loading, MRPR assignments, and linked/filter authorization in the
target environment.

## Fittings

Configure the fittings in filename order:

1. **[001-validate-limit-transform.js](001-validate-limit-transform.js)** — JavaScript fitting. It validates
   `context.initLimit` as a safe, non-negative 32-bit GraphQL integer before the
   GraphQL fitting interpolates it.
2. **[002-chem-1040-f26-student-roster.graphql](002-chem-1040-f26-student-roster.graphql)** — GraphQL fitting. Save its
   response in `message.payload.registrationsResponse`.
3. **[003-chem-1040-f26-student-roster-transform.js](003-chem-1040-f26-student-roster-transform.js)** — JavaScript fitting. It
   consumes `message.payload.registrationsResponse` and replaces the message
   payload with `students` and `registrationCounts`.

## Runtime inputs and output

The query is fixed to the exact course subject abbreviation `CHEM`, course
number `1040`, term code `F26`, and registration status `registered`.

Provide `context.initLimit` to the first fitting. For an integration pipeline,
or any execution that needs all application rows, its default parameter must
be `0`. Confirm in the runtime that `0` means unlimited. A positive value is
useful for interactive testing within the two-minute timeout, but it limits
registration rows rather than necessarily unique students.

Each student output contains:

- `firstName`, `middleName`, and `lastName` from the preferred legal name,
  falling back to another legal name, then a preferred or other personal name.
- `chosenFirstName` from the preferred favored name, falling back to another
  favored name and then to the selected primary name.
- `sectionName` from the first non-empty section title, falling back to the
  section code and then section number.
- `sectionCode` to distinguish registration rows for different section
  instances.

The transform preserves one output row per returned registration. If the same
student is registered in multiple matching sections, the student appears once
for each section. Missing name components become empty strings; a registration
with a missing registrant or section is treated as an error.

`registrationCounts` reports the returned edge count, GraphQL `totalCount`,
active `initLimit`, and whether the returned count matches the total. A mismatch
does not by itself throw because it is expected when a positive test limit is
used, but it can also indicate incomplete retrieval.

## Limitations

Local validation checks only GraphQL syntax and current schema types; it does
not execute the query. Verify in DataConnect with representative data that:

- `0` is treated as unlimited by the runtime and the GraphQL backend;
- pagination is aggregated as needed and all pages are included;
- counts and any cross-page deduplication are correct for this deployment;
- the `registered` alternate filter excludes dropped, canceled, and other
  non-registered statuses as intended;
- legal/favored name categories and the chosen-name fallback match the
  institution's name policy;
- section title ordering yields the intended section name;
- the exact `CHEM`, `1040`, and `F26` codes match the source data; and
- permissions, nested relationship expansion, and query performance are
  acceptable.

Do not send student data to external services.

## Schema Exploration

To explore the GraphQL schema used by this pipeline locally:

```bash
# View the root query field for section registrations
node scripts\schema.js field Query sectionRegistrations16

# List all fields on the SectionRegistrations type
node scripts\schema.js type F_SectionRegistrations16

# Check the section filter type
node scripts\schema.js type F_Sections16 course

# Check the course filter type
node scripts\schema.js type F_Courses16 subject

# Validate this pipeline's GraphQL query
node scripts\schema.js validate generated-pipelines/chem-1040-f26-student-roster/002-chem-1040-f26-student-roster.graphql
```

The validator checks syntax and schema types locally (substituting `0` for `{{context.initLimit}}`) without executing the query or requiring server access.
