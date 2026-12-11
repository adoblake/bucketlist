// "Who's it for" on a shared game. The host picks it; it's a label that helps the right players find the
// run, not a verified restriction (nobody's gender is collected or checked). Misuse is reportable.
export const GAME_AUDIENCES = ['open', 'women', 'men'];
export const AUDIENCE_LABELS = { open: 'Open to everyone', women: 'Women’s run', men: 'Men’s run' };
// Filter choices for game lists: everything, or only runs for one group.
export const AUDIENCE_FILTERS = [['all', 'All games'], ['women', 'Women’s runs'], ['men', 'Men’s runs'], ['open', 'Open to everyone']];

// How a filter reads in a sentence ("No women’s runs near you yet").
export const AUDIENCE_NOUNS = { all: 'games', women: 'women’s runs', men: 'men’s runs', open: 'open-to-everyone games' };

export const gameAudience = game => (GAME_AUDIENCES.includes(game?.audience) ? game.audience : 'open');
export const audienceLabel = game => AUDIENCE_LABELS[gameAudience(game)];
export const matchesAudience = (game, filter) => !filter || filter === 'all' || gameAudience(game) === filter;
