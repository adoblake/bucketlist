import { SPORT, STAT_KEYS } from './sport.js';
export function teamCapacity(capacity, team) {
  return team === 'A' ? Math.ceil(capacity / 2) : Math.floor(capacity / 2);
}
export function canJoinTeam(game, roster, team, joined, currentTeam) {
  if (!['A', 'B'].includes(team)) return false;
  if (!joined && roster.length >= game.capacity) return false;
  const occupied = roster.filter(p => p.team === team && p.id !== 'you').length;
  return occupied < teamCapacity(game.capacity, team);
}
export function visiblePlayer(player, owner = false) {
  return {
    id: player.id, name: player.name,
    profileVisible: owner || player.shareProfile === true,
    statsVisible: owner || player.shareStats === true,
    ...(owner || player.shareProfile === true ? { bio: player.bio, level: player.level } : {}),
    ...(owner || player.shareStats === true ? { stats: player.stats } : {})
  };
}
export function statSummary(entries) {
  const count = entries.length, out = { count };
  for (const key of STAT_KEYS) out[key] = count ? (entries.reduce((sum, e) => sum + e[key], 0) / count).toFixed(1) : '0.0';
  return out;
}
export function validStatEntry(e, today) {
  return typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Number.isFinite(Date.parse(e.date)) && new Date(e.date).toISOString().slice(0, 10) === e.date && e.date <= today && STAT_KEYS.every(key => Number.isInteger(e[key]) && e[key] >= 0 && e[key] <= 200);
}

// Availability means a future scheduled game with a roster spot, never live occupancy.
export function availableGames(games, courtId, countPlayers, now, when='upcoming', style='Any style') {
 const day = value => {const d=new Date(value);return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;};
 const target = new Date(now);if(when==='tomorrow')target.setDate(target.getDate()+1);
 return games.filter(g=>g.courtId===courtId && !g.cancelled && Number.isFinite(Date.parse(g.startsAt)) && new Date(g.startsAt)>now && countPlayers(g)<g.capacity && (when==='upcoming'||day(g.startsAt)===day(target)) && (style==='Any style'||g.level===style||(style!==SPORT.adaptive&&g.level==='All levels')));
}
