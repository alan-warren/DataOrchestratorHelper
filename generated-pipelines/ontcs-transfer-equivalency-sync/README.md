# ONTCS transfer equivalency sync

Integration pipeline that retrieves all **incoming** transfer equivalencies for
one ONTCS receiving institution, adapts them to the Colleague
`transfer-equivalencies` Ethos API (COURSE.EQUIVS, `CEQ.*` fields), and decides
per equivalency whether to **POST** (new) or **PUT** (already in Colleague).

- **Full reload** (`syncMode=full`) processes every equivalency ONTCS returns and
  reports Colleague records tagged from ONTCS that are no longer returned. Nothing
  is deleted.
- **Partial update** (`syncMode=partial`) keeps only equivalencies whose
  `publishDate` falls within the last `lookbackHours` (default 48).

`ontcs-transfer-equivalency-sync.pipeline.json` is an importable export assembled
from the numbered fitting files. Treat the numbered files as the source of truth,
and rebuild or hand-edit the export whenever a fitting changes.

## Permissions

**Colleague MRPR:**

| Resource and operation | Catalog permission metadata |
|---|---|
| [educational-institutions 6.4.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/educational-institutions-6.4.0/educational-institutions.yaml) GET | `VIEW.EDUCATIONAL.INSTITUTION` |
| [courses 16.1.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/courses-16.1.0/courses.yaml), [subjects 6.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/subjects-6.0.0/subjects.yaml), [course-levels 6.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/course-levels-6.0.0/course-levels.yaml) GET | The local Colleague EEDM specifications do not state MRPR permissions; confirm them on MRPR. |
| [transfer-equivalencies 1.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueWebEthosAPIs/transfer-equivalencies-1.0.0/transfer-equivalencies.yaml) GET | The local Colleague Web Ethos specification lists `VIEW.TRANSFER.EQUIVALENCY.TEMPLATES, UPDATE.TRANSFER.EQUIVALENCY.TEMPLATES`. It does not specify whether both or either are required; confirm on MRPR. |
| [transfer-equivalencies 1.0.0](../../api_yaml_downloads/production_API_catalog_C/ColleagueWebEthosAPIs/transfer-equivalencies-1.0.0/transfer-equivalencies.yaml) POST and PUT | `UPDATE.TRANSFER.EQUIVALENCY.TEMPLATES` (needed for writes, not the dry-run plan). |

Prefer read-only permissions where sufficient. Missing metadata is not evidence
that a resource requires no permission. Confirm assignments and deployed
versions with the Colleague administrator.

**Ethos Integration Management:** Load these resources into Data Access and
authorize them for GraphQL on the application associated with the pipeline's
Ethos API key:

| GraphQL field | Resource (YAML) | Use |
|---|---|---|
| `educationalInstitutions6` | [educational-institutions (6)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/educational-institutions-6.4.0/educational-institutions.yaml) | Query root |
| `courses16` | [courses (16)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/courses-16.1.0/courses.yaml) | Query root |
| `subject6` | [subjects (6)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/subjects-6.0.0/subjects.yaml) | Linked course subject |
| `courseLevels6` | [course-levels (6)](../../api_yaml_downloads/production_API_catalog_C/ColleagueEedmAPIs/course-levels-6.0.0/course-levels.yaml) | Linked course levels |

Also authorize the direct Ethos proxy resource `transfer-equivalencies` (1) for
GET and, when writes are enabled, POST and PUT. The GraphQL list is inferred
from the current queries and schema; verify linked-resource authorization,
resource loading, permissions, and supported versions in the target environment.
ONTCS HTTP authentication, if required outside the sandbox, is separate.

## Fittings (execution order)

