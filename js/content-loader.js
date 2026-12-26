// ============================================
// Dynamic Content Loader (Aarti .txt/.docx, Gallery, Bhajan, Parv, Home)
// Shree Ram Janki Mandir, Khedi, Khandwa
// ============================================

(function () {
    const CACHE_BUST = '?v=' + Date.now();
    const fetchTextCache = new Map();
    const fetchJsonCache = new Map();
    let mammothPromise = null;
    let lightboxKeyBound = false;

    async function cachedFetchText(url) {
        if (fetchTextCache.has(url)) return fetchTextCache.get(url);
        const res = await fetch(url + CACHE_BUST);
        if (!res.ok) throw new Error('Failed: ' + url);
        const txt = await res.text();
        fetchTextCache.set(url, txt);
        return txt;
    }

    async function cachedFetchJson(url) {
        if (fetchJsonCache.has(url)) return fetchJsonCache.get(url);
        const res = await fetch(url + CACHE_BUST);
        if (!res.ok) throw new Error('Failed: ' + url);
        const data = await res.json();
        fetchJsonCache.set(url, data);
        return data;
    }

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
    const PAGE_META = {
        pratah: {
            heading: 'प्रातः आरती',
            subtitle: 'प्रतिदिन सुबह 5:00 बजे',
            url: 'https://shreeramjanki.vercel.app/pratahaarti.html'
        },
        sandhya: {
            heading: 'संध्या आरती',
            subtitle: 'प्रतिदिन शाम 7:30 - 8:00 बजे',
            url: 'https://shreeramjanki.vercel.app/sandhya.html'
        },
        sangrah: {
            heading: 'आरती संग्रह',
            subtitle: 'विभिन्न देवी-देवताओं की आरतियाँ',
            url: 'https://shreeramjanki.vercel.app/aartisangrah.html'
        }
    };

    let currentPrintContext = null;
    let printEventsBound = false;

    function renderPrintSheetHtml(blocks, meta) {
        const blocksHtml = blocks.map(block => {
            const versesHtml = block.verses.map(v => {
                const cls = v.style === 'highlight' ? 'print-verse-group print-highlight'
                    : v.style === 'bold' ? 'print-verse-group print-bold'
                    : 'print-verse-group';
                const linesHtml = v.lines.map(l => `<p class="print-verse-line">${escapeHtml(l)}</p>`).join('');
                return `<div class="${cls}">${linesHtml}</div>`;
            }).join('');

            return `
                <section class="print-aarti-block">
                    <div class="print-aarti-title"><h2>${escapeHtml(block.title)}</h2></div>
                    <div class="print-aarti-verses">${versesHtml}</div>
                </section>
            `;
        }).join('');

        return `
            <div class="print-sheet-frame">
                <header class="print-header">
                    <p class="print-invocation">॥ जय श्री सीताराम ॥</p>
                    <div class="print-brand-row">
                        <img src="gallery/applogo.png" alt="ॐ" class="print-logo">
                        <div>
                            <h1 class="print-temple-name">श्री राम जानकी मंदिर</h1>
                            <p class="print-temple-loc">खेड़ी, खण्डवा (मध्य प्रदेश)</p>
                        </div>
                    </div>
                    <div class="print-divider"></div>
                    <div class="print-doc-meta">
                        <span class="print-doc-badge">${escapeHtml(meta.heading)}</span>
                        ${meta.subtitle ? `<span class="print-doc-sub">${escapeHtml(meta.subtitle)}</span>` : ''}
                    </div>
                </header>
                <div class="print-body">${blocksHtml}</div>
                <footer class="print-footer">
                    <p class="print-footer-chant">🙏 ‼️ जय श्री सीताराम ‼️ 🙏</p>
                    <p class="print-footer-url">श्री राम जानकी मंदिर, खेड़ी (खण्डवा) • https://shreeramjanki.vercel.app/</p>
                </footer>
            </div>
        `;
    }

    function ensurePrintSheetEl() {
        let el = document.getElementById('aartiPrintSheet');
        if (!el) {
            el = document.createElement('div');
            el.id = 'aartiPrintSheet';
            el.className = 'aarti-print-sheet';
            el.setAttribute('aria-hidden', 'true');
            document.body.appendChild(el);
        }
        return el;
    }

    function triggerAartiPrint(blocks, meta) {
        const sheet = ensurePrintSheetEl();
        sheet.innerHTML = renderPrintSheetHtml(blocks, meta);

        // Temporarily force light theme attributes during print so even Dark Mode users get crisp light paper print
        const htmlEl = document.documentElement;
        const prevTheme = htmlEl.getAttribute('data-theme') || 'light';
        const prevScheme = htmlEl.style.colorScheme;
        const prevBg = htmlEl.style.backgroundColor;

        htmlEl.setAttribute('data-theme', 'light');
        htmlEl.style.colorScheme = 'light';
        htmlEl.style.backgroundColor = '#FFFFFF';
        document.body.classList.add('printing-aarti');

        const restore = () => {
            htmlEl.setAttribute('data-theme', prevTheme);
            htmlEl.style.colorScheme = prevScheme;
            htmlEl.style.backgroundColor = prevBg;
            document.body.classList.remove('printing-aarti');
            window.removeEventListener('afterprint', restore);
        };
        window.addEventListener('afterprint', restore);

        setTimeout(() => {
            window.print();
            // Safety restore if browser does not fire afterprint
            setTimeout(restore, 800);
        }, 60);
    }

    function buildSingleAartiWhatsAppUrl(block, pageUrl, anchorId) {
        const plainLyrics = block.verses.map(v => v.lines.join('\n')).join('\n\n');
        const link = `${pageUrl}#${anchorId}`;
        const fullMsg = `🙏 *${block.title}* 🙏\n\n${plainLyrics}\n\n— श्री राम जानकी मंदिर, खेड़ी (खण्डवा)\n${link}`;

        // Keep URL safely within mobile WhatsApp/browser limits
        if (encodeURIComponent(fullMsg).length <= 5800) {
            return `https://wa.me/?text=${encodeURIComponent(fullMsg)}`;
        }

        const previewLyrics = block.verses.slice(0, 3).map(v => v.lines.join('\n')).join('\n\n');
        const shortMsg = `🙏 *${block.title}* 🙏\n\n${previewLyrics}\n\n...\n📖 पूरी आरती यहाँ पढ़ें:\n${link}\n\n— श्री राम जानकी मंदिर, खेड़ी (खण्डवा)`;
        return `https://wa.me/?text=${encodeURIComponent(shortMsg)}`;
    }

    function buildCollectionWhatsAppUrl(blocks, meta) {
        const titlesList = blocks.map((b, i) => `${i + 1}. ${b.title.replace(/!/g, '').trim()}`).join('\n');
        const msg = `🙏 *${meta.heading} — श्री राम जानकी मंदिर, खेड़ी (खण्डवा)* 🙏\n🕒 ${meta.subtitle}\n\n✨ शामिल आरतियाँ एवं स्तुतियाँ:\n${titlesList}\n\n📖 पूरी ${meta.heading} यहाँ पढ़ें:\n${meta.url}`;
        return `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }

    async function loadAartiPage(pageKey) {
        const container = document.getElementById('aartiContainer');
        const toolbarHost = document.getElementById('aartiToolbar');
        if (!container) return;

        const meta = PAGE_META[pageKey] || PAGE_META.sangrah;
        const isPerAartiActions = pageKey === 'sangrah';

        try {
            const manifest = await cachedFetchJson('content/aarti/manifest.json');
            const fileList = manifest[pageKey] || [];

            const allBlocks = [];
            for (const filePath of fileList) {
                if (filePath.toLowerCase().endsWith('.docx')) {
                    const docxBlocks = await parseAartiDocx(filePath);
                    allBlocks.push(...docxBlocks);
                } else {
                    try {
                        const raw = await cachedFetchText(filePath);
                        allBlocks.push(...parseAartiText(raw));
                    } catch (_) {}
                }
            }

            if (allBlocks.length === 0) {
                container.innerHTML = '<div class="content-error-box"><p>अभी कोई आरती उपलब्ध नहीं है।</p></div>';
                return;
            }

            // Store for Ctrl+P native print support
            currentPrintContext = { blocks: allBlocks, meta };
            if (!printEventsBound) {
                printEventsBound = true;
                window.addEventListener('beforeprint', () => {
                    if (currentPrintContext && !document.body.classList.contains('printing-aarti')) {
                        const sheet = ensurePrintSheetEl();
                        sheet.innerHTML = renderPrintSheetHtml(currentPrintContext.blocks, currentPrintContext.meta);
                    }
                });
            }

            // Build Toolbar: Search + (Page-level Print & WhatsApp for Pratah/Sandhya ONLY) + Quick Jump Pills
            if (toolbarHost) {
                const pillsHtml = allBlocks.map((b, i) => {
                    const cleanLabel = b.title.replace(/!/g, '').trim();
                    return `<a href="#${slugify(b.title, i)}" class="aarti-jump-pill">${escapeHtml(cleanLabel)}</a>`;
                }).join('');

                const pageActionsHtml = !isPerAartiActions ? `
                    <div class="aarti-block-actions aarti-toolbar-actions">
                        <button type="button" class="aarti-action-btn aarti-print-btn" id="pagePrintBtn">
                            <i class="fas fa-print"></i> <span>प्रिंट करें</span>
                        </button>
                        <a href="${buildCollectionWhatsAppUrl(allBlocks, meta)}" target="_blank" rel="noopener" class="aarti-action-btn aarti-whatsapp-btn">
                            <i class="fab fa-whatsapp"></i> <span>WhatsApp शेयर</span>
                        </a>
                    </div>
                ` : '';

                toolbarHost.innerHTML = `
                    <div class="aarti-controls">
                        <div class="aarti-controls-top">
                            <div class="aarti-search-wrap">
                                <i class="fas fa-search"></i>
                                <input type="search" id="aartiSearchInput" placeholder="आरती खोजें..." aria-label="आरती खोजें">
                            </div>
                            ${pageActionsHtml}
                        </div>
                        ${allBlocks.length > 1 ? `<div class="aarti-jump-list">${pillsHtml}</div>` : ''}
                    </div>
                `;

                const pagePrintBtn = document.getElementById('pagePrintBtn');
                if (pagePrintBtn) {
                    pagePrintBtn.addEventListener('click', () => triggerAartiPrint(allBlocks, meta));
                }
            }

            // Render Aarti Blocks (Per-Aarti Print & WhatsApp ONLY on Aarti Sangrah)
            container.innerHTML = allBlocks.map((block, idx) => {
                const versesHtml = block.verses.map(v => {
                    const cls = v.style === 'highlight' ? 'verse-group highlight'
                        : v.style === 'bold' ? 'verse-group bold-group'
                        : 'verse-group';
                    const linesHtml = v.lines.map(l => `<p class="verse-line">${escapeHtml(l)}</p>`).join('');
                    return `<div class="${cls}">${linesHtml}</div>`;
                }).join('');

                const anchorId = slugify(block.title, idx);
                const blockActionsHtml = isPerAartiActions ? `
                    <div class="aarti-block-actions">
                        <button type="button" class="aarti-action-btn aarti-print-btn" data-print-index="${idx}">
                            <i class="fas fa-print"></i> <span>प्रिंट करें</span>
                        </button>
                        <a href="${buildSingleAartiWhatsAppUrl(block, meta.url, anchorId)}" target="_blank" rel="noopener" class="aarti-action-btn aarti-whatsapp-btn">
                            <i class="fab fa-whatsapp"></i> <span>WhatsApp शेयर</span>
                        </a>
                    </div>
                ` : '';

                return `
                    <article class="aarti-block" id="${anchorId}" data-search="${escapeHtml(block.title.toLowerCase())}">
                        <div class="aarti-block-header">
                            <h2>${escapeHtml(block.title)}</h2>
                            ${blockActionsHtml}
                        </div>
                        <div class="aarti-verses">${versesHtml}</div>
                    </article>
                `;
            }).join('');

            // Wire Per-Aarti Print Buttons (Aarti Sangrah)
            if (isPerAartiActions) {
                container.querySelectorAll('[data-print-index]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const idx = parseInt(btn.getAttribute('data-print-index'), 10);
                        const block = allBlocks[idx];
                        if (!block) return;
                        triggerAartiPrint([block], {
                            heading: 'आरती संग्रह',
                            subtitle: block.title.replace(/!/g, '').trim(),
                            url: meta.url
                        });
                    });
                });
            }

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
            const data = await cachedFetchJson('content/gallery.json');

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

            // Keyboard left/right navigation for lightbox (bind once)
            if (!lightboxKeyBound) {
                lightboxKeyBound = true;
                document.addEventListener('keydown', (e) => {
                    const lb = document.getElementById('lightbox');
                    if (!lb || !lb.classList.contains('active')) return;
                    if (e.key === 'ArrowRight') window.stepLightbox(1);
                    if (e.key === 'ArrowLeft') window.stepLightbox(-1);
                });
            }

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
                const data = await cachedFetchJson('content/gallery.json');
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
            const data = await cachedFetchJson('content/bhajan.json');

            host.innerHTML = (data.sections || []).map(sec => `
                <div class="bhajan-section">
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
            const data = await cachedFetchJson('content/parv.json');

            host.innerHTML = (data.months || []).map(month => `
                <div class="parv-month">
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

    // Auto-init & re-entrant hook for seamless tab navigation
    function initCurrentPage() {
        const pageType = document.body.getAttribute('data-page');
        if (pageType === 'aarti-pratah') return loadAartiPage('pratah');
        if (pageType === 'aarti-sandhya') return loadAartiPage('sandhya');
        if (pageType === 'aarti-sangrah') return loadAartiPage('sangrah');
        if (pageType === 'gallery') return loadGalleryPage();
        if (pageType === 'home') return loadHomePageDynamic();
        if (pageType === 'bhajan') return loadBhajanPage();
        if (pageType === 'parv') return loadParvPage();
        return Promise.resolve();
    }

    window.initMandirPage = initCurrentPage;
    document.addEventListener('DOMContentLoaded', initCurrentPage);
})();
