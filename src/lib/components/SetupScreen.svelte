<script lang="ts">
	import { onMount } from 'svelte';
	import { CATEGORIES, getCategory, getVariant, hasVariants, openRoster } from '$lib/data';
	import { CUSTOM_MIN_ITEMS, blockedEntry, customSeeds as parseCustom } from '$lib/data/custom';
	import { variant as buildVariant } from '$lib/data/types';
	import { buildBench, buildDeck, deckSizeFor, maxSlotsFor } from '$lib/game/deck';
	import { DEFAULT_BUDGET, DEFAULT_SLOTS, NAME_MAX } from '$lib/game/engine';
	import { loadCustomDraft, loadSetupCarry, saveCustomDraft } from '$lib/game/persist';
	import { remoteEnabled } from '$lib/remote/client';
	import { recallName } from '$lib/remote/identity';
	import { game } from '$lib/game/store.svelte';
	import { CATEGORY_COPY } from '$lib/seo';
	import { FEEDBACK_URL } from '$lib/site';
	import CustomListForm from './CustomListForm.svelte';
	import Icon from './Icon.svelte';

	const BUDGET_PRESETS = [10, 20, 50];
	const SLOT_PRESETS = [3, 4, 5, 6, 7, 8];
	const BUDGET_MIN = 5;
	const BUDGET_MAX = 200;
	const SLOT_CEILING = 10;
	const BOT_NAME = 'Bot';

	let names = $state<[string, string]>(['', '']);
	/** Player 2 is the bot, so one person can play alone. */
	let vsBot = $state(false);
	let budget = $state(DEFAULT_BUDGET);
	let slots = $state(DEFAULT_SLOTS);
	let categoryId = $state<string | null>(null);
	/** Remembers each category's sub-mode while you browse around. */
	let variantChoice = $state<Record<string, string>>({});

	let customName = $state('');
	/** Raw textarea text. Parsed into items on the fly; stored verbatim. */
	let customText = $state('');

	const category = $derived(categoryId ? getCategory(categoryId) : undefined);
	const activeVariant = $derived(
		category ? getVariant(category, variantChoice[category.id] ?? '') : undefined
	);
	const isCustom = $derived(!!category?.custom);
	/** Positional categories lock the roster; everything else stays adjustable. */
	const template = $derived(category?.roster ?? null);

	const customSeeds = $derived(parseCustom(customText.split('\n')));
	const customItems = $derived(buildVariant('custom', 'Custom', customSeeds).items);
	const poolItems = $derived(isCustom ? customItems : (activeVariant?.items ?? []));

	/**
	 * A pool covers both rosters, so a thin one lowers the ceiling. An empty custom
	 * list leaves the picker alone rather than collapsing it; `canStart` is the gate.
	 */
	const slotCap = $derived(
		poolItems.length ? Math.min(SLOT_CEILING, maxSlotsFor(poolItems.length)) : SLOT_CEILING
	);
	const effectiveSlots = $derived(template ? template.length : Math.min(slots, slotCap));
	const rosterTemplate = $derived(template ?? openRoster(effectiveSlots));

	const customLabel = $derived(customName.trim() || 'Custom Draft');
	const canStart = $derived(
		!!category &&
			(!isCustom ||
				(customSeeds.length >= CUSTOM_MIN_ITEMS && !blockedEntry(customName, customSeeds))) &&
			poolItems.length >= deckSizeFor(effectiveSlots)
	);

	onMount(() => {
		const saved = loadCustomDraft();
		if (saved) {
			customName = saved.name;
			customText = saved.text;
		}
		// Back from a finished game via "New setup": same people, same mode.
		const carry = loadSetupCarry();
		if (carry) {
			names = [carry.names[0], carry.names[1]];
			vsBot = carry.vsBot;
		}
		// A landing page sends `?category=nba`, so arriving from one lands on that
		// tile already selected. Unknown ids are ignored rather than cleared.
		const params = new URLSearchParams(location.search);
		const wanted = params.get('category');
		if (wanted && getCategory(wanted)) categoryId = wanted;
		// Online pages nudge a lonely player here with `?opponent=bot`; the name
		// they already typed there comes along so they don't type it twice.
		if (params.get('opponent') === 'bot') {
			vsBot = true;
			names[0] = recallName() || names[0];
		}
	});

	$effect(() => {
		// Cheap, and it means a refresh mid-typing doesn't cost the whole list.
		saveCustomDraft({ name: customName, text: customText });
	});

	function adjustBudget(delta: number) {
		budget = Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, budget + delta));
	}

	function start() {
		if (!category || !activeVariant || !canStart) return;
		const roster = rosterTemplate;
		const deck = buildDeck(poolItems, roster);
		game.dispatch({
			type: 'start',
			deck,
			bench: buildBench(poolItems, roster, deck),
			names: [names[0], vsBot ? BOT_NAME : names[1]],
			config: {
				budget,
				slots: roster.length,
				roster,
				positional: !!template,
				categoryId: category.id,
				variantId: activeVariant.id,
				categoryLabel: isCustom ? customLabel : category.label,
				variantLabel: hasVariants(category) ? activeVariant.label : null,
				...(isCustom ? { customItems: poolItems } : {}),
				...(vsBot ? { bot: 1 as const } : {})
			}
		});
	}
