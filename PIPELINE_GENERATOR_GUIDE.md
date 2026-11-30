# Pipeline Generator Guide

This guide explains how to use the pipeline generator to create importable JSON files for the Ellucian Integration Manager.

## Overview

The `generate-pipeline.js` script provides programmatic and configuration-based tools for creating integration pipelines that are compatible with the Integration Manager's import/export format. These pipelines can combine:

- **GraphQL queries** via Data Access API
- **REST/EAPI calls** via Colleague API
- **JavaScript transforms** for data processing
- **SFTP operations** for file transfer

## Quick Start

### 1. Generate an Example Pipeline

```bash
# Generate a GraphQL example
node scripts/generate-pipeline.js example graphql

# Generate an EAPI example
node scripts/generate-pipeline.js example eapi
```

Both examples output JSON to stdout that you can redirect to a file and import into the Integration Manager.

### 2. Validate an Existing Pipeline

```bash
node scripts/generate-pipeline.js validate exported_pipelines/g82-applicant-id-verification-graphql_v2.0.4.json
```

### 3. Create a Pipeline from Configuration

Create a JSON configuration file (e.g., `my-pipeline.config.json`):

```json
{
  "name": "my-data-pipeline",
  "description": "Fetch and process student data",
  "parameters": [
    {
      "name": "ethosApiKey",
      "type": "string",
      "sensitive": true
    },
    {
      "name": "studentTerm",
      "type": "string",
      "default": "F26"
    },
    {
      "name": "initLimit",
      "type": "number",
      "default": 0
    }
  ],
  "segments": [
    {
      "type": "javascript",
      "name": "JT - Validate Input",
      "code": "function transform(message, context) { return message; }"
    },
    {
      "type": "graphql",
      "name": "GQ - Fetch Students",
      "query": "query GetStudents { students(limit: 2000) { edges { node { id firstName } } } }",
      "options": { "target": "studentsResponse" }
    }
  ]
}
```

Then generate the pipeline:

```bash
node scripts/generate-pipeline.js create my-pipeline.config.json > my-pipeline.json
```

## Pipeline Structure

A pipeline JSON file has this structure:

```json
{
  "name": "pipeline-name",
  "description": "Human-readable description",
  "parameters": [
    {
      "name": "parameterName",
      "type": "string|number|boolean",
      "default": "default value",
      "sensitive": true,
      "required": true,
      "multiline": true,
      "description": "Parameter description"
    }
  ],
  "pipeline": ["Segment1", "Segment2", "Segment3"],
  "segments": {
    "Segment1": {
      "class": "JavaScriptTransform|ethosGraphql|ethosProxyGetFilter|sftpPut|addToContext",
      "config": { ... segment-specific config ... }
    }
  }
}
```

## Segment Types

### GraphQL Segment (`ethosGraphql`)

Executes a GraphQL query against the Colleague Data Access API.

```json
{
  "class": "ethosGraphql",
  "config": {
    "query": "query GetData { students(limit: 2000, sort: {id: ASC}) { edges { node { id } } } }",
    "target": "queryResponse",
    "apiKey": "ethosApiKey",
    "ignoreErrors": false
  }
}
```

**Key points:**
- Always include `limit: {{context.initLimit}}` and `sort: {id: ASC}` in the query root
- Use `{{context.paramName}}` for template variables
- The `target` determines the payload path where results are stored

### EAPI Segment (`ethosProxyGetFilter`)

Executes a REST call against a Colleague API endpoint.

```json
{
  "class": "ethosProxyGetFilter",
  "config": {
    "resource": "admission-applications",
    "filter": "?limit={{context.initLimit}}&criteria={\"academicPeriod\":{\"code\":\"{{context.currentTerm}}\"}}}",
    "payloadTargetPath": "applicantInfo",
    "acceptVersions": ["16"],
    "cache": false,
    "queryByPost": false,
    "ignoreErrors": false,
    "apiKey": "ethosApiKey"
  }
}
```

**Key points:**
- The `filter` parameter is the full query string including leading `?`
- Use `{{context.paramName}}` for template variables
- Escaping JSON in filter strings: use `\"` for quotes

### JavaScript Transform Segment (`JavaScriptTransform`)

Processes or transforms the message payload.

```json
{
  "class": "JavaScriptTransform",
  "config": {
    "code": "function transform(message, context) {\n  // Process message.payload\n  return message;\n}",
    "pushUndefined": true,
    "stopOnError": false,
    "draft": false
  }
}
```

**Function signature:**
- Input: `function transform(message, context)`
- Must return: `message` (modified or not)
- Access payload: `message.payload`
- Access parameters: `context.paramName`

### SFTP Segment (`sftpPut`)

Transfers the payload to an SFTP server.

```json
{
  "class": "sftpPut",
  "config": {
    "privateKey": "privateKey",
    "username": "iam-sis-sftp",
    "host": "131.104.16.89",
    "fileName": "/data/output.csv",
    "push": false
  }
}
```

**Key points:**
- `privateKey` should reference a parameter name (typically `"privateKey"`)
- `push: false` means file is uploaded; `true` means downloaded

### Context Update Segment (`addToContext`)

Extracts data from the payload and stores it in the context for use by subsequent segments.

```json
{
  "class": "addToContext",
  "config": {
    "source": "academicPeriods[0].id",
    "target": "acadPeriodId"
  }
}
```

## Using the PipelineBuilder API

For programmatic pipeline creation, you can use the `PipelineBuilder` class:

