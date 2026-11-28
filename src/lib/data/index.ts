import { variant, type Category, type SlotSpec, type Variant } from './types';

/** A starting five. Slots suggest a position but accept anyone. */
const NBA_ROSTER: SlotSpec[] = [
	{ id: 'pg', label: 'PG', drafts: ['PG'] },
	{ id: 'sg', label: 'SG', drafts: ['SG'] },
	{ id: 'sf', label: 'SF', drafts: ['SF'] },
	{ id: 'pf', label: 'PF', drafts: ['PF'] },
	{ id: 'c', label: 'C', drafts: ['C'] }
];

/** Fantasy-style offence. Slot labels are a shape, not a restriction. */
const NFL_ROSTER: SlotSpec[] = [
	{ id: 'qb', label: 'QB', drafts: ['QB'] },
	{ id: 'rb', label: 'RB', drafts: ['RB'] },
	{ id: 'wr1', label: 'WR', drafts: ['WR'] },
	{ id: 'wr2', label: 'WR', drafts: ['WR'] },
	{ id: 'flex', label: 'FLEX', drafts: ['RB', 'WR', 'TE'] }
];

export { openRoster } from './types';

import { NBA_CURRENT, NBA_ALL_TIME } from './nba';
import { NFL_CURRENT, NFL_ALL_TIME } from './nfl';
import { MLB_CURRENT, MLB_ALL_TIME } from './mlb';
import { NHL_CURRENT, NHL_ALL_TIME } from './nhl';
import { SOCCER_CURRENT } from './soccer';
import { CELEBRITIES } from './celebrities';
import { CARTOONS } from './cartoons';
import { TV_SHOWS } from './tv-shows';
import { NOSTALGIA } from './nostalgia';
import { DUOS } from './duos';
import { MOVIES } from './movies';
import { FAST_FOOD } from './fast-food';
import { DRINKS } from './drinks';
import { DESSERTS } from './desserts';
import { PIZZA_TOPPINGS } from './pizza-toppings';
import { TRADER_JOES } from './trader-joes';
import { PERFECT_LIFE } from './perfect-life';
import { SUMMER_DAY } from './summer-day';
import { SUPERHEROES } from './superheroes';
import { CARS } from './cars';
import { DREAM_HOUSE } from './dream-house';
import { PERFECT_SCHOOL } from './perfect-school';

