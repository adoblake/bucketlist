import test from 'node:test';import assert from 'node:assert/strict';import {resources} from '../scripts/cloudflare-resources.mjs';
const ACCOUNT='0123456789abcdef0123456789abcdef',TOKEN='secret-token-value';
function fakeCloudflare({db=null,bucket=false,subdomain='hoops'}={}){
 const calls=[];
 const fetch=async(url,init={})=>{const u=new URL(url),method=init.method||'GET',path=u.pathname.replace('/client/v4/accounts/'+ACCOUNT,'');calls.push(method+' '+path+u.search);
  assert.equal(init.headers.Authorization,'Bearer '+TOKEN);
  const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  if(method==='GET'&&path==='/d1/database')return json(200,{success:true,result:db?[db]:[]});
  if(method==='POST'&&path==='/d1/database'){db={uuid:'11111111-2222-3333-4444-555555555555',name:JSON.parse(init.body).name};return json(200,{success:true,result:db});}
  if(method==='GET'&&path.startsWith('/r2/buckets/'))return bucket?json(200,{success:true,result:{}}):json(404,{success:false,errors:[{code:10006,message:'The specified bucket does not exist.'}]});
  if(method==='POST'&&path==='/r2/buckets'){bucket=true;return json(200,{success:true,result:{}});}
  if(method==='GET'&&path==='/workers/subdomain')return subdomain?json(200,{success:true,result:{subdomain}}):json(404,{success:false,errors:[{code:10007,message:'not found'}]});
  throw Error('Unexpected '+method+' '+path);};
 return {fetch,calls};
}
const env=(extra={})=>({CLOUDFLARE_API_TOKEN:TOKEN,CLOUDFLARE_ACCOUNT_ID:ACCOUNT,...extra});

test('first deploy creates the D1 database and R2 bucket and uses the workers.dev address',async()=>{
 const cf=fakeCloudflare(),out=await resources({env:env(),fetch:cf.fetch});
 assert.deepEqual(out,{CF_D1_ID:'11111111-2222-3333-4444-555555555555',CF_D1_NAME:'bucketlist',CF_R2_BUCKET:'bucketlist-photos',CF_WORKER_NAME:'bucketlist',SITE_URL:'https://bucketlist.hoops.workers.dev/'});
 assert.ok(cf.calls.includes('POST /d1/database'));assert.ok(cf.calls.includes('POST /r2/buckets'));
 assert.ok(!JSON.stringify(out).includes(TOKEN));
});
test('later deploys reuse existing resources, and a custom domain sets the address',async()=>{
 const cf=fakeCloudflare({db:{uuid:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',name:'bucketlist'},bucket:true});
 const out=await resources({env:env({CF_CUSTOM_DOMAIN:'Bucketlist.App'}),fetch:cf.fetch});
 assert.equal(out.CF_D1_ID,'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');assert.equal(out.SITE_URL,'https://bucketlist.app/');
 assert.ok(!cf.calls.some(c=>c.startsWith('POST')),'nothing created');assert.ok(!cf.calls.includes('GET /workers/subdomain'));
});
test('clear errors for missing secrets, a malformed account id, or no workers.dev subdomain',async()=>{
 await assert.rejects(resources({env:{},fetch:fakeCloudflare().fetch}),/CLOUDFLARE_API_TOKEN/);
 await assert.rejects(resources({env:env({CLOUDFLARE_ACCOUNT_ID:'nope'}),fetch:fakeCloudflare().fetch}),/32-character/);
 await assert.rejects(resources({env:env(),fetch:fakeCloudflare({subdomain:null}).fetch}),/workers\.dev subdomain/);
 await assert.rejects(resources({env:env({CF_CUSTOM_DOMAIN:'https://x.com/'}),fetch:fakeCloudflare({bucket:true}).fetch}),/hostname/);
});
