// ============================================
// Initialize on DOM Ready & Page Load
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    createParticles();
    playShankhOnHome();
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 500,
            easing: 'ease-out-cubic',
            once: true,
            offset: 20,
            disable: false
        });
    }
});

// ============================================
// Dark Mode Toggle
// ============================================
const themeToggle = document.getElementById('themeToggle');
const htmlElement = document.documentElement;

const savedTheme = localStorage.getItem('theme') || 'light';
htmlElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);
updateStatusBarColor(savedTheme);

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        updateStatusBarColor(newTheme);
    });
}

function updateThemeIcon(theme) {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('i');
    if (icon) {
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
}

function updateStatusBarColor(theme) {
    const barColor = theme === 'dark' ? '#09090B' : '#FFFFFF';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', barColor);
    }
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
        metaScheme.setAttribute('content', theme);
    }
    document.documentElement.style.colorScheme = theme;
    document.documentElement.style.backgroundColor = barColor;
}

// ============================================
// Mobile Menu with Overlay
// ============================================
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

const overlay = document.createElement('div');
overlay.className = 'nav-overlay';
document.body.appendChild(overlay);

function openMenu() {
    const sh = document.getElementById('site-header');
    if (sh) sh.classList.remove('header-hidden');

    hamburger.classList.add('active');
    navMenu.classList.add('active');
    overlay.classList.add('active');

    document.documentElement.classList.add('menu-open');
    document.body.classList.add('menu-open');

    navMenu.scrollTop = 0;
}

function closeMenu() {
    if (!hamburger || !navMenu || !navMenu.classList.contains('active')) return;
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
    overlay.classList.remove('active');

    document.documentElement.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
}

window.closeMobileMenu = closeMenu;

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        if (navMenu.classList.contains('active')) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    overlay.addEventListener('click', closeMenu);

    navMenu.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) {
            closeMenu();
        }
    });

    document.addEventListener('touchmove', function (e) {
        if (document.body.classList.contains('menu-open')) {
            if (!navMenu.contains(e.target)) {
                e.preventDefault();
            }
        }
    }, { passive: false });
}

// ============================================
// Header Scroll Effect & Smart Auto-Hide on Scroll Down / Reveal on Scroll Up
// ============================================
const siteHeader = document.getElementById('site-header');
const header = document.getElementById('header');
if (header || siteHeader) {
    let lastScrollY = window.scrollY;
    window.addEventListener('scroll', () => {
        const currentY = window.scrollY;
        if (header) {
            header.classList.toggle('scrolled', currentY > 40);
        }
        if (siteHeader) {
            if (currentY <= 70 || document.body.classList.contains('menu-open')) {
                siteHeader.classList.remove('header-hidden');
            } else if (currentY > lastScrollY + 8 && currentY > 85) {
                siteHeader.classList.add('header-hidden');
            } else if (currentY < lastScrollY - 6) {
                siteHeader.classList.remove('header-hidden');
            }
        }
        lastScrollY = currentY < 0 ? 0 : currentY;
    }, { passive: true });
}

