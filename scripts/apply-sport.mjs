#!/usr/bin/env node
// Turns this checkout into another sport's sample build:
//   node scripts/apply-sport.mjs pickleball   (or tennis, soccer)
// It sets SPORT_ID in public/sport.js (stats, play styles, roster sizes, the
// OpenStreetMap tag and data sources come from that profile), then rewrites the
// words players see. Code names (courtId, court-card, data-court…) are left
// alone: only text inside strings, templates and HTML text changes.
// Run it once on a fresh checkout and review the diff; it is not reversible.
import {readFile,writeFile} from 'node:fs/promises';

const sport=process.argv[2];
const dry=process.argv.includes('--dry-run');
const FILES=['public/index.html','public/app.js','public/demo.js','public/directory.js','public/game-plan.js','public/app-updates.js','public/schedule.js','public/shared-courts.js'];
// Not scripts/build-web.mjs: it names the sport itself (install name, offline cache), so it stays identical to main's.

// Exact phrases first (longest first), then the generic sport word.
const PHRASES={
 pickleball:[
  ['REAL COURTS · SAMPLE GAMES','PICKLEBALL SAMPLE · DEMO GAMES'],
  ['I can bring the ball and two spare pinnies.','I can bring two paddles and a spare ball.'],
  ['Bring a light and dark shirt. ','Bring your paddle and water. '],
  ['Bring water and a light and dark shirt.','Bring water and your paddle.'],
  ['Sunset five-on-five','Sunset doubles'],
  ['Weekend hoops. Everyone is welcome.','Weekend dinking. Everyone is welcome.'],
  ['Morning hoops crew','Morning open play crew'],
  ['community hoops','community open play'],
  ['Northside Hoopers','Northside Dinkers'],
  ['Desert Ballers','Desert Drop Shots'],
  ['work on my passing','work on my third-shot drop'],
  ['A little defense. A lot of energy.','Soft hands. Big smiles.'],
  ['Pass first. Always down for a friendly run.','Doubles first. Always down for friendly open play.'],
  ['Friendly runs with rotating teams.','Friendly games with rotating partners.'],
  ['Early runs are the best runs.','Early open play is the best open play.'],
  ['Sunset pickup runs','Sunset open play'],
  ['Evening pickup runs','Evening open play'],
  ['pickup runs','open play'],['pickup run','open play'],
  ['evening run','evening open play'],['Evening run','Evening open play'],
  ['SCHEDULE A RUN','SCHEDULE OPEN PLAY'],
  ['Start the next shared run.','Start the next shared open play.'],
  ['Start the next run','Start the next open play'],
  ['organize the next run','organize the next open play'],
  ['Coordinate the next run','Coordinate the next open play'],
  ['Join the run to enter the chat.','Join the game to enter the chat.'],
  ['Great run last weekend.','Great games last weekend.'],
  ['get a run going','get open play going'],
  ['Sample next run','Sample next open play'],
  ['Plan a run with','Plan open play with'],
  ['a friendly run','friendly open play'],
  ['Weekend community run','Weekend community open play'],
  ['I’m in for the evening open play.','I’m in for evening open play.'],
  ['Basketball','Pickleball'],['basketball','pickleball']
 ],
 tennis:[
  ['REAL COURTS · SAMPLE GAMES','TENNIS SAMPLE · DEMO GAMES'],
  ['I can bring the ball and two spare pinnies.','I can bring a fresh can of balls.'],
  ['Bring a light and dark shirt. ','Bring your racket and water. '],
  ['Bring water and a light and dark shirt.','Bring water and your racket.'],
  ['Sunset five-on-five','Sunset doubles'],
  ['Weekend hoops. Everyone is welcome.','Weekend rallies. Everyone is welcome.'],
  ['Morning hoops crew','Morning hitting crew'],
  ['community hoops','community tennis'],
  ['Northside Hoopers','Northside Aces'],
  ['Desert Ballers','Desert Volleys'],
  ['work on my passing','work on my second serve'],
  ['A little defense. A lot of energy.','Steady baseline. Lots of energy.'],
  ['Pass first. Always down for a friendly run.','Always down for a friendly hit.'],
  ['Friendly runs with rotating teams.','Friendly doubles with rotating partners.'],
  ['Early runs are the best runs.','Early hits are the best hits.'],
  ['Sunset pickup runs','Sunset doubles'],
  ['Evening pickup runs','Evening hitting session'],
  ['pickup runs','tennis meetups'],['pickup run','tennis meetup'],
  ['evening run','evening hit'],['Evening run','Evening hit'],
  ['SCHEDULE A RUN','SCHEDULE A HIT'],
  ['Start the next shared run.','Start the next shared match.'],
  ['Start the next run','Start the next match'],
  ['organize the next run','organize the next match'],
  ['Coordinate the next run','Coordinate the next match'],
  ['Join the run to enter the chat.','Join the match to enter the chat.'],
  ['Great run last weekend.','Great matches last weekend.'],
  ['get a run going','get a match going'],
  ['Sample next run','Sample next match'],
  ['Plan a run with','Plan a match with'],
  ['a friendly run','a friendly hit'],
  ['Weekend community run','Weekend community doubles'],
  ['I’m in for the evening hit.','I’m in for the evening hit.'],
  ['Basketball','Tennis'],['basketball','tennis']
 ],
 soccer:[
  ['REAL COURTS · SAMPLE GAMES','SOCCER SAMPLE · DEMO GAMES'],
  ['I can bring the ball and two spare pinnies.','I can bring a ball and a stack of pinnies.'],
  ['Sunset five-on-five','Sunset seven-a-side'],
  ['Weekend hoops. Everyone is welcome.','Weekend kickabouts. Everyone is welcome.'],
  ['Morning hoops crew','Morning pickup crew'],
  ['community hoops','community pickup'],
  ['Northside Hoopers','Northside Strikers'],
  ['Desert Ballers','Desert United'],
  ['A little defense. A lot of energy.','A little defending. A lot of running.'],
  ['Pass first. Always down for a friendly run.','Pass first. Always down for a friendly pickup game.'],
  ['Friendly runs with rotating teams.','Friendly games with rotating teams.'],
  ['Early runs are the best runs.','Early games are the best games.'],
  ['Sunset pickup runs','Sunset pickup games'],
  ['Evening pickup runs','Evening pickup games'],
  ['pickup runs','pickup games'],['pickup run','pickup game'],
  ['evening run','evening game'],['Evening run','Evening game'],
  ['SCHEDULE A RUN','SCHEDULE A GAME'],
  ['Start the next shared run.','Start the next shared game.'],
  ['Start the next run','Start the next game'],
  ['organize the next run','organize the next game'],
  ['Coordinate the next run','Coordinate the next game'],
  ['Join the run to enter the chat.','Join the game to enter the chat.'],
  ['Great run last weekend.','Great game last weekend.'],
  ['get a run going','get a game going'],
  ['Sample next run','Sample next game'],
  ['Plan a run with','Plan a game with'],
  ['a friendly run','a friendly game'],
  ['Weekend community run','Weekend community game'],
  ['Let’s run it back!','Same time next week!'],
  ['Basketball','Soccer'],['basketball','soccer']
 ]
};
// Icon names and other code keys that contain the sport word but aren't text.
const KEEP=[];
// The Games tab's basketball icon becomes a calendar.
const ICONS=[['data-nav-icon="basketball"','data-nav-icon="calendar"']];
const PLACE={court:'field',courts:'fields',Court:'Field',Courts:'Fields',COURT:'FIELD',COURTS:'FIELDS'};
if(!PHRASES[sport]){console.error('Usage: node scripts/apply-sport.mjs pickleball|tennis|soccer [--dry-run]');process.exit(1);}

