#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * Pipeline Generator for Integration Manager
 * 
 * This tool creates importable pipeline JSON files compatible with
 * the Ellucian integration designer's import/export format.
 * 
 * Usage:
 *   node scripts/generate-pipeline.js create <config-file>
 *   node scripts/generate-pipeline.js validate <pipeline-file>
 *   node scripts/generate-pipeline.js list
 */

class PipelineBuilder {
  constructor(name, description) {
    this.pipeline = {
      name,
      description,
      parameters: [],
      pipeline: [],
      segments: {}
    };
  }

  addParameter(name, type, options = {}) {
    this.pipeline.parameters.push({
      name,
      type,
      ...options
    });
    return this;
  }

  addSegment(segmentName, segmentClass, config) {
    this.pipeline.segments[segmentName] = {
      class: segmentClass,
      config
    };
    if (!this.pipeline.pipeline.includes(segmentName)) {
      this.pipeline.pipeline.push(segmentName);
    }
    return this;
  }

  addGraphQLSegment(name, query, options = {}) {
    const config = {
      query,
      target: options.target || 'graphqlResponse',
      ignoreErrors: options.ignoreErrors ?? false,
      apiKey: options.apiKey || 'ethosApiKey'
    };
    this.addSegment(name, 'ethosGraphql', config);
    return this;
  }

  addEAPISegment(name, resource, filter, options = {}) {
    const config = {
      resource,
      filter,
      payloadTargetPath: options.target || 'eapiResponse',
      acceptVersions: options.versions || ['16'],
      altRepresentation: options.altRepresentation,
      cache: options.cache ?? false,
      queryByPost: options.queryByPost ?? false,
      ignoreErrors: options.ignoreErrors ?? false,
      apiKey: options.apiKey || 'ethosApiKey'
    };
    this.addSegment(name, 'ethosProxyGetFilter', config);
    return this;
  }

  addJavaScriptTransform(name, code, options = {}) {
    const config = {
      pushUndefined: options.pushUndefined ?? true,
      stopOnError: options.stopOnError ?? false,
      draft: options.draft ?? false,
      code
    };
    this.addSegment(name, 'JavaScriptTransform', config);
    return this;
  }

  addContextUpdate(name, source, target) {
    this.addSegment(name, 'addToContext', { source, target });
    return this;
  }

  addSFTPPut(name, options = {}) {
    const config = {
      privateKey: options.privateKey || 'privateKey',
      username: options.username || 'iam-sis-sftp',
      host: options.host || '131.104.16.89',
      fileName: options.fileName || '/data/output.csv',
      push: options.push ?? false
    };
    this.addSegment(name, 'sftpPut', config);
    return this;
  }

  build() {
    return this.pipeline;
  }

  toJSON(pretty = true) {
    return pretty
      ? JSON.stringify(this.pipeline, null, 2)
      : JSON.stringify(this.pipeline);
  }

  /**
   * Generate a GraphQL fitting file with metadata comments
   * @param {string} fileName - Output file path
   * @param {string} query - GraphQL query string
   * @param {string} target - Payload target path where results are stored
   * @param {object} metadata - Additional metadata to include in comments
   */
  generateGraphQLFile(fileName, query, target, metadata = {}) {
    const header = this._generateMetadataHeader({
      type: 'ethosGraphql',
      target,
      ...metadata
    });
    const content = header + query;
    fs.writeFileSync(fileName, content, 'utf8');
    return fileName;
  }

  /**
   * Generate a JavaScript transform file with metadata comments
   * @param {string} fileName - Output file path
   * @param {string} code - JavaScript code
   * @param {object} metadata - Metadata about inputs and outputs
   */
  generateJavaScriptFile(fileName, code, metadata = {}) {
    const header = this._generateMetadataHeader({
      type: 'JavaScriptTransform',
      ...metadata
    });
    const content = header + code;
    fs.writeFileSync(fileName, content, 'utf8');
    return fileName;
  }

