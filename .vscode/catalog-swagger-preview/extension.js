'use strict';

const path = require('path');
const vscode = require('vscode');

function activate(context) {
  const viewer = vscode.extensions.getExtension('arjun.swagger-viewer');
  if (!viewer) {
    throw new Error('Catalog Swagger Preview requires the Swagger Viewer extension.');
  }
  const assets = vscode.Uri.joinPath(viewer.extensionUri, 'node_modules', 'swagger-ui-dist');
  const yaml = require(path.join(viewer.extensionPath, 'node_modules', 'js-yaml'));
  let activeUri;

  context.subscriptions.push(
    vscode.commands.registerCommand('catalogSwaggerPreview.showSource', () => {
      if (!activeUri) {
        throw new Error('No catalog preview is active.');
      }
      return vscode.commands.executeCommand('vscode.openWith', activeUri, 'default', {
        viewColumn: vscode.ViewColumn.Beside
      });
    }),
    vscode.window.registerCustomEditorProvider('catalogSwaggerPreview.editor', {
      resolveCustomTextEditor(document, panel) {
        panel.webview.options = {
          enableScripts: true,
          localResourceRoots: [assets, context.extensionUri]
        };
        const resource = (...parts) => panel.webview.asWebviewUri(vscode.Uri.joinPath(...parts));
        const css = resource(assets, 'swagger-ui.css');
        const bundle = resource(assets, 'swagger-ui-bundle.js');
        const script = resource(context.extensionUri, 'preview.js');
        const csp = panel.webview.cspSource;
        panel.webview.html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${csp}; style-src ${csp} 'unsafe-inline'; img-src ${csp} data:; connect-src 'none';">
<link rel="stylesheet" href="${css}">
<style>
html, body { background-color: #fff; color: #3b4151; }
.swagger-ui .opblock.opblock-get .opblock-summary-method { background: #1768b1; }
.swagger-ui .opblock.opblock-post .opblock-summary-method { background: #137b4d; }
.swagger-ui .opblock.opblock-put .opblock-summary-method { background: #a65300; }
.swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #b92323; }
.swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #096a5a; }
.swagger-ui .opblock.opblock-head .opblock-summary-method { background: #6e2eb5; }
.swagger-ui .opblock.opblock-deprecated .opblock-summary-method { background: #596171; }
.swagger-ui .info .title small { background: #596171; }
.swagger-ui .info .title small.version-stamp { background: #517900; }
</style>
</head><body><div id="error" role="alert"></div><div id="swagger-ui"></div>
<script src="${bundle}"></script><script src="${script}"></script></body></html>`;

        function update() {
          try {
            const spec = yaml.load(document.getText());
            if (!spec || typeof spec !== 'object' || !(spec.openapi || spec.swagger)) {
              throw new Error('This file is not an OpenAPI or Swagger document.');
            }
            panel.webview.postMessage({ spec: JSON.parse(JSON.stringify(spec)) });
          } catch (error) {
            panel.webview.postMessage({ error: `Cannot render YAML: ${error.message}` });
          }
        }
        const listener = vscode.workspace.onDidChangeTextDocument(event => {
          if (event.document.uri.toString() === document.uri.toString()) update();
        });
        const ready = panel.webview.onDidReceiveMessage(message => {
          if (message === 'ready') update();
        });
        const state = panel.onDidChangeViewState(event => {
          if (event.webviewPanel.active) activeUri = document.uri;
        });
        if (panel.active) activeUri = document.uri;
        panel.onDidDispose(() => {
          listener.dispose();
          ready.dispose();
          state.dispose();
          if (activeUri && activeUri.toString() === document.uri.toString()) activeUri = undefined;
        });
      }
    }, { supportsMultipleEditorsPerDocument: true })
  );
}

module.exports = { activate };
