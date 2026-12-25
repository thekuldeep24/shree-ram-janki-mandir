// ============================================
// Dynamic Content Loader (Aarti .txt/.docx, Gallery, Bhajan, Parv, Home)
// Shree Ram Janki Mandir, Khedi, Khandwa
// ============================================

(function () {
    const CACHE_BUST = '?v=' + Date.now();
    let mammothPromise = null;

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function slugify(text, idx) {
        return 'aarti-' + idx;
    }

    function loadMammoth() {
        if (window.mammoth) return Promise.resolve(window.mammoth);
        if (mammothPromise) return mammothPromise;
        mammothPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js';
            script.onload = () => resolve(window.mammoth);
            script.onerror = () => reject(new Error('Mammoth.js load failed'));
            document.head.appendChild(script);
        });
        return mammothPromise;
    }

    // Parse simple .txt/.md format into array of { title, verses: [{ style, lines }] }
    function parseAartiText(rawText) {
        const lines = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
        const blocks = [];
        let currentBlock = null;
        let currentVerse = null;
        let nextStyle = 'normal';

        function flushVerse() {
            if (currentVerse && currentVerse.lines.length > 0 && currentBlock) {
                currentBlock.verses.push(currentVerse);
            }
            currentVerse = null;
            nextStyle = 'normal';
        }

        function ensureBlock(defaultTitle) {
            if (!currentBlock) {
                currentBlock = { title: defaultTitle, verses: [] };
                blocks.push(currentBlock);
            }
        }

        for (const rawLine of lines) {
            const trimmed = rawLine.trim();

            // Skip comment lines
            if (trimmed.startsWith('#')) continue;

            // Blank line ends current verse group
            if (trimmed === '') {
                flushVerse();
                continue;
            }

            // Title line: === Title ===
            const titleMatch = trimmed.match(/^={2,}\s*(.+?)\s*={2,}$/);
            if (titleMatch) {
                flushVerse();
                currentBlock = { title: titleMatch[1].trim(), verses: [] };
                blocks.push(currentBlock);
                continue;
            }

            // Style directive: [highlight] or [bold]
            if (trimmed.toLowerCase() === '[highlight]') {
                flushVerse();
                nextStyle = 'highlight';
                continue;
            }
            if (trimmed.toLowerCase() === '[bold]') {
                flushVerse();
                nextStyle = 'bold';
                continue;
            }

            ensureBlock('!! आरती !!');
            if (!currentVerse) {
                currentVerse = { style: nextStyle, lines: [] };
            }
            currentVerse.lines.push(trimmed);
        }

        flushVerse();
        return blocks;
    }

    // Parse .docx Word document via mammoth.js into the exact same block structure
    async function parseAartiDocx(fileUrl) {
        const mammoth = await loadMammoth();
        const res = await fetch(fileUrl + CACHE_BUST);
        if (!res.ok) throw new Error('Could not load ' + fileUrl);
        const arrayBuffer = await res.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });

        const temp = document.createElement('div');
        temp.innerHTML = result.value;

        const blocks = [];
        let currentBlock = null;

        const fallbackName = decodeURIComponent(fileUrl.split('/').pop().replace(/\.docx$/i, ''));

        function startBlock(title) {
            currentBlock = { title: title, verses: [] };
            blocks.push(currentBlock);
        }

        const elements = Array.from(temp.children);
        for (const el of elements) {
            const tag = el.tagName.toLowerCase();
            const text = el.textContent.trim();
            if (!text) continue;

            const eqMatch = text.match(/^={2,}\s*(.+?)\s*={2,}$/);
            if (tag === 'h1' || tag === 'h2' || tag === 'h3' || eqMatch) {
                const cleanTitle = eqMatch ? eqMatch[1].trim() : text;
                startBlock(cleanTitle);
                continue;
            }

            if (!currentBlock) {
                startBlock(`!! ${fallbackName} !!`);
            }

            // Split <p> with <br> into separate verse lines
            const innerLines = el.innerHTML
                .split(/<br\s*\/?>/i)
                .map(part => {
                    const d = document.createElement('div');
                    d.innerHTML = part;
                    return d.textContent.trim();
                })
                .filter(Boolean);

            const isBold = el.querySelector('strong, b') && el.textContent.trim() === Array.from(el.querySelectorAll('strong, b')).map(n => n.textContent).join('').trim();

            if (innerLines.length > 0) {
                currentBlock.verses.push({
                    style: isBold ? 'bold' : 'normal',
                    lines: innerLines
                });
            }
        }

        return blocks;
    }

    function showFetchHelp(container, itemName) {
        const isFileProtocol = window.location.protocol === 'file:';
        container.innerHTML = `
            <div class="content-error-box">
                <i class="fas fa-info-circle"></i>
                <h3>${escapeHtml(itemName)} लोड नहीं हो सका</h3>
                <p>${isFileProtocol
                    ? 'आपने फ़ाइल सीधे ब्राउज़र में खोली है। लोकल कंप्यूटर पर देखने के लिए फ़ोल्डर में मौजूद <strong>preview.bat</strong> पर डबल-क्लिक करें। (Vercel वेबसाइट पर यह अपने आप चलेगा।)'
                    : 'कृपया पेज रीफ़्रेश करें या सामग्री फ़ाइल की जाँच करें।'}</p>
            </div>
        `;
    }

    // ============================================
    // 1. AARTI PAGES (pratah / sandhya / sangrah)
    // ============================================
    async function loadAartiPage(pageKey) {
        const container = document.getElementById('aartiContainer');
        const toolbarHost = document.getElementById('aartiToolbar');
        if (!container) return;

        try {
            const manifestRes = await fetch('content/aarti/manifest.json' + CACHE_BUST);
            if (!manifestRes.ok) throw new Error('Manifest missing');
            const manifest = await manifestRes.json();
            const fileList = manifest[pageKey] || [];

            const allBlocks = [];
            for (const filePath of fileList) {
                if (filePath.toLowerCase().endsWith('.docx')) {
                    const docxBlocks = await parseAartiDocx(filePath);
                    allBlocks.push(...docxBlocks);
                } else {
                    const txtRes = await fetch(filePath + CACHE_BUST);
                    if (!txtRes.ok) continue;
                    const raw = await txtRes.text();
                    allBlocks.push(...parseAartiText(raw));
                }
            }

            if (allBlocks.length === 0) {
                container.innerHTML = '<div class="content-error-box"><p>अभी कोई आरती उपलब्ध नहीं है।</p></div>';
                return;
            }

            // Build Toolbar: Search + Auto-Scroll + Font Size Control + Quick Jump Pills
            if (toolbarHost) {
                const pillsHtml = allBlocks.map((b, i) => {
                    const cleanLabel = b.title.replace(/!/g, '').trim();
                    return `<a href="#${slugify(b.title, i)}" class="aarti-jump-pill">${escapeHtml(cleanLabel)}</a>`;
                }).join('');

                toolbarHost.innerHTML = `
                    <div class="aarti-controls" data-aos="fade-up">
                        <div class="aarti-controls-top">
                            <div class="aarti-search-wrap">
                                <i class="fas fa-search"></i>
                                <input type="search" id="aartiSearchInput" placeholder="आरती खोजें..." aria-label="आरती खोजें">
                            </div>
                            <div class="autoscroll-controls">
                                <button type="button" class="autoscroll-btn" id="autoScrollToggle" title="धीमे-धीमे ऑटो स्क्रॉल">
                                    <i class="fas fa-play"></i> <span>ऑटो स्क्रॉल</span>
                                </button>
                                <select id="autoScrollSpeed" class="speed-select" aria-label="स्क्रॉल गति">
                                    <option value="22">धीमा</option>
                                    <option value="38" selected>मध्यम</option>
                                    <option value="62">तेज़</option>
                                </select>
                            </div>
                            <div class="font-size-controls" aria-label="फ़ॉन्ट साइज़ बदलें">
                                <button type="button" class="font-btn" data-font-action="dec" title="छोटा अक्षर">अ-</button>
                                <button type="button" class="font-btn" data-font-action="reset" title="सामान्य अक्षर">अ</button>
                                <button type="button" class="font-btn" data-font-action="inc" title="बड़ा अक्षर">अ+</button>
                            </div>
                        </div>
                        ${allBlocks.length > 1 ? `<div class="aarti-jump-list">${pillsHtml}</div>` : ''}
                    </div>
                `;
            }

            // Render Aarti Blocks with WhatsApp Share & Copy Buttons
            container.innerHTML = allBlocks.map((block, idx) => {
                const versesHtml = block.verses.map(v => {
                    const cls = v.style === 'highlight' ? 'verse-group highlight'
                        : v.style === 'bold' ? 'verse-group bold-group'
                        : 'verse-group';
                    const linesHtml = v.lines.map(l => `<p class="verse-line">${escapeHtml(l)}</p>`).join('');
                    return `<div class="${cls}">${linesHtml}</div>`;
                }).join('');

                const plainLyrics = block.verses.map(v => v.lines.join('\n')).join('\n\n');
                const shareMessage = `🙏 *${block.title}* 🙏\n\n${plainLyrics}\n\n— श्री राम जानकी मंदिर, खेड़ी (खण्डवा)\nhttps://shreeramjanki.vercel.app/`;
                const waUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

                return `
                    <article class="aarti-block" id="${slugify(block.title, idx)}" data-aos="fade-up" data-search="${escapeHtml(block.title.toLowerCase())}">
                        <div class="aarti-block-header">
                            <h2>${escapeHtml(block.title)}</h2>
                            <div class="aarti-block-actions">
                                <a href="${waUrl}" target="_blank" rel="noopener" class="aarti-action-btn aarti-whatsapp-btn">
                                    <i class="fab fa-whatsapp"></i> WhatsApp शेयर
                                </a>
                                <button type="button" class="aarti-action-btn aarti-copy-btn" data-copy-index="${idx}">
                                    <i class="far fa-copy"></i> <span>कॉपी करें</span>
                                </button>
                            </div>
                        </div>
                        <div class="aarti-verses">${versesHtml}</div>
                    </article>
                `;
            }).join('');

            // Wire Copy Buttons
            container.querySelectorAll('[data-copy-index]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const idx = parseInt(btn.getAttribute('data-copy-index'), 10);
                    const block = allBlocks[idx];
                    if (!block) return;
                    const plainLyrics = block.verses.map(v => v.lines.join('\n')).join('\n\n');
                    const copyText = `${block.title}\n\n${plainLyrics}\n\n— श्री राम जानकी मंदिर, खेड़ी`;
                    try {
                        await navigator.clipboard.writeText(copyText);
                        btn.classList.add('copied');
                        btn.querySelector('span').textContent = 'कॉपी हो गया ✓';
                        setTimeout(() => {
                            btn.classList.remove('copied');
                            btn.querySelector('span').textContent = 'कॉपी करें';
                        }, 2000);
                    } catch (_) {}
                });
            });

            // Wire Auto-Scroll Reading Mode
            const scrollToggleBtn = document.getElementById('autoScrollToggle');
            const speedSelect = document.getElementById('autoScrollSpeed');
            let floatingBar = document.getElementById('autoScrollFloating');
            if (!floatingBar) {
                floatingBar = document.createElement('div');
                floatingBar.className = 'autoscroll-floating';
                floatingBar.id = 'autoScrollFloating';
                floatingBar.innerHTML = `
                    <span><i class="fas fa-book-reader"></i> ऑटो स्क्रॉल चालू</span>
                    <button type="button" class="autoscroll-stop-btn" id="autoScrollStopBtn"><i class="fas fa-pause"></i> रोकें</button>
                `;
                document.body.appendChild(floatingBar);
            }

            let isAutoScrolling = false;
            let rafId = null;
            let lastTime = 0;

            function stopAutoScroll() {
                isAutoScrolling = false;
                if (rafId) cancelAnimationFrame(rafId);
                rafId = null;
                if (scrollToggleBtn) {
                    scrollToggleBtn.classList.remove('active');
                    scrollToggleBtn.innerHTML = '<i class="fas fa-play"></i> <span>ऑटो स्क्रॉल</span>';
                }
                floatingBar.classList.remove('visible');
            }

            function tickAutoScroll(ts) {
                if (!isAutoScrolling) return;
                if (!lastTime) lastTime = ts;
                const dt = (ts - lastTime) / 1000;
                lastTime = ts;
                const pxPerSec = parseFloat(speedSelect ? speedSelect.value : '38') || 38;
                window.scrollBy(0, pxPerSec * dt);

                const atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 4);
                if (atBottom) {
                    stopAutoScroll();
                    return;
                }
                rafId = requestAnimationFrame(tickAutoScroll);
            }

            function startAutoScroll() {
                isAutoScrolling = true;
                lastTime = 0;
                if (scrollToggleBtn) {
                    scrollToggleBtn.classList.add('active');
                    scrollToggleBtn.innerHTML = '<i class="fas fa-pause"></i> <span>रोकें</span>';
                }
                floatingBar.classList.add('visible');
                rafId = requestAnimationFrame(tickAutoScroll);
            }

            scrollToggleBtn?.addEventListener('click', () => {
                if (isAutoScrolling) stopAutoScroll();
                else startAutoScroll();
            });

            document.getElementById('autoScrollStopBtn')?.addEventListener('click', stopAutoScroll);

            // Pause auto-scroll gracefully if user manually interacts with wheel/touch
            window.addEventListener('wheel', () => { if (isAutoScrolling) stopAutoScroll(); }, { passive: true });
            window.addEventListener('touchstart', (e) => {
                if (isAutoScrolling && !e.target.closest('#autoScrollToggle') && !e.target.closest('#autoScrollFloating')) {
                    stopAutoScroll();
                }
            }, { passive: true });

            // Wire search filter
            const searchInput = document.getElementById('aartiSearchInput');
            if (searchInput) {
                searchInput.addEventListener('input', () => {
                    const q = searchInput.value.trim().toLowerCase();
                    container.querySelectorAll('.aarti-block').forEach(card => {
                        const match = !q || card.textContent.toLowerCase().includes(q);
                        card.style.display = match ? '' : 'none';
                    });
                });
            }

            // Wire font size control
            let fontScale = parseFloat(localStorage.getItem('aartiFontScale') || '1');
            function applyFontScale() {
                container.style.setProperty('--aarti-font-scale', fontScale);
                localStorage.setItem('aartiFontScale', String(fontScale));
            }
            applyFontScale();

            document.querySelectorAll('[data-font-action]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const act = btn.getAttribute('data-font-action');
                    if (act === 'inc') fontScale = Math.min(1.45, +(fontScale + 0.1).toFixed(2));
                    else if (act === 'dec') fontScale = Math.max(0.85, +(fontScale - 0.1).toFixed(2));
                    else fontScale = 1;
                    applyFontScale();
                });
            });

            if (typeof AOS !== 'undefined') AOS.refresh();
        } catch (err) {
            console.error(err);
            showFetchHelp(container, 'आरती सामग्री');
        }
    }

    // ============================================
    // 2. GALLERY PAGE + ENHANCED LIGHTBOX
    // ============================================
    let lightboxItems = [];
    let lightboxIndex = 0;

    function updateLightboxView() {
        const img = document.getElementById('lightboxImg');
        const caption = document.getElementById('lightboxCaption');
        const counter = document.getElementById('lightboxCounter');
        const item = lightboxItems[lightboxIndex];
        if (!item || !img || !caption) return;
        img.src = item.src;
        img.alt = item.caption || '';
        caption.textContent = item.caption || '';
        if (counter) {
            counter.textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;
        }
    }

    window.openGalleryLightbox = function (index) {
        const lightbox = document.getElementById('lightbox');
        if (!lightbox || !lightboxItems[index]) return;
        lightboxIndex = index;
        updateLightboxView();
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    window.stepLightbox = function (delta) {
        if (!lightboxItems.length) return;
        lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
        updateLightboxView();
    };

    async function loadGalleryPage() {
        const featuredHost = document.getElementById('galleryFeaturedGrid');
        const tabsHost = document.getElementById('galleryFilterTabs');
        const categoriesHost = document.getElementById('galleryCategoriesContainer');
        const wallpapersHost = document.getElementById('galleryWallpapersSection');
        if (!featuredHost || !categoriesHost) return;

        try {
            const res = await fetch('content/gallery.json' + CACHE_BUST);
            if (!res.ok) throw new Error('gallery.json missing');
            const data = await res.json();

            lightboxItems = [];

            // Featured 2x2 Grid
            featuredHost.innerHTML = (data.featured || []).map(item => {
                const idx = lightboxItems.push({ src: item.src, caption: item.caption || item.title }) - 1;
                return `
                    <div class="gallery-featured-card" data-lightbox-index="${idx}">
                        <div class="gallery-featured-media">
                            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || item.title)}" loading="eager"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'; this.closest('.gallery-featured-card').classList.add('is-placeholder');">
                            <div class="gallery-img-placeholder" style="display:none;">
                                <i class="fas fa-om"></i>
                                <span>शीघ्र उपलब्ध</span>
                            </div>
                        </div>
                        <div class="gallery-featured-info">
                            <h3>${escapeHtml(item.title)}</h3>
                        </div>
                    </div>
                `;
            }).join('');

            // Category Filter Tabs
            const categories = data.categories || [];
            if (tabsHost) {
                const tabsHtml = [
                    `<button type="button" class="gallery-tab active" data-filter="all"><i class="fas fa-th-large"></i> सभी</button>`,
                    ...categories.map(cat =>
                        `<button type="button" class="gallery-tab" data-filter="${escapeHtml(cat.id)}"><i class="${escapeHtml(cat.icon || 'fas fa-images')}"></i> ${escapeHtml(cat.title)}</button>`
                    ),
                    `<button type="button" class="gallery-tab" data-filter="wallpapers"><i class="fas fa-download"></i> वॉलपेपर</button>`
                ].join('');
                tabsHost.innerHTML = tabsHtml;
            }

            // Category Sections
            categoriesHost.innerHTML = categories.map(cat => {
                const photosHtml = (cat.photos || []).map(photo => {
                    const idx = lightboxItems.push({ src: photo.src, caption: photo.caption || cat.title }) - 1;
                    return `
                        <div class="gallery-photo-card" data-lightbox-index="${idx}">
                            <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.caption || cat.title)}" loading="lazy"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div class="gallery-img-placeholder" style="display:none;">
                                <i class="fas fa-image"></i>
                            </div>
                            <div class="gallery-photo-caption">${escapeHtml(photo.caption || '')}</div>
                        </div>
                    `;
                }).join('');

                return `
                    <div class="gallery-category" data-category="${escapeHtml(cat.id)}" data-aos="fade-up">
                        <div class="gallery-category-header">
                            <i class="${escapeHtml(cat.icon || 'fas fa-images')}"></i>
                            <h2>${escapeHtml(cat.title)}</h2>
                            <span class="gallery-count">${(cat.photos || []).length} फोटो</span>
                        </div>
                        <div class="gallery-photo-grid">${photosHtml}</div>
                    </div>
                `;
            }).join('');

            // Wallpapers Section
            if (wallpapersHost) {
                const wallpapers = data.wallpapers || [];
                const wpHtml = wallpapers.map(wp => `
                    <div class="wallpaper-card">
                        <img src="${escapeHtml(wp.src)}" alt="${escapeHtml(wp.title || 'Wallpaper')}" loading="lazy"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
                        <div class="wallpaper-placeholder"><i class="fas fa-image"></i></div>
                        <div class="wallpaper-info">
                            ${wp.title ? `<h4>${escapeHtml(wp.title)}</h4>` : ''}
                            <a href="${escapeHtml(wp.src)}" download class="download-btn">
                                <i class="fas fa-download"></i> डाउनलोड
                            </a>
                        </div>
                    </div>
                `).join('');

                wallpapersHost.innerHTML = `
                    <div class="gallery-category" data-category="wallpapers" data-aos="fade-up">
                        <div class="gallery-category-header">
                            <i class="fas fa-download"></i>
                            <h2>वॉलपेपर डाउनलोड</h2>
                            <span class="gallery-count">${wallpapers.length} वॉलपेपर</span>
                        </div>
                        <div class="wallpaper-grid">${wpHtml}</div>
                        <p class="wallpaper-note">
                            <i class="fas fa-info-circle"></i>
                            डाउनलोड बटन पर क्लिक करके वॉलपेपर डाउनलोड करें।
                        </p>
                    </div>
                `;
            }

            // Wire lightbox clicks (skip broken placeholder cards)
            document.querySelectorAll('[data-lightbox-index]').forEach(card => {
                card.addEventListener('click', () => {
                    if (card.classList.contains('is-placeholder')) return;
                    const idx = parseInt(card.getAttribute('data-lightbox-index'), 10);
                    window.openGalleryLightbox(idx);
                });
            });

            // Wire category filter tabs
            if (tabsHost) {
                tabsHost.querySelectorAll('.gallery-tab').forEach(tab => {
                    tab.addEventListener('click', () => {
                        tabsHost.querySelectorAll('.gallery-tab').forEach(t => t.classList.remove('active'));
                        tab.classList.add('active');
                        const filter = tab.getAttribute('data-filter');

                        document.querySelectorAll('.gallery-category[data-category]').forEach(sec => {
                            const cat = sec.getAttribute('data-category');
                            sec.style.display = (filter === 'all' || cat === filter) ? '' : 'none';
                        });

                        if (featuredHost) {
                            featuredHost.style.display = filter === 'all' ? '' : 'none';
                        }
                    });
                });
            }

            // Keyboard left/right navigation for lightbox
            document.addEventListener('keydown', (e) => {
                const lb = document.getElementById('lightbox');
                if (!lb || !lb.classList.contains('active')) return;
                if (e.key === 'ArrowRight') window.stepLightbox(1);
                if (e.key === 'ArrowLeft') window.stepLightbox(-1);
            });

            // Protect gallery images (not wallpapers)
            document.querySelectorAll('.gallery-photo-card img, .gallery-featured-card img').forEach(img => {
                img.addEventListener('contextmenu', e => e.preventDefault());
                img.addEventListener('dragstart', e => e.preventDefault());
            });

            if (typeof AOS !== 'undefined') AOS.refresh();
        } catch (err) {
            console.error(err);
            showFetchHelp(categoriesHost, 'गैलरी');
        }
    }

    // ============================================
    // 3. HOME PAGE (Darshan + Schedule Cards)
    // ============================================
    async function loadHomePageDynamic() {
        const darshanHost = document.getElementById('homeDarshanStack');
        const scheduleHost = document.getElementById('homeScheduleCards');

        if (scheduleHost && window.SiteConfigPromise) {
            try {
                const cfg = await window.SiteConfigPromise;
                if (cfg.timings && cfg.timings.length) {
                    scheduleHost.innerHTML = cfg.timings.map((t, i) => `
                        <div class="schedule-card" data-aos="fade-up" data-aos-delay="${(i + 1) * 100}">
                            <div class="card-icon-wrapper"><i class="${escapeHtml(t.icon)}"></i></div>
                            <h3 class="card-title">${escapeHtml(t.label)}</h3>
                            <div class="card-time"><i class="far fa-clock"></i><span>${escapeHtml(t.fullTime)}</span></div>
                            <p class="card-description">${escapeHtml(t.description)}</p>
                            <a href="${escapeHtml(t.link)}" class="card-btn">विवरण देखें <i class="fas fa-arrow-right"></i></a>
                        </div>
                    `).join('');
                }
            } catch (_) {}
        }

        if (darshanHost) {
            try {
                const res = await fetch('content/gallery.json' + CACHE_BUST);
                if (res.ok) {
                    const data = await res.json();
                    const items = data.homeDarshan || [];
                    if (items.length) {
                        darshanHost.innerHTML = items.map((item, i) => `
                            <div class="gallery-stack-card" data-aos="fade-up" data-aos-delay="${i * 150}">
                                <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || item.title)}" loading="lazy"
                                     onerror="this.style.display='none'; this.parentElement.querySelector('.gallery-stack-placeholder').style.display='flex'">
                                <div class="gallery-stack-placeholder"><i class="${escapeHtml(item.icon || 'fas fa-om')}"></i><span>${escapeHtml(item.title)}</span></div>
                                <div class="gallery-stack-info"><h3>${escapeHtml(item.title)}</h3></div>
                            </div>
                        `).join('');

                        darshanHost.querySelectorAll('img').forEach(img => {
                            img.addEventListener('contextmenu', e => e.preventDefault());
                            img.addEventListener('dragstart', e => e.preventDefault());
                        });
                    }
                }
            } catch (_) {}
        }

        if (typeof AOS !== 'undefined') AOS.refresh();
    }

    // ============================================
    // 4. BHAJAN PAGE
    // ============================================
    async function loadBhajanPage() {
        const host = document.getElementById('bhajanContainer');
        if (!host) return;
        try {
            const res = await fetch('content/bhajan.json' + CACHE_BUST);
            if (!res.ok) throw new Error('bhajan.json missing');
            const data = await res.json();

            host.innerHTML = (data.sections || []).map(sec => `
                <div class="bhajan-section" data-aos="fade-up">
                    <div class="bhajan-section-header"><h2>${escapeHtml(sec.title)}</h2></div>
                    <p class="bhajan-note">${escapeHtml(sec.note || '')}</p>
                    <div class="katha-grid">
                        ${(sec.items || []).map(item => `
                            <div class="katha-card">
                                <div class="katha-icon"><i class="${escapeHtml(item.icon || 'fas fa-music')}"></i></div>
                                <h3>${escapeHtml(item.title)}</h3>
                                <span class="katha-speaker">${escapeHtml(item.speaker || '')}</span>
                                <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener" class="katha-btn">
                                    <i class="fab fa-youtube"></i> YouTube पर सुनें
                                </a>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');

            if (typeof AOS !== 'undefined') AOS.refresh();
        } catch (err) {
            console.error(err);
            showFetchHelp(host, 'भजन एवं कथा संग्रह');
        }
    }

    // ============================================
    // 5. PARV PAGE
    // ============================================
    async function loadParvPage() {
        const host = document.getElementById('parvContainer');
        if (!host) return;
        try {
            const res = await fetch('content/parv.json' + CACHE_BUST);
            if (!res.ok) throw new Error('parv.json missing');
            const data = await res.json();

            host.innerHTML = (data.months || []).map(month => `
                <div class="parv-month" data-aos="fade-up">
                    <div class="parv-month-header"><h2>${escapeHtml(month.name)}</h2></div>
                    <div class="parv-list">
                        ${(month.items || []).map(item => `
                            <div class="parv-item">
                                <div class="parv-info">
                                    <h3>${escapeHtml(item.title)}</h3>
                                    <span class="parv-date">${escapeHtml(item.date)}</span>
                                </div>
                                <p class="parv-desc">${escapeHtml(item.desc)}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');

            if (typeof AOS !== 'undefined') AOS.refresh();
        } catch (err) {
            console.error(err);
            showFetchHelp(host, 'पर्व एवं त्योहार');
        }
    }

    // Auto-init based on page data attribute
    document.addEventListener('DOMContentLoaded', () => {
        const pageType = document.body.getAttribute('data-page');
        if (pageType === 'aarti-pratah') loadAartiPage('pratah');
        else if (pageType === 'aarti-sandhya') loadAartiPage('sandhya');
        else if (pageType === 'aarti-sangrah') loadAartiPage('sangrah');
        else if (pageType === 'gallery') loadGalleryPage();
        else if (pageType === 'home') loadHomePageDynamic();
        else if (pageType === 'bhajan') loadBhajanPage();
        else if (pageType === 'parv') loadParvPage();
    });
})();
