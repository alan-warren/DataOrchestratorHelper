#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline/promises');
const { emitKeypressEvents } = require('node:readline');
const { stdin, stdout } = require('node:process');

const DEFAULT_ETHOS_BASE_URL = 'https://integrate.elluciancloud.ca/';
const schemaFile = path.resolve(__dirname, '..', 'coll_api_introspection.json');

const introspectionQuery = `
query IntrospectionQuery {
  __schema {
    queryType { name }
    mutationType { name }
    subscriptionType { name }
    types {
      ...FullType
    }
    directives {
      name
      description
      locations
      args {
        ...InputValue
      }
    }
  }
}

fragment FullType on __Type {
  kind
  name
  description
  fields(includeDeprecated: true) {
    name
    description
    args {
      ...InputValue
    }
    type {
      ...TypeRef
    }
    isDeprecated
    deprecationReason
  }
  inputFields {
    ...InputValue
  }
  interfaces {
    ...TypeRef
  }
  enumValues(includeDeprecated: true) {
    name
    description
    isDeprecated
    deprecationReason
  }
  possibleTypes {
    ...TypeRef
  }
}

fragment InputValue on __InputValue {
  name
  description
  type { ...TypeRef }
  defaultValue
}

fragment TypeRef on __Type {
  kind
  name
  ofType {
    kind
    name
    ofType {
      kind
      name
      ofType {
        kind
        name
        ofType {
          kind
          name
          ofType {
            kind
            name
            ofType {
              kind
              name
              ofType {
                kind
                name
              }
            }
          }
        }
      }
    }
  }
}
`;

function endpointUrl(ethosBaseUrl, endpoint) {
  const parsedBaseUrl = new URL(ethosBaseUrl);
  if (!['http:', 'https:'].includes(parsedBaseUrl.protocol)) {
    throw new Error('Ethos Integration URL must use HTTP or HTTPS');
  }
  return new URL(endpoint, `${parsedBaseUrl.href.replace(/\/+$/, '')}/`);
}

function promptAPIKey({ input = stdin, output = stdout } = {}) {
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(new Error('API key input requires an interactive terminal so it can be masked'));
  }

  return new Promise((resolve, reject) => {
    const wasRaw = Boolean(input.isRaw);
    const wasPaused = input.isPaused();
    const characters = [];
    emitKeypressEvents(input);

    function finish(error) {
      input.removeListener('keypress', onKeypress);
      input.removeListener('end', onEnd);
      input.removeListener('error', finish);
      input.setRawMode(wasRaw);
      if (wasPaused) input.pause();
      output.write('\n');
      if (error) reject(error);
      else resolve(characters.join(''));
    }

    function onEnd() {
      finish(new Error('API key input ended before Enter was pressed'));
    }

    function onKeypress(text, key = {}) {
      if (key.ctrl && (key.name === 'c' || key.name === 'd')) {
        finish(new Error('API key input cancelled'));
      } else if (key.name === 'return' || key.name === 'enter') {
        finish();
      } else if (key.name === 'backspace') {
        if (characters.length) {
          characters.pop();
          output.write('\b \b');
        }
      } else if (key.ctrl && key.name === 'u') {
        output.write('\b \b'.repeat(characters.length));
        characters.length = 0;
      } else if (text && !key.ctrl && !key.meta && !/[\u0000-\u001f\u007f]/.test(text)) {
        const added = Array.from(text);
        characters.push(...added);
        output.write('*'.repeat(added.length));
      }
    }

    input.on('keypress', onKeypress);
    input.once('end', onEnd);
    input.once('error', finish);
    output.write('Ethos API key: ');
    input.setRawMode(true);
    input.resume();
  });
}

function createTerminalProgress(output = stdout) {
  const frames = ['|', '/', '-', '\\'];
  let frame = 0;
  let current;
  let timer;

  function render() {
    if (!current) return;
    let text = current.message;
    if (current.receivedBytes !== undefined) {
      const received = (current.receivedBytes / 1024 / 1024).toFixed(2);
      if (current.totalBytes) {
        const fraction = Math.min(current.receivedBytes / current.totalBytes, 1);
        const filled = Math.floor(fraction * 24);
        text += ` [${'#'.repeat(filled)}${'-'.repeat(24 - filled)}] ${Math.floor(fraction * 100)}%`;
        text += ` (${received}/${(current.totalBytes / 1024 / 1024).toFixed(2)} MiB)`;
      } else {
        text += ` (${received} MiB received; total size unknown)`;
      }
    }
    output.write(`\r\x1b[2K${frames[frame++ % frames.length]} ${text}`);
  }

  return {
    update(event) {
      if (event.status === 'done') {
        if (output.isTTY) output.write('\r\x1b[2K');
        output.write(`OK ${event.message}\n`);
        current = undefined;
      } else {
        if (!output.isTTY && current?.message !== event.message) {
          output.write(`${event.message}\n`);
        }
        current = event;
        if (output.isTTY) {
          render();
          timer ??= setInterval(render, 100);
        }
      }
    },
    close() {
      clearInterval(timer);
      if (output.isTTY && current) output.write('\r\x1b[2K');
      current = undefined;
    },
  };
}

