'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('catalog editor renders YAML on readiness and reports errors on changes', () => {
  let provider;
  let onChange;
  let onMessage;
  const messages = [];
  const fakeYaml = {
    load(text) {
      if (text === 'bad') throw new Error('invalid YAML');
      return text === 'other' ? {} : { openapi: '3.0.1', info: { title: text } };
    }
  };
  const disposable = { dispose() {} };
  const vscode = {
    extensions: { getExtension: () => ({ extensionPath: 'viewer', extensionUri: 'viewer' }) },
    Uri: { joinPath: (...parts) => parts.join('/') },
    commands: { registerCommand: () => disposable },
    workspace: { onDidChangeTextDocument: callback => { onChange = callback; return disposable; } },
    window: {
      registerCustomEditorProvider: (_id, value) => { provider = value; return disposable; }
    }
  };
  const source = fs.readFileSync(path.join(__dirname, '..', '.vscode', 'catalog-swagger-preview', 'extension.js'), 'utf8');
  const module = { exports: {} };
  vm.runInNewContext(source, {
    module, require: name => name === 'vscode' ? vscode : name === 'path' ? path : fakeYaml
  });
  module.exports.activate({ extensionUri: 'extension', subscriptions: [] });
  let text = 'API title';
  const document = { uri: { toString: () => 'file:///catalog.yaml' }, getText: () => text };
  const panel = {
    active: true,
    webview: {
      cspSource: 'webview:',
      asWebviewUri: uri => uri,
      onDidReceiveMessage: callback => { onMessage = callback; return disposable; },
      postMessage: value => messages.push(value)
    },
    onDidChangeViewState: () => disposable,
    onDidDispose: () => disposable
  };
  provider.resolveCustomTextEditor(document, panel);
  onMessage('ready');
  assert.equal(messages[0].spec.info.title, 'API title');
  assert.match(panel.webview.html, /connect-src 'none'/);

  text = 'bad';
  onChange({ document });
  assert.match(messages[1].error, /invalid YAML/);
  text = 'other';
  onChange({ document });
  assert.match(messages[2].error, /not an OpenAPI/);
});
