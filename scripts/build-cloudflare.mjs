// Builds the whole app for Cloudflare Workers as one site:
//   map (static files)  → SITE_URL
//   shared games        → SITE_URL/play/
//   Groups & chat       → SITE_URL/community/
//   API, legal pages, Android asset links → same origin
// Output: cloudflare-dist/ with worker.js, assets/ and wrangler.json (deploy with `npx wrangler deploy -c cloudflare-dist/wrangler.json`).
//
// Settings (environment variables):
//   SITE_URL                 required; the site root, e.g. https://bucketlist.example.workers.dev/ (http://127.0.0.1:8787/ for local dev)
//   CF_WORKER_NAME           Worker name (default bucketlist)
//   CF_D1_NAME, CF_D1_ID     D1 database name and id (id defaults to a placeholder that only works with --local)
//   CF_R2_BUCKET             R2 bucket for court photos (default bucketlist-photos)
//   CF_CUSTOM_DOMAIN         optional hostname to attach, e.g. bucketlist.app
//   EMAIL_AUTH_ENABLED, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, MODERATOR_IDS   passed to the Worker as plain vars
import {spawnSync} from 'node:child_process';
import {cp,rm,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {siteUrl} from './site-urls.mjs';

const root=new URL('../',import.meta.url),out=new URL('cloudflare-dist/',root);
const site=siteUrl();
if(!site)throw Error('Set SITE_URL to the address the app will live at, e.g. SITE_URL=https://bucketlist.example.workers.dev/');

// Intermediate files go to cloudflare-dist/.build/ so the committed BucketList.html and web-dist/ stay untouched.
const run=(script,extra={})=>{const r=spawnSync(process.execPath,[fileURLToPath(new URL(script,root))],{stdio:'inherit',env:{...process.env,SITE_URL:site,BUILD_OUT:'cloudflare-dist/.build/',...extra}});if(r.status!==0)throw Error(script+' failed');};
await rm(out,{recursive:true,force:true});await mkdir(new URL('.build/',out),{recursive:true});
run('scripts/build-standalone.mjs');
run('scripts/build-web.mjs');
run('scripts/build-community.mjs',{HOSTING:'cloudflare'});
await cp(new URL('.build/web-dist/',out),new URL('assets/',out),{recursive:true});
await rm(new URL('assets/.nojekyll',out),{force:true});await rm(new URL('.build/',out),{recursive:true,force:true});

const name=process.env.CF_WORKER_NAME||'bucketlist';
if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(name))throw Error('CF_WORKER_NAME may use lowercase letters, digits and hyphens.');
const vars={};for(const key of ['EMAIL_AUTH_ENABLED','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','MODERATOR_IDS'])if(process.env[key])vars[key]=process.env[key];
const config={
 $schema:'../node_modules/wrangler/config-schema.json',
 name,
 main:'worker.js',
 compatibility_date:'2025-09-01',
 workers_dev:true,
 // The Worker answers app routes; everything else is the map's static files.
 assets:{directory:'assets',binding:'ASSETS',html_handling:'auto-trailing-slash',not_found_handling:'none',
  run_worker_first:['/api/*','/play','/play/*','/community','/community/*','/.well-known/*']},
 d1_databases:[{binding:'DB',database_name:process.env.CF_D1_NAME||'bucketlist',database_id:process.env.CF_D1_ID||'00000000-0000-0000-0000-000000000000',migrations_dir:'../drizzle'}],
 r2_buckets:[{binding:'BUCKET',bucket_name:process.env.CF_R2_BUCKET||'bucketlist-photos'}],
 vars,
 observability:{enabled:true}
};
if(process.env.CF_CUSTOM_DOMAIN){const host=process.env.CF_CUSTOM_DOMAIN.trim().toLowerCase();if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host))throw Error('CF_CUSTOM_DOMAIN must be a hostname like bucketlist.app');config.routes=[{pattern:host,custom_domain:true}];}
await writeFile(new URL('wrangler.json',out),JSON.stringify(config,null,2)+'\n');
console.log(`Built cloudflare-dist for ${site}: worker.js, assets/ (map) and wrangler.json.`);
