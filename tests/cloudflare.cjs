// The Cloudflare build, run in Cloudflare's own runtime (wrangler dev / workerd) with a fresh local D1 and R2:
// one origin serves the map, shared games, Groups & chat, the API and the legal pages; D1 migrations apply;
// ChatGPT identity headers are ignored; and the map's menu and Games tab stay on this site.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.join(__dirname,'..'),port=Number(process.env.CF_TEST_PORT||8790),base=`http://127.0.0.1:${port}/`;
const wrangler=path.join(root,'node_modules','.bin','wrangler'),config=path.join(root,'cloudflare-dist','wrangler.json');
const env={...process.env,SITE_URL:base,WRANGLER_SEND_METRICS:'false',CI:'1'};
(async()=>{
 const persist=fs.mkdtempSync(path.join(os.tmpdir(),'bucketlist-cf-'));let dev;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--no-sandbox']});
 try{
  const step=(cmd,args)=>{const r=spawnSync(cmd,args,{cwd:root,env,encoding:'utf8'});if(r.status!==0)throw Error(args.join(' ')+' failed:\n'+(r.stdout+r.stderr).slice(-1500));return r.stdout+r.stderr;};
  step(process.execPath,['scripts/build-cloudflare.mjs']);
  const migrated=step(wrangler,['d1','migrations','apply','bucketlist','--local','--persist-to',persist,'-c',config]);
  for(const name of fs.readdirSync(path.join(root,'drizzle')).filter(f=>f.endsWith('.sql')))assert.match(migrated,new RegExp(name.replace('.sql','')),name+' applied');
  let log='';dev=spawn(wrangler,['dev','-c',config,'--local','--persist-to',persist,'--ip','127.0.0.1','--port',String(port),'--show-interactive-dev-session=false'],{cwd:root,env,stdio:['ignore','pipe','pipe']});dev.stdout.on('data',d=>log+=d);dev.stderr.on('data',d=>log+=d);
  for(let i=0;;i++){try{if((await fetch(base)).ok)break;}catch{}if(i>150)throw Error('wrangler dev did not start:\n'+log.slice(-1500));await new Promise(r=>setTimeout(r,200));}

  // Routes on one origin.
  const status=async p=>{const r=await fetch(base+p.slice(1),{redirect:'manual'});return [r.status,r.headers.get('content-type')||'',r.headers.get('location')||''];};
  assert.equal((await status('/'))[0],200);assert.match((await status('/'))[1],/text\/html/);
  assert.deepEqual((await status('/play')).slice(0,1),[302]);assert.equal((await status('/play/'))[0],200);assert.equal((await status('/community/'))[0],200);
  assert.equal((await status('/legal/privacy/'))[0],200);assert.equal((await status('/data/us/index.json'))[0],200);assert.equal((await status('/api/public/courts'))[0],200);
  assert.equal((await status('/.well-known/assetlinks.json'))[0],fs.existsSync(path.join(root,'android','assetlinks.json'))?200:404);

  // Forged ChatGPT identity is ignored.
  const forged={'oai-authenticated-user-id':'attacker','oai-authenticated-user-email':'attacker@example.test','Content-Type':'application/json',Origin:base.slice(0,-1)};
  const me=await (await fetch(base+'api/community/me',{headers:forged})).json();
  assert.equal(me.signedIn,false);assert.deepEqual(me.auth,{email:false,chatgpt:false});assert.equal(me.signIn,null);
  assert.equal((await fetch(base+'api/community/profile',{method:'POST',headers:forged,body:JSON.stringify({name:'Mallory',acceptTerms:true})})).status,401);

  // The map, its menu and the Games tab stay on this origin.
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await context.newPage(),errors=[],failed=[];
  await context.addInitScript(()=>{localStorage.setItem('bucketlist-release-seen','courts-everywhere-v1');localStorage.setItem('bucketlist-welcome-seen','yes');Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok){ok({coords:{latitude:33.749,longitude:-84.388,accuracy:30}});}}});});
  await context.route(/^https:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)failed.push(r.status()+' '+r.url());});
  await p.goto(base);await p.locator('#court-map').waitFor();
  await p.waitForFunction(()=>Number(document.querySelector('#court-map')?.dataset.resultCount)>0,null,{timeout:20000});
  if(await p.locator('#location-updates').evaluate(e=>e.open))await p.locator('#dismiss-location-updates').click();
  await p.locator('.bottom-nav [data-tab=games]').click();await p.locator('#shared-game-list .empty').first().waitFor();
  assert.equal(await p.locator('#all-shared-games').getAttribute('href'),base+'play/');
  await p.locator('#menu-toggle').click();await Promise.all([p.waitForURL(base+'legal/privacy/'),p.locator('#app-menu [data-legal=privacy]').click()]);
  assert.equal(await p.getByRole('heading',{level:1}).first().innerText(),'Privacy policy');
  await p.goto(base+'community/');await p.getByText('Sign-in is being set up.',{exact:false}).waitFor();assert.equal(await p.getByRole('link',{name:/ChatGPT/}).count(),0);
  await p.goto(base+'play/?action=game');await p.getByRole('heading',{name:'Sign in to continue'}).waitFor();assert.equal(await p.getByRole('link',{name:/ChatGPT/}).count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  console.log('PASS: Cloudflare build in workerd: one-origin routes (map, /play/, /community/, API, legal, court directory), D1 migrations, forged ChatGPT headers ignored, email-only sign-in screens, and the map menu and Games tab stay on the site.');
 }finally{await browser.close();dev?.kill();fs.rmSync(persist,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