```javascript
const { PipelineBuilder } = require('./scripts/generate-pipeline.js');

const builder = new PipelineBuilder('my-pipeline', 'My Pipeline Description');

builder
  .addParameter('ethosApiKey', 'string', { sensitive: true })
  .addParameter('termCode', 'string', { default: 'F26' })
  .addGraphQLSegment('Query Data', `
    query GetStudents {
      students(limit: 2000, sort: {id: ASC}) {
        edges { node { id firstName } }
      }
    }
  `, { target: 'students' })
  .addJavaScriptTransform('Transform', `
    function transform(message, context) {
      message.payload = message.payload.students;
      return message;
    }
  `)
  .addSFTPPut('Upload', { fileName: '/data/students.csv' });

const pipeline = builder.build();
console.log(JSON.stringify(pipeline, null, 2));
```

## Context and Payload Flow

Understanding how data flows through a pipeline is crucial:

1. **Initial Context**: Contains all pipeline parameters supplied at runtime
2. **Segments process sequentially**: Each segment receives the message from the previous segment
3. **Payload**: The `message.payload` is what gets transformed and passed forward
4. **Context updates**: Use `addToContext` segments to extract data and make it available to later segments

Example flow:

```
Input: message = { payload: {...}, context: { ethosApiKey, initLimit, termCode } }
  ↓
[Segment 1: Validate] → validates context.termCode
  ↓ payload = {...}
[Segment 2: GraphQL] → queries using context.termCode, stores result in payload.queryResponse
  ↓ payload = { queryResponse: {...} }
[Segment 3: Extract] → extracts payload.queryResponse.data.academicPeriods[0].id
  ↓ context.acadPeriodId = "..."
[Segment 4: Transform] → processes and transforms payload
  ↓ payload = "id|name|value\n..."
[Segment 5: SFTP] → uploads payload to file
  ↓ File transferred
```

## Best Practices

### 1. Validate Inputs

Always start with a JavaScript transform that validates context parameters:

```javascript
function transform(message, context) {
  if (!context.termCode || !/^[A-Z]\d{2}$/.test(context.termCode)) {
    throw new Error('termCode must be in format like F26');
  }
  return message;
}
```

### 2. Handle Pagination and Limits

Always include pagination checks in transforms:

```javascript
function transform(message, context) {
  const response = message.payload.queryResponse;
  if (!response.data) throw new Error('Query returned no data');
  
  const edges = response.data.students.edges || [];
  const totalCount = response.data.students.totalCount;
  
  console.log(`Returned: ${edges.length}, Total: ${totalCount}, Limit: ${context.initLimit}`);
  
  if (context.initLimit > 0 && edges.length === context.initLimit) {
    console.warn('Results limited by initLimit; consider running with initLimit=0');
  }
  
  return message;
}
```

### 3. Document Your Transforms

Include comments in JavaScript code explaining what it does:

```javascript
function transform(message, context) {
  // Extract student records from GraphQL response
  // Deduplicate by ID and extract name, email, and term
  const response = message.payload.queryResponse;
  const students = new Map();
  
  for (const edge of response.data.students.edges) {
    const student = edge.node;
    if (!students.has(student.id)) {
      students.set(student.id, {
        id: student.id,
        name: `${student.firstName} ${student.lastName}`,
        email: student.email,
        term: context.termCode
      });
    }
  }
  
  message.payload = Array.from(students.values());
  return message;
}
```

### 4. Use Proper Error Handling

```javascript
function transform(message, context) {
  try {
    const response = message.payload.queryResponse;
    if (response.errors) {
      throw new Error(`GraphQL error: ${JSON.stringify(response.errors)}`);
    }
    // ... process response
  } catch (error) {
    throw new Error(`Failed to transform data: ${error.message}`);
  }
  return message;
}
```

## Exporting to Integration Manager

After creating your pipeline JSON file:

1. Navigate to the Integration Manager in your Colleague system
2. Find the Import/Export tool in the pipeline designer
3. Click **Import**
4. Select your `.json` pipeline file
5. The pipeline will be loaded into the designer for review and testing

You can then:
- Edit segments in the visual designer
- Test with sample data
- Save to your library
- Schedule for automated execution

## Examples

See the `exported_pipelines/` directory for real-world examples:

- `g82-applicant-id-verification-graphql_v2.0.4.json` - GraphQL-based data fetch and SFTP transfer
- `g82-applicant-identity-verification-data_v3.0.1.json` - EAPI-based with complex transforms
- `g82-applicant-verification-eapi_draft.json` - EAPI with alternate representation

## Troubleshooting

### "Invalid JSON in pipeline"
- Ensure all JSON strings are properly escaped
- In JavaScript code blocks, use `\n` for newlines
- Quote all JSON keys

### "Parameter type mismatch"
- Use only: `string`, `number`, or `boolean`
- For boolean parameters, use true/false (no quotes)
- For sensitive strings, add `"sensitive": true`

### "Segment class not found"
- Use exact class names: `JavaScriptTransform`, `ethosGraphql`, `ethosProxyGetFilter`, `sftpPut`, `addToContext`
- Class names are case-sensitive

### GraphQL validation errors
- Validate your GraphQL with: `node scripts/schema.js validate query.graphql`
- Remember to include `limit: {{context.initLimit}}` and `sort: {id: ASC}`
- Ensure all field names and types match the current schema

## Next Steps

1. Review the exported pipeline examples
2. Use `node scripts/generate-pipeline.js example graphql` to see a template
3. Create your own configuration file
4. Validate with `node scripts/generate-pipeline.js validate`
5. Import into Integration Manager and test
