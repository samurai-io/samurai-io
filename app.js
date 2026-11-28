const toast = document.querySelector('.toast');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
let toastTimer;

function announce(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

const filterButtons = [...document.querySelectorAll('.filter-chip')];
const projectCards = [...document.querySelectorAll('.project-card')];
const filterAnimations = new Map();
let activeFilter = 'all';

function showOrHideCard(card, shouldHide) {
  filterAnimations.get(card)?.cancel();
  filterAnimations.delete(card);
  if (prefersReducedMotion || typeof card.animate !== 'function') {
    card.hidden = shouldHide;
    return;
  }
  if (shouldHide === card.hidden) return;
  if (shouldHide) {
    const animation = card.animate(
      [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(10px) scale(.97)' }],
      { duration: 180, easing: 'ease-in', fill: 'both' }
    );
    filterAnimations.set(card, animation);
    animation.onfinish = () => {
      if (activeFilter !== 'all' && !card.dataset.category.split(' ').includes(activeFilter)) card.hidden = true;
      animation.cancel();
      filterAnimations.delete(card);
    };
  } else {
    card.hidden = false;
    const animation = card.animate(
      [{ opacity: 0, transform: 'translateY(12px) scale(.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
      { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
    );
    filterAnimations.set(card, animation);
    animation.onfinish = () => {
      animation.cancel();
      filterAnimations.delete(card);
    };
  }
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    projectCards.forEach((card) => {
      const shouldHide = activeFilter !== 'all' && !card.dataset.category.split(' ').includes(activeFilter);
      showOrHideCard(card, shouldHide);
    });
  });
});

const copyButton = document.querySelector('.copy-email');
copyButton.addEventListener('click', async () => {
  const email = copyButton.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    announce('Email address copied');
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav-links');
menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  navigation.classList.toggle('open', !isOpen);
});
navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open navigation');
}));

document.querySelector('#year').textContent = new Date().getFullYear();

const progressFill = document.querySelector('.reading-progress span');
let progressFrame = 0;
function updateReadingProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  progressFill.style.transform = `scaleX(${Math.max(0, Math.min(progress, 1))})`;
  progressFrame = 0;
}
window.addEventListener('scroll', () => {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateReadingProgress);
}, { passive: true });
window.addEventListener('resize', updateReadingProgress, { passive: true });
updateReadingProgress();

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
  const motionItems = document.querySelectorAll('.hero-copy, .hero-portrait, .signal-card, .stamp-card, .section-head, .project-card, .approach-intro, .blade-card, .profile-card, .status-card, .contact-panel');
  const motionObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -28px 0px' });
  motionItems.forEach((item, index) => {
    item.classList.add('motion-reveal');
    item.style.setProperty('--motion-index', String(index % 4));
    motionObserver.observe(item);
  });
}

if (canHover && !prefersReducedMotion) {
  const spotlight = document.createElement('div');
  spotlight.className = 'cursor-spotlight';
  spotlight.setAttribute('aria-hidden', 'true');
  document.body.append(spotlight);
  let pointerFrame = 0;
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      spotlight.style.setProperty('--spot-x', `${pointerX}px`);
      spotlight.style.setProperty('--spot-y', `${pointerY}px`);
      pointerFrame = 0;
    });
  }, { passive: true });

  document.querySelectorAll('.project-card, .blade-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty('--tilt-x', `${((x - 0.5) * 5).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${((0.5 - y) * 5).toFixed(2)}deg`);
      card.style.setProperty('--shine-x', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--shine-y', `${(y * 100).toFixed(1)}%`);
      card.classList.add('tilt-active');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilt-active');
      ['--tilt-x', '--tilt-y', '--shine-x', '--shine-y'].forEach((property) => card.style.removeProperty(property));
    });
  });

  const portrait = document.querySelector('.hero-portrait');
  portrait.addEventListener('pointermove', (event) => {
    const bounds = portrait.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    portrait.style.setProperty('--parallax-x', `${(-x * 10).toFixed(1)}px`);
    portrait.style.setProperty('--parallax-y', `${(-y * 8).toFixed(1)}px`);
    portrait.classList.add('parallax-active');
  });
  portrait.addEventListener('pointerleave', () => {
    portrait.classList.remove('parallax-active');
    portrait.style.removeProperty('--parallax-x');
    portrait.style.removeProperty('--parallax-y');
  });
}


const intro = document.querySelector('#cinematic-intro');
const introSkip = document.querySelector('#skip-intro');
const introEnter = document.querySelector('#enter-profile');
introEnter.tabIndex = -1;
const replayIntroButton = document.querySelector('#replay-intro');
const siteShell = document.querySelector('.site-shell');
const introStorageKey = 'sanjay-cinematic-intro-seen';
let introTimer;
let introCloseTimer;

function closeIntro() {
  if (!intro.classList.contains('is-playing')) return;
  clearTimeout(introTimer);
  intro.classList.add('is-ending');
  intro.setAttribute('aria-hidden', 'true');
  intro.setAttribute('aria-modal', 'false');
  document.body.classList.remove('intro-active');
  siteShell.inert = false;
  introEnter.tabIndex = -1;
  const exitDelay = prefersReducedMotion ? 0 : 850;
  clearTimeout(introCloseTimer);
  introCloseTimer = setTimeout(() => {
    intro.classList.remove('is-playing', 'is-ending');
    intro.hidden = true;
    document.querySelector('#hero-title').focus({ preventScroll: true });
  }, exitDelay);
}

function openIntro() {
  clearTimeout(introTimer);
  clearTimeout(introCloseTimer);
  intro.hidden = false;
  intro.classList.remove('is-playing', 'is-ending');
  intro.setAttribute('aria-hidden', 'false');
  intro.setAttribute('aria-modal', 'true');
  siteShell.inert = true;
  document.body.classList.add('intro-active');
  introEnter.tabIndex = prefersReducedMotion ? 0 : -1;
  void intro.offsetWidth;
  intro.classList.add('is-playing');
  introSkip.focus({ preventScroll: true });
  try { sessionStorage.setItem(introStorageKey, '1'); } catch { /* Storage can be unavailable for local files. */ }
  introTimer = setTimeout(closeIntro, prefersReducedMotion ? 4000 : 7200);
}

introSkip.addEventListener('click', closeIntro);
introEnter.addEventListener('click', closeIntro);
replayIntroButton.addEventListener('click', openIntro);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeIntro();
  } else if (event.key === 'Tab') {
    const focusables = introEnter.tabIndex === 0 ? [introSkip, introEnter] : [introSkip];
    if (focusables.length === 1) {
      event.preventDefault();
      introSkip.focus();
      return;
    }
    if (event.shiftKey && document.activeElement === focusables[0]) {
      event.preventDefault();
      focusables[1].focus();
    } else if (!event.shiftKey && document.activeElement === focusables[1]) {
      event.preventDefault();
      focusables[0].focus();
    }
  }
});
introEnter.addEventListener('animationend', (event) => {
  if (event.animationName === 'introElementIn' && intro.classList.contains('is-playing')) introEnter.tabIndex = 0;
});

let introAlreadySeen = false;
try { introAlreadySeen = sessionStorage.getItem(introStorageKey) === '1'; } catch { /* Storage can be unavailable for local files. */ }
if (!prefersReducedMotion && !introAlreadySeen) openIntro();
