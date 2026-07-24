import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context: { site: URL }) {
	const posts = (await getCollection('blog', ({ data }) => data.locale === 'zh-cn' && !data.draft))
		.sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());
	return rss({
		title: 'ZPan Blog',
		description: 'ZPan 产品动态、自托管教程和工程文章。',
		site: context.site,
		items: posts.map((post) => ({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.publishedAt,
			link: `/zh-cn/blog/${post.id.replace('zh-cn/', '').replace(/\.(md|mdx)$/, '')}/`,
		})),
	});
}
