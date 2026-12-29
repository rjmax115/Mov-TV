
// ===== app.js — المنطق العام: الصفحة الرئيسية، البحث، الفلاتر، نافذة التفاصيل =====

const EMBED_BASE = "https://vidlink.pro/embed";
const $ = id => document.getElementById(id);
const TYPES = { movie: MOVIE, tv: TV };

// ---------- البيانات ----------
const ITEMS = [...MOVIE_ITEMS, ...TV_ITEMS]
  .filter(i => i.title || i.originalTitle)
  .map(i => ({
    ...i,
    id: String(i.id).trim(),
    key: i.type + ':' + String(i.id).trim(),
    title: i.title || i.originalTitle,
    genres: (i.genres || []).filter(Boolean),
  }));

// ---------- أدوات ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]));

const norm = s => String(s ?? '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f\u064b-\u065fـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .trim();

// ---------- اللغة / Language ----------
let LANG = (() => {
  try {
    return localStorage.getItem('lang');
  } catch(e) {
    return null;
  }
})() === 'en' ? 'en' : 'ar';

const rtl = () => LANG === 'ar';

const arPlural = new Intl.PluralRules('ar');

function arCount(n, forms) {
  const category = arPlural.select(n);
  return forms[category] ?? forms.other;
}

const I18N = {
  ar: {
    logo:'الأرشيف',
    title:'الأرشيف — مكتبة أفلام ومسلسلات',
    home:'الرئيسية',
    movies:'أفلام',
    series:'مسلسلات',
    movie:'فيلم',
    tv:'مسلسل',
    ph:'أفلام، مسلسلات، ممثلون…',
    search:'بحث',
    filter:'تصفية',
    clearAll:'مسح الكل',
    genre:'التصنيف',
    year:'السنة',
    actor:'الممثل',
    allGenres:'كل التصنيفات',
    allYears:'كل السنوات',
    allCast:'كل الممثلين',
    watch:'▶ المشاهدة',
    close:'إغلاق',
    langBtn:'EN',
    weekPick:'مُختار هذا الأسبوع',
    play:'▶ تشغيل',
    more:'ⓘ مزيد من المعلومات',
    topRated:'الأعلى تقييماً',
    prev:'السابق',
    next:'التالي',
    actors:'ممثلون',
    results:'النتائج',
    noRes:'لا توجد نتائج',
    noResHint:'جرّب كلمة أخرى أو خفّف الفلاتر.',
    genres:'الأنواع',
    cast:'طاقم التمثيل',
    season:'الموسم',
    episode:'الحلقة',

    titlesN:n => arCount(n, {
      zero:'لا عناوين',
      one:'عنوان واحد',
      two:'عنوانان',
      few:`${n} عناوين`,
      many:`${n} عنوانًا`,
      other:`${n} عنوان`
    }),

    castTip:n => `كل أعمال ${n}`,

    seasonsN:n => arCount(n, {
      zero:'لا مواسم',
      one:'موسم واحد',
      two:'موسمان',
      few:`${n} مواسم`,
      many:`${n} موسمًا`,
      other:`${n} موسم`
    }),

    episodesN:n => arCount(n, {
      zero:'لا حلقات',
      one:'حلقة واحدة',
      two:'حلقتان',
      few:`${n} حلقات`,
      many:`${n} حلقة`,
      other:`${n} حلقة`
    }),

    runtime:m => `${Math.floor(m/60)}س ${m%60}د`
  },

  en: {
    logo:'Archive',
    title:'Archive — Movies & TV Library',
    home:'Home',
    movies:'Movies',
    series:'TV Shows',
    movie:'Movie',
    tv:'TV Show',
    ph:'Movies, shows, actors…',
    search:'Search',
    filter:'Filters',
    clearAll:'Clear all',
    genre:'Genre',
    year:'Year',
    actor:'Actor',
    allGenres:'All genres',
    allYears:'All years',
    allCast:'All actors',
    watch:'▶ Watch',
    close:'Close',
    langBtn:'عربي',
    weekPick:'Pick of the week',
    play:'▶ Play',
    more:'ⓘ More info',
    topRated:'Top rated',
    prev:'Previous',
    next:'Next',
    actors:'Actors',
    results:'Results',
    noRes:'No results',
    noResHint:'Try another word or loosen the filters.',
    genres:'Genres',
    cast:'Cast',
    season:'Season',
    episode:'Episode',

    titlesN:n => `${n} ${n===1?'title':'titles'}`,
    castTip:n => `All titles with ${n}`,
    seasonsN:n => `${n} ${n===1?'season':'seasons'}`,
    episodesN:n => `${n} ${n===1?'episode':'episodes'}`,
    runtime:m => `${Math.floor(m/60)}h ${m%60}m`
  }
};

function t(k, ...a) {
  const v = I18N[LANG][k];
  return typeof v === 'function' ? v(...a) : v;
}

const typeLabel = x => t(x);

const GRADS = [
  "#0f2a3a,#123049",
  "#3a1414,#4a1c1c",
  "#123a2e,#155238",
  "#2a1030,#3a1440",
  "#1a2a3a,#213a52",
  "#3a2a10,#4a3814",
  "#3a1a2a,#4a2436",
  "#101c3a,#16244a"
];

const seedOf = v =>
  [...String(v)].reduce(
    (a, c) => (a * 31 + c.charCodeAt(0)) >>> 0,
    7
  );

const fallbackGradient = v =>
  `linear-gradient(160deg,${GRADS[seedOf(v) % GRADS.length]} 45%,#1c1a14)`;

// ---------- الصور ----------
function imgFallback(el, id) {
  if (!el) return;

  el.onerror = null;
  el.style.display = 'none';

  if (el.parentElement) {
    el.parentElement.style.background = fallbackGradient(id);
  }
}

// معالجة أخطاء الصور دون inline onerror
document.addEventListener('error', e => {
  const img = e.target;

  if (img instanceof HTMLImageElement && img.dataset.fallbackKey) {
    imgFallback(img, img.dataset.fallbackKey);
  }
}, true);

// ---------- الممثلون ----------
function getCast(id) {
  return castById.get(id) || null;
}

function validCastIds(item) {
  return [...new Set(castIds(item) || [])]
    .filter(id => {
      const person = getCast(id);
      return person && person.nametext;
    });
}

// ---------- فهرسة البحث ----------
ITEMS.forEach(i => {
  i._hay = norm([
    i.title,
    i.originalTitle,
    i.year,
    I18N.ar[i.type],
    I18N.en[i.type],
    ...i.genres,
    ...validCastIds(i).map(id => getCast(id).nametext)
  ].join(' '));
});

// ---------- الحالة ----------
const S = {
  q:'',
  type:'all',
  genre:'',
  year:'',
  cast:''
};

const RESET = {
  q:'',
  type:'all',
  genre:'',
  year:'',
  cast:''
};

const isActive = () =>
  S.q.trim() ||
  S.type !== 'all' ||
  S.genre ||
  S.year ||
  S.cast;

function filtered() {
  const tokens = norm(S.q).split(/\s+/).filter(Boolean);

  return ITEMS.filter(i =>
    (S.type === 'all' || i.type === S.type) &&
    (!S.genre || i.genres.includes(S.genre)) &&
    (!S.year || String(i.year) === S.year) &&
    (!S.cast || validCastIds(i).includes(S.cast)) &&
    tokens.every(token => i._hay.includes(token))
  );
}

// ---------- البطاقات والصفوف ----------
function card(item) {
  const img = item.poster
    ? `<img src="${esc(item.poster)}" alt="" loading="lazy" data-fallback-key="${esc(item.key)}">`
    : '';

  const bg = item.poster
    ? ''
    : `style="background:${fallbackGradient(item.key)}"`;

  return `<div class="card" data-open="${esc(item.key)}" tabindex="0" role="button">
    <div class="poster" ${bg}>
      ${img}
      <div class="poster-overlay"></div>
      <div class="kind-badge">${typeLabel(item.type)}</div>
      <div class="p-title">${esc(item.title)}</div>
      <div class="p-meta"><b>★ ${item.rating}</b> · ${item.year}</div>
    </div>
  </div>`;
}

function rail(title, list) {
  if (!list.length) return '';

  return `<section class="rail">
    <h2 class="rail-title">${esc(title)}</h2>
    <div class="rail-wrap">
      <button class="arrow" data-dir="prev" aria-label="${t('prev')}">${rtl() ? '›' : '‹'}</button>
      <div class="rail-row">${list.map(card).join('')}</div>
      <button class="arrow" data-dir="next" aria-label="${t('next')}">${rtl() ? '‹' : '›'}</button>
    </div>
  </section>`;
}

// ---------- البانر ----------
let heroTimer;
let heroIdx = 0;
let heroPaused = false;
let heroSlidesCache = null;

const HERO_MS = 10000;

function shuffle(a) {
  a = [...a];

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
}

function getHeroSlides() {
  if (heroSlidesCache) return heroSlidesCache;

  const byRating = [...ITEMS].sort(
    (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)
  );

  const pool = ITEMS.filter(i => (i.backdrop || '').trim());

  heroSlidesCache = pool.length
    ? shuffle(pool).slice(0, 4)
    : byRating.slice(0, 1);

  return heroSlidesCache;
}

function heroSlide(fi) {
  const bg = (fi.backdrop || '').trim()
    ? `<div class="hero-bg">
         <img src="${esc(fi.backdrop)}" alt="" data-fallback-key="${esc(fi.key)}">
       </div>`
    : `<div class="hero-bg" style="background:${fallbackGradient(fi.key)}"></div>`;

  return `<div class="hero-slide">
    ${bg}
    <div class="hero-content">
      <div class="hero-eyebrow">${typeLabel(fi.type)} · ${t('weekPick')}</div>
      <h2 class="hero-title">${esc(fi.title)}</h2>
      <div class="hero-meta">
        <span class="rate">★ ${fi.rating}</span>
        <span>${fi.year}</span>
        <span>${esc(fi.genres.slice(0, 3).join(' · '))}</span>
      </div>
      <p class="hero-desc">${esc(fi.overview)}</p>
      <div class="hero-btns">
        <button class="btn play" data-open="${esc(fi.key)}">${t('play')}</button>
        <button class="btn info" data-open="${esc(fi.key)}">${t('more')}</button>
      </div>
    </div>
  </div>`;
}

function heroGo(n) {
  const el = $('hero');
  if (!el) return;

  const sl = el.querySelectorAll('.hero-slide');
  if (!sl.length) return;

  heroIdx = ((n % sl.length) + sl.length) % sl.length;

  sl.forEach((x, i) => {
    x.classList.toggle('active', i === heroIdx);
    x.inert = i !== heroIdx;
  });

  el.querySelectorAll('.hero-dot').forEach((d, i) => {
    d.classList.toggle('on', i === heroIdx);
  });
}

function heroStart() {
  clearInterval(heroTimer);

  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  heroTimer = setInterval(() => {
    if (!document.hidden && !currentKey && !heroPaused) {
      heroGo(heroIdx + 1);
    }
  }, HERO_MS);
}

// ---------- الرئيسية ----------
function renderHome() {
  heroPaused = false;

  const byRating = [...ITEMS].sort(
    (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)
  );

  const slides = getHeroSlides();

  const byGenre = {};

  ITEMS.forEach(i => {
    i.genres.forEach(g => {
      (byGenre[g] = byGenre[g] || []).push(i);
    });
  });

  const genreRails = Object.entries(byGenre)
    .filter(([, l]) => l.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([g, l]) => rail(g, l))
    .join('');

  $('home').innerHTML = `
    <header class="hero" id="hero">
      ${slides.map(heroSlide).join('')}

      ${slides.length > 1 ? `
        <button class="hero-arrow" data-hero="prev" aria-label="${t('prev')}">${rtl() ? '›' : '‹'}</button>
        <button class="hero-arrow" data-hero="next" aria-label="${t('next')}">${rtl() ? '‹' : '›'}</button>
        <div class="hero-dots">
          ${slides.map((_, i) => `
            <button class="hero-dot" data-hero-dot="${i}" aria-label="${i + 1}"></button>
          `).join('')}
        </div>
      ` : ''}
    </header>

    ${rail(t('topRated'), byRating.slice(0, 10))}
    ${rail(t('movies'), ITEMS.filter(i => i.type === 'movie'))}
    ${rail(t('series'), ITEMS.filter(i => i.type === 'tv'))}
    ${genreRails}
  `;

  heroGo(0);
  heroStart();
}

// ---------- النتائج ----------
function renderResults() {
  const list = filtered();
  const q = norm(S.q).trim();

  const actors = q
    ? [...new Set(ITEMS.flatMap(validCastIds))]
        .map(getCast)
        .filter(p =>
          p &&
          p.nametext &&
          norm(p.nametext).includes(q) &&
          p.id !== S.cast
        )
        .slice(0, 10)
    : [];

  const chips = actors.length
    ? `<div class="section-count" style="margin-bottom:8px">${t('actors')}</div>
       <div class="chips">
         ${actors.map(p => `
           <div class="chip" data-cast="${esc(p.id)}">
             ${avatarHtml(p)}
             <span>${esc(p.nametext)}</span>
           </div>
         `).join('')}
       </div>`
    : '';

  const selectedCast = S.cast ? getCast(S.cast) : null;

  const title = selectedCast
    ? selectedCast.nametext
    : S.type === 'movie'
      ? t('movies')
      : S.type === 'tv'
        ? t('series')
        : t('results');

  $('results').innerHTML = `
    <div class="section-head">
      <h2 class="section-title">${esc(title)}</h2>
      <div class="section-count">${t('titlesN', list.length)}</div>
    </div>

    ${chips}

    ${list.length
      ? `<div class="grid">${list.map(card).join('')}</div>`
      : `<div class="empty"><b>${t('noRes')}</b>${t('noResHint')}</div>`
    }
  `;
}

function render() {
  const active = isActive();

  if (active) clearInterval(heroTimer);

  $('home').hidden = !!active;
  $('results').hidden = !active;

  active ? renderResults() : renderHome();

  syncControls();
}

// ---------- عناصر التحكم ----------
function fillSelect(el, placeholder, opts) {
  el.innerHTML =
    `<option value="">${placeholder}</option>` +
    opts.map(([v, l]) =>
      `<option value="${esc(v)}">${esc(l)}</option>`
    ).join('');
}

function buildFilters() {
  fillSelect(
    $('fGenre'),
    t('allGenres'),
    [...new Set(ITEMS.flatMap(i => i.genres))]
      .sort()
      .map(g => [g, g])
  );

  fillSelect(
    $('fYear'),
    t('allYears'),
    [...new Set(ITEMS.map(i => i.year))]
      .sort((a, b) => b - a)
      .map(y => [String(y), String(y)])
  );

  fillSelect(
    $('fCast'),
    t('allCast'),
    [...new Set(ITEMS.flatMap(validCastIds))]
      .map(getCast)
      .filter(p => p && p.nametext)
      .sort((a, b) => a.nametext.localeCompare(b.nametext))
      .map(p => [p.id, p.nametext])
  );
}

function syncControls() {
  if ($('q').value !== S.q) $('q').value = S.q;

  $('qClear').hidden = !S.q;

  $('fGenre').value = S.genre;
  $('fYear').value = S.year;
  $('fCast').value = S.cast;

  ['fGenre', 'fYear', 'fCast'].forEach(id => {
    $(id).classList.toggle('set', !!$(id).value);
  });

  document.querySelectorAll('#typeSeg button').forEach(b => {
    b.classList.toggle('on', b.dataset.type === S.type);
  });

  const f = !!(S.genre || S.year || S.cast);

  $('filterBtn').classList.toggle('on', f);
  $('fReset').hidden = !f;

  if (S.q) $('search').classList.add('open');
}

// ---------- تحديث الحالة ----------
let timer;

function setState(patch) {
  clearTimeout(timer);

  Object.assign(S, patch);

  render();
  window.scrollTo(0, 0);
}

// ---------- أحداث البحث والفلاتر ----------
$('q').addEventListener('input', e => {
  clearTimeout(timer);

  const value = e.target.value;

  timer = setTimeout(() => {
    setState({ q: value });
  }, 150);
});

$('q').addEventListener('blur', () => {
  if (!$('q').value) $('search').classList.remove('open');
});

$('searchBtn').onclick = () => {
  $('search').classList.add('open');
  $('q').focus();
};

$('qClear').onclick = () => {
  clearTimeout(timer);
  setState({ q:'' });
  $('q').focus();
};

$('typeSeg').onclick = e => {
  const b = e.target.closest('button');

  if (b) setState({ type: b.dataset.type });
};

$('filterBtn').onclick = () => {
  const h = $('toolbar').hidden = !$('toolbar').hidden;
  $('filterBtn').setAttribute('aria-expanded', String(!h));
};

$('fGenre').onchange = e => setState({ genre: e.target.value });
$('fYear').onchange = e => setState({ year: e.target.value });
$('fCast').onchange = e => setState({ cast: e.target.value });

$('fReset').onclick = () => {
  setState({ genre:'', year:'', cast:'' });
};

$('logo').onclick = e => {
  e.preventDefault();
  closeDetail();
  setState(RESET);
};

window.addEventListener('scroll', () => {
  $('nav').classList.toggle('solid', scrollY > 30);
}, { passive:true });

// ---------- نافذة التفاصيل ----------
let currentKey = null;
let lastFocusedElement = null;
let inertElements = [];
let detailHistoryActive = false;

function setBackgroundInert(active) {
  if (active) {
    inertElements = [];

    let root = $('detail');

    while (root.parentElement && root.parentElement !== document.body) {
      root = root.parentElement;
    }

    [...document.body.children].forEach(el => {
      if (el === root) return;

      inertElements.push({
        el,
        inert: el.inert
      });

      el.inert = true;
    });

  } else {
    inertElements.forEach(({ el, inert }) => {
      el.inert = inert;
    });

    inertElements = [];
  }
}

function fillDetail(item) {
  const T = TYPES[item.type];

  const img = item.poster
    ? `<img src="${esc(item.poster)}" alt="" data-fallback-key="${esc(item.key)}">`
    : '';

  const genres = item.genres
    .map(g => `<button class="pill" data-genre="${esc(g)}">${esc(g)}</button>`)
    .join('');

  $('detailInfo').innerHTML = `
    <div class="detail-poster" ${item.poster
      ? ''
      : `style="background:${fallbackGradient(item.key)}"`
    }>
      ${img}
      <div class="poster-overlay"></div>
      <div class="p-title">${esc(item.title)}</div>
    </div>

    <div class="detail-info">
      <div class="detail-title">${esc(item.title)}</div>

      ${item.originalTitle && item.originalTitle !== item.title
        ? `<div class="detail-original">${esc(item.originalTitle)}</div>`
        : ''
      }

      <div class="detail-meta">
        <span class="rating-badge">★ ${item.rating}</span>
        <button class="pill" data-year="${esc(item.year)}">${item.year}</button>
        <span class="pill">${typeLabel(item.type)}</span>
        ${T.pills(item)}
      </div>

      <div class="detail-desc">${esc(item.overview)}</div>

      <div class="detail-extra">
        <b>${t('genres')}:</b> ${genres || '—'}
      </div>
    </div>
  `;

  renderCast(item);
}

function openDetail(key) {
  const item = ITEMS.find(i => i.key === key);
  if (!item) return;

  if (currentKey === key) return;

  if (currentKey) closeDetail();

  lastFocusedElement = document.activeElement;
  currentKey = key;

  fillDetail(item);

  TYPES[item.type].setupPlayer(
    item,
    $('epSelect'),
    $('videoPlayer')
  );

  $('detail').style.display = 'block';
  $('detail').scrollTop = 0;

  document.body.style.overflow = 'hidden';

  setBackgroundInert(true);

  // إضافة سجل للتفاصيل حتى يعمل زر الرجوع
  history.pushState(
    { ...(history.state || {}), archiveDetail:true },
    '',
    '#detail'
  );

  detailHistoryActive = true;

  $('backBtn').focus({ preventScroll:true });
}

function closeDetail(fromPopState = false) {
  if ($('detail').style.display !== 'block') return false;

  $('detail').style.display = 'none';

  currentKey = null;

  $('videoPlayer').src = '';

  document.body.style.overflow = '';

  setBackgroundInert(false);

  // استعادة التركيز إلى العنصر الذي فتح النافذة
  if (
    lastFocusedElement &&
    lastFocusedElement.isConnected &&
    !lastFocusedElement.inert
  ) {
    lastFocusedElement.focus({ preventScroll:true });
  }

  lastFocusedElement = null;

  if (!fromPopState && detailHistoryActive) {
    detailHistoryActive = false;
    history.back();
  } else {
    detailHistoryActive = false;
  }

  return true;
}

$('backBtn').onclick = () => closeDetail();

$('detail').addEventListener('click', e => {
  if (e.target === $('detail')) closeDetail();
});

// زر الرجوع في المتصفح والهاتف
window.addEventListener('popstate', () => {
  if (currentKey) {
    closeDetail(true);
  }
});

// ---------- لوحة المفاتيح ----------
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeDetail();
  }

  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target.matches('.card')
  ) {
    e.preventDefault();
    e.target.click();
  }
});

