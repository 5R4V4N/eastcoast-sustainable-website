/* ECSPL greenery, on every page: adds decorative layers only (all aria-hidden, no pointer events).
   It never touches text, links or content order. Pair with greenery.css.
   Homepage: framed hero, About landscape, canopy stats band, edge sprigs, footprint-map entrance.
   Other pages: the banner becomes a leaf canopy, sprigs grow in from the page edges.
   Every page: the living wash with falling leaves, and the footer foliage. */
(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = matchMedia('(max-width: 767px)').matches;
    // [light half, shaded half] of each leaf, built around the brand green #39B54A
    const PAL = [['#57C467', '#3BA34C'], ['#39B54A', '#2B9140'], ['#2E9A3F', '#22782F'],
                 ['#86D17F', '#63B85E'], ['#1F7A34', '#165C27'], ['#A9DFA2', '#86CB7F']];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const mk = (tag, cls, parent) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (parent) parent.appendChild(e);
        return e;
    };
    const hide = e => { e.setAttribute('aria-hidden', 'true'); return e; };
    const para = []; // [element, depth, reference element]

    // One leaf from the origin along +x: lit half, shaded half, pale midrib.
    const leaf = (L, W, c) =>
        `<path d="M0 0C${L * .25} ${-W} ${L * .68} ${-W * .92} ${L} 0Z" fill="${c[0]}"/>` +
        `<path d="M0 0C${L * .25} ${W} ${L * .68} ${W * .92} ${L} 0Z" fill="${c[1]}"/>` +
        `<path d="M${L * .06} 0Q${L * .5} ${-W * .1} ${L * .9} 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;

    // A curved stem with alternating leaves; base at the svg's left-middle.
    function branch(len, bend, n, narrow, seed) {
        const h = len * .7, cy = h / 2, ex = len, ey = cy + bend * .25, qx = len * .5, qy = cy - bend;
        const at = t => [2 * (1 - t) * t * qx + t * t * ex, (1 - t) ** 2 * cy + 2 * (1 - t) * t * qy + t * t * ey];
        const dir = t => [2 * (1 - t) * qx + 2 * t * (ex - qx), 2 * (1 - t) * (qy - cy) + 2 * t * (ey - qy)];
        let s = `<path d="M0 ${cy}Q${qx} ${qy} ${ex} ${ey}" fill="none" stroke="#2B7A3A" stroke-width="${Math.max(1.2, len / 110).toFixed(1)}" stroke-linecap="round"/>`;
        for (let i = 0; i < n; i++) {
            const tip = i === n - 1, t = tip ? 1 : .14 + .8 * i / (n - 1);
            const [x, y] = at(t), [dx, dy] = dir(t);
            const side = tip ? 0 : (i % 2 ? 1 : -1);
            const L = len * (narrow ? .17 : .27) * (1 - .45 * t) * rnd(.85, 1.1), W = L * (narrow ? .26 : .4);
            const a = Math.atan2(dy, dx) * 180 / Math.PI + side * (narrow ? 62 : 46) * (1 - .35 * t) + rnd(-6, 6);
            s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})">${leaf(L, W, PAL[(seed + i) % PAL.length])}</g>`;
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${len}" height="${h.toFixed(0)}" viewBox="0 0 ${len} ${h.toFixed(1)}" style="top:${(-cy).toFixed(1)}px">${s}</svg>`;
    }

    // A cluster of branches growing from one anchor point.
    // items: [angle°, length, bend, leaves, narrow?, far?]   (0° points right, 90° points down)
    function cluster(host, pos, items, depth, extra = '') {
        const c = hide(mk('div', 'gx-cl ' + extra, host));
        Object.assign(c.style, pos);
        const inner = mk('div', 'gx-cl-in', c);
        items.forEach(([a, len, bend, n, narrow, far], j) => {
            const w = mk('div', 'gx-br' + (far ? ' gx-far' : ''), inner);
            w.style.setProperty('--a', a + 'deg');
            // keep each branch arching upward whichever way it points
            w.innerHTML = branch(len, Math.cos(a * Math.PI / 180) < 0 ? -bend : bend, n, narrow, j * 2 + (far ? 3 : 0));
            const s = w.firstChild;
            s.style.setProperty('--t', rnd(5, 9).toFixed(1) + 's');
            s.style.setProperty('--dl', (-rnd(0, 8)).toFixed(1) + 's');
        });
        if (depth) para.push([c, depth, host]);
        return c;
    }
    const mirror = items => items.map(([a, ...r]) => [180 - a, ...r]);

    function init() {
        const pageHero = document.querySelector('.content-layer > .page-hero');
        const home = !pageHero && !!document.getElementById('about');
        document.body.classList.add('gx-site', home ? 'home-greenery' : 'gx-inner');

        // 1. Fixed living layer: drifting wash + a few falling leaves
        const layer = hide(mk('div', 'gx-layer'));
        ['gx-w1', 'gx-w2', 'gx-w3', 'gx-w4'].forEach(k => mk('i', 'gx-wash ' + k, layer));
        if (!reduce) {
            for (let i = 0, N = small ? 5 : 10; i < N; i++) {
                const f = mk('div', 'gx-fall', layer), d = rnd(22, 38);
                f.style.cssText = `--l:${rnd(2, 96).toFixed(1)}%;--s:${rnd(12, 24).toFixed(0)}px;--o:${rnd(.35, .65).toFixed(2)};` +
                    `--d:${d.toFixed(1)}s;--dl:${(-rnd(0, d)).toFixed(1)}s;--dx:${rnd(-14, 14).toFixed(1)}vw;--f:${rnd(3, 6).toFixed(1)}s`;
                f.innerHTML = `<svg viewBox="-2 -10 34 20">${leaf(30, 7, PAL[i % PAL.length])}</svg>`;
            }
        }
        document.body.prepend(layer);

        // 2. Home hero: foliage framing all four corners. The bottom pair has no parallax, so it never
        //    slides down past the hero's edge; it may spill softly into About, which is see-through there.
        const hero = home && document.querySelector('.content-layer > section');
        if (hero) {
            hero.classList.add('gx-hero');
            const deco = hide(mk('div', 'gx-hero-deco'));
            hero.prepend(deco);
            const top = [[24, 380, 34, 11, true, true], [58, 320, 26, 7, false, true], [6, 320, 40, 12, true],
                         [32, 270, 30, 6, false], [66, 230, 22, 5, false], [-8, 210, 18, 9, true]];
            const bottom = [[-30, 340, 30, 10, true, true], [-18, 290, 30, 11, true], [-46, 230, 26, 6, false], [-74, 190, 20, 5, false]];
            cluster(deco, { left: '-10px', top: '80px' }, top, .22);
            cluster(deco, { right: '-10px', top: '80px' }, mirror(top), .22);
            cluster(deco, { left: '-10px', bottom: '20px' }, bottom, 0);
            cluster(deco, { right: '-10px', bottom: '20px' }, mirror(bottom), 0);
        }

        // 3. About: a living landscape inside a breathing organic window, behind the cards
        const aboutCards = home && document.querySelector('#about .glass-card');
        if (aboutCards) {
            const blob = hide(mk('div', 'gx-blob'));
            blob.innerHTML = '<span class="gx-blob-ring"></span><div class="gx-blob-mask"><div class="gx-blob-img"></div></div>';
            aboutCards.parentElement.prepend(blob);
            para.push([blob.querySelector('.gx-blob-img'), .06, document.getElementById('about')]);
        }

        // 4. Stats band: leaf canopy under a deep green veil
        const stats = home && document.querySelector('.banner-stat')?.closest('section');
        const canopy = (band, depth) => {
            const photo = hide(mk('div', 'gx-canopy-photo'));
            band.prepend(photo);
            para.push([photo, depth, band]);
        };
        if (stats) {
            stats.classList.add('gx-stats');
            canopy(stats, .22);
        }
        // Other pages: the page banner becomes the same canopy
        if (pageHero) canopy(pageHero, .18);

        // 5. Sprigs peeking in from the page edges, section by section
        const sprigs = !home ? [] : [
            ['#services', { left: '-10px', top: '30%' }, [[-22, 260, 26, 10, true], [10, 200, -20, 5, false], [-56, 170, 18, 4, false]], .12],
            ['#why-us', { right: '-10px', top: '10%' }, [[198, 250, 26, 10, true], [166, 190, 20, 5, false], [226, 160, 18, 4, false]], .1],
            ['#clients', { left: '-10px', top: '40%' }, [[-18, 240, 22, 9, true], [-52, 180, 18, 5, false], [14, 150, 16, 4, false]], .14],
            ['#locations', { right: '-10px', top: '8%' }, [[170, 200, 20, 8, true], [200, 150, 16, 4, false]], .1],
            ['#resources-teaser', { right: '-10px', bottom: '14%' }, [[196, 230, 22, 9, true], [230, 170, 18, 4, false], [168, 150, 16, 5, false]], .1],
            ['#contact', { left: '-10px', top: '66%' }, [[16, 220, 22, 8, true], [-20, 170, 18, 5, false], [48, 140, 14, 4, false]], .12],
        ];
        // Other pages: the content under the banner (or the whole page body on pages without one)
        const content = !home && (pageHero ? pageHero.nextElementSibling : document.querySelector('.content-layer > main'));
        if (content && content.tagName !== 'FOOTER') {
            sprigs.push([content, { left: '-10px', top: '90px' }, [[-22, 250, 26, 10, true], [10, 190, -20, 5, false], [-56, 160, 18, 4, false]], .06]);
            sprigs.push([content, { right: '-10px', top: '46%' }, [[198, 240, 26, 10, true], [166, 180, 20, 5, false], [226, 150, 18, 4, false]], .06]);
            if (content.offsetHeight > 1400) {
                sprigs.push([content, { left: '-10px', top: '82%' }, [[-18, 220, 22, 9, true], [-52, 170, 18, 5, false], [14, 140, 16, 4, false]], .06]);
            }
        }
        for (const [sel, pos, items, depth] of sprigs) {
            const sec = typeof sel === 'string' ? document.querySelector(sel) : sel;
            if (!sec) continue;
            sec.classList.add('gx-sec');
            sec.prepend(cluster(sec, pos, items, depth, 'gx-sprig'));
        }

        // 6. Footer: the page ends the way it starts. Foliage rises from both bottom corners
        //    (mirroring the hero), and a tuft peeks out from behind the company panel.
        const footer = document.querySelector('footer');
        if (footer) {
            footer.classList.add('gx-footer');
            const fdeco = hide(mk('div', 'gx-foot-deco'));
            footer.prepend(fdeco);
            const corner = [[-30, 360, 30, 10, true, true], [-62, 300, 24, 7, false, true], [-16, 300, 34, 11, true],
                            [-42, 250, 28, 6, false], [-72, 215, 22, 5, false], [-4, 190, 16, 8, true]];
            cluster(fdeco, { left: '-10px', bottom: '-14px' }, corner, 0);
            cluster(fdeco, { right: '-10px', bottom: '-14px' }, mirror(corner), 0);

            const panelWrap = document.getElementById('statutory-footer');
            if (panelWrap && panelWrap.firstElementChild) {
                panelWrap.classList.add('gx-panel-wrap');
                cluster(panelWrap, { right: '22px', top: '60px' },
                    [[-38, 160, 16, 8, true], [-68, 125, 12, 4, false], [-10, 115, 10, 5, true]], 0, 'gx-tuft');
            }
        }

        // 7. Footprint map (homepage): pins drop in and routes appear once the map scrolls into view
        const map = document.getElementById('footprint-map');
        if (map && !reduce && 'IntersectionObserver' in window) {
            map.classList.add('fp-ready');
            const io = new IntersectionObserver(entries => {
                if (entries.some(en => en.isIntersecting)) { map.classList.add('is-in'); io.disconnect(); }
            }, { threshold: .3 });
            io.observe(map);
        }

        // Parallax: each layer drifts against its section as it crosses the viewport
        if (!reduce && para.length) {
            let queued = false;
            const run = () => {
                queued = false;
                const vh = innerHeight;
                for (const [el, depth, ref] of para) {
                    const r = ref.getBoundingClientRect();
                    if (r.bottom < -200 || r.top > vh + 200) continue;
                    el.style.translate = `0 ${(-((r.top + r.height / 2) - vh / 2) * depth).toFixed(1)}px`;
                }
            };
            addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
            addEventListener('resize', run);
            run();
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