async function downloadSchema({
  ethosBaseUrl,
  ethosAPIKey,
  outputFile = schemaFile,
  fetchImpl = fetch,
  onProgress = () => {},
}) {
  const authUrl = endpointUrl(ethosBaseUrl, 'auth');
  onProgress({ status: 'working', message: `POST ${authUrl} - authenticating` });
  const authResponse = await fetchImpl(authUrl, {
    method: 'POST',
    headers: {
      Accept: '*/*',
      Authorization: `Bearer ${ethosAPIKey}`,
      'Cache-Control': 'no-cache',
      'Accept-Encoding': 'gzip, deflate, br, zstd',
    },
  });
  if (!authResponse.ok) {
    throw new Error(`Authentication failed with HTTP ${authResponse.status} ${authResponse.statusText}`.trim());
  }

  const bearerToken = (await authResponse.text()).trim();
  if (!bearerToken) throw new Error('Authentication returned an empty response body');
  onProgress({ status: 'done', message: 'Authenticated' });

  const graphqlUrl = endpointUrl(ethosBaseUrl, 'graphql');
  onProgress({ status: 'working', message: `POST ${graphqlUrl} - waiting for introspection response` });
  const graphqlResponse = await fetchImpl(graphqlUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${bearerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: introspectionQuery }),
  });
  if (!graphqlResponse.ok) {
    throw new Error(`GraphQL introspection failed with HTTP ${graphqlResponse.status} ${graphqlResponse.statusText}`.trim());
  }

  // Fetch decompresses response chunks; compressed Content-Length is not comparable.
  const encoding = graphqlResponse.headers.get('content-encoding');
  const length = Number(graphqlResponse.headers.get('content-length'));
  const totalBytes = (!encoding || encoding === 'identity') && Number.isSafeInteger(length) && length > 0
    ? length
    : undefined;
  const chunks = [];
  let receivedBytes = 0;
  function reportDownload() {
    onProgress({
      status: 'working',
      message: 'Downloading introspection response',
      receivedBytes,
      totalBytes,
    });
  }
  reportDownload();
  if (!graphqlResponse.body) throw new Error('GraphQL introspection returned an empty response body');
  for await (const chunk of graphqlResponse.body) {
    chunks.push(Buffer.from(chunk));
    receivedBytes += chunk.byteLength;
    reportDownload();
  }
  onProgress({ status: 'done', message: `Downloaded ${(receivedBytes / 1024 / 1024).toFixed(2)} MiB` });
  onProgress({ status: 'working', message: 'Validating and formatting schema' });

  let result;
  try {
    result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('GraphQL introspection returned invalid JSON');
  }
  if (Array.isArray(result?.errors) && result.errors.length) {
    const messages = result.errors
      .map(error => error.message)
      .filter(Boolean)
      .join('; ');
    throw new Error(`GraphQL introspection returned errors${messages ? `: ${messages}` : ''}`);
  }
  const introspection = result?.data?.__schema ?? result?.__schema;
  if (!introspection?.types || !introspection.queryType?.name) {
    throw new Error('GraphQL introspection response did not contain a schema');
  }

  const formatted = `${JSON.stringify(result, null, 2)}\n`;
  onProgress({ status: 'done', message: 'Schema validated and formatted' });
  onProgress({ status: 'working', message: 'Saving schema' });
  await fs.writeFile(outputFile, formatted, 'utf8');
  onProgress({ status: 'done', message: `Saved prettified introspection response to ${outputFile}` });
  return outputFile;
}

async function main() {
  const prompt = readline.createInterface({ input: stdin, output: stdout });
  let ethosBaseUrl;
  try {
    const baseUrlAnswer = await prompt.question(
      `Ethos Integration URL [${DEFAULT_ETHOS_BASE_URL}]: `,
    );
    ethosBaseUrl = baseUrlAnswer.trim() || DEFAULT_ETHOS_BASE_URL;
  } finally {
    prompt.close();
  }
  const ethosAPIKey = (await promptAPIKey()).trim();
  if (!ethosAPIKey) throw new Error('Ethos API key is required');

  const progress = createTerminalProgress();
  try {
    await downloadSchema({ ethosBaseUrl, ethosAPIKey, onProgress: progress.update });
  } finally {
    progress.close();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  DEFAULT_ETHOS_BASE_URL,
  downloadSchema,
  endpointUrl,
  introspectionQuery,
  promptAPIKey,
  createTerminalProgress,
};