// ---------- أحداث موحّدة ----------
document.addEventListener('click', e => {
  const heroTarget = e.target.closest('[data-hero],[data-hero-dot]');

  if (heroTarget) {
    heroGo(
      heroTarget.dataset.heroDot !== undefined
        ? +heroTarget.dataset.heroDot
        : heroIdx + (heroTarget.dataset.hero === 'next' ? 1 : -1)
    );

    heroStart();
    return;
  }

  const arrow = e.target.closest('.arrow');

  if (arrow) {
    const row = arrow.parentElement.querySelector('.rail-row');

    row.scrollBy({
      left: (
        arrow.dataset.dir === 'next'
          ? (rtl() ? -1 : 1)
          : (rtl() ? 1 : -1)
      ) * row.clientWidth * .85,

      behavior:'smooth'
    });

    return;
  }

  const target = e.target.closest(
    '[data-open],[data-cast],[data-genre],[data-year]'
  );

  if (!target) return;

  if (target.dataset.open) {
    return openDetail(target.dataset.open);
  }

  closeDetail();

  if (target.dataset.cast) {
    setState({ ...RESET, cast: target.dataset.cast });
  }

  if (target.dataset.genre) {
    setState({ ...RESET, genre: target.dataset.genre });
  }

  if (target.dataset.year) {
    setState({ ...RESET, year: target.dataset.year });
  }
});