</script>

<div class="shell setup">
	<header class="hero">
		<span class="eyebrow">Two players · $20 budget</span>
		<h1>
			<span class="hero__dollar">$20</span>
			<span class="hero__rest">Draft</span>
		</h1>
		<p class="hero__tag">Nobody knows what's coming next. Bid anyway.</p>
		<a class="tour" href="/tutorial">New here? Take the 1-minute tutorial</a>

		<!-- Local play stays the default; a mode chooser first would cost every
		     pass-and-play game a tap. Hidden when Supabase isn't configured. -->
		{#if remoteEnabled}
			<a class="online" href="/online">Play with others online</a>
		{/if}
	</header>

	<!-- Wrappers are `display: contents` on phones; the desktop grid places them. -->
	<div class="config">
	<section class="block">
		<h2 class="block__title">Who's playing</h2>
		<div class="chips">
			<button class="chip" class:chip--on={!vsBot} type="button" aria-pressed={!vsBot} onclick={() => (vsBot = false)}>
				Pass &amp; play
			</button>
			<button class="chip" class:chip--on={vsBot} type="button" aria-pressed={vsBot} onclick={() => (vsBot = true)}>
				<span class="chip__icon"><Icon name="robot" /></span>
				Vs. the bot
			</button>
		</div>
		<div class="names">
			{#each [0, 1] as const as slot (slot)}
				{#if slot === 1 && vsBot}
					<div class="name" style:--accent="var(--p2)">
						<span class="name__tag">Player 2</span>
						<span class="name__bot">{BOT_NAME}</span>
					</div>
				{:else}
				<label class="name" style:--accent={slot === 0 ? 'var(--p1)' : 'var(--p2)'}>
					<span class="name__tag">Player {slot + 1}</span>
					<input
						type="text"
						bind:value={names[slot]}
						placeholder="Player {slot + 1}"
						maxlength={NAME_MAX}
						autocomplete="off"
						spellcheck="false"
					/>
				</label>
				{/if}
			{/each}
		</div>
	</section>

	<section class="block">
		<h2 class="block__title">Budget each</h2>
		<div class="chips">
			{#each BUDGET_PRESETS as preset (preset)}
				<button
					class="chip"
					class:chip--on={budget === preset}
					type="button"
					onclick={() => (budget = preset)}>${preset}</button
				>
			{/each}
			<div class="nudge">
				<button type="button" onclick={() => adjustBudget(-5)} aria-label="Lower budget by five"
					>&minus;</button
				>
				<span class="nudge__value">${budget}</span>
				<button type="button" onclick={() => adjustBudget(5)} aria-label="Raise budget by five"
					>+</button
				>
			</div>
		</div>
	</section>

	<section class="block">
		<h2 class="block__title">
			{template ? `${category?.label} roster (locked)` : 'Roster slots each'}
		</h2>

		{#if template}
			<div class="chips chips--wrap">
				{#each template as slot, i (slot.id + i)}
					<span class="chip chip--slot">{slot.label}</span>
				{/each}
			</div>
			<p class="hint">
				Fixed at {template.length} slots, and the deck stocks two players for each. Slot labels are
				only a suggestion — start whoever you want wherever you want.
			</p>
		{:else}
			<div class="chips chips--wrap">
				{#each SLOT_PRESETS as preset (preset)}
					<button
						class="chip"
						class:chip--on={effectiveSlots === preset}
						type="button"
						disabled={preset > slotCap}
						onclick={() => (slots = preset)}>{preset}</button
					>
				{/each}
			</div>
			<p class="hint">
				{deckSizeFor(effectiveSlots)} items get revealed, one at a time. Every single one gets
				claimed.
			</p>
		{/if}
	</section>

	</div>

	<section class="block pick">
		<h2 class="block__title">Pick a category</h2>

		<!-- Above the grid: below fourteen tiles this toggle was off-screen and
		     looked like it hadn't appeared at all. -->
		{#if isCustom}
			<CustomListForm bind:name={customName} bind:text={customText} drafted={deckSizeFor(effectiveSlots)} />
		{/if}

		{#if category && hasVariants(category)}
			<div class="variants">
				<span class="eyebrow">{category.label} pool</span>
				<div class="chips">
					{#each category.variants as option (option.id)}
						<button
							class="chip"
							class:chip--on={activeVariant?.id === option.id}
							type="button"
							onclick={() => (variantChoice[category.id] = option.id)}
						>
							{option.label}
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<div class="grid">
			{#each CATEGORIES as entry (entry.id)}
				{@const picked = categoryId === entry.id}
				<button
					class="tile"
					class:tile--on={picked}
					style:--accent={`var(--${entry.accent})`}
					type="button"
					aria-pressed={picked}
					onclick={() => (categoryId = entry.id)}
				>
					<span class="tile__icon"><Icon name={entry.icon} /></span>
					<span class="tile__label">{entry.label}</span>
					<span class="tile__blurb">{entry.blurb}</span>
				</button>
			{/each}
		</div>
	</section>

	<div class="more">
	<details class="rules">
		<summary>How it works</summary>
		<!-- Plain definition, and the names the game goes by: still prerendered
		     inside the collapsed block, so it's indexable without competing on
		     screen. -->
		<p class="rules__what">
			$20 Draft Game is a free two-player party game played in a browser — the viral 20 dollar draft
			game ($20 draft) you've seen going around on TikTok, sometimes called a blind draft. You each get a $20 budget and
			bid against each other for items revealed one at a time.
		</p>
		<ol>
			<li>An item is revealed. Neither of you knew it was coming.</li>
			<li>
				Anyone can open the bidding — there's no turn order. Raise back and forth by at least $1
				until one of you stops.
			</li>
			<li>
				Nothing stops you spending your last dollar. If you go broke with slots left, your opponent
				just names a price on everything after — and anything they pass on is yours for free.
			</li>
			<li>Both broke? The rest are handed out free, alternating, until both rosters are full.</li>
		</ol>
		<p class="rules__what">
			The 20 dollar draft is a $20 draft bidding game: two players, $20 each, bidding on items one
			at a time until every item is claimed. Some people call it a 20 dollar auction game — same
			rules, same blind reveals, same going-broke endgame.
		</p>
	</details>

	<!-- Sits directly under the rules and matches them: one row expands, the other
	     navigates, and they read as a pair. -->
	<a class="rules rules--link" href="/faq">See common questions</a>

	<!-- De-orphans the landing pages: without a link from here they'd rank on
	     nothing, however good the copy is. Labelled as guides, because the tiles
	     above are buttons that select a category and these are pages about it. -->
	<nav class="browse" aria-label="Category guides">
		<h2>Read about a category</h2>
		<ul>
			{#each CATEGORIES.filter((entry) => CATEGORY_COPY[entry.id]) as entry (entry.id)}
				<li><a href="/{entry.id}">{entry.label}</a></li>
			{/each}
		</ul>
	</nav>
	</div>

	<!-- Only docked once there's something to start: a sticky disabled button
	     swallowed taps aimed at the tiles scrolled underneath it. -->
	<div class="go">
	{#if category}
		<div class="dock">
			<button class="btn btn--hot start" type="button" disabled={!canStart} onclick={start}>
				{canStart ? 'Start the draft' : 'Add more options'}
				<span class="btn__sub">
					{isCustom ? customLabel : category.label}{activeVariant && hasVariants(category)
						? ` · ${activeVariant.label}`
						: ''} · ${budget} · {effectiveSlots} slots
				</span>
			</button>
		</div>
	{:else}
		<p class="prompt">Pick a category to start</p>
	{/if}
	</div>

	<footer class="feedback">
		<a href={FEEDBACK_URL} target="_blank" rel="noopener">Send feedback</a>
		<a class="privacy" href="/privacy">Privacy</a>
	</footer>
</div>

<style>
	.setup {
		display: flex;
		flex-direction: column;
		gap: 1.3rem;
	}

	.hero {
		padding-top: 1.25rem;
	}

	.hero h1 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0.4rem 0 0.6rem;
	}

	/* Highlighter block, knocked askew. */
	.hero__dollar {
		padding: 0.1rem 0.35rem 0.2rem;
		background: var(--yellow);
		border: var(--bw) solid var(--ink);
		box-shadow: var(--shadow-sm);
		font-size: 2.6rem;
		line-height: 0.95;
		letter-spacing: -0.05em;
		transform: rotate(-2deg);
	}

	.hero__rest {
		font-size: 2.4rem;
		line-height: 0.92;
	}

	.hero__tag {
		margin: 0;
		max-width: 24ch;
		font-size: 0.92rem;
		font-weight: 700;
		line-height: 1.3;
	}

	.tour {
		display: block;
		margin-top: 0.6rem;
		font-size: 0.76rem;
		font-weight: 900;
		text-transform: uppercase;
		color: var(--ink);
	}

	/* A signpost, not a second primary action. */
	.online {
		display: inline-block;
		align-self: flex-start;
		margin-top: 0.8rem;
		padding: 0.4rem 0.6rem;
		background: var(--red);
		border: var(--bw-thin) solid var(--ink);
		box-shadow: var(--shadow-sm);
		font-size: 0.76rem;
		font-weight: 900;
		text-transform: uppercase;
		color: var(--ink);
		text-decoration: none;
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.block__title {
		font-size: 0.68rem;
		letter-spacing: 0.14em;
	}

	.names {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}

	.name {
		display: flex;
		flex-direction: column;
	}

	/* Tab sitting on top of the input block. */
	.name__tag {
		align-self: flex-start;
		padding: 0.1rem 0.3rem;
		background: var(--accent);
		border: var(--bw-thin) solid var(--ink);
		border-bottom: 0;
		font-size: 0.56rem;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.name input {
		width: 100%;
		padding: 0.6rem 0.55rem;
		background: var(--white);
		border: var(--bw) solid var(--ink);
		box-shadow: var(--shadow-sm);
		font-size: 1rem;
		font-weight: 900;
	}

	/* Same block as the input, but there's nothing to type. */
	.name__bot {
		padding: 0.6rem 0.55rem;
		background: var(--accent);
		border: var(--bw) solid var(--ink);
		box-shadow: var(--shadow-sm);
		font-size: 1rem;
		font-weight: 900;
	}

	.name input:focus {
		outline: none;
		background: var(--accent);
	}

	.name input::placeholder {
		color: var(--ink);
		font-weight: 700;
		opacity: 0.4;
	}

	.chips {
		display: flex;
		gap: 0.4rem;
		align-items: stretch;
	}

	.chips--wrap {
		flex-wrap: wrap;
	}

	.chip {
		flex: 1;
		min-width: 2.5rem;
		padding: 0.55rem 0.45rem;
		background: var(--white);
		border: var(--bw-thin) solid var(--ink);
		box-shadow: var(--shadow-sm);
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
		text-transform: uppercase;
	}

	.chip__icon {
		display: inline-block;
		margin-right: 0.3rem;
		vertical-align: -0.12em;
	}

	/* Instant inversion, no easing. */
	.chip--on {
		background: var(--ink);
		color: var(--cream);
	}

	.chip:disabled {
		transform: translate(4px, 4px);
		box-shadow: none;
		opacity: 0.35;
		cursor: not-allowed;
	}

	.nudge {
		flex: 1.5;
		display: flex;
		align-items: center;
		background: var(--white);
		border: var(--bw-thin) solid var(--ink);
		box-shadow: var(--shadow-sm);
	}

	.nudge button {
		width: 1.9rem;
		align-self: stretch;
		font-size: 1.2rem;
	}

	.nudge button:active {
		background: var(--ink);
		color: var(--cream);
	}

	.nudge__value {
		flex: 1;
		text-align: center;
		font-size: 0.9rem;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}

	.hint {
		margin: 0.15rem 0 0;
		font-size: 0.72rem;
		font-weight: 700;
		line-height: 1.35;
		opacity: 0.7;
	}

	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.55rem;
	}

	.tile {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.6rem 0.6rem 0.65rem;
		background: var(--white);
		border: var(--bw) solid var(--ink);
		box-shadow: var(--shadow-sm);
		text-align: left;
	}

	.tile:active {
		transform: translate(4px, 4px);
		box-shadow: none;
	}

	/* Floods with its own accent, so the chip previews the colour you get. */
	.tile--on {
		background: var(--accent);
		box-shadow: var(--shadow-lg);
		transform: rotate(-1deg);
	}

	.tile--on:active {
		transform: rotate(-1deg) translate(4px, 4px);
		box-shadow: none;
	}

	/* A chip, not a bare glyph: carries the accent while the tile stays white.
	   Fixed square so icons of differing widths line up. */
	.tile__icon {
		display: grid;
		place-items: center;
		align-self: flex-start;
		width: 1.85rem;
		height: 1.85rem;
		background: var(--accent);
		border: var(--bw-thin) solid var(--ink);
		/* Drives the glyph size — Icon sizes itself in em. */
		font-size: 1rem;
	}

	.tile--on .tile__icon {
		background: var(--white);
	}

	.tile__label {
		font-size: 0.84rem;
		font-weight: 900;
		line-height: 1.1;
		text-transform: uppercase;
	}

	.tile__blurb {
		font-size: 0.64rem;
		font-weight: 700;
		line-height: 1.2;
	}

	.variants {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.6rem;
		background: var(--violet);
		border: var(--bw) solid var(--ink);
		box-shadow: var(--shadow-sm);
	}

	.rules {
		padding: 0.75rem 0.85rem;
		background: var(--white);
		border: var(--bw-thin) solid var(--ink);
	}

	.rules summary {
		font-size: 0.72rem;
		font-weight: 900;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		cursor: pointer;
	}

	.rules__what {
		margin: 0.7rem 0 0;
		font-size: 0.78rem;
		font-weight: 700;
		line-height: 1.35;
	}

	.rules ol {
		margin: 0.7rem 0 0;
		padding-left: 1.1rem;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		font-size: 0.78rem;
		font-weight: 700;
		line-height: 1.35;
	}

	/* Same box as a collapsed `.rules`, so the two rows match exactly. */
	.rules--link {
		display: block;
		font-size: 0.72rem;
		font-weight: 900;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--ink);
		text-decoration: none;
	}

	.browse h2 {
		margin: 0 0 0.5rem;
		font-size: 0.68rem;
		font-weight: 900;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.browse ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.browse a {
		display: inline-block;
		padding: 0.2rem 0.45rem;
		border: var(--bw-thin) solid var(--ink);
		background: var(--white);
		font-size: 0.74rem;
		font-weight: 700;
		color: var(--ink);
		text-decoration: none;
	}

	/* Floats over the grid, so it needs a hard opaque edge. */
	.dock {
		position: sticky;
		bottom: 0;
		z-index: 2;
		margin: -0.3rem -1rem 0;
		padding: 0.8rem 1rem 1rem;
		background: var(--cream);
		border-top: var(--bw) solid var(--ink);
	}

	/* Stands in for the dock so the page doesn't jump when it appears. */
	.prompt {
		margin: 0;
		padding: 1.1rem 0 1.5rem;
		text-align: center;
		font-size: 0.78rem;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--ink-muted);
	}

	.feedback {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		padding-bottom: 1rem;
	}

	.feedback a {
		font-size: 0.72rem;
		font-weight: 900;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--ink);
	}

	.feedback .privacy {
		font-size: 0.64rem;
		font-weight: 700;
		color: var(--ink-muted);
	}
	/* ---------- desktop: settings rail left, categories right ---------- */

	.config,
	.more,
	.go {
		display: contents;
	}

	@media (min-width: 64rem) {
		.setup {
			display: grid;
			grid-template-columns: minmax(21rem, 24rem) minmax(0, 1fr);
			grid-template-areas:
				'hero pick'
				'config pick'
				'go pick'
				'more pick'
				'footer footer';
			grid-template-rows: auto auto auto 1fr auto;
			gap: 1.5rem 2.5rem;
			align-items: start;
			max-width: 78rem;
			padding: 1.5rem 2rem 2.5rem;
		}

		.hero {
			grid-area: hero;
			padding-top: 0;
		}

		.config,
		.more {
			display: flex;
			flex-direction: column;
			gap: 1.3rem;
		}

		.config {
			grid-area: config;
		}

		.go {
			display: block;
			grid-area: go;
		}

		.more {
			grid-area: more;
		}

		.pick {
			grid-area: pick;
			gap: 0.8rem;
		}

		.pick .block__title {
			font-size: 1.4rem;
			letter-spacing: -0.01em;
		}

		.feedback {
			grid-area: footer;
		}

		.hero__dollar {
			font-size: 3.6rem;
		}

		.hero__rest {
			font-size: 3.4rem;
		}

		.hero__tag {
			max-width: none;
			font-size: 1.05rem;
		}

		.grid {
			grid-template-columns: repeat(auto-fill, minmax(11.5rem, 1fr));
			gap: 0.9rem;
		}

		.tile {
			gap: 0.3rem;
			min-height: 6.25rem;
			padding: 0.75rem 0.85rem 0.8rem;
		}

		.tile:hover:not(.tile--on) {
			background: color-mix(in srgb, var(--accent) 35%, var(--white));
		}

		.tile__icon {
			width: 2.4rem;
			height: 2.4rem;
			font-size: 1.25rem;
		}

		.tile__label {
			font-size: 1rem;
		}

		.tile__blurb {
			font-size: 0.74rem;
		}

		.chip:hover:not(.chip--on):not(:disabled) {
			background: var(--yellow);
		}

		/* Sits right under the settings, so it never needs to float. */
		.dock {
			position: static;
			margin: 0;
			padding: 0;
			background: none;
			border: 0;
		}

		.prompt {
			padding: 1.4rem 1rem;
			background: var(--white);
			border: var(--bw-thin) dashed var(--ink);
		}
	}
</style>
