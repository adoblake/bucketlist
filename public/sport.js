// One app, one sport per build. Everything sport-specific that the map app
// needs lives here: the word for a place, the OpenStreetMap tag that finds
// one, play styles, roster sizes, and which stats players log.
// basketball is the shipped app. scripts/apply-sport.mjs switches a checkout to
// another sport (this id plus the words players see).
const SPORT_ID = 'basketball';

const PROFILES = {
 basketball:{
  id:'basketball',
  // Drawn inside the map pin and the header logo.
  pinGlyph:'<circle cx="50" cy="47" r="25" fill="none" stroke="#242321" stroke-width="6"/><path d="M25 47h50M50 22v50M32 28c13 11 13 27 0 39M68 28C55 39 55 55 68 67" fill="none" stroke="#242321" stroke-width="5"/>',name:'Basketball',osmTag:'basketball',
  place:'court',places:'courts',Place:'Court',Places:'Courts',
  game:'run',
  adaptive:'Adaptive basketball',
  capacity:{min:2,max:20,value:10},
  stats:[{key:'points',label:'Points',short:'PTS',tile:'POINTS / SESSION'},{key:'rebounds',label:'Rebounds',short:'REB',tile:'REBOUNDS / SESSION'},{key:'assists',label:'Assists',short:'AST',tile:'ASSISTS / SESSION'}],
  headline:{key:'points',unit:'PPG',label:'Points per session',word:'points'},
  // Fictional showcase sessions; the same numbers the app has always shown.
  demoStat:i=>({points:8+(i%5)*2+Math.floor(i/6),rebounds:3+i%6,assists:2+i%5}),
  directory:true
 },
 pickleball:{
  id:'pickleball',
  // Drawn inside the map pin and the header logo.
  pinGlyph:'<circle cx="50" cy="47" r="25" fill="none" stroke="#242321" stroke-width="6"/><g fill="#242321"><circle cx="50" cy="35" r="4"/><circle cx="38" cy="47" r="4"/><circle cx="62" cy="47" r="4"/><circle cx="50" cy="59" r="4"/><circle cx="50" cy="47" r="3"/></g>',name:'Pickleball',osmTag:'pickleball',
  place:'court',places:'courts',Place:'Court',Places:'Courts',
  game:'open play',
  adaptive:'Adaptive pickleball',
  capacity:{min:2,max:16,value:4},
  stats:[{key:'played',label:'Games played',short:'GP',tile:'GAMES / SESSION'},{key:'won',label:'Games won',short:'W',tile:'WINS / SESSION'},{key:'points',label:'Points scored',short:'PTS',tile:'POINTS / SESSION'}],
  headline:{key:'won',unit:'W/S',label:'Games won per session',word:'games won'},
  demoStat:i=>{const played=5+i%4;return {played,won:Math.min(played,1+i%3+Math.floor(i/8)),points:played*6+(i%5)*2};},
  directory:false
 },
 tennis:{
  id:'tennis',
  // Drawn inside the map pin and the header logo.
  pinGlyph:'<circle cx="50" cy="47" r="25" fill="none" stroke="#242321" stroke-width="6"/><path d="M30 30c12 9 12 25 0 34M70 30c-12 9-12 25 0 34" fill="none" stroke="#242321" stroke-width="5"/>',name:'Tennis',osmTag:'tennis',
  place:'court',places:'courts',Place:'Court',Places:'Courts',
  game:'hit',
  adaptive:'Adaptive tennis',
  capacity:{min:2,max:8,value:2},
  stats:[{key:'matches',label:'Matches played',short:'MP',tile:'MATCHES / SESSION'},{key:'won',label:'Matches won',short:'W',tile:'WINS / SESSION'},{key:'sets',label:'Sets won',short:'SETS',tile:'SETS WON / SESSION'}],
  headline:{key:'won',unit:'W/S',label:'Matches won per session',word:'matches won'},
  demoStat:i=>{const matches=1+i%3;const won=Math.min(matches,(i%4===0?0:1)+Math.floor(i/12));return {matches,won,sets:won*2+(i%5===0?1:0)};},
  directory:false
 },
 soccer:{
  id:'soccer',
  // Drawn inside the map pin and the header logo.
  pinGlyph:'<circle cx="50" cy="47" r="25" fill="none" stroke="#242321" stroke-width="6"/><path d="M50 36l10 7-4 12H44l-4-12Z" fill="#242321"/><path d="M50 36V23M60 43l12-4M56 55l7 10M44 55l-7 10M40 43l-12-4" fill="none" stroke="#242321" stroke-width="4"/>',name:'Soccer',osmTag:'soccer',
  place:'field',places:'fields',Place:'Field',Places:'Fields',
  game:'pickup game',
  adaptive:'Adaptive soccer',
  capacity:{min:4,max:22,value:14},
  stats:[{key:'goals',label:'Goals',short:'G',tile:'GOALS / SESSION'},{key:'assists',label:'Assists',short:'A',tile:'ASSISTS / SESSION'},{key:'saves',label:'Saves',short:'SV',tile:'SAVES / SESSION'}],
  headline:{key:'goals',unit:'GPG',label:'Goals per session',word:'goals'},
  demoStat:i=>({goals:(i%4===0?2:i%3===0?0:1)+(i>15?1:0),assists:i%3,saves:i%5===0?2:0}),
  directory:false
 }
};

export const SPORT = PROFILES[SPORT_ID];
export const STAT_KEYS = SPORT.stats.map(s=>s.key);
// "sport=basketball;tennis" counts for both sports, so match one list item.
export const SPORT_TAG_RE = new RegExp(`(^|;)\\s*${SPORT.osmTag}\\s*(;|$)`);
// Basketball keeps its original storage keys; other sports get their own so
// a sample build never shows another sport's saved places or stats.
export const sportKey = key => SPORT.id==='basketball' ? key : key.replace(/^bucketlist-/,`bucketlist-${SPORT.id}-`);