  /**
   * Generate a JSON fitting file with metadata comments
   * @param {string} fileName - Output file path
   * @param {object} fitting - JSON fitting configuration
   * @param {object} metadata - Additional metadata to include
   */
  generateJSONFile(fileName, fitting, metadata = {}) {
    const header = this._generateMetadataComment({
      type: fitting.class || 'unknown',
      ...metadata
    });
    const content = header + JSON.stringify(fitting, null, 2);
    fs.writeFileSync(fileName, content, 'utf8');
    return fileName;
  }

  /**
   * Generate metadata header for fitting files
   * @private
   */
  _generateMetadataHeader(metadata) {
    return this._generateMetadataComment(metadata) + '\n';
  }

  /**
   * Generate a metadata comment block
   * @private
   */
  _generateMetadataComment(metadata) {
    const lines = ['/**', ' * FITTING METADATA'];
    
    if (metadata.type) {
      lines.push(` * Type: ${metadata.type}`);
    }
    
    if (metadata.target) {
      lines.push(` * Payload target: payload.${metadata.target}`);
    }
    
    if (metadata.payloadTargetPath) {
      lines.push(` * Payload target: ${metadata.payloadTargetPath}`);
    }
    
    if (metadata.idFromContext) {
      lines.push(` * ID from context: ${metadata.idFromContext}`);
    }
    
    if (metadata.bodyPath) {
      lines.push(` * Body path: ${metadata.bodyPath}`);
    }
    
    if (metadata.inputs && Array.isArray(metadata.inputs) && metadata.inputs.length > 0) {
      lines.push(' *');
      lines.push(' * Inputs:');
      metadata.inputs.forEach(input => {
        if (typeof input === 'string') {
          lines.push(` *   - ${input}`);
        } else if (input.name && input.path) {
          lines.push(` *   - ${input.name}: ${input.path}`);
        }
      });
    }
    
    if (metadata.outputs && Array.isArray(metadata.outputs) && metadata.outputs.length > 0) {
      lines.push(' *');
      lines.push(' * Outputs:');
      metadata.outputs.forEach(output => {
        if (typeof output === 'string') {
          lines.push(` *   - ${output}`);
        } else if (output.name && output.path) {
          lines.push(` *   - ${output.name}: ${output.path}`);
        }
      });
    }
    
    if (metadata.description) {
      lines.push(' *');
      lines.push(` * ${metadata.description}`);
    }
    
    lines.push(' */');
    
    return lines.join('\n');
  }
}

/**
 * Load pipeline configuration from YAML-like object or JSON file
 */
function loadConfig(configPath) {
  if (!fs.existsSync(configPath)) {
    throw new Error(`Configuration file not found: ${configPath}`);
  }
  const content = fs.readFileSync(configPath, 'utf8');
  if (configPath.endsWith('.json')) {
    return JSON.parse(content);
  }
  // For now, we'll support JSON config files
  // Could be extended to support YAML
  throw new Error('Only JSON configuration files are supported currently');
}

/**
 * Validate pipeline structure
 */
