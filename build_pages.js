// Stamps the shared partials into every page in public/.
// Each page marks where a partial goes with <!-- BEGIN:name --> ... <!-- END:name -->;
// everything between the markers is replaced on each run. Run after editing anything in partials/.
//
// 'pager' has no file: it is generated from the header's Validation & Verification dropdown.
//
//   npm run build:pages          rewrite pages in place
//   npm run build:pages -- --check   exit 1 if any page is out of date (no writes)

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PARTIALS_DIR = path.join(ROOT, 'partials');
const check = process.argv.includes('--check');

const partials = Object.fromEntries(
    fs.readdirSync(PARTIALS_DIR)
        .filter(f => f.endsWith('.html'))
        .map(f => [path.basename(f, '.html'), fs.readFileSync(path.join(PARTIALS_DIR, f), 'utf8')])
);

// The pager links the Validation & Verification pages in the order of the header dropdown.
const dropdown = partials.header.match(/<ul class="services-dropdown[\s\S]*?<\/ul>/)[0];
const series = [...dropdown.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(([, href, title]) => ({ href, title }));

// Links are clean URLs: process.html is linked as /process, index.html as /.
const hrefOf = page => page === 'index.html' ? '/' : '/' + page.replace(/\.html$/, '');

function pager(page) {
    const at = series.findIndex(p => p.href === hrefOf(page));
    if (at < 0) throw new Error(`${page}: has a pager but is not in the header dropdown`);
    const step = (p, rel, label, icon) => p
        ? `<a class="pager-step is-${rel}" rel="${rel}" href="${p.href}"><i class="fa-solid ${icon}" aria-hidden="true"></i>`
            + `<span><span class="pager-label">${label}</span><span class="pager-title">${p.title}</span></span></a>`
        : `<span class="pager-gap"></span>`;
    const pages = series.map((p, i) =>
        `                        <li><a href="${p.href}"${i === at ? ' aria-current="page"' : ''} aria-label="Page ${i + 1}: ${p.title}" title="${p.title}">${i + 1}</a></li>`);
    return `                <nav class="pager" aria-label="Validation and verification pages">
                    ${step(series[at - 1], 'prev', 'Previous', 'fa-arrow-left')}
                    <ol class="pager-pages">
${pages.join('\n')}
                    </ol>
                    ${step(series[at + 1], 'next', 'Next', 'fa-arrow-right')}
                </nav>`;
}

// Per-page adjustments to a partial before it is inserted.
function render(name, page) {
    if (name === 'pager') return pager(page);
    let html = partials[name];
    if (name === 'header') {
        // Highlight the nav entry for the current page.
        const href = hrefOf(page);
        html = html.split(`href="${href}"`).join(`href="${href}" aria-current="page"`);
    }
    if (page === 'index.html') {
        // On the home page, section links scroll in place instead of reloading.
        html = html.split('href="/#').join('href="#');
        html = html.split('href="/"').join('href="#"');
    }
    return html;
}

function stamp(source, page) {
    const pattern = /(<!-- BEGIN:([a-z-]+) -->)[\s\S]*?(\s*<!-- END:\2 -->)/g;
    return source.replace(pattern, (match, begin, name, end) => {
        if (name !== 'pager' && !(name in partials)) throw new Error(`${page}: no partial named "${name}"`);
        return `${begin}\n${render(name, page).replace(/\s+$/, '')}${end}`;
    });
}

let stale = 0;
for (const page of fs.readdirSync(PUBLIC_DIR).filter(f => f.endsWith('.html')).sort()) {
    const file = path.join(PUBLIC_DIR, page);
    const before = fs.readFileSync(file, 'utf8');

    const opened = (before.match(/<!-- BEGIN:/g) || []).length;
    const closed = (before.match(/<!-- END:/g) || []).length;
    if (opened !== closed) throw new Error(`${page}: ${opened} BEGIN markers but ${closed} END markers`);
    if (opened === 0) { console.log(`skip     ${page} (no markers)`); continue; }

    const after = stamp(before, page);
    if (after === before) { console.log(`ok       ${page}`); continue; }

    stale++;
    if (check) { console.log(`STALE    ${page}`); continue; }
    fs.writeFileSync(file, after);
    console.log(`updated  ${page}`);
}

if (check && stale) {
    console.error(`\n${stale} page(s) out of date — run: npm run build:pages`);
    process.exit(1);
}
