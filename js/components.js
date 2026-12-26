// ============================================
// Shared Header, Footer, Mobile Bottom Nav, Reading Progress & PWA
// Shree Ram Janki Mandir, Khedi, Khandwa
// ============================================

(function () {
    const DEFAULT_CONFIG = {
        temple: {
            name: 'श्री राम जानकी मंदिर',
            subtitle: 'खेड़ी, खण्डवा (म.प्र.)',
            shortLocation: 'खेड़ी, खण्डवा, म.प्र.',
            description: 'खेड़ी, खण्डवा में स्थित यह पावन मंदिर भक्तों के लिए आध्यात्मिक शांति और भक्ति का केंद्र है।',
            welcomeAudio: 'shankh.mp3'
        },
        timings: [
            { id: 'pratah', label: 'प्रातः आरती', shortTime: 'सुबह 5:00 बजे', fullTime: 'प्रतिदिन सुबह 5:00 बजे', description: 'दिन की शुरुआत भगवान की आरती से करें और आशीर्वाद प्राप्त करें।', icon: 'fas fa-sun', link: '/pratahaarti' },
            { id: 'sandhya', label: 'संध्या आरती', shortTime: 'शाम 7:30 - 8:00', fullTime: 'प्रतिदिन शाम 7:30 - 8:00 बजे', description: 'शाम की आरती में शामिल होकर दिनभर की थकान और तनाव दूर करें।', icon: 'fas fa-cloud-moon', link: '/sandhya' },
            { id: 'sunderkand', label: 'सुन्दरकाण्ड पाठ', shortTime: 'मंगलवार शाम 6:00', fullTime: 'प्रत्येक मंगलवार शाम 6:00 बजे', description: 'हर मंगलवार सामूहिक सुन्दरकाण्ड पाठ एवं भक्तिमय संकीर्तन में शामिल हों।', icon: 'fas fa-book-open', link: '/aartisangrah' }
        ],
        links: {
            instagram: 'https://www.instagram.com/shreeramjanakimandirkhedi?igsh=d3RnYnZqNzcwbDA4',
            facebook: 'https://m.facebook.com/113578057234668/',
            maps: 'https://maps.app.goo.gl/gtmAkqRN3Cxbq8kE8',
            developerName: 'Kuldeep',
            developerUrl: 'https://www.instagram.com/thekuldeep24/'
        },
        futureFeatures: {
            enableDonation: false,
            donationLabel: 'दान सेवा',
            donationUrl: ''
        },
        footer: {
            chant: '🙏‼️ जय श्री सीताराम ‼️🙏',
            copyright: 'श्री राम जानकी मंदिर, खेड़ी | © 2026 सर्वाधिकार सुरक्षित'
        }
    };

    const NAV_ITEMS = [
        { href: '/', label: 'मुख्य पृष्ठ' },
        { href: '/pratahaarti', label: 'प्रातः आरती' },
        { href: '/sandhya', label: 'संध्या आरती' },
        { href: '/aartisangrah', label: 'आरती संग्रह' },
        { href: '/parv', label: 'पर्व एवं त्योहार' },
        { href: '/bhajan', label: 'भजन संग्रह' },
        { href: '/gallery', label: 'गैलरी' },
        { href: '/gyaan', label: 'धार्मिक ज्ञान' }
    ];

    const BOTTOM_NAV_ITEMS = [
        { href: '/', label: 'मुख्य', icon: 'fas fa-home' },
        { href: '/pratahaarti', label: 'प्रातः', icon: 'fas fa-sun' },
        { href: '/sandhya', label: 'संध्या', icon: 'fas fa-cloud-moon' },
        { href: '/aartisangrah', label: 'संग्रह', icon: 'fas fa-book-open' },
        { href: '/gallery', label: 'गैलरी', icon: 'fas fa-images' }
    ];

    const IS_LIVE_SERVER = window.location.port === '5500' || window.location.protocol === 'file:';

    function normalizeRoute(input) {
        if (!input) return '/';
        let p = String(input).split('#')[0].split('?')[0].trim();
        if (!p || p === '/' || p === 'index.html' || p === '/index.html' || p === '/index') return '/';
        if (!p.startsWith('/')) p = '/' + p;
        p = p.replace(/\.html$/i, '').replace(/\/+$/, '');
        return p === '' || p === '/index' ? '/' : p;
    }

    function routeToUrl(route) {
        const clean = normalizeRoute(route);
        if (!IS_LIVE_SERVER) return clean;
        return clean === '/' ? 'index.html' : clean.slice(1) + '.html';
    }

    function getCurrentPage() {
        return normalizeRoute(window.location.pathname);
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderReadingProgress() {
        if (document.getElementById('readingProgress')) return;
        const bar = document.createElement('div');
        bar.className = 'reading-progress';
        bar.id = 'readingProgress';
        document.body.prepend(bar);

        window.addEventListener('scroll', () => {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
            bar.style.width = pct + '%';
        }, { passive: true });
    }

    function renderHeader(cfg) {
        const host = document.getElementById('site-header');
        if (!host) return;
        const currentPage = getCurrentPage();

        const navHtml = NAV_ITEMS.map(item => {
            const isActive = item.href === currentPage ? ' active' : '';
            return `<li class="nav-item"><a href="${routeToUrl(item.href)}" class="nav-link${isActive}">${item.label}</a></li>`;
        }).join('');

        let extraAction = '';
        if (cfg.futureFeatures && cfg.futureFeatures.enableDonation && cfg.futureFeatures.donationUrl) {
            extraAction += `<a href="${escapeHtml(cfg.futureFeatures.donationUrl)}" class="nav-donate-btn" title="${escapeHtml(cfg.futureFeatures.donationLabel)}"><i class="fas fa-hand-holding-heart"></i> <span>${escapeHtml(cfg.futureFeatures.donationLabel)}</span></a>`;
        }

        host.innerHTML = `
            <header class="header" id="header">
                <nav class="navbar">
                    <div class="container">
                        <div class="nav-wrapper">
                            <a href="${routeToUrl('/')}" class="logo">
                                <img src="gallery/applogo.png" alt="ॐ" class="logo-mark">
                                <div class="logo-text">
                                    <h1>${escapeHtml(cfg.temple.name)}</h1>
                                    <span class="logo-subtitle">${escapeHtml(cfg.temple.subtitle)}</span>
                                </div>
                            </a>
                            <ul class="nav-menu" id="navMenu">${navHtml}</ul>
                            <div class="nav-actions">
                                ${extraAction}
                                <button class="theme-toggle" id="themeToggle" aria-label="थीम बदलें" title="लाइट / डार्क मोड"><i class="fas fa-moon"></i></button>
                                <button class="hamburger" id="hamburger" aria-label="मेनू खोलें"></button>
                            </div>
                        </div>
                    </div>
                </nav>
            </header>
        `;
    }

    function renderFooter(cfg) {
        const host = document.getElementById('site-footer');
        if (!host) return;

        const linksHtml = NAV_ITEMS.map(item =>
            `<li><a href="${routeToUrl(item.href)}"><i class="fas fa-chevron-right"></i> ${item.label}</a></li>`
        ).join('');

        const timingsHtml = (cfg.timings || []).map(t =>
            `<li><div class="timing-item"><span class="timing-label">${escapeHtml(t.label)}</span><span class="timing-value">${escapeHtml(t.shortTime)}</span></div></li>`
        ).join('');

        const devCredit = cfg.links.developerName
            ? `<p class="digital-seva">&lt;/&gt; Digital Seva by <a href="${escapeHtml(cfg.links.developerUrl || '#')}" target="_blank" rel="noopener">${escapeHtml(cfg.links.developerName)}</a></p>`
            : '';

        host.innerHTML = `
            <footer class="footer">
                <div class="footer-top">
                    <div class="container">
                        <div class="footer-grid">
                            <div class="footer-about">
                                <div class="footer-logo"><h3>${escapeHtml(cfg.temple.name)}</h3></div>
                                <p class="footer-description">${escapeHtml(cfg.temple.description)}</p>
                                <div class="footer-social">
                                    <a href="${escapeHtml(cfg.links.instagram)}" target="_blank" rel="noopener" class="footer-social-link" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
                                    <a href="${escapeHtml(cfg.links.facebook)}" target="_blank" rel="noopener" class="footer-social-link" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
                                    <a href="${escapeHtml(cfg.links.maps)}" target="_blank" rel="noopener" class="footer-social-link" aria-label="Google Maps"><i class="fas fa-map-marker-alt"></i></a>
                                </div>
                            </div>
                            <div class="footer-links">
                                <h4>त्वरित लिंक</h4>
                                <ul>${linksHtml}</ul>
                            </div>
                            <div class="footer-timings">
                                <h4>दर्शन समय</h4>
                                <ul>${timingsHtml}</ul>
                            </div>
                            <div class="footer-contact">
                                <h4>संपर्क</h4>
                                <ul>
                                    <li><a href="${escapeHtml(cfg.links.maps)}" target="_blank" rel="noopener" class="footer-contact-link"><i class="fas fa-map-marker-alt"></i><span>${escapeHtml(cfg.temple.shortLocation)}</span></a></li>
                                    <li><a href="${escapeHtml(cfg.links.instagram)}" target="_blank" rel="noopener" class="footer-contact-link"><i class="fab fa-instagram"></i><span>Instagram</span></a></li>
                                    <li><a href="${escapeHtml(cfg.links.facebook)}" target="_blank" rel="noopener" class="footer-contact-link"><i class="fab fa-facebook-f"></i><span>Facebook</span></a></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="footer-bottom">
                    <div class="container">
                        <div class="footer-bottom-content">
                            <p class="footer-jairam">${escapeHtml(cfg.footer.chant)}</p>
                        </div>
                    </div>
                </div>
                <div class="footer-watermark">
                    <div class="container">
                        <p><span>${escapeHtml(cfg.temple.name)}, खेड़ी</span> | &copy; 2026 सर्वाधिकार सुरक्षित</p>
                        ${devCredit}
                    </div>
                </div>
            </footer>
        `;
    }

    function renderMobileBottomNav() {
        if (document.getElementById('mobileBottomNav')) return;
        const currentPage = getCurrentPage();
        const nav = document.createElement('nav');
        nav.className = 'mobile-bottom-nav';
        nav.id = 'mobileBottomNav';
        nav.setAttribute('aria-label', 'मोबाइल नेविगेशन');

        nav.innerHTML = BOTTOM_NAV_ITEMS.map(item => {
            const active = item.href === currentPage ? ' active' : '';
            return `<a href="${routeToUrl(item.href)}" class="bottom-nav-item${active}" aria-label="${item.label}" title="${item.label}"><span class="bottom-nav-icon"><i class="${item.icon}"></i></span></a>`;
        }).join('');

        document.body.appendChild(nav);
    }

    function setupPWA() {
        if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('sw.js').catch(() => {});
            });
        }

        let deferredPrompt = null;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            if (localStorage.getItem('pwaDismissed') === '1') return;
            deferredPrompt = e;

            if (document.getElementById('pwaInstallBanner')) return;
            const banner = document.createElement('div');
            banner.className = 'pwa-install-banner';
            banner.id = 'pwaInstallBanner';
            banner.innerHTML = `
                <img src="gallery/icon-192.png" alt="श्री राम जानकी मंदिर">
                <div class="pwa-install-text">
                    <h4>होम स्क्रीन पर जोड़ें</h4>
                    <p>बिना APK के ऐप जैसा अनुभव और ऑफ़लाइन आरती</p>
                </div>
                <div class="pwa-install-actions">
                    <button type="button" class="pwa-btn-install" id="pwaInstallBtn">इंस्टॉल</button>
                    <button type="button" class="pwa-btn-close" id="pwaDismissBtn" aria-label="बंद करें">&times;</button>
                </div>
            `;
            document.body.appendChild(banner);

            document.getElementById('pwaInstallBtn')?.addEventListener('click', async () => {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                await deferredPrompt.userChoice;
                deferredPrompt = null;
                banner.remove();
            });

            document.getElementById('pwaDismissBtn')?.addEventListener('click', () => {
                localStorage.setItem('pwaDismissed', '1');
                banner.remove();
            });
        });
    }

    function updateActiveLinks(routePath) {
        const target = normalizeRoute(routePath);
        document.querySelectorAll('#navMenu .nav-link').forEach(link => {
            link.classList.toggle('active', normalizeRoute(link.getAttribute('href')) === target);
        });
        document.querySelectorAll('#mobileBottomNav .bottom-nav-item').forEach(item => {
            item.classList.toggle('active', normalizeRoute(item.getAttribute('href')) === target);
        });
    }

    // ============================================
    // Seamless Zero-Blink Tab / Page Navigation (PJAX + Prefetch Cache)
    // Supports Clean URLs (/pratahaarti) seamlessly!
    // ============================================
    const pageCache = new Map();
    const INTERNAL_PAGES = new Set(NAV_ITEMS.map(i => i.href));
    let isNavigating = false;

    async function fetchPageData(routePath) {
        const route = normalizeRoute(routePath);
        if (pageCache.has(route)) return pageCache.get(route);
        const primaryUrl = routeToUrl(route);
        let res = await fetch(primaryUrl, { credentials: 'same-origin' });
        if (!res.ok && route !== '/' && !primaryUrl.endsWith('.html')) {
            res = await fetch(route + '.html', { credentials: 'same-origin' });
        }
        if (!res.ok) throw new Error('Page fetch failed');
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const mainEl = doc.querySelector('main');
        if (!mainEl) throw new Error('No <main> element');
        const lightboxEl = doc.getElementById('lightbox');
        const entry = {
            title: doc.title,
            pageType: doc.body.getAttribute('data-page') || '',
            mainHtml: mainEl.innerHTML,
            lightboxHtml: lightboxEl ? lightboxEl.outerHTML : ''
        };
        pageCache.set(route, entry);
        return entry;
    }

    async function navigateSeamless(routePath, pushHistory) {
        if (isNavigating) return;
        const route = normalizeRoute(routePath);
        const browserUrl = routeToUrl(route);
        const current = getCurrentPage();
        if (route === current && pushHistory) {
            if (typeof window.closeMobileMenu === 'function') window.closeMobileMenu();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        isNavigating = true;
        if (typeof window.closeMobileMenu === 'function') window.closeMobileMenu();
        updateActiveLinks(route);

        const mainEl = document.querySelector('main');
        try {
            const data = await fetchPageData(route);

            if (mainEl) {
                mainEl.innerHTML = data.mainHtml;
            }

            const existingLb = document.getElementById('lightbox');
            if (data.lightboxHtml && !existingLb) {
                document.body.insertAdjacentHTML('beforeend', data.lightboxHtml);
            } else if (!data.lightboxHtml && existingLb) {
                existingLb.classList.remove('active');
                document.body.style.overflow = '';
            }

            document.title = data.title;
            if (data.pageType) document.body.setAttribute('data-page', data.pageType);
            else document.body.removeAttribute('data-page');

            if (pushHistory) {
                window.history.pushState({ page: route }, data.title, browserUrl);
            }

            window.scrollTo({ top: 0, behavior: 'instant' });
            const bar = document.getElementById('readingProgress');
            if (bar) bar.style.width = '0%';
            const sh = document.getElementById('site-header');
            if (sh) sh.classList.remove('header-hidden');

            if (typeof window.initMandirPage === 'function') {
                await window.initMandirPage();
            }
            if (data.pageType === 'home') {
                if (typeof window.initHomeParticles === 'function') window.initHomeParticles();
                if (typeof window.playShankhOnHome === 'function') window.playShankhOnHome();
            }
            if (typeof AOS !== 'undefined') {
                AOS.refreshHard ? AOS.refreshHard() : AOS.refresh();
            }
        } catch (_) {
            window.location.href = browserUrl;
        } finally {
            isNavigating = false;
        }
    }

    function setupSeamlessNavigation() {
        if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;

        // Seed cache with initial page
        const initialPage = getCurrentPage();
        const initialMain = document.querySelector('main');
        const initialLb = document.getElementById('lightbox');
        if (initialMain) {
            pageCache.set(initialPage, {
                title: document.title,
                pageType: document.body.getAttribute('data-page') || '',
                mainHtml: initialMain.innerHTML,
                lightboxHtml: initialLb ? initialLb.outerHTML : ''
            });
        }

        // Intercept internal route links for zero-blink switching
        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            const link = e.target.closest('a[href]');
            if (!link) return;
            if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return;

            const rawHref = link.getAttribute('href') || '';
            if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('http') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

            const targetRoute = normalizeRoute(rawHref);
            if (!INTERNAL_PAGES.has(targetRoute)) return;

            e.preventDefault();
            navigateSeamless(targetRoute, true);
        });

        window.addEventListener('popstate', () => {
            const target = getCurrentPage();
            navigateSeamless(target, false);
        });

        // Quietly prefetch the 5 core tab pages in the background so even the 1st tap is instant!
        const prefetch = () => {
            BOTTOM_NAV_ITEMS.forEach(item => {
                if (!pageCache.has(item.href)) {
                    fetchPageData(item.href).catch(() => {});
                }
            });
        };
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(prefetch, { timeout: 2000 });
        } else {
            setTimeout(prefetch, 800);
        }
    }

    // Render synchronously immediately to avoid layout shift
    renderReadingProgress();
    renderHeader(DEFAULT_CONFIG);
    renderFooter(DEFAULT_CONFIG);
    renderMobileBottomNav();
    setupPWA();
    document.addEventListener('DOMContentLoaded', setupSeamlessNavigation);

    // Fetch live site-config.json so edits apply everywhere
    window.SiteConfigPromise = fetch('content/site-config.json?v=' + Date.now())
        .then(res => (res.ok ? res.json() : DEFAULT_CONFIG))
        .then(cfg => {
            window.SiteConfig = cfg;
            renderFooter(cfg);
            const logoTitle = document.querySelector('#site-header .logo-text h1');
            const logoSub = document.querySelector('#site-header .logo-subtitle');
            if (logoTitle && cfg.temple?.name) logoTitle.textContent = cfg.temple.name;
            if (logoSub && cfg.temple?.subtitle) logoSub.textContent = cfg.temple.subtitle;
            return cfg;
        })
        .catch(() => {
            window.SiteConfig = DEFAULT_CONFIG;
            return DEFAULT_CONFIG;
        });
})();
