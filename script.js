// ============================================
// Initialize on Page Load
// ============================================
window.addEventListener('load', () => {
    createParticles();
    playShankhOnHome();
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 650,
            easing: 'ease-out-cubic',
            once: true,
            offset: 30,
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

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });
}

function updateThemeIcon(theme) {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('i');
    if (icon) {
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// ============================================
// Mobile Menu with Overlay
// ============================================
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

const overlay = document.createElement('div');
overlay.className = 'nav-overlay';
document.body.appendChild(overlay);

let scrollPosition = 0;

function openMenu() {
    scrollPosition = window.scrollY;

    hamburger.classList.add('active');
    navMenu.classList.add('active');
    overlay.classList.add('active');

    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollPosition}px`;
    document.body.style.width = '100%';
    document.body.classList.add('menu-open');

    navMenu.scrollTop = 0;
}

function closeMenu() {
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
    overlay.classList.remove('active');

    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.classList.remove('menu-open');

    window.scrollTo(0, scrollPosition);
}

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
// Header Scroll Effect
// ============================================
const header = document.getElementById('header');
if (header) {
    window.addEventListener('scroll', () => {
        header.classList.toggle('scrolled', window.scrollY > 40);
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
    if (!container) return;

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
// Shankh / Welcome Sound on Every Home (index.html) Load
// Place 'shankh.mp3' in the root folder to activate automatically.
// ============================================
async function playShankhOnHome() {
    if (document.body.getAttribute('data-page') !== 'home') return;

    let audioFile = 'shankh.mp3';
    try {
        if (window.SiteConfigPromise) {
            const cfg = await window.SiteConfigPromise;
            if (cfg && cfg.temple && cfg.temple.welcomeAudio) {
                audioFile = cfg.temple.welcomeAudio;
            }
        }
    } catch (_) {}

    if (!audioFile) return;

    const shankhAudio = new Audio(audioFile);
    shankhAudio.volume = 0.55;
    let audioMissing = false;
    let played = false;

    shankhAudio.addEventListener('error', () => {
        audioMissing = true;
    });

    function cleanupListeners() {
        document.removeEventListener('click', playOnInteraction);
        document.removeEventListener('touchstart', playOnInteraction);
        document.removeEventListener('keydown', playOnInteraction);
    }

    function playOnInteraction() {
        if (played || audioMissing) {
            cleanupListeners();
            return;
        }
        played = true;
        shankhAudio.play().catch(() => {});
        cleanupListeners();
    }

    shankhAudio.play().then(() => {
        played = true;
    }).catch(() => {
        // If browser blocks autoplay before user interaction, trigger on first tap/click
        document.addEventListener('click', playOnInteraction, { once: true });
        document.addEventListener('touchstart', playOnInteraction, { once: true });
        document.addEventListener('keydown', playOnInteraction, { once: true });
    });
}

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

document.getElementById('lightbox')?.addEventListener('click', function (e) {
    if (e.target === this) {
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
