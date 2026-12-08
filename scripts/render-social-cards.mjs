import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), 'gl-social-cards-'));
const site = join(temporary, 'site');
const images = join(root, 'themes/gregorylanglais/assets/images');

try {
    execFileSync(process.env.SOCIAL_CARD_HUGO || 'hugo', [
        '--config', 'config.toml,scripts/social-cards.toml',
        '--destination', site,
        '--cacheDir', join(temporary, 'cache'),
        '--noBuildLock'
    ], { cwd: root, stdio: 'inherit' });

    const template = join(site, 'social-cards.html');
    const markup = readFileSync(template, 'utf8');
    const slugs = Array.from(markup.matchAll(/<li data-focus="([^"]+)"/g), match => match[1]);
    if (new Set(slugs).size !== slugs.length || slugs.some(slug => !/^[a-z0-9][a-z0-9_-]*$/i.test(slug))) {
        throw new Error('Social card focus slugs must be unique and safe to use as filenames.');
    }

    const cards = [
        { slug: null, path: 'social-preview.png' },
        ...slugs.map(slug => ({ slug, path: join('social-preview', `${slug}.png`) }))
    ];
    mkdirSync(join(temporary, 'social-preview'));

    for (const { slug, path } of cards) {
        const url = pathToFileURL(template);
        if (slug) url.searchParams.set('focus', slug);
        execFileSync(process.env.SOCIAL_CARD_CHROMIUM || 'chromium', [
            '--headless',
            '--disable-background-networking',
            '--hide-scrollbars',
            '--allow-file-access-from-files',
            '--force-device-scale-factor=1',
            '--window-size=1200,630',
            '--virtual-time-budget=1000',
            `--user-data-dir=${join(temporary, 'chromium')}`,
            `--screenshot=${join(temporary, path)}`,
            url.href
        ]);
    }

    mkdirSync(join(images, 'social-preview'), { recursive: true });
    for (const { path } of cards) {
        copyFileSync(join(temporary, path), join(images, path));
        console.log(path);
    }
} finally {
    rmSync(temporary, { recursive: true, force: true });
}
