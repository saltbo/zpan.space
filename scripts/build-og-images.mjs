import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const background = fileURLToPath(new URL('../src/assets/og-background.png', import.meta.url));
const logo = fileURLToPath(new URL('../public/logo.png', import.meta.url));

const width = 1200;
const height = 630;
const logoBuffer = await sharp(logo).resize(62, 62).png().toBuffer();

async function build(filename, headline, description) {
	const text = Buffer.from(`
		<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
			<style>
				.brand { fill:#fff; font:700 36px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; letter-spacing:-1px; }
				.headline { fill:#fff; font:750 55px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; letter-spacing:-2px; }
				.description { fill:#a9cec4; font:500 24px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; }
				.domain { fill:#75c8b3; font:700 18px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; letter-spacing:1px; }
			</style>
			<text x="156" y="104" class="brand">ZPan</text>
			<text x="76" y="234" class="headline">${headline[0]}</text>
			<text x="76" y="299" class="headline">${headline[1]}</text>
			<text x="76" y="372" class="description">${description}</text>
			<rect x="76" y="535" width="46" height="4" rx="2" fill="#12977b"/>
			<text x="139" y="543" class="domain">ZPAN.SPACE</text>
		</svg>
	`);

	await sharp(background)
		.resize(width, height, { fit: 'cover', position: 'center' })
		.composite([
			{ input: logoBuffer, left: 76, top: 60 },
			{ input: text, left: 0, top: 0 },
		])
		.png({ compressionLevel: 9 })
		.toFile(fileURLToPath(new URL(`../public/${filename}`, import.meta.url)));
}

await Promise.all([
	build('og-image.png', ['Open-source, S3-native', 'cloud drive.'], 'Hosted or self-hosted · Your files, your storage'),
	build('og-image-zh.png', ['开源、S3 原生的', '现代云盘。'], '直接使用或自托管 · 文件与存储始终可迁移'),
]);
