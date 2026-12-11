// Renders the privacy policy, community rules and account-deletion pages from legal/*.html.
// The community Worker serves them at /legal/<slug>; the map site publishes the same pages as static
// files so the app's menu links work even when the Worker is behind.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {SUPPORT_EMAIL} from '../public/site-config.js';
import {siteUrls} from './site-urls.mjs';
import {TERMS_VERSION} from '../worker/safety.js';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
const sha=value=>createHash('sha256').update(value).digest('base64');
const escapeHtml=v=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const LEGAL_SLUGS=[['privacy','Privacy policy'],['terms','Community rules & terms'],['delete-account','Delete your account']];

// fontUrl: where the Inter font lives; icon: favicon URL; link: rewrites the pages' own root-relative links.
export async function renderLegalPages({fontUrl,icon,link=href=>href}){
 const {PUBLIC_APP_URL}=siteUrls();
 if(!SUPPORT_EMAIL)console.warn('WARNING: SUPPORT_EMAIL in public/site-config.js is empty. Set it before publishing the legal pages or submitting to Google Play.');
 const contact=SUPPORT_EMAIL?`<a href="mailto:${escapeHtml(SUPPORT_EMAIL)}">${escapeHtml(SUPPORT_EMAIL)}</a>`:'<strong>[support email not yet configured]</strong>';
 const effective=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(TERMS_VERSION+'T00:00:00Z'));
 const mark=(await read('public/icons/bucketlist.svg')).replace('<svg ','<svg aria-hidden="true" ');
 const css=(await read('community/styles.css')).replace('__INTER_FONT__',fontUrl)+'\n.legal-page h2{margin-top:30px;font-size:20px}.legal-page h3{margin-top:18px;font-size:16px}.legal-page li,.legal-page p{font-size:15px;line-height:1.65}.legal-page li{margin:6px 0}.legal-page ul,.legal-page ol{padding-left:22px}.legal-page a{color:var(--accent)}.legal-page .button{display:inline-flex;margin:6px 0;color:#fff;text-decoration:none}';
 const script="try{const t=localStorage.getItem('bucketlist-theme');if(t==='dark'||t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';}catch{}";
 const relink=html=>html.replace(/href="(\/[^"]*)"/g,(_,href)=>`href="${escapeHtml(link(href))}"`);
 const nav=relink('<nav class="top"><a href="/legal/terms">Community rules</a><a href="/legal/privacy">Privacy</a><a href="/legal/delete-account">Delete account</a></nav>');
 const pages={};
 for(const [slug,title] of LEGAL_SLUGS){
  const body=relink((await read('legal/'+slug+'.html')).replaceAll('__SUPPORT_CONTACT__',contact).replaceAll('__EFFECTIVE_DATE__',effective));
  pages[slug]={title,head:`<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Bucketlist</title><link rel="icon" href="${icon}"><script>${script}</script><style>${css}</style>`,body:`<div class="shell"><header><a class="brand" href="${PUBLIC_APP_URL}" aria-label="Bucketlist"><span class="mark">${mark}</span><span>Bucketlist</span></a></header>${nav}<main class="legal-page">${body}</main><footer><span>Bucketlist · pickup basketball near you</span></footer></div>`};
 }
 const fontSrc=fontUrl.startsWith('data:')?'data:':"'self'";
 const csp=`default-src 'none'; style-src 'sha256-${sha(css)}'; script-src 'sha256-${sha(script)}'; font-src ${fontSrc}; img-src 'self'; base-uri 'none'; form-action 'none'`;
 // Header CSP may also forbid framing; a <meta> CSP can't, so static copies get the shorter policy.
 const page=(slug,{meta=false}={})=>`<!doctype html><html lang="en" data-theme="light"><head>${meta?`<meta http-equiv="Content-Security-Policy" content="${csp}">`:''}${pages[slug].head}</head><body>${pages[slug].body}</body></html>`;
 return {pages,page,csp,headerCSP:csp+"; frame-ancestors 'none'"};
}
