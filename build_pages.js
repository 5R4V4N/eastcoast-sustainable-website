// Stamps the shared partials into every page in public/.
// Each page marks where a partial goes with <!-- BEGIN:name --> ... <!-- END:name -->;
// everything between the markers is replaced on each run. Run after editing anything in partials/.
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

// Per-page adjustments to a partial before it is inserted.
function render(name, page) {
    let html = partials[name];
    if (name === 'header') {
        // Highlight the nav entry for the current page.
        html = html.split(`href="${page}"`).join(`href="${page}" aria-current="page"`);
    }
    if (page === 'index.html') {
        // On the home page, section links scroll in place instead of reloading.
        html = html.split('href="index.html#').join('href="#');
        html = html.split('href="index.html"').join('href="#"');
    }
    return html;
}

function stamp(source, page) {
    const pattern = /(<!-- BEGIN:([a-z-]+) -->)[\s\S]*?(\s*<!-- END:\2 -->)/g;
    return source.replace(pattern, (match, begin, name, end) => {
        if (!(name in partials)) throw new Error(`${page}: no partial named "${name}"`);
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
