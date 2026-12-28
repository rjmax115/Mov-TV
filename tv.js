// ===== tv.js — المسلسلات =====
// episodes: مصفوفة، كل رقم = عدد حلقات موسم (الطول = عدد المواسم)
const TV_ITEMS = [
  { id:273240, type:"tv", title:"Off Campus", originalTitle:"", year:2026, rating:7.8,
    episodes:[8],
    poster:"https://m.media-amazon.com/images/M/MV5BMDA0NzAzNDktYjBiOS00ZjFjLThhZTYtNzlkMDMzOTgxZTk5XkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg",
    backdrop:"https://m.media-amazon.com/images/S/pv-target-images/8027fe1fcc5cba00727b0332335ffa165a7b87b4979dbd72e07009300217a69c._UR1920,1080_CLs%7C1920,1080%7C/G/bundle/BottomRightCardGradient16x9.png,/G/01/digital/video/merch/subs/benefit-id/m-r/Prime/logos/channels-logo-white.png%7C0,0,1920,1080+0,0,1920,1080+1578,847,263,156_kvf21cb47db8d34aa971cd86f57a65cf8d_SX624_FMjpg_.jpg",
    genres:["Feel-Good Romance","Romantic Comedy","Drama","Romance","Sport"],
    overview:"A college-set romantic drama chronicling the unexpected love story between a music student and the university's star hockey player, exploring themes of love and the complexities of adulthood through deep friendships and enduring bonds.",
    cast:["nm8855592","nm10155944","nm3100933","nm9822646","nm4470278"] },

  { id:226637, type:"tv", title:"High Potential", originalTitle:"", year:2024, rating:7.5,
    episodes:[13, 18],   // تحقق من أعداد الحلقات الفعلية
    poster:"https://m.media-amazon.com/images/M/MV5BY2E2NzFiMTctYTE1MS00ZWEwLWFhMzctYzA0ODE1NDVmYzZiXkEyXkFqcGc@._V1_.jpg", backdrop:"",
    genres:["Comedy","Crime","Drama"],
    overview:"Morgan is a single mom with an exceptional mind, whose unconventional knack for solving crimes leads to an unusual and unstoppable partnership with a by-the-book seasoned detective.",
    cast:["nm0647698","nm0839326","nm4124560","nm2727714","nm8165151","nm13185378","nm0721332","nm0956526"] },

  { id:117581, type:"tv", title:"Ginny & Georgia", originalTitle:"", year:2021, rating:7.5,
    episodes:[10, 10, 10],
    poster:"https://m.media-amazon.com/images/M/MV5BNGY4NjYzYTYtMDhjYy00MmQ2LTkwNDktNzUxMGNkMDI5MmZhXkEyXkFqcGc@._V1_.jpg", backdrop:"",
    genres:["Coming Of Age","Teen Comedy","Comedy","Drama"],
    overview:"Angsty 15-year-old Ginny Miller often feels more mature than her 30-year-old mother, the irresistible and dynamic Georgia Miller.",
    cast:["nm3526370","nm7228705","nm9798289","nm6595038","nm2741235"] },
  // ملاحظة: العنصر id:7 كان فارغاً بالكامل فتمت إزالته — أعد إضافته عند توفر بياناته
  { id:1408, type:"tv", title:"House", originalTitle:"House M.D.", year:2004, rating:8.7,
    episodes:[22, 24, 24, 16, 24, 21, 23, 23],   // تحقق من أعداد الحلقات الفعلية
    poster:"https://m.media-amazon.com/images/M/MV5BMjgxYjAwNmMtYTAwZC00YmQxLWJlOTMtMWM0NGJmNDE0YmI2XkEyXkFqcGc@.jpg", backdrop:"",
    genres:["Dark Comedy","Medical Drama","Psychological Drama","Drama"],
    overview:"Using a crack team of doctors and his wits, an antisocial maverick doctor specializing in diagnostic medicine does whatever it takes to solve puzzling cases that come his way.",
    cast:["nm0647698","nm0839326","nm4124560","nm2727714","nm8165151","nm13185378","nm0721332","nm0956526"] },

  { id:5920, type:"tv", title:"The Mentalist", originalTitle:"The Mentalist", year:2008, rating:8.2,
    episodes:[23, 23, 24, 24, 22, 22, 13],
    poster:"https://m.media-amazon.com/images/M/MV5BMTQ5OTgzOTczM15BMl5BanBnXkFtZTcwMDM2OTY4MQ@@._V1_.jpg", backdrop:"",
    genres:["Whodunnit","Mystery","Thriller"],
    overview:"Sophie O'Neil moves to deep East Texas and succumbs to socialite Margo's charms. Her life is soon consumed by obsession, seduction, and murder.",
    cast:["nm0048932","nm0000677","nm1085727","nm1466859","nm1119462","nm2172512","nm0241870","nm0309461","nm0254712","nm0935721"] },

  { id:"tt2232345", type:"tv", title:"The Mentalist", originalTitle:"The Mentalist", year:2008, rating:8.2,
    episodes:[23, 23, 24, 24, 22, 22, 13],
    poster:"https://m.media-amazon.com/images/M/MV5BMTQ5OTgzOTczM15BMl5BanBnXkFtZTcwMDM2OTY4MQ@@._V1_.jpg", backdrop:"",
    genres:["Whodunnit","Mystery","Thriller"],
    overview:"Sophie O'Neil moves to deep East Texas and succumbs to socialite Margo's charms. Her life is soon consumed by obsession, seduction, and murder.",
    cast:["nm0048932","nm0000677","nm1085727","nm1466859","nm1119462","nm2172512","nm0241870","nm0309461","nm0254712","nm0935721"] },

  { id:"tt1587669", type:"tv", title:"T", originalTitle:"The ", year:2008, rating:8.2,
    episodes:[23, 23, 24, 24, 22, 22, 13],
    poster:"https://m.media-amazon.com/images/M/@@._V1_.jpg", backdrop:"",
    genres:["Whodunnit","Mystery","Thriller"],
    overview:"Sophie O'Neil moves to deep East Texas and succumbs to socialite Margo's charms. Her life is soon consumed by obsession, seduction, and murder.",
    cast:["nm0048932","nm0000677","nm1085727","nm1466859","nm1119462","nm2172512","nm0241870","nm0309461","nm0254712","nm0935721"] },

];

