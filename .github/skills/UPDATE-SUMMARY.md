# Build Pipelines Skill Update Summary

## What Was Updated

The `colleague-data-access` skill has been enhanced to require that all generated pipeline README.md files include Markdown links for opening referenced files in the editor.

## Changes Made

### 1. **Updated `colleague-data-access/SKILL.md`**
   - Added guidance for linking fitting component files (`.js` and `.graphql`)
   - Added guidance for linking API YAML documentation
   - Added guidance for including GraphQL schema exploration commands
   - Enhanced the Permissions section to link to YAML files for resource reference

### 2. **Created Implementation Guides**
   - **README-GENERATION-GUIDE.md** – Complete guide with link format standards and examples
   - **EXAMPLE-README-WITH-LINKS.md** – Real example showing how the updated README should look

## Link Standards

### Fitting Files
```markdown
[001-validate-inputs.js](generated-pipelines/pipeline-name/001-validate-inputs.js)
[002-applicants-by-term.graphql](generated-pipelines/pipeline-name/002-applicants-by-term.graphql)
[003-format-applicants.js](generated-pipelines/pipeline-name/003-format-applicants.js)
```

**Rules:**
- Use absolute paths from workspace root
- Use forward slashes (`/`) even on Windows
- Include links in both overview and detailed descriptions

### API YAML Files
```markdown
[admission-applications 16.2.0 YAML](api_yaml_downloads/admission-applications_16.2.0.yaml)
[persons 12.6.0 YAML](api_yaml_downloads/persons_12.6.0.yaml)
```

**Rules:**
- Link to YAML files in `api_yaml_downloads/`
- Match resource name and version exactly
- Use forward slashes in paths
- Include in Permissions section and resource tables

### GraphQL Schema Exploration
```bash
node scripts\schema.js field Query admissionApplications16
node scripts\schema.js type F_AdmissionApplications16
node scripts\schema.js validate generated-pipelines/pipeline-name/query.graphql
```

**Rules:**
- Provide specific examples for the pipeline's types and fields
- Explain how to explore the local schema without running queries
- Reference the validator and explain what it checks

## Implementation for Future Pipelines

When generating a new pipeline README, follow this structure:

1. **Opening section** – Describe what the pipeline does
2. **Fittings section** – List each fitting with:
   - Markdown link to the file
   - Description of what it does
   - Link to any referenced types in the GraphQL schema
3. **Permissions section** – Include:
   - Markdown links to YAML files for each resource
   - Links in the resource table
4. **Schema Exploration section** (NEW) – Include:
   - Command examples specific to this pipeline's types
   - Explanation of how to validate locally
5. **Runtime inputs and limitations** – Existing content

## Benefits

✅ **Quick Navigation** – Users click links to open files directly in the editor
✅ **Cross-Platform** – Works on Windows, Mac, and Linux with forward-slash paths
✅ **Self-Documenting** – Links serve as inline documentation
✅ **API Discovery** – YAML links let users review resource methods and permissions
✅ **Schema Learning** – Schema exploration commands help users understand what fields are available

## VS Code Integration

The workspace is already configured to:
- Open `.js` files with the JavaScript editor
- Open `.graphql` files with GraphQL language support
- Open `.yaml` files in `api_yaml_downloads/` with the Swagger UI custom editor
- Open other `.yaml` files with the text editor

This means all links in the README will open in the appropriate editor when clicked in the VS Code preview pane.

## Next Steps

1. Review the **README-GENERATION-GUIDE.md** for detailed standards
2. Check **EXAMPLE-README-WITH-LINKS.md** for a complete working example
3. Apply these standards when generating new pipelines
4. Consider updating existing pipeline README files to include the new link types

## Questions?

Refer to:
- `.github/skills/colleague-data-access/SKILL.md` – Authoritative skill definition
- `.github/skills/README-GENERATION-GUIDE.md` – Detailed implementation guide
- `.github/skills/EXAMPLE-README-WITH-LINKS.md` – Working example