/** The content registry. Everything ships in the bundle — no runtime fetches. */
export const CATEGORIES: Category[] = [
	{
		id: 'custom',
		label: 'Make Your Own',
		icon: 'pen-to-square',
		blurb: 'Type your own list.',
		accent: 'yellow',
		custom: true,
		// No bundled items: the pool comes from the setup form.
		variants: [variant('custom', 'Custom', [])]
	},
	{
		id: 'nba',
		label: 'NBA Players',
		icon: 'basketball',
		blurb: 'Build a starting five.',
		accent: 'blue',
		roster: NBA_ROSTER,
		variants: [
			variant('nba-current', 'Current', NBA_CURRENT),
			variant('nba-all-time', 'All-Time', NBA_ALL_TIME)
		]
	},
	{
		id: 'nfl',
		label: 'NFL Players',
		icon: 'football',
		blurb: 'QB, RB, two WR, flex.',
		accent: 'blue',
		roster: NFL_ROSTER,
		variants: [
			variant('nfl-current', 'Current', NFL_CURRENT),
			variant('nfl-all-time', 'All-Time', NFL_ALL_TIME)
		]
	},
	{
		id: 'mlb',
		label: 'MLB Players',
		icon: 'baseball-bat-ball',
		blurb: 'Home runs.',
		accent: 'blue',
		variants: [
			variant('mlb-current', 'Current', MLB_CURRENT),
			variant('mlb-all-time', 'All-Time', MLB_ALL_TIME)
		]
	},
	{
		id: 'nhl',
		label: 'NHL Players',
		icon: 'hockey-puck',
		blurb: 'Drop the puck.',
		accent: 'blue',
		variants: [
			variant('nhl-current', 'Current', NHL_CURRENT),
			variant('nhl-all-time', 'All-Time', NHL_ALL_TIME)
		]
	},
	{
		id: 'soccer',
		label: 'Soccer Players',
		icon: 'futbol',
		blurb: 'The World Cup top 100.',
		accent: 'blue',
		variants: [variant('soccer-current', 'World Cup 2026', SOCCER_CURRENT)]
	},
	{
		id: 'celebrities',
		label: 'Celebrities',
		icon: 'star',
		blurb: 'Assemble an entourage.',
		accent: 'red',
		variants: [variant('celebrities', 'Celebrities', CELEBRITIES)]
	},
	{
		id: 'cartoons',
		label: 'Childhood Cartoons',
		icon: 'tv',
		blurb: 'The cartoon block.',
		accent: 'violet',
		variants: [variant('cartoons', 'Cartoons', CARTOONS)]
	},
	{
		id: 'tv-shows',
		label: 'Childhood TV Shows',
		icon: 'couch',
		blurb: 'Childhood prime time.',
		accent: 'violet',
		variants: [variant('tv-shows', 'TV Shows', TV_SHOWS)]
	},
	{
		id: 'nostalgia',
		label: 'Childhood Nostalgia',
		icon: 'gamepad',
		blurb: 'Throwbacks.',
		accent: 'violet',
		variants: [variant('nostalgia', 'Nostalgia', NOSTALGIA)]
	},
	{
		id: 'duos',
		label: 'Fictional Duos',
		icon: 'user-group',
		blurb: 'Two for one.',
		accent: 'red',
		variants: [variant('duos', 'Duos', DUOS)]
	},
	{
		id: 'movies',
		label: 'Iconic Movies',
		icon: 'film',
		blurb: 'Draft the marquee.',
		accent: 'red',
		variants: [variant('movies', 'Movies', MOVIES)]
	},
	{
		id: 'superheroes',
		label: 'Superheroes & Villains',
		icon: 'mask',
		blurb: 'Marvel and DC, capes and all.',
		accent: 'red',
		variants: [variant('superheroes', 'Superheroes', SUPERHEROES)]
	},
	{
		id: 'cars',
		label: 'Cars',
		icon: 'car-side',
		blurb: 'Pick your ride.',
		accent: 'red',
		variants: [variant('cars', 'Cars', CARS)]
	},
	{
		id: 'fast-food',
		label: 'Fast Food',
		icon: 'burger',
		blurb: 'Order at the drive-thru.',
		accent: 'green',
		variants: [variant('fast-food', 'Fast Food', FAST_FOOD)]
	},
	{
		id: 'drinks',
		label: 'Drinks',
		icon: 'glass-water',
		blurb: 'Something to wash it down.',
		accent: 'green',
		variants: [variant('drinks', 'Drinks', DRINKS)]
	},
	{
		id: 'desserts',
		label: 'Desserts',
		icon: 'ice-cream',
		blurb: 'Save room for this.',
		accent: 'green',
		variants: [variant('desserts', 'Desserts', DESSERTS)]
	},
	{
		id: 'pizza-toppings',
		label: 'Pizza Toppings',
		icon: 'cheese',
		blurb: 'Yes, pineapple is in here.',
		accent: 'green',
		variants: [variant('pizza-toppings', 'Pizza Toppings', PIZZA_TOPPINGS)]
	},
	{
		id: 'trader-joes',
		label: "Trader Joe's",
		icon: 'basket-shopping',
		blurb: 'Fill the cart.',
		accent: 'green',
		variants: [variant('trader-joes', "Trader Joe's", TRADER_JOES)]
	},
	{
		id: 'perfect-life',
		label: 'Perfect Life',
		icon: 'wand-magic-sparkles',
		blurb: 'The life you always wanted.',
		accent: 'yellow',
		variants: [variant('perfect-life', 'Perfect Life', PERFECT_LIFE)]
	},
	{
		id: 'summer-day',
		label: 'Summer Day',
		icon: 'umbrella-beach',
		blurb: 'Assemble the perfect day.',
		accent: 'yellow',
		variants: [variant('summer-day', 'Summer Day', SUMMER_DAY)]
	},
	{
		id: 'dream-house',
		label: 'Dream House',
		icon: 'house-chimney',
		blurb: 'Build the house you always wanted.',
		accent: 'yellow',
		variants: [variant('dream-house', 'Dream House', DREAM_HOUSE)]
	},
	{
		id: 'perfect-school',
		label: 'Perfect School',
		icon: 'school',
		blurb: 'The school you wish you went to.',
		accent: 'yellow',
		variants: [variant('perfect-school', 'Perfect School', PERFECT_SCHOOL)]
	}
];

export function getCategory(id: string): Category | undefined {
	return CATEGORIES.find((category) => category.id === id);
}

/** Falls back to the first variant, so a stale variant id can't break setup. */
export function getVariant(category: Category, variantId: string): Variant {
	return category.variants.find((v) => v.id === variantId) ?? category.variants[0];
}

export const hasVariants = (category: Category): boolean => category.variants.length > 1;