// منطق خاص بالمسلسلات: الموسم/الحلقة + رابط المشاهدة
const TV = {
  embedUrl: (item, s, e) => `${EMBED_BASE}/tv/${item.id}/${s}/${e}?skin=netflix&color=ffa500`,

  pills(item){
    const eps = item.episodes || [];
    const total = eps.reduce((a, b) => a + b, 0);
    return `<span class="pill">${eps.length} مواسم</span><span class="pill">${total} حلقة</span>`;
  },

  setupPlayer(item, selectEl, player){
    const eps = item.episodes?.length ? item.episodes : [1];
    const opts = (n, label) => Array.from({length:n}, (_, i) => `<option value="${i+1}">${label} ${i+1}</option>`).join('');
    selectEl.innerHTML = `<select id="seasonSelect" aria-label="الموسم">${opts(eps.length, 'الموسم')}</select>
                          <select id="episodeSelect" aria-label="الحلقة">${opts(eps[0], 'الحلقة')}</select>`;
    const s = document.getElementById('seasonSelect'), e = document.getElementById('episodeSelect');
    const update = () => { player.src = TV.embedUrl(item, s.value, e.value); };
    s.onchange = () => { e.innerHTML = opts(eps[s.value - 1], 'الحلقة'); update(); };  // الحلقات تتبع الموسم
    e.onchange = update;
    update();
  }
};
