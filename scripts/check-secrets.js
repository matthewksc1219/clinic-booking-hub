'use strict';const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');let bad=[];
function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.name==='.git')continue;const p=path.join(d,e.name);
if(e.isDirectory())walk(p);else if(/\.(js|html|md|json|yml|svg|webmanifest)$/.test(e.name)||e.name==='VERSION'){
const s=fs.readFileSync(p,'utf8');
if(/sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC )?PRIVATE KEY-----/.test(s))bad.push(p);}}}
walk(root);if(bad.length){console.error('Possible secrets in:',bad);process.exit(1)}
console.log('Secret scan clean: no API keys / tokens / private keys found.');
