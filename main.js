const header = document.querySelector('.topbar');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.site-nav');
const navLinks = [...navigation.querySelectorAll('a')];
const mobileLayout = matchMedia('(max-width: 700px)');
const desktopStory = matchMedia('(min-width: 861px) and (min-height: 570px)');
const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}

header.classList.add('has-menu');
menu.hidden = false;
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !mobileLayout.matches) return;

  const destination = document.querySelector(link.hash);
  destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
  setMenu(false);
});
mobileLayout.addEventListener('change', () => setMenu(false));

const trackedSections = navLinks.map((link) => document.querySelector(link.hash));
const contactTarget = document.querySelector('#contact');
const hero = document.querySelector('[data-hero-media]');
const story = document.querySelector('[data-scroll-story]');
const storyVisual = story.querySelector('.story-visual');
const stage = story.querySelector('.story-copy');
const inkText = document.querySelector('[data-ink]');
const revealItems = document.querySelectorAll('[data-reveal]');

let inkWords = [];
let activeLink = -1;
let scheduled = false;
let revealObserver;
const limit = (value) => Math.min(1, Math.max(0, value));

function updateNavigation() {
  const navThreshold = innerHeight * 0.27;
  const activeSection = trackedSections.findLastIndex((section) => section.getBoundingClientRect().top <= navThreshold);
  const nextLink = contactTarget.getBoundingClientRect().top <= navThreshold ? -1 : activeSection;
  if (activeLink === nextLink) return;

  navLinks[activeLink]?.removeAttribute('aria-current');
  navLinks[nextLink]?.setAttribute('aria-current', 'location');
  activeLink = nextLink;
}

function updateScroll() {
  scheduled = false;
  updateNavigation();
  if (!motionPreference.matches) return;

  if (desktopStory.matches && scrollY < hero.offsetHeight) {
    const progress = limit(scrollY / hero.offsetHeight);
    hero.style.setProperty('--hero-scale', 1.01 + progress * 0.13);
    hero.style.setProperty('--hero-shift', `${progress * 3}%`);
  }

  if (story.classList.contains('story-enhanced')) {
    const bounds = stage.getBoundingClientRect();
    if (bounds.top < innerHeight && bounds.bottom > 0) {
      const headerOffset = header.offsetHeight + 22;
      const progress = limit((headerOffset - bounds.top) / Math.max(1, bounds.height - storyVisual.offsetHeight));
      const dissolve = limit((progress - 0.29) / 0.45);
      story.style.setProperty('--chair-scale', 1 + progress * 0.14);
      story.style.setProperty('--runway-opacity', dissolve * dissolve * (3 - 2 * dissolve));
      story.style.setProperty('--runway-scale', 1.1 - progress * 0.1);
      story.style.setProperty('--story-progress', Math.max(0.02, progress));
    }
  }

  const titleBounds = inkText.getBoundingClientRect();
  if (titleBounds.top < innerHeight && titleBounds.bottom > 0) {
    const progress = limit((innerHeight * 0.87 - titleBounds.top) / (titleBounds.height + innerHeight * 0.1));
    inkWords.forEach((word, index) => {
      const weight = limit(progress * (inkWords.length + 2) - index);
      word.style.setProperty('--word-opacity', 0.64 + weight * 0.36);
    });
  }
}

function requestScrollUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScroll);
}

function setMotion() {
  const enabled = motionPreference.matches;
  story.classList.toggle('story-enhanced', enabled && desktopStory.matches);
  if (!enabled || !desktopStory.matches) {
    hero.style.removeProperty('--hero-scale');
    hero.style.removeProperty('--hero-shift');
  }
  if (!enabled) {
    inkWords.forEach((word) => word.style.removeProperty('--word-opacity'));
    revealObserver?.disconnect();
    revealItems.forEach((element) => element.classList.remove('entering'));
    requestScrollUpdate();
    return;
  }

  if (!inkWords.length) {
    const words = inkText.textContent.split(' ');
    const fragment = document.createDocumentFragment();
    inkWords = words.map((word, index) => {
      const span = document.createElement('span');
      span.className = 'ink-word';
      span.textContent = word;
      if (index > 0) fragment.append(' ');
      fragment.append(span);
      return span;
    });
    inkText.replaceChildren(fragment);
  }

  if ('IntersectionObserver' in window) {
    revealObserver?.disconnect();
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add('entering');
        observer.unobserve(target);
      });
    }, { threshold: 0.15 });
    revealItems.forEach((element) => {
      if (element.getBoundingClientRect().top > innerHeight * 0.86) revealObserver.observe(element);
    });
  }
  requestScrollUpdate();
}

addEventListener('scroll', requestScrollUpdate, { passive: true });
addEventListener('resize', requestScrollUpdate, { passive: true });
desktopStory.addEventListener('change', setMotion);
motionPreference.addEventListener('change', setMotion);
document.fonts.ready.then(requestScrollUpdate);
setMotion();