function placeWords(text){
 if(sport!=='soccer'||/^courts?$/.test(text))return text;
 return text.replace(/\b(court|courts|Court|Courts|COURT|COURTS)\b/g,(word,_,i,all)=>{
  const before=all[i-1]||'',after=all[i+word.length]||'',next2=all[i+word.length+1]||'';
  if(/[-_#./@]/.test(before)||/[-_=/]/.test(after)||(after===':'&&next2!==' ')||(after==='.'&&/[a-z]/i.test(next2)))return word;
  return PLACE[word];
 });
}
function phrases(text){
 const hold=KEEP.map((k,i)=>[k,`\u0000${i}\u0000`]);for(const [k,v] of hold)text=text.split(k).join(v);
 for(const [from,to] of PHRASES[sport])text=text.split(from).join(to);
 for(const [k,v] of hold)text=text.split(v).join(k);
 return text;
}
// Exact code keys ('basketball', 'court') are compared against, not shown.
const rewrite=text=>/^(basketball|courts?)$/.test(text)?text:placeWords(phrases(text));

// Minimal JS scanner: rewrites only string and template text, never code,
// comments or regular expressions.
function rewriteJs(src,changes){
 let out='',i=0;const stack=[{type:'code',depth:0}];let last='';
 const regexOk=()=>!last||/[(,=:[!&|?{};+\-*%<>~^]$/.test(last)||/\b(return|typeof|case|in|of|new|delete|void|throw)$/.test(last);
 const emitText=(raw,quote)=>{const next=rewrite(raw);if(next!==raw)changes.push([raw,next]);out+=next;};
 while(i<src.length){
  const top=stack.at(-1),ch=src[i];
  if(top.type==='tpl'){
   let j=i,buf='';
   while(j<src.length&&src[j]!=='`'&&!(src[j]==='$'&&src[j+1]==='{')){if(src[j]==='\\'){buf+=src[j]+src[j+1];j+=2;}else buf+=src[j++];}
   emitText(buf);i=j;
   if(src[i]==='`'){out+='`';i++;stack.pop();last='`';}else{out+='${';i+=2;stack.push({type:'code',depth:0});last='{';}
   continue;
  }
  if(ch==='/'&&src[i+1]==='/'){const j=src.indexOf('\n',i);const e=j<0?src.length:j;out+=src.slice(i,e);i=e;continue;}
  if(ch==='/'&&src[i+1]==='*'){const e=src.indexOf('*/',i+2)+2;out+=src.slice(i,e);i=e;continue;}
  if(ch==='/'&&regexOk()){let j=i+1,cls=false;while(j<src.length){const c=src[j];if(c==='\\'){j+=2;continue;}if(c==='[')cls=true;else if(c===']')cls=false;else if(c==='/'&&!cls)break;else if(c==='\n')break;j++;}j++;while(/[a-z]/i.test(src[j]||''))j++;out+=src.slice(i,j);i=j;last='/';continue;}
  if(ch==='"'||ch==="'"){let j=i+1;while(j<src.length&&src[j]!==ch){if(src[j]==='\\')j++;j++;}const body=src.slice(i+1,j);out+=ch;emitText(body);out+=ch;i=j+1;last=ch;continue;}
  if(ch==='`'){out+='`';i++;stack.push({type:'tpl'});continue;}
  if(ch==='{'){top.depth++;}
  if(ch==='}'){if(top.depth===0&&stack.length>1){stack.pop();out+='}';i++;last='`';continue;}top.depth--;}
  out+=ch;i++;
  if(!/\s/.test(ch)){last=(/[A-Za-z_$]/.test(ch)?(last+ch).slice(-8):ch);}
 }
 return out;
}
// HTML: rewrite text and attribute values; the guards in placeWords keep
// class names, ids and data attributes as they are.
function rewriteHtml(src,changes){for(const [from,to] of ICONS)src=src.split(from).join(to);return src.replace(/>([^<]+)</g,(m,t)=>{const n=rewrite(t);if(n!==t)changes.push([t,n]);return '>'+n+'<';}).replace(/(\s(?:content|placeholder|aria-label|title|alt|value)=")([^"]*)"/g,(m,a,v)=>{const n=rewrite(v);if(n!==v)changes.push([v,n]);return a+n+'"';});}

const sportFile=new URL('../public/sport.js',import.meta.url);
let sportSrc=await readFile(sportFile,'utf8');
sportSrc=sportSrc.replace(/^const SPORT_ID = '[a-z]+';$/m,`const SPORT_ID = '${sport}';`);
if(!dry)await writeFile(sportFile,sportSrc);
let total=0;
for(const f of FILES){
 const url=new URL('../'+f,import.meta.url),src=await readFile(url,'utf8'),changes=[];
 const out=f.endsWith('.html')?rewriteHtml(src,changes):rewriteJs(src,changes);
 total+=changes.length;
 if(dry)for(const [a,b] of changes)console.log(f+'\n  - '+a.slice(0,160)+'\n  + '+b.slice(0,160));
 else if(out!==src)await writeFile(url,out);
}
console.log(`${dry?'Would rewrite':'Rewrote'} ${total} text fragments for ${sport}.`);
// App icons: the logo pin in this sport's colors. The PNGs need Playwright's
// Chromium; without it, the SVGs are still updated and the PNGs are left as they were.
if(!dry){
 const {PIN_MARKUP,LOGO_VIEWBOX}=await import(new URL('../public/sport.js?'+Date.now(),import.meta.url).href);
 const pin=`<svg viewBox="${LOGO_VIEWBOX}" xmlns="http://www.w3.org/2000/svg">${PIN_MARKUP}</svg>`;
 // The pin is 1046 units tall in the logo grid; fit it to 430px, centred.
 const app=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#242321"/><g transform="translate(34 34) scale(0.4111)"><g transform="translate(-190 -17)">${PIN_MARKUP}</g></g></svg>`;
 await writeFile(new URL('../public/icons/bucketlist.svg',import.meta.url),pin);
 await writeFile(new URL('../public/icons/app-icon.svg',import.meta.url),app);
 try{
  const {chromium}=await import('playwright');const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
  for(const size of [180,192,512]){const page=await browser.newPage({viewport:{width:size,height:size}});await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${app}`);await page.screenshot({path:new URL(`../public/icons/icon-${size}.png`,import.meta.url).pathname});await page.close();}
  await browser.close();console.log('Rebuilt the app icons in this sport’s colors.');
 }catch(e){console.log('App icon SVGs updated; render the PNGs with Playwright to finish ('+e.message.split('\n')[0]+').');}
}
