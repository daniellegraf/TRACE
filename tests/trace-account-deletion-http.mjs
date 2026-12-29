// Test the real deletion-request route against an entirely fake Supabase.
// No real account, storage, signature or user-generated content is modified.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
const account='82d8c29a-1bc3-4f4f-ba98-242d68cfc3fe';
const other='d3ac2a76-a6e7-48f4-9020-a1cd9bd95033';
const testHost='https://trace-release-fixture.example';
if(process.env.TRACE_DELETION_FIXTURE==='1'){
  const real=globalThis.fetch;
  let row;
  globalThis.fetch=async (input,init={})=>{
    const url=new URL(typeof input==='string'?input:input.url);
    if(url.origin!==testHost)return real(input,init);
    const method=String(init.method||input?.method||'GET').toUpperCase();
    const headers=new Headers(init.headers||input?.headers||{});
    const body=init.body?JSON.parse(init.body):null;
    if(url.pathname==='/auth/v1/user'){
      if(headers.get('authorization')!=='Bearer fixture-session')return Response.json({message:'Invalid token'},{status:401});
      return Response.json({id:account,email:'fixture@example.invalid'});
    }
    if(url.pathname==='/auth/v1/token'){
      if(body.password==='wrong')return Response.json({message:'Incorrect credentials'},{status:400});
      assert.equal(body.email,'fixture@example.invalid');
      return Response.json({access_token:'fixture-reauth',refresh_token:'fixture-refresh',user:{id:body.password==='other-user'?other:account}});
    }
    if(url.pathname==='/rest/v1/trace_account_deletion_requests'){
      if(method==='POST'){
        const request=Array.isArray(body)?body[0]:body;
        assert.equal(request.user_id,account);
        assert.equal(Object.keys(request).sort().join(','),'request_id,user_id');
        assert.match(headers.get('prefer')||'',/ignore-duplicates/);
        if(!row)row={...request,status:'pending',requested_at:'2026-12-29T10:00:00Z'};
        return new Response(null,{status:201});
      }
      assert.equal(method,'GET');assert.equal(url.searchParams.get('user_id'),'eq.'+account);
      assert.ok(row);
      return Response.json({request_id:row.request_id,status:row.status,requested_at:row.requested_at});
    }
    throw new Error('Unexpected mocked route: '+url.pathname);
  };
}else{
  const openPort=()=>new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('SUPABASE_')&&!key.includes('WINSTON')));
  async function run(enabled,checks){
    const port=await openPort(),base='http://127.0.0.1:'+port;
    const child=spawn(process.execPath,['--import',fileURLToPath(import.meta.url),'server.js'],{
      env:{...baseEnv,PORT:String(port),SUPABASE_URL:testHost,SUPABASE_SECRET_KEY:'sb_secret_fixture_only',SUPABASE_ANON_KEY:'sb_publishable_fixture_only',TRACE_ACCOUNT_DELETION_ENABLED:String(enabled),TRACE_DELETION_FIXTURE:'1'},
      stdio:['ignore','pipe','pipe']
    });
    let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
    try{
      let ready=false;for(let i=0;i<60;i++){try{ready=(await fetch(base+'/health')).ok;if(ready)break;}catch{}await delay(100);}
      assert.ok(ready,logs);
      async function request(body,auth='fixture-session'){
        const res=await fetch(base+'/api/account/deletion-requests',{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)});
        return {status:res.status,data:await res.json()};
      }
      await checks(request,base);
    }finally{child.kill();}
  }
  await run(false,async request=>{assert.equal((await request({password:'correct',confirm:'DELETE'})).status,503);});
  await run(true,async(request,base)=>{
    assert.equal((await request({password:'correct',confirm:'DELETE'},'')).status,401);
    assert.equal((await request({password:'correct',confirm:'wrong'})).status,400);
    assert.equal((await request({password:'wrong',confirm:'DELETE'})).status,403);
    assert.equal((await request({password:'other-user',confirm:'DELETE'})).status,403);
    const first=await request({password:'correct',confirm:'DELETE',user_id:other});
    assert.equal(first.status,202,JSON.stringify(first));
    assert.equal(first.data.status,'pending');
    assert.match(first.data.request_id,/^[0-9a-f-]{36}$/);
    assert.equal(first.data.user_id,undefined);
    assert.equal(first.data.complete_within_days,30);
    const second=await request({password:'correct',confirm:'DELETE'});
    assert.deepEqual(second,first);
    const privacy=await fetch(base+'/privacy');assert.equal(privacy.status,200);assert.match(await privacy.text(),/Winston AI/);
  });
  console.log('TRACE deletion request: default off, auth + confirmation, re-authentication, own account only, durable idempotency, privacy route and no actual deletion passed.');
}
