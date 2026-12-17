import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('astro/package.json'))('sharp');
const [source, destination, width = '1200'] = process.argv.slice(2);
if (
	!source ||
	!destination ||
	!destination.endsWith('.webp') ||
	!Number.isInteger(Number(width)) ||
	Number(width) < 1
) {
	throw new Error('Usage: pnpm images <source> <destination.webp> [width]');
}
if (resolve(source) === resolve(destination))
	throw new Error('Choose a separate output file to preserve the original.');
await sharp(source)
	.rotate()
	.resize({ width: Number(width), withoutEnlargement: true })
	.webp({ quality: 84 })
	.toFile(destination);
console.log(`Created ${destination}`);