// ---------- اللمس: البانر ----------
let touchX = null;

$('home').addEventListener('touchstart', e => {
  touchX = e.target.closest('.hero')
    ? e.touches[0].clientX
    : null;
}, { passive:true });

$('home').addEventListener('touchend', e => {
  if (touchX === null) return;

  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;

  if (Math.abs(dx) > 50) {
    heroGo(
      heroIdx + (
        (rtl() ? dx > 0 : dx < 0) ? 1 : -1
      )
    );

    heroStart();
  }
});

$('home').addEventListener('mouseover', e => {
  heroPaused = !!e.target.closest('.hero');
});

$('home').addEventListener('mouseleave', () => {
  heroPaused = false;
});

// ---------- تبديل اللغة ----------
function applyStatic() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = rtl() ? 'rtl' : 'ltr';

  document.title = t('title');

  document.querySelectorAll('[data-i18n]').forEach(e => {
    e.textContent = t(e.dataset.i18n);
  });

  document.querySelectorAll('[data-i18n-ph]').forEach(e => {
    e.placeholder = t(e.dataset.i18nPh);
  });

  document.querySelectorAll('[data-i18n-aria]').forEach(e => {
    e.setAttribute('aria-label', t(e.dataset.i18nAria));
  });
}

function setLang(l) {
  if (l !== 'ar' && l !== 'en') return;

  LANG = l;

  try {
    localStorage.setItem('lang', l);
  } catch(e) {}

  applyStatic();
  buildFilters();
  render();

  if (currentKey) {
    const item = ITEMS.find(i => i.key === currentKey);

    if (item) fillDetail(item);

    ['season', 'episode'].forEach(k => {
      document.querySelectorAll(`#${k}Select option`).forEach(o => {
        o.textContent = `${t(k)} ${o.value}`;
      });
    });

    document.querySelectorAll('#epSelect select').forEach((s, i) => {
      s.setAttribute('aria-label', t(i ? 'episode' : 'season'));
    });
  }
}

$('langBtn').onclick = () => {
  setLang(rtl() ? 'en' : 'ar');
};

// ---------- التشغيل الأول ----------
applyStatic();
buildFilters();
render();