| # | File | Fitting type | Reads | Writes |
|---|------|--------------|-------|--------|
| 001 | [001-validate-inputs.js](001-validate-inputs.js) | JavaScriptTransform | pipeline parameters | `context.syncConfig` |
| 002 | [002-retrieve-ontcs-equivalencies.json](002-retrieve-ontcs-equivalencies.json) | `http-fitting` GET `{{context.ontcsBaseUrl}}/equivalency/SearchTo?rcvrInstitutionID={{context.ontcsInstitutionId}}` | context | `payload.ontcsEquivalencies` |
| 003 | [003-filter-and-stage-equivalencies.js](003-filter-and-stage-equivalencies.js) | JavaScriptTransform | `payload.ontcsEquivalencies` | `context.stagedEquivalencies`, `context.ontcsReturnedIds`, `context.syncReport`; replaces the payload with counts to drop the ~20 MB raw response |
| 004 | [004-colleague-institutions.graphql](004-colleague-institutions.graphql) | ethosGraphql | `context.institutionSystemCodeName` | `payload.colleagueInstitutionsResponse` |
| 005 | [005-colleague-courses.graphql](005-colleague-courses.graphql) | ethosGraphql | — | `payload.colleagueCoursesResponse` |
| 006 | [006-get-existing-transfer-equivalencies.json](006-get-existing-transfer-equivalencies.json) | ethosProxyGetFilter `transfer-equivalencies` v1 | — | `payload.existingEquivalencies` |
| 007 | [007-build-write-plan.js](007-build-write-plan.js) | JavaScriptTransform | payload targets from 004–006 and context | `payload.postItems`, `payload.syncReport`, `context.putItems` |
| 008 | [008-for-each-post-item.json](008-for-each-post-item.json) | forEach | `payload.postItems` | one message per POST body |
| 009 | [009-post-transfer-equivalency.json](009-post-transfer-equivalency.json) | ethosProxyPost, `bodyPath: "$"` | message payload | Colleague |
| 010 | [010-collect-post-results.json](010-collect-post-results.json) | reducer | POST responses | `payload.postResults` |
| 011 | [011-start-put-phase.js](011-start-put-phase.js) | JavaScriptTransform | `payload.postResults`, `context.putItems` | `payload.putItems` |
| 012 | [012-for-each-put-item.json](012-for-each-put-item.json) | forEach | `payload.putItems` | one message per PUT body |
| 013 | [013-set-put-id.js](013-set-put-id.js) | JavaScriptTransform | `payload.id` | `context.putEquivalencyId` |
| 014 | [014-put-transfer-equivalency.json](014-put-transfer-equivalency.json) | ethosProxyPut, `idFromContext: "$.putEquivalencyId"`, not concurrent | message payload | Colleague |
| 015 | [015-collect-put-results.json](015-collect-put-results.json) | reducer | PUT responses | `payload.putResults` |
| 016 | [016-summarize-sync.js](016-summarize-sync.js) | JavaScriptTransform | `context.syncReport` | `payload.syncReport` |

## Parameters