function validatePipeline(pipeline) {
  const errors = [];

  if (!pipeline.name || typeof pipeline.name !== 'string') {
    errors.push('Pipeline must have a name (string)');
  }

  if (!Array.isArray(pipeline.pipeline)) {
    errors.push('Pipeline must have a "pipeline" array listing segment names in order');
  }

  if (typeof pipeline.segments !== 'object' || pipeline.segments === null) {
    errors.push('Pipeline must have a "segments" object');
  }

  // Check all segments in pipeline array exist
  for (const segmentName of pipeline.pipeline || []) {
    if (!pipeline.segments || !pipeline.segments[segmentName]) {
      errors.push(`Segment "${segmentName}" referenced in pipeline but not defined in segments`);
    }
  }

  // Check segments have required fields
  for (const [name, segment] of Object.entries(pipeline.segments || {})) {
    if (!segment.class) {
      errors.push(`Segment "${name}" missing required "class" field`);
    }
    if (!segment.config || typeof segment.config !== 'object') {
      errors.push(`Segment "${name}" missing or invalid "config" object`);
    }
  }

  // Validate parameter types
  for (const param of pipeline.parameters || []) {
    const validTypes = ['string', 'number', 'boolean'];
    if (!param.name) {
      errors.push('All parameters must have a name');
    }
    if (!validTypes.includes(param.type)) {
      errors.push(`Parameter "${param.name}" has invalid type "${param.type}"; must be one of: ${validTypes.join(', ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Export pipeline to importable JSON file
 */
function exportPipeline(pipeline, outputPath) {
  const validation = validatePipeline(pipeline);
  if (!validation.valid) {
    throw new Error(`Pipeline validation failed:\n  ${validation.errors.join('\n  ')}`);
  }

  fs.writeFileSync(outputPath, JSON.stringify(pipeline, null, 2), 'utf8');
  return outputPath;
}

/**
 * Example: Create a simple GraphQL-based pipeline programmatically
 */
function createGraphQLPipelineExample() {
  const builder = new PipelineBuilder(
    'example-graphql-pipeline',
    'Example pipeline using GraphQL to fetch data'
  );

  builder
    .addParameter('ethosApiKey', 'string', { sensitive: true })
    .addParameter('currentTerm', 'string', { default: 'F26' })
    .addParameter('initLimit', 'number', { default: 0 })
    .addParameter('privateKey', 'string', {
      required: true,
      multiline: true,
      sensitive: true,
      description: 'OpenSSH formatted private key'
    });

  builder.addJavaScriptTransform(
    'JT - Validate Term',
    `function transform(message, context) {
  if (!context || typeof context.currentTerm !== 'string' ||
      !/^[A-Za-z0-9_-]+$/.test(context.currentTerm)) {
    throw new Error('currentTerm must contain only letters, digits, underscores, or hyphens');
  }
  return message;
}`
  );

  builder.addGraphQLSegment(
    'GQ - Query Data',
    `query GetData {
  students(limit: 2000, sort: {id: ASC}) {
    totalCount
    edges {
      node {
        id
        firstName
        lastName
      }
    }
  }
}`,
    { target: 'studentsResponse' }
  );

  builder.addJavaScriptTransform(
    'JT - Transform Data',
    `function transform(message, context) {
  const response = message.payload.studentsResponse;
  if (!response || response.errors) {
    throw new Error('Query failed or returned errors');
  }
  
  const students = response.data?.students?.edges || [];
  message.payload = students.map(edge => ({
    id: edge.node.id,
    name: \`\${edge.node.firstName} \${edge.node.lastName}\`
  }));
  return message;
}`
  );

  builder.addSFTPPut('SFTP Put', {
    fileName: '/data/example-output.csv'
  });

  return builder.build();
}

/**
 * Example: Create an EAPI-based pipeline programmatically
 */
function createEAPIPipelineExample() {
  const builder = new PipelineBuilder(
    'example-eapi-pipeline',
    'Example pipeline using EAPI to fetch data'
  );

  builder
    .addParameter('ethosApiKey', 'string', { sensitive: true })
    .addParameter('currentTerm', 'string', { default: 'F26' })
    .addParameter('initLimit', 'number', { default: 0 })
    .addParameter('privateKey', 'string', {
      required: true,
      multiline: true,
      sensitive: true
    });

  builder.addEAPISegment(
    'Get from EAPI',
    'admission-applications',
    '?limit={{context.initLimit}}&criteria={"academicPeriod":{"code":"{{context.currentTerm}}"}}',
    {
      target: 'applicantInfo',
      versions: ['16']
    }
  );

  builder.addJavaScriptTransform(
    'JT - Array to Buffer',
    `function transform(message, context) {
  let buffer = "";
  message.payload.applicantInfo.forEach((item) => {
    buffer += (item?.id ?? "") + "|" + (item?.name ?? "") + "\\n";
  });
  message.payload = buffer;
  return message;
}`
  );

  builder.addSFTPPut('SFTP Put', {
    fileName: '/data/eapi-output.csv'
  });

  return builder.build();
}

function main() {
  const command = process.argv[2];
  const args = process.argv.slice(3);

  if (!command || command === '--help' || command === '-h') {
    console.log(`Pipeline Generator

Usage:
  node scripts/generate-pipeline.js create <config-file>  Create pipeline from JSON config
  node scripts/generate-pipeline.js validate <pipeline-file>  Validate pipeline JSON
  node scripts/generate-pipeline.js example graphql|eapi     Generate and display example
  node scripts/generate-pipeline.js list                   List example pipelines
  
Configuration files are JSON with the structure:
  {
    "name": "pipeline-name",
    "description": "Description",
    "parameters": [ { "name": "...", "type": "string|number|boolean", ... } ],
    "segments": [ ... ]
  }
`);
    return;
  }

  if (command === 'create') {
    if (!args[0]) {
      throw new Error('Expected: create <config-file>');
    }
    const config = loadConfig(args[0]);
    const builder = new PipelineBuilder(config.name, config.description);
    
    // Add parameters
    for (const param of config.parameters || []) {
      builder.addParameter(param.name, param.type, param);
    }

    // Add segments - this is simplified; full implementation would handle all types
    for (const segment of config.segments || []) {
      if (segment.type === 'graphql') {
        builder.addGraphQLSegment(segment.name, segment.query, segment.options);
      } else if (segment.type === 'eapi') {
        builder.addEAPISegment(segment.name, segment.resource, segment.filter, segment.options);
      } else if (segment.type === 'javascript') {
        builder.addJavaScriptTransform(segment.name, segment.code, segment.options);
      } else if (segment.type === 'sftp') {
        builder.addSFTPPut(segment.name, segment.options);
      }
    }

    const pipeline = builder.build();
    const validation = validatePipeline(pipeline);
    
    if (!validation.valid) {
      console.error('Pipeline validation failed:');
      validation.errors.forEach(err => console.error(`  - ${err}`));
      process.exitCode = 1;
      return;
    }

    console.log(JSON.stringify(pipeline, null, 2));
    return;
  }

  if (command === 'validate') {
    if (!args[0]) {
      throw new Error('Expected: validate <pipeline-file>');
    }
    const content = fs.readFileSync(args[0], 'utf8');
    const pipeline = JSON.parse(content);
    const validation = validatePipeline(pipeline);

    if (validation.valid) {
      console.log(`✓ Valid pipeline: ${args[0]}`);
      console.log(`  Name: ${pipeline.name}`);
      console.log(`  Segments: ${pipeline.pipeline.length}`);
      console.log(`  Parameters: ${pipeline.parameters.length}`);
    } else {
      console.error(`✗ Pipeline validation failed: ${args[0]}`);
      validation.errors.forEach(err => console.error(`  - ${err}`));
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'example') {
    const exampleType = args[0];
    if (!exampleType) {
      throw new Error('Expected: example <graphql|eapi>');
    }

    let pipeline;
    if (exampleType === 'graphql') {
      pipeline = createGraphQLPipelineExample();
    } else if (exampleType === 'eapi') {
      pipeline = createEAPIPipelineExample();
    } else {
      throw new Error(`Unknown example type: ${exampleType}`);
    }

    console.log(JSON.stringify(pipeline, null, 2));
    return;
  }

  if (command === 'list') {
    console.log('Available example pipelines:');
    console.log('  - graphql: GraphQL-based data retrieval');
    console.log('  - eapi: EAPI-based data retrieval');
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}

module.exports = { PipelineBuilder, validatePipeline, exportPipeline };
