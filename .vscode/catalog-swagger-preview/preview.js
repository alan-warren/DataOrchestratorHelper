'use strict';

const vscode = acquireVsCodeApi();
const errorElement = document.getElementById('error');

window.addEventListener('message', event => {
  const message = event.data;
  if (message.error) {
    errorElement.textContent = message.error;
    return;
  }
  errorElement.textContent = '';
  document.getElementById('swagger-ui').replaceChildren();
  SwaggerUIBundle({
    dom_id: '#swagger-ui',
    spec: message.spec,
    validatorUrl: null,
    supportedSubmitMethods: [],
    deepLinking: false
  });
});
vscode.postMessage('ready');
