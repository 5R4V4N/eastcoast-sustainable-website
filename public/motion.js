/* Header behaviour, smooth scrolling and gliding anchor links.
   Linked from every page through the shared scripts partial.
   Needs Lenis loaded first; without it (or with reduced motion) everything falls back to native scrolling. */
(() => {
    const root = document.documentElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const topBar = document.querySelector('.top-bar');

    // 1. The header unit: measure the top bar so the navbar sits exactly under it
    // (rounded down: a top bar of e.g. 35.5px must not leave a half-pixel slit above the navbar)
    const measure = () => root.style.setProperty('--tb-h', (topBar ? Math.floor(topBar.getBoundingClientRect().height) : 0) + 'px');
    measure();
    addEventListener('resize', measure);

    // Compact header once the page moves
    let compact = null;
    const onScroll = y => {
        const c = y > 16;
        if (c !== compact) { compact = c; root.classList.toggle('nav-compact', c); }
    };

    // 2. Smooth scrolling: eased wheel scrolling on desktop; touch keeps the phone's own native feel
    let lenis = null;
    if (!reduce && typeof window.Lenis === 'function') {
        lenis = new window.Lenis({
            autoRaf: true, lerp: 0.1, smoothWheel: true,
            allowNestedScroll: true,                 // pop-ups and panels with their own scroll keep it
            prevent: node => node.nodeName === 'DIALOG', // the team pop-ups scroll natively
        });
        lenis.on('scroll', e => onScroll(e.scroll));
    }
    addEventListener('scroll', () => onScroll(scrollY), { passive: true });
    onScroll(scrollY);

    // 3. In-page links glide to their section and stop just below the navbar
    const easeOutQuart = t => 1 - Math.pow(1 - t, 4);
    document.addEventListener('click', e => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        const href = a.getAttribute('href');
        const target = href === '#' ? 0 : document.getElementById(href.slice(1));
        if (target === null) return;
        e.preventDefault();
        const pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        if (lenis) {
            lenis.scrollTo(target, { offset: target === 0 ? 0 : -pad, duration: 1.2, easing: easeOutQuart });
        } else if (target === 0) {
            scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        } else {
            target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        }
    });

    // 4. Freeze the page while a pop-up or the mobile menu is open. Every pop-up on the site locks the
    //    page by setting overflow:hidden on <body> or <html>, so watch for that instead of each one.
    if (lenis) {
        const body = document.body, menu = document.getElementById('mobile-menu');
        let locked = false;
        const sync = () => {
            const l = body.style.overflow === 'hidden' || root.style.overflow === 'hidden' ||
                !!(menu && menu.classList.contains('open'));
            if (l !== locked) { locked = l; l ? lenis.stop() : lenis.start(); }
        };
        const watch = new MutationObserver(sync);
        watch.observe(body, { attributes: true, attributeFilter: ['style'] });
        watch.observe(root, { attributes: true, attributeFilter: ['style'] });
        if (menu) watch.observe(menu, { attributes: true, attributeFilter: ['class'] });
    }

    // 5. Underline the nav link of the section in the middle of the screen
    const spyMap = new Map();
    document.querySelectorAll('#navbar .container > ul > li > a[href^="#"]').forEach(a => {
        const section = a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1));
        if (section) spyMap.set(section, a);
    });
    if (spyMap.size) {
        const spy = new IntersectionObserver(entries => {
            entries.forEach(en => spyMap.get(en.target).classList.toggle('is-active', en.isIntersecting));
        }, { rootMargin: '-45% 0px -50% 0px' });
        spyMap.forEach((_, section) => spy.observe(section));
    }
})();
