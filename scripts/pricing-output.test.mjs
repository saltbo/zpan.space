import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('pricing offers only a one-time Pro license in both languages [spec: pricing/pro-only-catalog]', async () => {
	const pages = [
		{ path: 'pricing', purchase: 'Buy a Pro License', term: 'one-time, perpetual' },
		{ path: 'zh-cn/pricing', purchase: '购买 Pro 许可证', term: '一次购买，永久使用' },
	];
	for (const { path, purchase, term } of pages) {
		const page = await readFile(new URL(`../dist/${path}/index.html`, import.meta.url), 'utf8');
		const tiers = [...page.matchAll(/<article class="tier-card[^"\n]*">\s*<span[^>]*>[^<]*<\/span>\s*<h3>([^<]+)<\/h3>/g)]
			.map((match) => match[1]);
		assert.deepEqual(tiers, ['Community', 'Pro'], path);
		assert.ok(page.includes(purchase), path);
		assert.ok(page.includes(term), path);
	}
});
