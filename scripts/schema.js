#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { buildClientSchema, parse, validate } = require('graphql');

const schemaFile = path.resolve(__dirname, '..', 'coll_api_introspection.json');

function usage() {
  console.log(`Usage:
  node scripts/schema.js search <text> [limit]
  node scripts/schema.js type <type-name> [field-text]
  node scripts/schema.js field <type-name> <field-name>
  node scripts/schema.js validate <query.graphql>

Search matches type names and query root field names, case-insensitively.
Type and field names are case-sensitive. The introspection file is read on
every invocation, so updates are used immediately.`);
}

function typeRef(type) {
  if (!type) throw new Error('Incomplete type reference in introspection result');
  if (type.kind === 'NON_NULL') return `${typeRef(type.ofType)}!`;
  if (type.kind === 'LIST') return `[${typeRef(type.ofType)}]`;
  if (!type.name) throw new Error('Incomplete type reference in introspection result');
  return type.name;
}

function formatField(field) {
  const args = field.args?.length
    ? `(${field.args.map(arg => `${arg.name}: ${typeRef(arg.type)}`).join(', ')})`
    : '';
  return `${field.name}${args}: ${typeRef(field.type)}`;
}

function showDescription(description) {
  if (description) {
    const text = description.replace(/\s+/g, ' ').trim();
    console.log(`  ${text.slice(0, 600)}${text.length > 600 ? '...' : ''}`);
  }
}

function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    usage();
    return;
  }

  const result = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
  const introspection = result.data?.__schema ?? result.__schema;
  if (!introspection?.types || !introspection.queryType?.name) {
    throw new Error(`No introspection schema found in ${schemaFile}`);
  }
  const types = new Map(introspection.types.map(type => [type.name, type]));

  if (command === 'search') {
    if (!args[0] || args.length > 2) throw new Error('Expected search <text> [limit]');
    const limit = args[1] === undefined ? 30 : Number(args[1]);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) {
      throw new Error('Search limit must be an integer from 1 to 200');
    }
    const text = args[0].toLowerCase();
    const root = types.get(introspection.queryType.name);
    if (!root?.fields) throw new Error('Query root fields are missing from the introspection result');
    const matches = [
      ...root.fields.filter(field => field.name.toLowerCase().includes(text))
        .map(field => `QUERY ${formatField(field)}`),
      ...introspection.types.filter(type => type.name.toLowerCase().includes(text))
        .map(type => `${type.kind} ${type.name}`),
    ];
    for (const match of matches.slice(0, limit)) console.log(match);
    console.log(`Showing ${Math.min(limit, matches.length)} of ${matches.length} matches.`);
    return;
  }

  if (command === 'type' || command === 'field') {
    if (!args[0] || args.length > 2 || (command === 'field' && !args[1])) {
      throw new Error(`Expected ${command === 'field' ? 'field <type-name> <field-name>' : 'type <type-name> [field-text]'}`);
    }
    const type = types.get(args[0]);
    if (!type) throw new Error(`Unknown type: ${args[0]}`);
    const fields = type.fields ?? type.inputFields ?? [];
    console.log(`${type.kind} ${type.name}`);
    showDescription(type.description);
    if (command === 'field') {
      const field = fields.find(item => item.name === args[1]);
      if (!field) throw new Error(`Unknown field: ${type.name}.${args[1]}`);
      console.log(formatField(field));
      showDescription(field.description);
      for (const arg of field.args ?? []) {
        console.log(`  argument ${arg.name}: ${typeRef(arg.type)}${arg.defaultValue == null ? '' : ` = ${arg.defaultValue}`}`);
        showDescription(arg.description);
      }
    } else {
      const filter = args[1]?.toLowerCase();
      const selected = fields.filter(field => !filter || field.name.toLowerCase().includes(filter));
      for (const field of selected.slice(0, 80)) console.log(formatField(field));
      if (type.enumValues) {
        const values = type.enumValues.filter(value => !filter || value.name.toLowerCase().includes(filter));
        for (const value of values.slice(0, 80)) {
          console.log(value.name);
        }
        if (values.length > 80) console.log(`Showing 80 of ${values.length} enum values; use a filter.`);
      }
      if (type.possibleTypes?.length) console.log(`Possible types: ${type.possibleTypes.map(item => item.name).join(', ')}`);
      console.log(`Showing ${Math.min(selected.length, 80)} of ${selected.length} fields${selected.length > 80 ? '; use a filter' : ''}.`);
    }
    return;
  }

  if (command === 'validate') {
    if (args.length !== 1) throw new Error('Expected validate <query.graphql>');
    const source = fs.readFileSync(args[0], 'utf8')
      .replace(/\{\{context\.initLimit\}\}/g, '0');
    const document = parse(source);
    const errors = validate(buildClientSchema({ __schema: introspection }), document);
    if (errors.length) {
      for (const error of errors) console.error(error.toString());
      process.exitCode = 1;
    } else {
      console.log(`Valid against ${schemaFile}: ${args[0]} (context.initLimit placeholder, if present, validated as 0)`);
    }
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
