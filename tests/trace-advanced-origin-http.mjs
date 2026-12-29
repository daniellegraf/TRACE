// Exercise the real multipart Origin Scan route with a provider stub.
// No real Winston API calls or credentials are used.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

if(process.env.TRACE_ADVANCED_HTTP_FIXTURE==='1'){
  const realFetch=globalThis.fetch;
  let callCount=0;
  globalThis.fetch=async (url,options)=>{
    if(String(url).includes('api.gowinston.ai')){
      assert.equal(String(url),'https://api.gowinston.ai/v2/advanced-image-detection');
      assert.equal(options.method,'POST');
      const body=JSON.parse(options.body);
      assert.deepEqual(Object.keys(body),['image_url']);
      assert.match(body.image_url,/\/api\/origin\/input\/[a-f0-9]+\.png$/);
      const downloaded=await realFetch(body.image_url);
      assert.equal(downloaded.status,200);
      const bytes=Buffer.from(await downloaded.arrayBuffer());
      assert.equal(createHash('sha256').update(bytes).digest('hex'),process.env.TRACE_FIXTURE_HASH);
      callCount++;
      await delay(100);
      return Response.json({status:200,label:'Human',confidence:'High',authenticity:'Authentic',
        tool_used:['classify_image','extract_metadata','ela_image'],cost:500,balance:5000-callCount*500,
        tools_used_analysis:[{id:'extract_metadata',result:{private:'discard-me'}}]});
    }
    return realFetch(url,options);
  };
}else{
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA14AAAAASUVORK5CYII=','base64');
  const hash=createHash('sha256').update(png).digest('hex');
  const port=await new Promise((resolve,reject)=>{
    const listener=createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p));});
  });
  const base='http://127.0.0.1:'+port;
  const server=spawn(process.execPath,['--import',fileURLToPath(import.meta.url),'server.js'],{
    env:{...process.env,PORT:String(port),TRACE_ORIGIN_FETCH_BASE_URL:base,TRACE_ADVANCED_HTTP_FIXTURE:'1',TRACE_FIXTURE_HASH:hash,WINSTONAI_API_KEY:'test-only-not-real',TRACE_BURST_LIMIT_PER_IP:'20'},
    stdio:['ignore','pipe','pipe']
  });
  let logs='';server.stdout.on('data',data=>logs+=data);server.stderr.on('data',data=>logs+=data);
  async function scan(requestId,clientHash=hash){
    const body=new FormData();
    body.append('image',new Blob([png],{type:'image/png'}),'test.png');
    body.append('client_sha256',clientHash);body.append('client_request_id',requestId);
    const response=await fetch(base+'/api/origin/analyze',{method:'POST',body});
    return {status:response.status,body:await response.json()};
  }
  try{
    let ready=false;
    for(let i=0;i<80;i++){try{ready=(await fetch(base+'/health')).ok;if(ready)break;}catch{}await delay(100);}
    assert.ok(ready,logs);
    const [first,parallel]=await Promise.all([scan('test-request-advanced-1'),scan('test-request-advanced-1')]);
    assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(parallel.status,200);
    assert.equal(first.body.contract_version,'trace-origin-v2');
    assert.equal(first.body.ai_probability,null);
    assert.equal(first.body.classification,'human_leaning');
    assert.match(first.body.provider_result.receipt,/^[a-f0-9]{64}$/);
    assert.equal(first.body.input.server_sha256,hash);
    assert.ok(!JSON.stringify(first.body).includes('discard-me'));
    const replay=await scan('test-request-advanced-1');
    assert.equal(replay.body.diagnostics.idempotent_replay,true);
    const mismatch=await scan('test-request-advanced-2','a'.repeat(64));
    assert.equal(mismatch.status,409);
    assert.equal(logs.split('"event":"trace_origin_provider_response"').length-1,1,'Duplicate provider call: '+logs);
    console.log('Advanced origin HTTP route: provider body, exact bytes, categorical response, single concurrent/replayed call, hash mismatch passed.');
  }finally{server.kill();}
}
