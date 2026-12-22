// Local-only browser harness; never mounted in Expo routes or deployed to Vercel.
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '../src/services');
const files = ['api/client.ts', 'api/cache.ts', 'api/config.ts', 'api/deadline.ts', 'api/errors.ts', 'health.ts'];
const remote = process.env.SMOKE_API_ORIGIN;
createServer((req, res) => {
  if (req.url === '/health') { res.end('Healthy'); return; }
  const name = req.url.slice(1);
  if (files.includes(name)) {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(ts.transpileModule(readFileSync(path.join(root, name), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText); return;
  }
  if (req.url !== '/') { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end('<!doctype html><html lang="vi"><title>YMo API local test</title><body><h1>API transport test harness</h1><button id="local">Local HTTP health</button><button id="remote">Render CORS health</button><pre id="result">Ready</pre><script type="module">' +
    'import {createApiClient} from "/api/client.ts"; import {readBackendHealth} from "/health.ts";' +
    'const run=async(baseUrl)=>{try{const api=createApiClient({baseUrl,allowLocalHttp:true,retries:0});const r=await readBackendHealth(api);document.querySelector("#result").textContent=JSON.stringify(r);}catch(e){document.querySelector("#result").textContent=JSON.stringify({kind:e.kind,message:e.message});}};' +
    'document.querySelector("#local").onclick=()=>run(location.origin);' +
    'document.querySelector("#remote").onclick=()=>run(' + JSON.stringify(remote ?? '') + ');</script></body></html>');
}).listen(18086, '127.0.0.1', () => console.log('Local API harness http://127.0.0.1:18086'));
