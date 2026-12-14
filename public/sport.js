// One app, one sport per build. Everything sport-specific that the map app
// needs lives here: the word for a place, the OpenStreetMap tag that finds
// one, play styles, roster sizes, and which stats players log.
// basketball is the shipped app. scripts/apply-sport.mjs switches a checkout to
// another sport (this id plus the words players see).
const SPORT_ID = 'pickleball';

const PROFILES = {
 basketball:{
  id:'basketball',name:'Basketball',osmTag:'basketball',
  // Logo colors: the pin, its outline, the ball's fill and its lines. Other
  // sports also tint the app's accent: the pin color for buttons and dark mode,
  // accentLight for accent text in light mode (both at least 4.5:1 contrast).
  colors:{pin:'#f15a29',outline:'#231f20',ball:'none',lines:'#231f20'},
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
  id:'pickleball',name:'Pickleball',osmTag:'pickleball',
  // Logo colors: the pin, its outline, the ball's fill and its lines. Other
  // sports also tint the app's accent: the pin color for buttons and dark mode,
  // accentLight for accent text in light mode (both at least 4.5:1 contrast).
  colors:{pin:'#d7df23',outline:'#231f20',ball:'none',lines:'#ffffff',accentLight:'#5f6600'},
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
  id:'tennis',name:'Tennis',osmTag:'tennis',
  // Logo colors: the pin, its outline, the ball's fill and its lines. Other
  // sports also tint the app's accent: the pin color for buttons and dark mode,
  // accentLight for accent text in light mode (both at least 4.5:1 contrast).
  colors:{pin:'#d7df23',outline:'#231f20',ball:'none',lines:'#ffffff',accentLight:'#5f6600'},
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
  id:'soccer',name:'Soccer',osmTag:'soccer',
  // Logo colors: the pin, its outline, the ball's fill and its lines. Other
  // sports also tint the app's accent: the pin color for buttons and dark mode,
  // accentLight for accent text in light mode (both at least 4.5:1 contrast).
  colors:{pin:'#27aae1',outline:'#231f20',ball:'#ffffff',lines:'#231f20',accentLight:'#086690'},
  place:'field',places:'fields',Place:'Field',Places:'Fields',
  game:'pickup game',
  adaptive:'Adaptive soccer',
  capacity:{min:4,max:22,value:14},
  stats:[{key:'goals',label:'Goals',short:'G',tile:'GOALS / SESSION'},{key:'assists',label:'Assists',short:'A',tile:'ASSISTS / SESSION'},{key:'saves',label:'Saves',short:'SV',tile:'SAVES / SESSION'}],
  headline:{key:'goals',unit:'GPG',label:'Goals per session',word:'goals'},
  demoStat:i=>({goals:(i%3===0?0:1)+(i>15?1:0),assists:i%3,saves:i%5===0?2:0}),
  directory:false
 }
};

export const SPORT = PROFILES[SPORT_ID];
// The map pin, header logo and app icon: the logo pin with this sport's ball.
// The Bucketlist logo: one pin and ball drawing for every sport, in that
// sport's colors. Drawn on a 1080 grid; LOGO_VIEWBOX crops it to the pin.
export const LOGO_VIEWBOX = '190 17 700 1046';
export function logoMarkup(c){
 return `<path d="M854.984 361.839C854.984 319.369 846.644 278.099 830.184 239.189C814.314 201.659 791.614 167.989 762.724 139.099C733.834 110.209 700.154 87.509 662.634 71.639C623.724 55.179 582.454 46.839 539.984 46.839C497.514 46.839 456.244 55.179 417.334 71.639C379.814 87.509 346.134 110.209 317.244 139.099C288.354 167.989 265.654 201.659 249.784 239.189C233.324 278.099 224.984 319.369 224.984 361.839C224.984 440.707 222.034 416.775 449.907 972.732C482.931 1053.304 597.036 1053.304 630.061 972.732C863.091 404.191 854.984 427.643 854.984 361.839Z" fill="${c.pin}" stroke="${c.outline}" stroke-width="50" stroke-linejoin="round"/>`+
  `<g fill="none" stroke="${c.lines}" stroke-width="50" stroke-linejoin="round"><circle cx="539.983" cy="361.836" r="195" fill="${c.ball}"/><polyline points="731.593,361.836 539.983,361.836 348.373,361.836"/><path d="M384.294 244.415C421.034 272.955 447.284 314.345 456.314 361.835"/><path d="M623.644 361.835C632.664 314.335 658.934 272.945 695.674 244.415"/><line x1="539.984" y1="361.835" x2="539.984" y2="166.835"/><path d="M695.674 479.256C658.934 450.716 632.684 409.326 623.654 361.836"/><path d="M456.324 361.836C447.304 409.336 421.034 450.726 384.294 479.256"/><line x1="539.984" y1="361.836" x2="539.984" y2="556.836"/></g>`;
}
export const PIN_MARKUP = logoMarkup(SPORT.colors);
// Basketball keeps the app's orange accent as styled; other sports swap it for
// their logo color (buttons keep dark text, which reads on every logo color).
export function accentCss(){
 const c=SPORT.colors;if(!c.accentLight)return '';
 // Fills (buttons, badges) use the pin color with dark text in both themes;
 // accent text and focus rings use the pin color in dark mode, accentLight in light.
 return `:root{--orange:${c.pin};--reference-orange:${c.pin};--plan-link:${c.pin};--focus:${c.pin};--action:${c.pin};--action-text:#151515}`+
  `:root[data-theme=light]{--orange:${c.accentLight};--plan-link:${c.accentLight};--focus:${c.accentLight};--action:${c.pin};--action-text:#151515}`+
  `.primary,.map-mode .map-start,[data-theme=light] .primary,[data-theme=light] .map-mode .map-start,[data-theme=light] .court-popup .primary,[data-theme=light] .plan-open-game,.location-updates #dismiss-location-updates{background:var(--action);border-color:var(--action);color:var(--action-text)}`+
  `.primary:hover,.map-mode .map-start:hover{background:var(--action)}`+
  `#updates-badge,#showcase-badge,.welcome-dots .active,.live-dot{background:${c.pin};color:#111}`+
  `.welcome-features li{border-left-color:${c.pin}}`+
  `.popup-title>span,.text-button,.map-caption>a,.bottom-nav button[aria-current],[data-theme=light] .bottom-nav button[aria-current]{color:var(--plan-link)}`+
  `button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline-color:var(--focus)}`;
}
export const STAT_KEYS = SPORT.stats.map(s=>s.key);
// "sport=basketball;tennis" counts for both sports, so match one list item.
export const SPORT_TAG_RE = new RegExp(`(^|;)\\s*${SPORT.osmTag}\\s*(;|$)`);
// Basketball keeps its original storage keys; other sports get their own so
// a sample build never shows another sport's saved places or stats.
export const sportKey = key => SPORT.id==='basketball' ? key : key.replace(/^bucketlist-/,`bucketlist-${SPORT.id}-`);