| Parameter | Default | Notes |
|-----------|---------|-------|
| `ethosApiKey` | — | Sensitive. Used by the GraphQL and Ethos proxy fittings. |
| `syncMode` | `partial` | `full` or `partial`. |
| `ontcsInstitutionId` | — | ONTCS receiving institution ID, such as `10221`. |
| `ontcsBaseUrl` | sandbox `…/tcs/system/v2` | Must use https, with no trailing slash or query string. Change for production. |
| `initLimit` | `0` | **Must be `0` for integration runs or whenever complete results are needed.** See [Limits and testing](#limits-and-testing). |
| `lookbackHours` | `48` | Partial mode only. |
| `partialAsOf` | blank (now) | Optional ISO date-time for backfills or reproducible tests. |
| `timeZone` | `America/Toronto` | Used to convert the lookback start to a `publishDate` day. Falls back to UTC if the runtime lacks `Intl` time zone support. The fallback is shown in `partialWindow.timeZone`. |
| `institutionSystemCodeName` | — | `educational-institutions` `systemCodes.name` that stores the ONTCS code, such as `Other ID`. |
| `tcsInstitutionKey` | `code` | `code` matches `sndrInstitutionCode` (for example `CARL`). `id` matches `sndrInstitutionId` (for example `10172`). |
| `academicLevelCode`, `defaultStatusCode` | `UG`, `NE` | Required by the API. Applied on POST, or on PUT only when the existing record lacks a value. |
| `creditCategoryId` | blank | Optional credit-type GUID. The write schema accepts `creditCategory.id`, not a code. |
| `gradeSchemeCode`, `minimumGradeCode` | blank | Optional `transferGradeRequirement` used on POST. |
| `courseNameDelimiter` | `*` | Builds course names as `SUBJ*NUM`. |
| `dryRun` | `true` | When `true`, the plan is built and reported but nothing is written. |
| `allowLimitedWrites` | `false` | Allows writes with a positive `initLimit`. This is risky; see below. |

All values interpolated into templates (`initLimit`, `ontcsInstitutionId`,
`ontcsBaseUrl`, `institutionSystemCodeName`) are validated against strict
character sets in 001 before any template fitting runs. ONTCS data is never
interpolated into a template. Dynamic GraphQL `IN [...]` lists are avoided on
purpose because quoting under Mustache escaping is unverified.

## Mapping

| Colleague `transfer-equivalencies` | Source |
|------------------------------------|--------|
| `educationalInstitution.id`, `educationalInstitutionId` | Institution whose `systemCodes` entry (`name = institutionSystemCodeName`) has a value equal to the TCS code or ID (case-insensitive). The GUID comes from `id`; the Colleague ID comes from the `colleaguePersonId` credential. |
| `title` (max 30) | First sender course title, truncated |
| `startDate` / `endDate` | `startDate` / `endDate`. A null `endDate` is omitted, and a PUT clears an existing end date. |
| `externalCourses[]` | `sndrCourses`: `name = SUBJ*NUM` (max 15, otherwise skipped), `title` truncated to 30 and reported, `credit` |
| `equivalentCourses[]` | `rcvrCourses`: `courseName = SUBJ*NUM`. The name must match exactly one Colleague `courses16` course (subject abbreviation + number), otherwise it is skipped as `courseNotFound` or `courseAmbiguous`. `courseLevelCode` is the course's first level, and `credit` comes from ONTCS. This includes generic `9xxx` courses. |
| `comments[]` | `TCS:<ONTCS id>` tag, plus any existing non-tag comments on PUT |

### POST vs PUT

1. An existing record whose comments contain `TCS:<id>` → PUT. Two or more such records → skipped as `existingTagDuplicate`.
2. Otherwise, fall back to the natural key on *untagged* records: Colleague
   institution ID + external course names + equivalent course names. Exactly one
   unclaimed match → PUT, and the tag is added. More than one → skipped as
   `naturalKeyAmbiguous`.
3. No match → POST with the nil GUID.

A PUT starts from the existing record with `metadata` removed, then replaces only
the ONTCS-managed fields above. Locally maintained fields such as academic
programs, grade requirements, levels, status, and user fields are kept. Existing
child `id`s are reused when names match. Records with no managed-field changes
are counted as `unchanged` and are not written.

## Output and diagnostics

`payload.syncReport` (from 007 and 016) contains:

- `counts`: ONTCS returned, valid, outside the partial window, selected, and
  excluded by limit; `educationalInstitutions6` and `courses16` returned, total,
  `initLimit`, and `countMatchesTotal`; existing records; planned and completed
  POSTs and PUTs; unchanged; untagged existing; orphaned tagged.
- `issueCounts` and up to 500 `issues` (`stage`, `reason`, `tcsId`, `detail`):
  for example, `institutionNotMapped`, `courseNotFound`,
  `externalTitleTruncated`, `colleagueTaggedNotInOntcs`.
- `institutions`: per-TCS-institution mapping status and row count, which shows
  which institutions still need system codes.
- `partialWindow`, `orphanCheck`, and `planSample` (first five POST and PUT bodies).
- `complete`: true only when not a dry run and all planned writes completed.

A count mismatch never throws. It is expected with a positive limit, but at
`initLimit=0` it signals incomplete retrieval and needs investigation.

## Limits and testing

- Integration runs and any run that must be complete **must use
  `initLimit=0`**. Confirm that the GraphQL and Ethos proxy runtimes treat `0`
  as unlimited and aggregate every page. The ONTCS API returned all 19,726 rows
  for 10221 in one unpaged response, about 20 MB in about 17 s, during sandbox
  checks. The fitting does not page ONTCS.
- A positive `initLimit` limits ONTCS rows (after mode filtering, sorted by ID),
  institutions, courses, and existing equivalencies, each to N. This can
  misreport mappings as missing and **misclassify existing records as new**. As a
  result, 001 blocks writes with a positive limit unless `allowLimitedWrites=true`,
  and the orphan check is skipped.
- Recommended rollout: run `dryRun=true` (the default) and review `syncReport`.
  Then run against a test environment with `dryRun=false`, `initLimit=0`, and
  partial mode. Verify the created and updated records in Colleague before
  running a full reload.

## Assumptions and items to verify in the runtime

- **Write API**: the local catalog defines POST and PUT for
  `transfer-equivalencies` v1.0.0 (`UPDATE.TRANSFER.EQUIVALENCY.TEMPLATES`
  permission). The schema marks `endDate` and `comments[]` as required. Confirm
  that omitting `endDate` is accepted for open-ended equivalencies. Confirm that
  this resource writes the same COURSE.EQUIVS records as `course-transfer-equivalencies`
  and is available in your tenant. `contentVersion: 1.0.0` and `acceptVersion: 1`
  are unverified. The POST fitting includes `apiKey`, which the reference POST
  export did not show.
- **GET filtering**: `transfer-equivalencies` GET documents only
  `limit`/`offset`, so every existing record is retrieved and matched in memory.
  Check runtime and memory at your record volume. Also confirm that GET returns
  `comments`, `educationalInstitutionId`, and course names.
- **Institution lookup**: the `systemCodes` filter semantics (whether any array
  element matches) and the presence of the `colleaguePersonId` credential are
  unverified. ONTCS codes must be loaded into the chosen system code for each
  sending institution.
- **`http-fitting`**: the configuration follows the example you provided. Confirm
  where `target` stores the response (assumed `message.payload.ontcsEquivalencies`;
  003 also accepts a JSON string), the size limit, the timeout, and how
  production ONTCS authentication is supplied. The sandbox needs none.
- **forEach/reducer**: the pipeline uses two forEach/reducer blocks in sequence.
  Confirm that a forEach over an **empty** array (for example, a dry run or no
  changes) still lets the pipeline reach 011 and 016. If it does not, the
  `syncReport` in 007's output is the dry-run result. Confirm also that context
  set inside forEach (`putEquivalencyId`) is read by the following PUT, and that
  `ignoreErrors: false` stops the run on a failed write. Earlier writes are not
  rolled back, but re-running is safe because tagged records are then PUT, not
  re-POSTed.
- **Partial window**: `publishDate` has day precision, so the whole calendar day
  containing `now − lookbackHours` is included. Overlapping runs may re-evaluate a
  record; unchanged records are not rewritten.
- **Course names**: assumes Colleague course names are `SUBJECT*NUMBER` and that
  `courses16` `subject6.abbreviation` and `number` reproduce them.

Do not send Colleague data to external services.

## Schema Exploration

To explore the GraphQL schema used by this pipeline locally:

```bash
# View the root query fields for institutions and courses
node scripts\schema.js field Query educationalInstitutions6
node scripts\schema.js field Query courses16

# List all fields on the EducationalInstitutions type
node scripts\schema.js type F_EducationalInstitutions6

# Check the course filter type
node scripts\schema.js type F_Courses16 subject

# Validate this pipeline's GraphQL queries
node scripts\schema.js validate generated-pipelines/ontcs-transfer-equivalency-sync/004-colleague-institutions.graphql
node scripts\schema.js validate generated-pipelines/ontcs-transfer-equivalency-sync/005-colleague-courses.graphql
```

The validator checks syntax and schema types locally (substituting `0` for `{{context.initLimit}}`) without executing the query or requiring server access.
