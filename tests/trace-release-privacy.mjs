import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {webcrypto,createHash} from 'node:crypto';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
let permission=false,prompts=0,uploads=0;
const sandbox={File,Uint8Array,FormData,AbortController,setTimeout,clearTimeout,console,
  crypto:webcrypto,location:{origin:'https://trace.invalid'},
  sha256Hex:async bytes=>createHash('sha256').update(bytes).digest('hex'),
  traceRawSha256Hex:value=>/^[a-f0-9]{64}$/.test(value)?value:null,
  traceOriginRequestId:()=>crypto.randomUUID(),
  tracePublishOriginDiagnostics:()=>{},
  traceSafeOriginDiagnostics:()=>({}),
  fetch:async(url,opt)=>{
    uploads++;assert.equal(url,'https://trace.invalid/api/origin/analyze');
    assert.equal(opt.method,'POST');
    const original=opt.body.get('image');
    assert.equal(createHash('sha256').update(Buffer.from(await original.arrayBuffer())).digest('hex'),opt.body.get('client_sha256'));
    return Response.json({ok:false,error_code:'fixture-no-provider',error:'Offline test'},{status:503});
  },
  confirm:message=>{prompts++;assert.match(message,/Winston AI/);assert.match(message,/embedded metadata/);assert.match(message,/third-party AI provider/);return permission;}
};
sandbox.window=sandbox;vm.createContext(sandbox);
const start=html.indexOf('async function traceFileMatchesProof('),end=html.indexOf('/* ========= badge + proof ========= */',start);
assert.ok(start>0&&end>start);
vm.runInContext(html.slice(start,end),sandbox);
const image=new File([new Uint8Array([1,2,3])],'image.png',{type:'image/png'});
const wrongImage=new File([new Uint8Array([4,5,6])],'other.png',{type:'image/png'});
const heic=new File([new Uint8Array([1])],'image.heic',{type:'image/heic'});
assert.equal((await sandbox.attemptWinstonAI(heic)).reason,'unsupported_image_type');
assert.equal((await sandbox.attemptWinstonAI(image)).reason,'origin_consent_declined');
assert.equal(prompts,1);assert.equal(uploads,0);
permission=true;
assert.equal((await sandbox.attemptWinstonAI(image)).reason,'fixture-no-provider');
assert.equal(prompts,2);assert.equal(uploads,1);
permission=false;
assert.equal((await sandbox.attemptWinstonAI(image)).reason,'origin_consent_declined');
assert.equal(prompts,3);assert.equal(uploads,1);
const hash=createHash('sha256').update(Buffer.from([1,2,3])).digest('hex');
assert.equal(await sandbox.traceFileMatchesProof(image,{img_hash:hash}),true);
assert.equal(await sandbox.traceFileMatchesProof(wrongImage,{img_hash:hash}),false);
assert.equal(await sandbox.traceFileMatchesProof(null,{img_hash:hash}),false);
assert.match(html,/selectedImageFile !== scannedOriginal\) throw new Error\("The selected artwork changed during signing/);
assert.match(html,/await traceFileMatchesProof\(fallbackFile,proof\)/);
assert.match(html,/if\(file&&\!\(await traceFileMatchesProof\(file,proof\)\)\)file=null/);
assert.match(server,/\[204, 205, 304\]\.includes\(response.statusCode\) \? null/);
assert.match(server,/app\.get\("\/privacy"/);
assert.match(html,/href="\/privacy"/);
assert.match(html,/id="trace_request_account_deletion"/);
console.log("TRACE privacy: new-file consent, no upload on decline/HEIC, exact original hash, stale-image defenses, data disclosure and deletion entry passed.");