// ============================================
// Back to Top Button
// ============================================
const backToTopBtn = document.getElementById('backToTop');
if (backToTopBtn) {
    window.addEventListener('scroll', () => {
        backToTopBtn.classList.toggle('visible', window.scrollY > 500);
    }, { passive: true });

    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ============================================
// Smooth Scrolling for Anchor Links (delegated)
// ============================================
document.addEventListener('click', function (e) {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;

    const targetElement = document.querySelector(targetId);
    if (targetElement) {
        e.preventDefault();
        const offset = 85;
        const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
    }
});

// ============================================
// Golden Floating Particles (Home Hero)
// ============================================
function createParticles() {
    const container = document.getElementById('particles');
    if (!container || container.childElementCount > 0) return;

    for (let i = 0; i < 26; i++) {
        const particle = document.createElement('div');
        const size = Math.random() * 5 + 2.5;
        const isGold = i % 3 === 0;
        particle.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            background: ${isGold ? 'rgba(255, 224, 130, 0.65)' : `rgba(255, 255, 255, ${Math.random() * 0.4 + 0.15})`};
            box-shadow: ${isGold ? '0 0 8px rgba(255, 214, 102, 0.7)' : 'none'};
            border-radius: 50%;
            left: ${Math.random() * 100}%;
            top: ${Math.random() * 100}%;
            animation: floatParticle ${Math.random() * 7 + 7}s ${Math.random() * 4}s infinite ease-in-out;
            pointer-events: none;
        `;
        container.appendChild(particle);
    }
}

const particleKeyframes = document.createElement('style');
particleKeyframes.textContent = `
    @keyframes floatParticle {
        0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.25; }
        25% { transform: translate(12px, -22px) scale(1.45); opacity: 0.75; }
        50% { transform: translate(-8px, -40px) scale(1); opacity: 0.35; }
        75% { transform: translate(-16px, -14px) scale(1.25); opacity: 0.6; }
    }
`;
document.head.appendChild(particleKeyframes);

// ============================================
// Shankh / Welcome Sound ONLY on Home (index.html)
// Synchronous Audio preloading + safe gesture unlock fallback
// ============================================
const shankhAudio = new Audio('shankh.mp3');
shankhAudio.preload = 'auto';
shankhAudio.volume = 0.65;
let shankhMissing = false;
let shankhWaitingUnlock = false;

shankhAudio.addEventListener('error', () => {
    shankhMissing = true;
});

function removeShankhUnlockListeners() {
    shankhWaitingUnlock = false;
    document.removeEventListener('click', tryUnlockShankh);
    document.removeEventListener('touchend', tryUnlockShankh);
    document.removeEventListener('keydown', tryUnlockShankh);
}

function tryUnlockShankh(e) {
    if (shankhMissing) {
        removeShankhUnlockListeners();
        return;
    }
    // Only play if still on Home page and user didn't tap a link leaving Home
    if (document.body.getAttribute('data-page') !== 'home') {
        removeShankhUnlockListeners();
        return;
    }
    const navLink = e && e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (navLink) {
        const href = navLink.getAttribute('href') || '';
        if (href && href !== '/' && href !== 'index.html' && !href.startsWith('#')) {
            removeShankhUnlockListeners();
            return;
        }
    }
    shankhAudio.currentTime = 0;
    const p = shankhAudio.play();
    if (p && typeof p.then === 'function') {
        p.then(() => {
            removeShankhUnlockListeners();
        }).catch(() => {
            // Keep listeners armed until a valid user activation gesture succeeds
        });
    } else {
        removeShankhUnlockListeners();
    }
}

function playShankhOnHome() {
    if (document.body.getAttribute('data-page') !== 'home') {
        removeShankhUnlockListeners();
        return;
    }
    if (shankhMissing) return;

    shankhAudio.currentTime = 0;
    const p = shankhAudio.play();
    if (p && typeof p.then === 'function') {
        p.then(() => {
            removeShankhUnlockListeners();
        }).catch(() => {
            // Browser blocked sound before user interaction — arm valid gesture listeners
            if (!shankhWaitingUnlock) {
                shankhWaitingUnlock = true;
                document.addEventListener('click', tryUnlockShankh);
                document.addEventListener('touchend', tryUnlockShankh);
                document.addEventListener('keydown', tryUnlockShankh);
            }
        });
    }
}

window.initHomeParticles = createParticles;
window.playShankhOnHome = playShankhOnHome;

// ============================================
// Gallery Lightbox Controls
// ============================================
function openLightbox(imgSrc, caption) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');

    if (lightbox && lightboxImg && lightboxCaption) {
        lightbox.classList.add('active');
        lightboxImg.src = imgSrc;
        lightboxCaption.textContent = caption;
        document.body.style.overflow = 'hidden';
    }
}

function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }
}

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeLightbox();
    }
});

document.addEventListener('click', function (e) {
    const lb = document.getElementById('lightbox');
    if (lb && e.target === lb) {
        closeLightbox();
    }
});

// ============================================
// Image Protection (for static gallery images)
// ============================================
document.addEventListener('DOMContentLoaded', function () {
    const protectedImages = document.querySelectorAll('.gallery-photo-card img, .gallery-featured-card img, .gallery-stack-card img');
    protectedImages.forEach(img => {
        img.addEventListener('contextmenu', e => e.preventDefault());
        img.addEventListener('dragstart', e => e.preventDefault());
    });
});
