// Where the app lives. public/site-config.js holds the current production addresses (map on GitHub Pages,
// shared play/community service on its earlier hosted copy). Setting SITE_URL builds everything for one origin instead, e.g.
//   SITE_URL=https://bucketlist.example.workers.dev/ npm run build:cloudflare
// The map is then served at SITE_URL, Groups & chat at SITE_URL/community/ and shared games at SITE_URL/play/.
import {readFile} from 'node:fs/promises';
import * as config from '../public/site-config.js';

export function siteUrl(){
 const raw=process.env.SITE_URL;
 if(!raw)return null;
 let url;try{url=new URL(raw);}catch{throw Error('SITE_URL must be a full URL, like https://bucketlist.example.com/');}
 if(url.protocol!=='https:'&&!/^(127\.0\.0\.1|localhost)$/.test(url.hostname))throw Error('SITE_URL must use https.');
 if(url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('SITE_URL must be the site root, like https://bucketlist.example.com/');
 if(/['"\\<>`\s]/.test(url.href))throw Error('SITE_URL contains characters that are not allowed.');
 return url.href;
}

export function siteUrls(){
 const root=siteUrl();
 return root?{PUBLIC_APP_URL:root,COMMUNITY_APP_URL:new URL('community/',root).href,singleOrigin:true}:{PUBLIC_APP_URL:config.PUBLIC_APP_URL,COMMUNITY_APP_URL:config.COMMUNITY_APP_URL,singleOrigin:false};
}

// site-config.js with the addresses for this build, for bundles that embed it.
export async function siteConfigSource(){
 const {PUBLIC_APP_URL,COMMUNITY_APP_URL}=siteUrls();
 let source=await readFile(new URL('../public/site-config.js',import.meta.url),'utf8');
 source=source.replace(/^export const PUBLIC_APP_URL = '[^']*';$/m,()=>`export const PUBLIC_APP_URL = '${PUBLIC_APP_URL}';`).replace(/^export const COMMUNITY_APP_URL = '[^']*';$/m,()=>`export const COMMUNITY_APP_URL = '${COMMUNITY_APP_URL}';`);
 if(!source.includes(`'${PUBLIC_APP_URL}'`)||!source.includes(`'${COMMUNITY_APP_URL}'`))throw Error('public/site-config.js changed shape; update scripts/site-urls.mjs');
 return source;
}

// esbuild plugin: bundles get this build's site-config.js.
export const siteConfigPlugin={name:'site-config',setup(build){build.onLoad({filter:/[\\/]public[\\/]site-config\.js$/},async()=>({contents:await siteConfigSource(),loader:'js'}));}};

