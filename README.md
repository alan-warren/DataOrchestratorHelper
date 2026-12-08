# Colleague Data Access helpers

Local tools for exploring the current GraphQL introspection result, validating queries, and developing DataConnect fittings without placing the entire schema in the conversation.

## Setup

Use Node.js 18 or newer. Keep the introspection response at `coll_api_introspection.json` in this directory, then run `npm install`. The file can be replaced at any time: every command reads it again. The `.gitignore` excludes the potentially sensitive schema and installed dependencies if this directory later becomes a repository.

To download a fresh copy of the schema, run:

```powershell
npm run download-schema
```

The script prompts for the Ethos Integration URL (defaulting to `https://integrate.elluciancloud.ca/`) and your Ethos API key. API key input requires an interactive terminal and displays `*` for each character, including pasted text. Backspace removes a character, Ctrl+U clears the key, and Ctrl+C cancels. The API key and returned token are not written to disk.

The script sends the API key only to the `/auth` endpoint, uses the returned response body as the bearer token for `/graphql`, and saves the GraphQL introspection result to `coll_api_introspection.json` with pretty JSON formatting. Animated status indicators show each request and the validation/save steps. During the response download, a progress bar and percentage appear when the server supplies a usable `Content-Length`. If the length is missing or the response is compressed, it shows downloaded bytes with an animation instead: compressed lengths cannot measure the decompressed bytes returned by Node's fetch. The bar measures response transfer, not the server's query execution; a spinner appears while waiting for the response. Redirected output uses plain status lines without animations.

After downloading, the schema can be explored and validated with:

```powershell
node scripts\schema.js search admissionApplications
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16 academicPeriod
node scripts\schema.js type F_AcademicPeriods16 code
node scripts\schema.js field StringFilter EQ
node scripts\schema.js validate examples\applicants-by-term.graphql
node scripts\schema.js validate generated-pipelines\applicant-ldap-verification-feed\002-applicants-by-term.graphql
npm test
```

`search` finds query root fields and type names; it defaults to 30 matches, with an optional limit of up to 200. `type` lists fields or enum values, capped at 80; an optional case-insensitive filter narrows the output. `field` prints a specific field, its arguments and available descriptions. The validator uses GraphQL's introspection-based schema validation and substitutes `0` for `{{context.initLimit}}`. It does not verify actual interpolation, execute queries, or establish server support, security, or performance.

The workspace instructions and `colleague-data-access` skill guide future assistant sessions. The `colleague-api-catalog` skill provides a bounded search workflow for the locally downloaded, Git-ignored API YAML catalog used in non-GraphQL integrations. Depending on the client, newly added instructions or skills may require reloading the workspace or starting a new session.

## Viewing API catalog YAML in VS Code

The workspace settings open `.yaml` and `.yml` files under
`api_yaml_downloads` with a local Swagger UI custom editor. Other YAML files
retain their normal editor. Choose **Show YAML Source** in the preview toolbar,
or use **Reopen Editor With...** and select **Text Editor**, to see the source.

The custom editor uses the installed **Swagger Viewer** (`arjun.swagger-viewer`)
extension's bundled Swagger UI and YAML parser. It renders locally, blocks
network requests and disables **Try it out**; external `$ref` files or URLs
therefore cannot be resolved. Internal component references remain available.
The preview uses a light background for readable Swagger UI text even when the
VS Code theme is dark.
If the viewer's internal bundled dependencies change after an update, the
custom editor may require an update.

On another VS Code installation, install Swagger Viewer, then copy
`.vscode\catalog-swagger-preview` into the local extensions directory as
`local.catalog-swagger-preview-0.1.0` and reload VS Code. On Windows:

```powershell
Copy-Item -Recurse .vscode\catalog-swagger-preview "$env:USERPROFILE\.vscode\extensions\local.catalog-swagger-preview-0.1.0"
```

Reload the VS Code window after installation. To remove the automatic preview,
remove the two `workbench.editorAssociations` entries in
[settings.json](.vscode/settings.json).

## Example: applicants in a term

The [applicant LDAP verification feed](generated-pipelines/applicant-ldap-verification-feed/README.md) contains the numbered fittings and complete setup instructions. A matching copy remains in `examples`. It selects applications by `academicPeriod16.code`, then follows the applicant relationship to credentials, birthdate, and addresses in a **single GraphQL query**. It relies on the current schema and must still be tested in DataConnect against actual data.

1. Run [validate-term-transform.js](examples/validate-term-transform.js) as a JavaScript fitting. It checks `context.currentApplTerm` and `context.initLimit` before interpolation. It accepts only ASCII letters, digits, `_`, and `-` for the term, including `F26`. If your real term codes use other characters, use a runtime-supported GraphQL string encoder instead of expanding this allowlist blindly.
2. Run [applicants-by-term.graphql](examples/applicants-by-term.graphql) as a GraphQL fitting with target `applicationsResponse`. The query uses Mustache placeholders for the term and limit. Only a runtime test can establish that substitution works.
3. Run [applicants-by-term-transform.js](examples/applicants-by-term-transform.js). It reads `message.payload.applicationsResponse`, fails on GraphQL errors or malformed data, and replaces the payload with:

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

The transform produces one row per applicant GUID, regardless of the number of applications. It uses the last `colleaguePersonId` credential and last address whose `addressType` is `home`, matching the supplied example. Missing birthdate, credential, or postal code becomes an empty string. A missing applicant or GUID is an error, since deduplication would be unreliable. No application status is excluded.

Use a positive limit for interactive testing. Set the limit default parameter to `0` for integration pipelines or any run needing all results, and verify that the runtime treats `0` as unlimited.

**Pagination is not yet verified.** The transform exposes count mismatches without throwing, and deduplicates only the applications in its current invocation. If DataConnect invokes transforms per page, a runtime-specific aggregation strategy is required. Verify `totalCount`, page aggregation, cross-page deduplication, address selection, permissions, nested relationship resolution, and query performance on representative data; schema validity alone does not establish these. Never use real student data in public issue reports or external tools.
