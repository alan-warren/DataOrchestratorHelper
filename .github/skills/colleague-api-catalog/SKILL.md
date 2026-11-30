---
name: colleague-api-catalog
description: Search the local Colleague API YAML catalog for non-GraphQL endpoints, operations, versions, and request or response schemas.
---

# Colleague API Catalog

Use this skill when identifying or inspecting APIs for non-GraphQL integration and pipeline development. The local catalog is under `api_yaml_downloads\production_API_catalog_C`; it is ignored by Git and may be absent, stale, or replaced. Check the current files rather than relying on remembered API details. If the directory is missing, report that rather than assuming an API does not exist.

## Search workflow

Run commands from the workspace root. Search narrowly and cap output; do not dump the catalog or large specifications into the conversation. The directory includes `ColleagueBusAPIs`, `ColleagueEedmAPIs`, `ColleagueSpecAPIs`, `ColleagueWebEthosAPIs`, and `ColleagueWebNonEthosAPIs`. API folders typically include a version, and the same resource may appear in multiple categories or versions.

1. Find candidate filenames and versions. Include both YAML extensions and use `--no-ignore`, since the catalog is Git-ignored:

   ```powershell
   rg --no-ignore --files -g '*.yaml' -g '*.yml' api_yaml_downloads\production_API_catalog_C | Select-String -Pattern 'academic-catalogs' | Select-Object -First 20
   ```

2. Search file contents when the resource name is unknown. Use a specific literal term and narrow the category or folder when possible:

   ```powershell
   rg --no-ignore -n -i -F -g '*.yaml' -g '*.yml' -m 2 'academicPrograms' api_yaml_downloads\production_API_catalog_C | Select-Object -First 20
   ```

   `-m 2` limits matches per file, while `Select-Object` limits displayed lines. Neither a capped result nor a filename search proves that there are no other matches. Refine the term or search individual categories and versions.
3. Inspect only relevant sections of each candidate, using line numbers and bounded reads. For example, `rg -n -F 'academicPrograms' <yaml-file>` finds locations, and `Get-Content <yaml-file> | Select-Object -Skip 250 -First 60` reads a bounded section. Check the surrounding `info`, `paths`, method, parameters, security, response media types, and schemas; a text match alone does not establish an operation's behavior.
4. Follow `$ref` values as written. A reference such as `#/components/schemas/schema-academic-catalogs.json` points to a component in the YAML, not automatically to a separate file. Some folders also contain JSON schema files; inspect those locally when relevant and search them separately with `-g '*.json'`. Do not fetch external references without establishing that it is appropriate.
5. Report the exact category, version, file, endpoint and method, and relevant request/response fields supported by the inspected specification. Distinguish documented behavior from assumptions, and verify pagination, filtering, permissions, authentication, deployment availability, and runtime behavior with the user or actual environment. A local specification does not prove that an API is enabled or behaves identically in a deployment.

For DataConnect fittings or pipelines, also follow the `colleague-data-access` skill and workspace instructions where applicable. Treat catalog and runtime data as sensitive; do not send local content, credentials, or student data to external services.
