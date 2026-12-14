import { CATEGORIES } from '$lib/data';
import { CATEGORY_COPY, CATEGORY_COUNT, FAQ, ITEM_COUNT, canonical } from '$lib/seo';
import { SITE_ALT_NAMES, SITE_DESCRIPTION, SITE_NAME } from '$lib/site';

/**
 * The llmstxt.org format: a plain-markdown map of the site for language models.
 * Built from the same constants as the pages, so it can't say anything they don't.
 */
export const prerender = true;

export function GET(): Response {
	const guides = CATEGORIES.filter((entry) => CATEGORY_COPY[entry.id]).map(
		(entry) =>
			`- [${entry.label}](${canonical(`/${entry.id}`)}): ${CATEGORY_COPY[entry.id].description}`
	);

	const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

Also known as: ${SITE_ALT_NAMES.join(', ')}.

- Players: 2, on one phone or two
- Price: free, no account or download
- Content: ${CATEGORY_COUNT} built-in categories, ${ITEM_COUNT.toLocaleString('en-US')} items, plus a Make Your Own mode

## Pages

- [Play](${canonical('/')}): the game itself
- [How to play and FAQ](${canonical('/faq')}): rules and common questions
- [Play online](${canonical('/online')}): a room for two phones, joined by invite link

## Category guides

${guides.join('\n')}

## FAQ

${FAQ.map(({ q, a }) => `### ${q}\n\n${a}`).join('\n\n')}
`;
	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
