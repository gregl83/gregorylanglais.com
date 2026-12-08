import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const publicDir = 'public';
const metaTag = /<meta\s+(?:property|name)=(?:"([^"]+)"|([^\s>]+))\s+content=(?:"([^"]*)"|([^\s>]+))\s*>/g;
const home = await readFile(join(publicDir, 'index.html'), 'utf8');
const referrals = join(publicDir, 'referrals');
const output = join(publicDir, 'focus-previews');

await mkdir(output, { recursive: true });

for (const entry of await readdir(referrals, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(referrals, entry.name, 'index.html');
    const referral = await readFile(path, 'utf8').catch(error => {
        if (error.code === 'ENOENT') return '';
        throw error;
    });
    const tags = new Map();
    let slug;

    for (const [tag, quotedName, unquotedName, quotedValue, unquotedValue] of referral.matchAll(metaTag)) {
        const name = quotedName ?? unquotedName;
        if (!/^(?:og|twitter):(?:image(?::[a-z]+)?|title|description)$/.test(name)) continue;
        tags.set(name, tag);
        if (name === 'og:image') {
            const value = quotedValue ?? unquotedValue;
            slug = value.match(/\/social-preview\/([a-z0-9_-]+)\.[a-f0-9]{64}\.png$/i)?.[1];
        }
    }

    if (!slug) continue;

    const page = home.replace(metaTag, (tag, quotedName, unquotedName, quotedValue, unquotedValue) => {
        const name = quotedName ?? unquotedName;
        if (name === 'og:url') {
            const url = new URL(quotedValue ?? unquotedValue);
            url.searchParams.set('focus', slug);
            return `<meta property="og:url" content="${url.href}">`;
        }
        return tags.get(name) ?? tag;
    }).replace('</head>', '<meta name="robots" content="noindex, follow"></head>');

    await writeFile(join(output, `${slug}.html`), page);
}
