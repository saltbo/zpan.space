import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const files = [];

async function walk(directory) {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) await walk(path);
		else if (entry.name.endsWith('.html')) files.push(path);
	}
}

await walk(root);

const routeFor = (file) => {
	const path = relative(root, file).split(sep).join('/');
	if (path === 'index.html') return '/';
	if (path.endsWith('/index.html')) return `/${path.slice(0, -'index.html'.length)}`;
	return `/${path}`;
};
const routes = new Set(files.map(routeFor));
const failures = [];

for (const file of files) {
	const route = routeFor(file);
	if (route === '/404.html') continue;
	const html = await readFile(file, 'utf8');
	const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
	const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
	const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
	const h1Count = (html.match(/<h1(?:\s|>)/g) ?? []).length;
	const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];

	if (!title) failures.push(`${route}: missing title`);
	if (!description) failures.push(`${route}: missing meta description`);
	if (!canonical) failures.push(`${route}: missing canonical`);
	if (h1Count !== 1) failures.push(`${route}: expected one h1, found ${h1Count}`);
	if (!ogImage && !route.startsWith('/docs/') && !route.startsWith('/zh-cn/docs/')) failures.push(`${route}: missing og:image`);

	for (const match of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
		try {
			JSON.parse(match[1]);
		} catch (error) {
			failures.push(`${route}: invalid JSON-LD (${error.message})`);
		}
	}

	for (const match of html.matchAll(/href="([^"]+)"/g)) {
		const href = match[1];
		if (!href.startsWith('/') || href.startsWith('//')) continue;
		const path = href.split('#')[0].split('?')[0];
		if (!path || /\.(png|webp|jpg|jpeg|svg|xml|txt|ico)$/i.test(path) || path.startsWith('/_astro/')) continue;
		const normalized = path.endsWith('/') ? path : `${path}/`;
		if (!routes.has(path) && !routes.has(normalized)) failures.push(`${route}: broken internal link ${href}`);
	}
}

if (failures.length > 0) {
	console.error(failures.join('\n'));
	process.exitCode = 1;
} else {
	console.log(`SEO output check passed for ${files.length - 1} indexable HTML pages.`);
}
