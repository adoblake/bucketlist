// Finds (or creates, the first time) what the Cloudflare deploy needs, then prints KEY=value lines for $GITHUB_ENV:
//   CF_D1_ID      the D1 database (CF_D1_NAME, default bucketlist)
//   CF_R2_BUCKET  the R2 bucket for court photos (default bucketlist-photos)
//   SITE_URL      https://CF_CUSTOM_DOMAIN/ if set, else https://<worker>.<account subdomain>.workers.dev/
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Never prints the token.
const API='https://api.cloudflare.com/client/v4';

export async function resources({env=process.env,fetch:request=globalThis.fetch}={}){
 const token=env.CLOUDFLARE_API_TOKEN,account=env.CLOUDFLARE_ACCOUNT_ID;
 if(!token||!account)throw Error('Set the CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID repository secrets.');
 if(!/^[a-f0-9]{32}$/.test(account))throw Error('CLOUDFLARE_ACCOUNT_ID should be the 32-character account ID from the Cloudflare dashboard.');
 const call=async(method,path,body)=>{
  const r=await request(API+'/accounts/'+account+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  let data={};try{data=await r.json();}catch{}
  return {status:r.status,ok:r.ok&&data.success!==false,data};
 };
 const explain=(what,res)=>Error(`${what} failed (HTTP ${res.status}): ${(res.data.errors||[]).map(e=>e.message).join('; ')||'no details'}. Check the API token's permissions (see docs/cloudflare.md).`);
 const worker=env.CF_WORKER_NAME||'bucketlist',dbName=env.CF_D1_NAME||'bucketlist',bucket=env.CF_R2_BUCKET||'bucketlist-photos';

 // D1 database
 let res=await call('GET','/d1/database?name='+encodeURIComponent(dbName));
 if(!res.ok)throw explain('Listing D1 databases',res);
 let db=(res.data.result||[]).find(d=>d.name===dbName);
 if(!db){res=await call('POST','/d1/database',{name:dbName});if(!res.ok)throw explain('Creating the D1 database',res);db=res.data.result;}
 const id=db.uuid||db.id;if(!/^[0-9a-f-]{36}$/.test(id||''))throw Error('Cloudflare returned an unexpected D1 database id.');

 // R2 bucket
 res=await call('GET','/r2/buckets/'+encodeURIComponent(bucket));
 if(res.status===404||(!res.ok&&(res.data.errors||[]).some(e=>e.code===10006))){res=await call('POST','/r2/buckets',{name:bucket});if(!res.ok)throw explain('Creating the R2 bucket (R2 must be enabled once in the dashboard)',res);}
 else if(!res.ok)throw explain('Checking the R2 bucket',res);

 // Address
 let site;
 const domain=(env.CF_CUSTOM_DOMAIN||'').trim().toLowerCase();
 if(domain){if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain))throw Error('CF_CUSTOM_DOMAIN must be a hostname like bucketlist.app');site=`https://${domain}/`;}
 else{
  res=await call('GET','/workers/subdomain');
  const sub=res.ok&&res.data.result?.subdomain;
  if(!sub)throw Error('This account has no workers.dev subdomain yet. Open Workers & Pages in the Cloudflare dashboard once to choose one, then re-run the deploy.');
  site=`https://${worker}.${sub}.workers.dev/`;
 }
 return {CF_D1_ID:id,CF_D1_NAME:dbName,CF_R2_BUCKET:bucket,CF_WORKER_NAME:worker,SITE_URL:site};
}

if(import.meta.url===`file://${process.argv[1]}`){
 try{const out=await resources();for(const [k,v] of Object.entries(out))console.log(`${k}=${v}`);}
 catch(e){console.error('::error::'+e.message);process.exitCode=1;}
}
