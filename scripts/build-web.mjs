import { APP_RELEASE } from '../public/app-updates.js';
import { siteUrls } from './site-urls.mjs';
const { PUBLIC_APP_URL, COMMUNITY_APP_URL } = siteUrls();
import {renderLegalPages,LEGAL_SLUGS} from './legal-pages.mjs';
import {readFile,writeFile,mkdir,copyFile,rm,cp} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import QRCode from 'qrcode';
import {transform} from 'esbuild';
const root=new URL('../',import.meta.url),build=process.env.BUILD_OUT?new URL(process.env.BUILD_OUT.replace(/\/?$/,'/'),root):root,out=new URL('web-dist/',build);
await rm(out,{recursive:true,force:true});await mkdir(new URL('icons/',out),{recursive:true});
let html=await readFile(new URL('BucketList.html',build),'utf8');
for(const name of ['bucketlist.svg','favicon.svg','icon-180.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png'])await copyFile(new URL('public/icons/'+name,root),new URL('icons/'+name,out));
html=html.replace(/<link rel="apple-touch-icon"[^>]*>/,'<link rel="apple-touch-icon" href="./icons/icon-180.png">');
html=html.replaceAll('href="/icons/','href="./icons/').replace('<head>','<head><link rel="manifest" href="./manifest.webmanifest">');
// Link previews (iMessage, WhatsApp, Slack…) when someone shares the app.
const shareTitle='Bucketlist · Find your next game',shareText=html.match(/<meta name="description" content="([^"]*)"/)?.[1]||'';
html=html.replace('</head>',`<meta property="og:type" content="website"><meta property="og:site_name" content="Bucketlist"><meta property="og:title" content="${shareTitle}"><meta property="og:description" content="${shareText}"><meta property="og:url" content="${PUBLIC_APP_URL}"><meta property="og:image" content="${new URL('icons/icon-512.png',PUBLIC_APP_URL)}"><meta property="og:image:width" content="512"><meta property="og:image:height" content="512"><meta name="twitter:card" content="summary"></head>`);
html=html.replace('</body>',`<script>if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}</script></body>`);
// Speed: the standalone page embeds everything; on the web, big binaries load as separate cacheable files
// (so they don't block the first paint), text is minified, and the map tile server is contacted early.
await mkdir(new URL('fonts/',out),{recursive:true});await mkdir(new URL('photos/',out),{recursive:true});
const asset=async(file,mime,target)=>{const data=await readFile(new URL(file,root));const inline=`data:${mime};base64,${data.toString('base64')}`;if(!html.includes(inline))throw Error(file+' is no longer embedded; update build-web.mjs');html=html.replaceAll(inline,target);await copyFile(new URL(file,root),new URL(target,out));};
await asset('public/fonts/inter-latin-variable.woff2','font/woff2','./fonts/inter-latin-variable.woff2');
await asset('public/photos/encanto-courts.jpg','image/jpeg','./photos/encanto-courts.jpg');// shown only for Encanto Park
html=html.replace('<head>','<head><link rel="preload" href="./fonts/inter-latin-variable.woff2" as="font" type="font/woff2" crossorigin><link rel="preconnect" href="https://tile.openstreetmap.org">');
// Classic inline scripts share globals (Leaflet's L etc.); without a module format esbuild keeps top-level names.
const minified=async(code,loader)=>(await transform(code,{loader,minify:true,legalComments:'inline',charset:'utf8',target:'es2020'})).code.trim();
let rebuilt='',last=0;
for(const m of html.matchAll(/<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/g)){
 const [whole,tag,attrs='',body]=m;rebuilt+=html.slice(last,m.index);last=m.index+whole.length;
 rebuilt+=(tag==='script'&&/\bsrc=|type="application\/(ld\+)?json"/.test(attrs))||!body.trim()?whole:`<${tag}${attrs}>${await minified(body,tag==='script'?'js':'css')}</${tag}>`;
}
html=rebuilt+html.slice(last);
await writeFile(new URL('index.html',out),html);
// Privacy policy, rules and account deletion live here too (legal/<slug>/), so the app's menu links never
// depend on the community service having been redeployed. Links between them stay on this site.
const legal=await renderLegalPages({fontUrl:'../../fonts/inter-latin-variable.woff2',icon:'../../icons/favicon.svg',link:href=>href.startsWith('/legal/')?'../'+href.slice(7)+'/':new URL(href,COMMUNITY_APP_URL).href});
for(const [slug] of LEGAL_SLUGS){await mkdir(new URL('legal/'+slug+'/',out),{recursive:true});await writeFile(new URL('legal/'+slug+'/index.html',out),legal.page(slug,{meta:true}));}
// A sport sample (see public/sport.js on the sample branches) is published under samples/<sport>/ on the same
// site, so its offline cache gets its own name and each app only clears its own old caches.
const sportSource=new URL('public/sport.js',root);
const SPORT_ID=existsSync(sportSource)?((/const SPORT_ID = '(\w+)'/.exec(await readFile(sportSource,'utf8'))||[])[1]||'basketball'):'basketball';
const cachePrefix=SPORT_ID==='basketball'?'bucketlist-':`bucketlist-${SPORT_ID}-`;
const SPORT_NAMES={pickleball:'pickleball courts',tennis:'tennis courts',soccer:'soccer fields'};
const sportTitle=SPORT_ID[0].toUpperCase()+SPORT_ID.slice(1);
const appName=SPORT_ID==='basketball'?'Bucketlist — Let’s Play.':`Bucketlist ${sportTitle} sample`;
const appDescription=SPORT_ID==='basketball'?'Find basketball courts near you anywhere in the US and start pickup games with your crew.':`Sample preview: find ${SPORT_NAMES[SPORT_ID]||SPORT_ID+' places'} near you and plan pickup games with your crew. Games shown are demo games.`;
if(SPORT_ID==='basketball'&&existsSync(new URL('public/data/us/index.json',root)))await cp(new URL('public/data/us/',root),new URL('data/us/',out),{recursive:true});await writeFile(new URL('.nojekyll',out),'');
await writeFile(new URL('manifest.webmanifest',out),JSON.stringify({id:'./',name:appName,short_name:SPORT_ID==='basketball'?'Bucketlist':'BL '+sportTitle,description:appDescription,start_url:'./',scope:'./',display:'standalone',orientation:'portrait',lang:'en-US',dir:'ltr',categories:['sports','social','lifestyle'],background_color:'#101111',theme_color:'#000000',icons:[{src:'./icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'./icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'./icons/icon-maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},{src:'./icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},null,2));
await QRCode.toFile(new URL('share-qr.png',out).pathname,PUBLIC_APP_URL,{width:600,margin:3,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}});
await writeFile(new URL('release.json',out),JSON.stringify(APP_RELEASE));
const version=createHash('sha256').update(html).digest('hex').slice(0,12);
await writeFile(new URL('sw.js',out),`const CACHE='${cachePrefix}${version}';const FILES=['./','./index.html','./manifest.webmanifest','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png','./icons/bucketlist.svg','./icons/favicon.svg','./share-qr.png','./fonts/inter-latin-variable.woff2'];self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^${cachePrefix}[0-9a-f]{12}$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window',includeUncontrolled:true})).then(clients=>clients.forEach(client=>client.postMessage({type:'BUCKETLIST_UPDATE'}))));});self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(new URL(e.request.url).pathname.endsWith('/release.json')){e.respondWith(fetch(e.request,{cache:'no-store'}));return;}if(new URL(e.request.url).pathname.includes('/data/us/')){e.respondWith(caches.open('courts-directory').then(async c=>{const hit=await c.match(e.request);const fresh=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r;});if(hit){e.waitUntil(fresh.catch(()=>{}));return hit;}return fresh;}));return;}if(e.request.mode==='navigate'){const path=new URL(e.request.url).pathname,scope=new URL('./',self.location).pathname,shell=path===scope||path===scope+'index.html',key=shell?'./index.html':e.request.url.split('#')[0];e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok&&!r.redirected){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(key,copy)));}return r;}).catch(()=>caches.match(key,{ignoreSearch:shell}).then(hit=>hit||(shell?undefined:Response.error()))));return;}e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok&&r.type==='basic'){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));}return r;})));});`);
console.log('Built web-dist with install manifest, branded icons, QR code and offline shell.');
