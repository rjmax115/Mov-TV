// dataset is loaded via a <script type="module"> in index.html (not here),
// which sets window.dataset before this script runs. Module scripts execute
// in document order, so this is reliable as long as that script tag stays
// before app.js's <script> tag in index.html.
const dataset = window.dataset;
if (!Array.isArray(dataset)) {
  console.error('dataset is missing — make sure Models.js is imported before app.js in index.html.');
}

// ---------- Live status (fetched from an API instead of a static LIVE.js) ----------

// TODO: replace with your real info endpoint. ((ID)) is substituted per model.
const INFO_API_URL = 'https://stripchat.com/api/front/v2/models/((ID))/cam';

function getInfoUrl(id) {
  return INFO_API_URL.replace('((ID))', encodeURIComponent(id));
}

// Extracts just the lightweight bits the feed/list need to render
// (username, avatar, status, favorited count, goal) from a full
// info-API response — same response used by openInfoDrawer, just a
// smaller projection of it so the feed can show a live preview too.
function extractStreamMeta(data) {
  const user = data?.user?.user;
  if (!user) return null;
  return {
    username: user.username || '',
    avatarUrl: user.avatarUrl || '',
    status: user.status || '',
    favoritedCount: user.favoritedCount ?? 0,
    age: user.age ?? null,
    goal: data?.cam?.goal || null,
  };
}

// Lazily fetches + caches lightweight metadata for one stream id.
// Concurrent calls for the same id share the same in-flight request.
// Actually performs the network fetch + parsing for one stream's meta,
// always hitting the API regardless of cache state. Concurrent calls for
// the same id (whether from ensureMetaLoaded or a periodic refresh) share
// the same in-flight request.
function fetchMetaFromApi(id) {
  if (state.metaPromises[id]) return state.metaPromises[id];

  const promise = (async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(getInfoUrl(id), { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`Info API responded with ${res.status}`);
      const data = await res.json();
      const meta = extractStreamMeta(data);
      if (meta) state.streamMeta[id] = meta;
      return meta;
    } catch (err) {
      console.error(`Failed to load meta for stream ${id}:`, err);
      return null;
    } finally {
      delete state.metaPromises[id];
    }
  })();

  state.metaPromises[id] = promise;
  return promise;
}

// Cache-first: only hits the network the first time a given id is needed.
function ensureMetaLoaded(id) {
  if (state.streamMeta[id]) return Promise.resolve(state.streamMeta[id]);
  return fetchMetaFromApi(id);
}

// Always hits the network, overwriting the cached value on success — used
// by the periodic refresh of the currently visible stream(s) below.
function refreshMetaForId(id) {
  return fetchMetaFromApi(id);
}

// TODO: replace with your real endpoints (must return the same JSON shape).
const LIVE_API_URLS = [
  'https://stripchat.com/api/front/models/snapshots?primaryTag=girls',
  'https://stripchat.com/api/front/models/snapshots?primaryTag=trans',
];
// How often to re-check which streams are currently live.
const LIVE_POLL_INTERVAL_MS = 15000;
// How often to refresh status/goal/favoritedCount for the currently
// visible stream(s) only (not the whole dataset) — data like the goal
// bar changes live, so it shouldn't stay frozen at its first-load value.
const META_POLL_INTERVAL_MS = 15000;

let liveNowData = { snapshots: {} };

// Confirmed API shape:
//   { "snapshots": { "<streamId>": <timestamp>, "<streamId>": <timestamp>, ... } }
// isStreamLive() only checks key existence, so the timestamp value itself
// isn't used — a stream is considered live simply if its id is a key here.
// A flat array (["<id1>", "<id2>", ...]) is also supported as a fallback,
// in case the API's shape ever changes.
function normalizeLiveData(json) {
  if (json && typeof json === 'object' && typeof json.snapshots === 'object' && json.snapshots !== null) {
    return json;
  }
  if (Array.isArray(json)) {
    const snapshots = {};
    json.forEach(id => { snapshots[String(id)] = true; });
    return { snapshots };
  }
  console.warn('Unrecognized live-status API shape, ignoring response:', json);
  return { snapshots: {} };
}

async function fetchOneLiveSource(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000); // avoid hanging forever
  try {
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!res.ok) throw new Error(`${url} responded with ${res.status}`);
    const json = await res.json();
    return normalizeLiveData(json);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchLiveNowData() {
  const results = await Promise.allSettled(LIVE_API_URLS.map(fetchOneLiveSource));

  const mergedSnapshots = {};
  let atLeastOneSucceeded = false;

  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      atLeastOneSucceeded = true;
      Object.assign(mergedSnapshots, result.value.snapshots);
    } else {
      console.error(`Failed to fetch live status from ${LIVE_API_URLS[i]}:`, result.reason);
    }
  });

  if (!atLeastOneSucceeded) return false;

  liveNowData = { snapshots: mergedSnapshots };

  // All snapshot values are the same batch timestamp in practice, so just
  // grab the first one and use it everywhere a poster URL is built.
  const firstValue = Object.values(mergedSnapshots)[0];
  if (firstValue !== undefined) state.globalSnapshotValue = firstValue;

  return true;
}

// Lightweight update: only toggles the LIVE badge / dot indicators in the
// DOM that already exists, without rebuilding the feed or restarting any
// video that is currently playing.
function refreshLiveIndicatorsOnly() {
  document.querySelectorAll('.slide').forEach(slide => {
    const idx = parseInt(slide.dataset.index, 10);
    const item = state.currentFilteredDataset[idx];
    if (!item) return;

    const isLive = isStreamLive(item.id);
    const avatarWrapper = slide.querySelector('.feed-avatar-wrapper');
    if (!avatarWrapper) return;

    const existingBadge = avatarWrapper.querySelector('.feed-live-badge');
    if (isLive && !existingBadge) {
      avatarWrapper.insertAdjacentHTML('beforeend', '<span class="feed-live-badge">LIVE</span>');
    } else if (!isLive && existingBadge) {
      existingBadge.remove();
    }
  });

  renderStreamList(); // cheap: rebuilds only list rows, no video/HLS involved
}

function sameFilteredIds(a, b) {
  if (a.length !== b.length) return false;
  return a.every((item, i) => item.id === b[i].id);
}

const FILTER_UPDATE_COUNTDOWN_SECONDS = 5;

function showFilterUpdateToast(secondsLeft) {
  let toast = document.getElementById('filterUpdateToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'filterUpdateToast';
    toast.className = 'filter-update-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = `Updating list in ${secondsLeft}…`;
}

function hideFilterUpdateToast() {
  document.getElementById('filterUpdateToast')?.remove();
}

// Starts (or no-ops if already running) a visible countdown, used ONLY when
// the stream the user is CURRENTLY watching is the one that dropped out of
// the "Live Only" filter — not for any other stream leaving the list (those
// are deferred silently via state.pendingListUpdate instead, no countdown).
// Two ways it can resolve:
//  1. The countdown reaches 0 while the user is still on that same stream
//     -> lift the freeze and apply the update then.
//  2. The user scrolls to a different stream before it reaches 0
//     -> apply immediately at that natural transition point instead
//        (see the IntersectionObserver callback in setupObserver()).
// Either way, LIVE badges/goal/heart keep patching live in the meantime —
// only the list's membership (which streams are shown at all) is deferred.
function scheduleCurrentStreamDropoutCountdown() {
  if (state.filterUpdateCountdownTimer) return; // already counting down

  let secondsLeft = FILTER_UPDATE_COUNTDOWN_SECONDS;
  showFilterUpdateToast(secondsLeft);

  state.filterUpdateCountdownTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      clearPendingFilterUpdates();
      refreshViewsPreservingPosition();
    } else {
      showFilterUpdateToast(secondsLeft);
    }
  }, 1000);
}

// Clears both kinds of pending update at once: the visible countdown (if the
// user's own current stream dropped out) and the silent flag (if some other
// stream's membership changed instead).
function clearPendingFilterUpdates() {
  if (state.filterUpdateCountdownTimer) {
    clearInterval(state.filterUpdateCountdownTimer);
    state.filterUpdateCountdownTimer = null;
  }
  hideFilterUpdateToast();
  state.pendingListUpdate = false;
}

async function pollLiveStatus() {
  const fetchedOk = await fetchLiveNowData();
  if (!fetchedOk) return;

  updateNavLiveCount();

  if (state.isLiveOnlyFilterActive) {
    const newFiltered = computeFilteredDataset();
    if (!sameFilteredIds(newFiltered, state.currentFilteredDataset)) {
      const currentStreamStillPresent = newFiltered.some(item => item.id === state.currentVisibleItemId);

      if (state.currentVisibleItemId !== null && !currentStreamStillPresent) {
        // The stream the user is actively watching is the one that dropped
        // out — that specifically needs a heads-up before pulling it away.
        scheduleCurrentStreamDropoutCountdown();
      } else {
        // Some other stream's membership changed; the user's own viewing
        // is unaffected, so just defer silently — no countdown, no toast.
        state.pendingListUpdate = true;
      }
    }
  }

  // Badges/goal/heart patch in place regardless of any pending list-membership
  // update above — those are safe to keep live even while membership is frozen.
  refreshLiveIndicatorsOnly();
}

// ---------- SVG Icon Definitions ----------
const listIcon = `<svg viewBox="0 0 100 100"><path fill="currentColor" stroke="null" d="M.658 44.518h98.684v10.964H.658V44.518zm0 32.894h98.684v10.965H.658V77.412zm0-65.789h98.684v10.965H.658V11.623z" fill-rule="evenodd"></path></svg>`;
const volumeIcon = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;
const muteIcon = `<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`;
const settingsIcon = `<svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>`;
const fullscreenIcon = `<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>`;
const filterFIcon = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="m50 24.1c14.3 0 26 11.6 26 25.9 0 13.2-9.8 24-22.5 25.7v5.7h5.5v5.5h-5.5v5.5h-6.8v-5.5h-5.5v-5.5h5.5v-5.7c-12.8-1.7-22.6-12.5-22.6-25.7 0-14.3 11.6-25.9 25.9-25.9zm0 6.8c-10.6 0-19.1 8.5-19.1 19.1s8.5 19.1 19.1 19.1 19.1-8.5 19.1-19.1-8.5-19.1-19.1-19.1z" fill="#d63f9b"></path></svg>`;
const filterTIcon = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="m50 24.1c6 0 11.4 2 15.8 5.4l5.1-5.1-4.7-4.7 16.2-1.9-1.9 16.2-4.7-4.7-5.2 5.2c3.3 4.4 5.3 9.8 5.3 15.7 0 13.2-9.8 24-22.5 25.7v5.7h5.5v5.5h-5.5v5.5h-6.8v-5.5h-5.5v-5.5h5.5v-5.7c-12.7-1.9-22.5-12.7-22.5-25.9 0-5.9 2-11.4 5.3-15.8l-5.1-5.1-4.7 4.7-1.9-16.2 16.2 1.9-4.7 4.7 5.1 5.1c4.3-3.2 9.8-5.2 15.7-5.2zm0 6.8c-10.5 0-19.1 8.5-19.1 19.1s8.6 19.1 19.1 19.1 19.1-8.5 19.1-19.1-8.5-19.1-19.1-19.1z" fill="#a862ff"></path></svg>`;

const homeIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10.5L12 3L21 10.5V19.5A1.5 1.5 0 0 1 19.5 21H15V15H9V21H4.5A1.5 1.5 0 0 1 3 19.5Z"/></svg>`;
const addIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4V20M4 12H20"/></svg>`;
const liveIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M7.8 8.1A5.8 5.8 0 0 0 7.8 15.9"/><path d="M16.2 8.1A5.8 5.8 0 0 1 16.2 15.9"/><path d="M4.8 5.2A10 10 0 0 0 4.8 18.8"/><path d="M19.2 5.2A10 10 0 0 1 19.2 18.8"/></svg>`;
const filterIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5H20L13.8 12.2V17.5L10.2 19.3V12.2Z"/></svg>`;
// Fixed: viewBox was "0 0 24 24" but the path only spans 0-10 x 0-16,
// so the icon rendered tiny and stuck in a corner instead of filling its box.
const MobileIcon = `<svg viewBox="0 0 10 16"><path d="M0 14.756V1.244C0 .557.627 0 1.4 0h7.2c.773 0 1.4.557 1.4 1.244v13.512C10 15.443 9.373 16 8.6 16H1.4C.627 16 0 15.443 0 14.756zM1 13h8V2H1v11zm5 1.5c0-.276-.448-.5-1-.5s-1 .224-1 .5.448.5 1 .5 1-.224 1-.5z" fill="currentColor"/></svg>`;
const GoalIcon = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M11 1C5.477 1 1 5.477 1 11a10 10 0 0 0 20 0c0-1.16-.21-2.31-.61-3.39l-1.6 1.6c.14.59.21 1.19.21 1.79a8 8 0 1 1-8-8c.6 0 1.2.07 1.79.21L14.4 1.6C13.31 1.21 12.16 1 11 1zm7 0l-4 4v1.5l-2.55 2.55C11.3 9 11.15 9 11 9a2 2 0 1 0 2 2c0-.15 0-.3-.05-.45L15.5 8H17l4-4h-3V1zm-7 4a6 6 0 1 0 6 6h-2a4 4 0 1 1-4-4V5z"/></svg>`;
const GlobeIcon = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.92 9h-3.04a15.8 15.8 0 0 0-1.25-5.05A8.03 8.03 0 0 1 18.92 11zM12 4c.83 1.2 1.57 3.65 1.82 7h-3.64C10.43 7.65 11.17 5.2 12 4zM9.37 5.95A15.8 15.8 0 0 0 8.12 11H5.08a8.03 8.03 0 0 1 4.29-5.05zM5.08 13h3.04c.18 1.9.61 3.67 1.25 5.05A8.03 8.03 0 0 1 5.08 13zm6.92 7c-.83-1.2-1.57-3.65-1.82-7h3.64c-.25 3.35-.99 5.8-1.82 7zm2.63-1.95c.64-1.38 1.07-3.15 1.25-5.05h3.04a8.03 8.03 0 0 1-4.29 5.05z"/></svg>`;
const VrIcon = `<svg viewBox="0 0 25 20" xmlns="http://www.w3.org/2000/svg"><rect width="25" height="20" fill="#477DD2" rx="4"/><path fill="#F8F8F8" d="m9.1 14.3 2.8-8.6H10l-2 6-1.9-6H4.2L7 14.3H9Zm5.7-4.7V7.2h2c.5 0 .8 0 1 .3.2.2.3.5.3.9s0 .7-.3.9c-.2.2-.5.3-1 .3h-2Zm-2-3.9v8.6h2v-3.4h1.8c.5 0 .9.1 1 .3.3.3.4.6.5 1v1.1l.3 1h1.9l-.3-.4a5.7 5.7 0 0 1 0-1.2 32 32 0 0 0-.2-1 2 2 0 0 0-.2-.7 1.5 1.5 0 0 0-1-.7 2 2 0 0 0 1-1c.3-.3.4-.7.4-1.2a2.3 2.3 0 0 0-1.5-2.2l-1-.2h-4.6Z"/></svg>`;
const InstagramIcon = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M49.931 35.889a14.151 14.151 0 0 1 14.26 14.151A14.151 14.151 0 0 1 49.987 64.3a14.151 14.151 0 0 1-14.26-14.205 14.151 14.151 0 0 1 14.26-14.26l-.055.054zm.055-10.396a24.547 24.547 0 0 0-24.493 24.493c0 13.444 11.049 24.493 24.493 24.493s24.493-11.05 24.493-24.493-11.05-24.493-24.493-24.493zm25.8-6.423a5.17 5.17 0 1 0-.001 10.287 5.17 5.17 0 0 0 0-10.341v.054zm-48.987-7.783h46.428c8.708 0 15.512 6.858 15.512 15.512v46.428c0 8.708-6.858 15.512-15.512 15.512H26.799a15.349 15.349 0 0 1-15.512-15.512V26.799c0-8.708 6.858-15.512 15.512-15.512zM26.8 1A25.854 25.854 0 0 0 1 26.8v46.372c0 14.206 11.593 25.8 25.8 25.8h46.372c14.206 0 25.8-11.594 25.8-25.8V26.8C98.972 12.593 87.378 1 73.172 1H26.8z" fill="currentColor"/></svg>`;
const HeartIcon = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M69.02 9.97c-7.42 0-14.14 3-19.04 7.84C45.08 13 38.34 10 30.9 10c-14.97.04-27.1 12.2-27.1 27.2.03 34.46 46.27 52.83 46.27 52.83s46.2-18.48 46.14-52.95c0-15-12.16-27.13-27.16-27.1z"/></svg>`;
const VerifiedIcons = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><polygon fill="#3B78E7" points="29.62,3 33.053,8.308 39.367,8.624 39.686,14.937 44.997,18.367 42.116,23.995 45,29.62 39.692,33.053 39.376,39.367 33.063,39.686 29.633,44.997 24.005,42.116 18.38,45 14.947,39.692 8.633,39.376 8.314,33.063 3.003,29.633 5.884,24.005 3,18.38 8.308,14.947 8.624,8.633 14.937,8.314 18.367,3.003 23.995,5.884"></polygon><polygon fill="#fff" points="21.396,31.255 14.899,24.76 17.021,22.639 21.428,27.046 30.996,17.772 33.084,19.926"></polygon></svg>`;
// TODO: fill in later once the feed icon design is ready.
const FeedIcons = '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M17.2727 1c.7233 0 1.417.31607 1.9285.87868s.7988 1.32567.7988 2.12132v2h-2v10c0 .7956-.2873 1.5587-.7988 2.1213s-1.2052.8787-1.9285.8787h-12.54543c-.72332 0-1.41701-.3161-1.92847-.8787-.511463-.5626-.7988-1.3257-.7988-2.1213v-2h14v2c0 .5523.4477 1 1 1s1-.4477 1-1v-4h-14v-8c0-.79565.28734-1.55871.7988-2.12132s1.20515-.87868 1.92847-.87868zm-7.27487 3.60679s-.79783-1.10679-1.99783-1.10679c-.8 0-2 .82081-2 2.41864 0 1.68538 4.0056 4.69246 4.0056 4.69246s3.9944-3.00708 3.9944-4.70312c0-1.58717-1.2-2.40798-2-2.40798-1.2 0-2.00217 1.10679-2.00217 1.10679z"/></svg>';
const moreIcon = `<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>`;
// Replaces the old plain "i" avatar button — a chevron-style info icon
// sitting inside the username pill instead of overlapping the avatar.
const InfoIcon = `<svg class="viewcam-profile-menu-item__icon" xmlns="http://www.w3.org/2000/svg" width="16" height="17" fill="none"><path fill="currentColor" d="M4.04 5.83 8 9.63l3.97-3.78a1.21 1.21 0 0 1 1.68 0c.47.45.47 1.18 0 1.63l-4.8 4.68c-.47.45-1.22.45-1.68 0l-4.82-4.7a1.13 1.13 0 0 1 0-1.63 1.24 1.24 0 0 1 1.69 0Z"></path></svg>`;

// "38648" -> "38.6k", "1234567" -> "1.2M", trims a trailing ".0" ("38000" -> "38k")
function formatCompactNumber(num) {
  const n = Number(num);
  if (!Number.isFinite(n)) return '0';
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

// Fixed: previous value was ". /snapshot/" (stray space breaking every poster URL)
const basePath = "https://edge-hls.doppiocdn.media/hls/";
// TODO: replace with your real thumbnail server base URL.
const ThumbPath = "https://img.doppiocdn.media/snapshot/";

// Poster/thumbnail image for a stream — derived from its id + the shared
// snapshot timestamp coming from LIVE_API_URLS (ThumbPath + id + snapshot).
// Not to be confused with "previewUrl" from the info API, which is the
// larger banner/cover image shown inside the info drawer.
// Falls back to Date.now() if no live data has loaded yet, so the URL is
// never broken even before the first successful fetch.
function getPosterUrl(item) {
  const snapshotValue = state.globalSnapshotValue ?? Date.now();
  return `${ThumbPath}${item.id}/${snapshotValue}`;
}

// ---------- DOM refs ----------
const feed = document.getElementById('feed');
const streamDrawer = document.getElementById('streamDrawer');
const qualityDrawer = document.getElementById('qualityDrawer');
const infoDrawer = document.getElementById('infoDrawer');
const infoContent = document.getElementById('infoContent');
const drawerOverlay = document.getElementById('drawerOverlay');
const streamList = document.getElementById('streamList');
const qualityList = document.getElementById('qualityList');
const streamCountBadge = document.getElementById('streamCountBadge');
const navHomeBtn = document.getElementById('navHomeBtn');
const navAddBtn = document.getElementById('navAddBtn');
const navLiveBtn = document.getElementById('navLiveBtn');
const navLiveCountBadge = document.getElementById('navLiveCountBadge');
const navFilterBtn = document.getElementById('navFilterBtn');
const navFilterDropdown = document.getElementById('navFilterDropdown');
const navFilterAllBtn = document.getElementById('navFilterAllBtn');
const navFilterFBtn = document.getElementById('navFilterFBtn');
const navFilterTBtn = document.getElementById('navFilterTBtn');

// Inject SVGs into navbar buttons
navHomeBtn.innerHTML = homeIcon;
navAddBtn.innerHTML = addIcon;
navLiveBtn.insertAdjacentHTML('afterbegin', liveIcon);
navFilterBtn.innerHTML = filterIcon;
navFilterFBtn.innerHTML = filterFIcon;
navFilterTBtn.innerHTML = filterTIcon;

// ---------- State ----------
const state = {
  hlsInstances: {},
  currentActiveIdx: null,
  controlsTimer: null,
  isDrawerOpen: false,
  isLiveOnlyFilterActive: false,
  nameFilterState: null,
  observer: null,
  // cached per-render so we don't recompute the filter 3x on every update
  currentFilteredDataset: [],
  // idx -> display name of the quality currently resolved by ABR (e.g. "720p60")
  resolvedLevelNames: {},
  // id -> resolved { username, avatarUrl, status, ... } from INFO_API_URL
  streamMeta: {},
  // id -> in-flight fetch promise, to avoid duplicate concurrent requests
  metaPromises: {},
  // Single shared snapshot timestamp taken from the live API's "snapshots"
  // object (all values are identical in practice), used to build poster URLs.
  globalSnapshotValue: null,
  // idx values of slides currently intersecting the viewport, kept in sync
  // by the IntersectionObserver — used to know which stream(s) to refresh
  // meta for periodically, without touching ones scrolled off-screen.
  visibleSlideIndices: new Set(),
  // id of the stream the user is currently looking at, kept in sync by the
  // IntersectionObserver — used to restore scroll position after a
  // background refresh rebuilds the feed (see refreshViewsPreservingPosition).
  currentVisibleItemId: null,
  // id -> { muted, qualityName } — persists mute state and manually chosen
  // quality per stream, so re-creating the <video>/hls instance (on
  // scroll-away+back, or a background feed rebuild) doesn't silently reset
  // settings the user explicitly picked for that stream.
  userPrefs: {},
  // Set while a "Live Only" filter membership change is pending — holds the
  // setInterval id for the visible countdown toast. null when nothing pending.
  filterUpdateCountdownTimer: null,
  // True when some OTHER stream's membership changed (not the one the user
  // is currently watching) — deferred silently with no countdown/toast,
  // applied whenever the user naturally moves to a different slide.
  pendingListUpdate: false,
};

// ---------- Helpers ----------

// Basic HTML-escaping for any dynamic text injected via innerHTML,
// to avoid XSS from stream/user data (username, gender, id, etc.)
function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}

function isStreamLive(streamId) {
  return String(streamId) in liveNowData.snapshots;
}

// Default: muted, Auto quality — same as a stream's very first load.
function getUserPrefs(id) {
  return state.userPrefs[id] || { muted: true, qualityName: null };
}

function computeFilteredDataset() {
  return dataset.filter(item => {
    const matchesLive = state.isLiveOnlyFilterActive ? isStreamLive(item.id) : true;
    const matchesName = state.nameFilterState
      ? String(item.gender).trim().toUpperCase() === state.nameFilterState
      : true;
    return matchesLive && matchesName;
  });
}

function showControls() {
  document.body.classList.remove('controls-hidden');
  clearTimeout(state.controlsTimer);
  if (!state.isDrawerOpen) {
    state.controlsTimer = setTimeout(() => {
      document.body.classList.add('controls-hidden');
    }, 5000);
  }
}

['mousemove', 'touchstart', 'click', 'keydown'].forEach(evt => {
  window.addEventListener(evt, showControls, { passive: true });
});

function getStreamUrl(item) {
  const segment = `${item.id}/master/${item.id}_auto.m3u8`;
  const url = item.Pathlocked ? basePath + segment : segment;

  // If the URL already has its own query string (common when Pathlocked is
  // false and hlsPlaylist[0] is a full external URL with its own token/
  // params), append with "&" instead of "?" to avoid a broken double-"?" URL.
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}playlistType=lowLatency&pkey=B0p93vi8Uj6AYyZb`;
}

function isHDResolution(height, nameStr = '') {
  if (/160p?_?blurred/i.test(nameStr) || (height && height <= 160)) return false;
  if (height && height >= 720) return true;
  if (/720p?60|1080p?60|1440p?60|2160p?60/i.test(nameStr)) return true;
  return false;
}

function getLevelDisplayName(lvl) {
  if (lvl.name && lvl.name.trim() !== '') return lvl.name;

  const frameRateAttr = lvl.attrs && lvl.attrs['FRAME-RATE'] ? parseFloat(lvl.attrs['FRAME-RATE']) : 0;
  const is60Fps = frameRateAttr > 30 || (lvl.frameRate && lvl.frameRate > 30);

  if (lvl.height) {
    return is60Fps ? `${lvl.height}p60` : `${lvl.height}p`;
  }
  return `${Math.round(lvl.bitrate / 1000)}kbps`;
}

function showSlideError(idx, message) {
  const slide = document.getElementById(`slide-${idx}`);
  if (!slide) return;
  slide.classList.add('has-error');
  let toast = slide.querySelector('.stream-error-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'stream-error-toast';
    slide.appendChild(toast);
  }
  toast.textContent = message;
}

function clearSlideError(idx) {
  const slide = document.getElementById(`slide-${idx}`);
  if (!slide) return;
  slide.classList.remove('has-error');
}

function initOrGetHls(video, item, idx) {
  const streamUrl = getStreamUrl(item);

  if (Hls.isSupported()) {
    if (state.hlsInstances[idx]) return;

    // Detect portrait vs landscape from the video's real dimensions instead
    // of trusting a manually-maintained "ismobile" flag in the dataset.
    // Registered here (not at the top of the function) so re-creating the
    // instance after destroySlideHls() doesn't pile up duplicate listeners.
    video.addEventListener('loadedmetadata', () => {
      const slide = document.getElementById(`slide-${idx}`);
      if (!slide) return;
      const isPortrait = video.videoHeight > video.videoWidth;
      slide.dataset.mobile = isPortrait ? 'true' : 'false';
    }, { once: true });

    const hls = new Hls({
      enableWorker: true,
      // Auto quality (ABR) is the default behavior of hls.js: it estimates
      // bandwidth from downloaded fragments (EWMA) and picks the highest
      // sustainable level on its own. Made explicit here on purpose so this
      // isn't accidentally broken by a future config change.
      startLevel: -1,          // let hls.js pick the initial level itself
      capLevelToPlayerSize: false, // don't cap by video element size, only by bandwidth
    });
    hls.loadSource(streamUrl);
    hls.attachMedia(video);
    // Explicitly confirm Auto mode for this instance (belt-and-suspenders,
    // matches the "Auto" option in the quality drawer using currentLevel === -1).
    hls.currentLevel = -1;
    state.hlsInstances[idx] = hls;

    // Re-apply this stream's saved mute/quality preferences (if any) instead
    // of always resetting to the defaults on every fresh instance.
    const prefs = getUserPrefs(item.id);
    video.muted = prefs.muted;
    syncMuteButtonUi(idx, prefs.muted);

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      if (!prefs.qualityName) return; // null means "Auto" was the saved choice
      const matchIdx = hls.levels.findIndex(lvl => getLevelDisplayName(lvl) === prefs.qualityName);
      if (matchIdx !== -1) hls.currentLevel = matchIdx;
    });

    hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
      const slide = document.getElementById(`slide-${idx}`);
      if (!slide) return;
      const badge = slide.querySelector(`#hd-badge-${idx}`);
      const currentLevelObj = hls.levels[data.level];
      const levelName = currentLevelObj ? getLevelDisplayName(currentLevelObj) : '';

      // Remember the currently resolved quality name (used to show what
      // "Auto" is actually playing right now in the quality drawer).
      state.resolvedLevelNames[idx] = levelName;

      if (currentLevelObj && isHDResolution(currentLevelObj.height, levelName)) {
        badge.classList.add('visible');
      } else {
        badge.classList.remove('visible');
      }
    });

    // Error handling: retry on recoverable errors, surface a message otherwise
    hls.on(Hls.Events.ERROR, (event, data) => {
      if (!data.fatal) return;

      switch (data.type) {
        case Hls.ErrorTypes.NETWORK_ERROR:
          showSlideError(idx, 'Network error, retrying…');
          hls.startLoad();
          break;
        case Hls.ErrorTypes.MEDIA_ERROR:
          showSlideError(idx, 'Playback error, recovering…');
          hls.recoverMediaError();
          break;
        default:
          showSlideError(idx, 'Unable to load stream');
          hls.destroy();
          delete state.hlsInstances[idx];
          break;
      }
    });

    hls.on(Hls.Events.FRAG_LOADED, () => clearSlideError(idx));

  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.addEventListener('loadedmetadata', () => {
      const slide = document.getElementById(`slide-${idx}`);
      if (!slide) return;
      const isPortrait = video.videoHeight > video.videoWidth;
      slide.dataset.mobile = isPortrait ? 'true' : 'false';
    }, { once: true });

    const prefs = getUserPrefs(item.id);
    video.muted = prefs.muted;
    syncMuteButtonUi(idx, prefs.muted);

    video.src = streamUrl;
    video.addEventListener('error', () => showSlideError(idx, 'Unable to load stream'));
  }
}

// Destroys the HLS instance (or clears the native <source>) for one slide,
// stopping any buffering/decoding it was doing. Called when a slide leaves
// the viewport, to keep memory/CPU/battery use bounded to only the slide(s)
// actually on screen instead of accumulating one live instance per slide
// ever scrolled past. Re-entering the slide later re-buffers from scratch
// via initOrGetHls — a deliberate trade-off for lower background load.
function destroySlideHls(idx, video) {
  const hlsInstance = state.hlsInstances[idx];
  if (hlsInstance) {
    hlsInstance.destroy();
    delete state.hlsInstances[idx];
  }
  if (video.src) {
    video.removeAttribute('src');
    video.load(); // tells the browser to actually drop the buffered media
  }
}

function destroyAllHls() {
  Object.keys(state.hlsInstances).forEach(idx => {
    if (state.hlsInstances[idx]) {
      state.hlsInstances[idx].destroy();
    }
  });
  state.hlsInstances = {};
}

// ---------- Rendering ----------

function buildSlideElement(item, idx, isLive) {
  const slide = document.createElement('div');
  slide.className = 'slide';
  slide.id = `slide-${idx}`;
  slide.dataset.index = idx;
  // Orientation is unknown until the video's real dimensions load (see
  // initOrGetHls's 'loadedmetadata' handler); default to 'contain' meanwhile.
  slide.dataset.mobile = 'false';

  const posterUrl = getPosterUrl(item);

  slide.innerHTML = `
    <div class="top-bar ui-element">
      <div class="feed-header-group">
        <div class="feed-avatar-wrapper">
          <img class="feed-avatar-img" id="avatar-img-${idx}" alt="">
          ${isLive ? '<span class="feed-live-badge">LIVE</span>' : ''}
        </div>
        <div class="feed-username-block">
          <button class="feed-username-pill avatar-info-btn" aria-label="Model info">
            <span id="series-title-${idx}"></span>
            ${InfoIcon}
          </button>
          <div class="feed-status-text" id="ep-name-${idx}">${escapeHtml(item.gender)}</div>
        </div>
      </div>

      <button class="feed-layers-btn btn-open-stream" aria-label="Open stream list">
        ${listIcon}
      </button>
    </div>

    <div class="video-wrapper">
      <div class="video-blur-bg"></div>
      <video playsinline loop muted poster="${escapeHtml(posterUrl)}"></video>
    </div>

    <div class="side-actions ui-element">
      <button class="action-btn feed-like-btn" aria-label="Favorites">
        ${HeartIcon}
        <span id="fav-count-${idx}">0</span>
      </button>

      <button class="action-btn btn-open-quality" aria-label="Open quality settings">
        ${settingsIcon}
        <span class="hd-badge" id="hd-badge-${idx}">HD</span>
      </button>

      <button class="action-btn volume-btn" aria-label="Toggle sound">
        <div class="vol-icon">${muteIcon}</div>
        <span class="vol-label">Mute</span>
      </button>

      <button class="action-btn btnscreen" aria-label="Toggle fullscreen">
        ${fullscreenIcon}
      </button>
    </div>

    <div class="bottom-info ui-element">
      <div class="id-name">${escapeHtml(item.id)}</div>
      <div class="feed-goal-label" id="goal-label-${idx}" hidden>GOAL</div>
      <div class="feed-goal-bar-slot" id="goal-bar-${idx}"></div>
    </div>
  `;

  return slide;
}

// Fills in username / avatar / status / favorited count / goal bar once
// fetched from INFO_API_URL.
function applySlideMeta(idx, item, meta) {
  if (!meta) return;

  // Guard against a race: if the filter changed while this fetch was in
  // flight, the slide at this idx may now belong to a completely different
  // stream. Bail out instead of overwriting it with stale data.
  if (state.currentFilteredDataset[idx]?.id !== item.id) return;

  const titleEl = document.getElementById(`series-title-${idx}`);
  const avatarEl = document.getElementById(`avatar-img-${idx}`);
  const epNameEl = document.getElementById(`ep-name-${idx}`);
  const favCountEl = document.getElementById(`fav-count-${idx}`);
  const goalLabelEl = document.getElementById(`goal-label-${idx}`);
  const goalBarSlotEl = document.getElementById(`goal-bar-${idx}`);

  if (titleEl) titleEl.textContent = meta.username;
  if (avatarEl && meta.avatarUrl) {
    avatarEl.src = meta.avatarUrl;
    avatarEl.alt = meta.username;
  }
  if (epNameEl) {
    epNameEl.textContent = meta.status ? `${item.gender}(${meta.status})` : item.gender;
  }
  if (favCountEl) favCountEl.textContent = formatCompactNumber(meta.favoritedCount);
  if (goalBarSlotEl) {
    goalBarSlotEl.innerHTML = buildGoalBarHtml(meta.goal);
    activateGoalDescMarquee(goalBarSlotEl);
  }
  if (goalLabelEl) goalLabelEl.hidden = !meta.goal;
}

function renderFeed() {
  destroyAllHls();
  state.resolvedLevelNames = {}; // idx mapping is about to change, drop stale entries
  state.visibleSlideIndices.clear();
  if (state.observer) state.observer.disconnect();
  feed.innerHTML = '';

  const filteredDataset = state.currentFilteredDataset;

  if (filteredDataset.length === 0) {
    feed.innerHTML = `<div class="empty-filter-msg" style="padding-top: 40vh;">No streams match criteria</div>`;
    return;
  }

  filteredDataset.forEach((item, idx) => {
    const isLive = isStreamLive(item.id);
    const slide = buildSlideElement(item, idx, isLive);
    feed.appendChild(slide);

    const video = slide.querySelector('video');
    const blurBg = slide.querySelector('.video-blur-bg');
    if (blurBg && video.poster) {
      // video.poster is the browser's already-resolved absolute URL, so
      // there's no HTML/CSS-escaping to worry about setting it this way.
      blurBg.style.backgroundImage = `url("${video.poster}")`;
    }
    slide.querySelector('.btn-open-stream').addEventListener('click', openStreamDrawer);
    slide.querySelector('.btn-open-quality').addEventListener('click', () => openQualityDrawer(idx, state.hlsInstances[idx]));
    slide.querySelector('.volume-btn').addEventListener('click', (e) => toggleMute(e.currentTarget, idx));
    slide.querySelector('.btnscreen').addEventListener('click', () => toggleFullscreen(idx));
    slide.querySelector('.avatar-info-btn').addEventListener('click', () => openInfoDrawer(item));
    void video; // referenced via querySelector inside handlers
  });

  setupObserver();
}

function renderStreamList() {
  streamList.innerHTML = '';

  const filteredDataset = state.currentFilteredDataset;
  const isAnyFilterActive = state.isLiveOnlyFilterActive || state.nameFilterState !== null;

  streamCountBadge.innerText = `(${filteredDataset.length})`;
  streamCountBadge.classList.toggle('active-filter', isAnyFilterActive);

  if (filteredDataset.length === 0) {
    streamList.innerHTML = `<div class="empty-filter-msg">No streams found</div>`;
    return;
  }

  filteredDataset.forEach((item, idx) => {
    const isLive = isStreamLive(item.id);
    const cached = state.streamMeta[item.id];

    const streamItem = document.createElement('div');
    streamItem.className = 'stream-card';
    streamItem.dataset.streamId = item.id;
    streamItem.addEventListener('click', () => jumpToStream(idx));

    streamItem.innerHTML = `
      <div class="stream-card-thumb">
        <div class="stream-card-thumb-overlay">
          ${isLive ? '<span class="stream-card-live-badge">Live</span>' : ''}
          <span class="stream-card-fav-badge">
            ${HeartIcon}
            <span class="stream-card-fav-count">…</span>
          </span>
        </div>
      </div>
      <div class="stream-card-body">
        <div class="stream-card-header">
          <img class="stream-card-avatar" src="${escapeHtml(cached?.avatarUrl || '')}" alt="">
          <div class="stream-card-name-block">
            <div class="stream-card-username">${escapeHtml(cached?.username || '')}</div>
            <div class="stream-card-status">${escapeHtml(cached?.status || '')}</div>
          </div>
        </div>
        <div class="stream-card-tags">
          <span class="stream-card-tag">${escapeHtml(item.gender)}</span>
          ${cached?.country ? `<span class="stream-card-tag">${escapeHtml(cached.country)}</span>` : ''}
          ${cached?.status ? `<span class="stream-card-tag">${escapeHtml(cached.status)}</span>` : ''}
          ${cached?.age ? `<span class="stream-card-tag">${escapeHtml(cached.age)}</span>` : ''}
        </div>
      </div>
    `;

    streamList.appendChild(streamItem);

    // Set via JS (not an inline "style" attribute) to avoid any HTML-escaping
    // concerns with the URL, same approach used for .video-blur-bg.
    const thumbEl = streamItem.querySelector('.stream-card-thumb');
    if (thumbEl) thumbEl.style.backgroundImage = `url("${getPosterUrl(item)}")`;

    applyStreamListRowMeta(item, cached); // fills favorited count from cache, or leaves "…" if not cached yet
    if (!cached) {
      ensureMetaLoaded(item.id).then(meta => applyStreamListRowMeta(item, meta));
    }
  });
}

// Patches a single stream-card in place once its meta arrives, without
// re-rendering the whole list (avoids flicker while the user is scrolling it).
function applyStreamListRowMeta(item, meta) {
  if (!meta) return;
  const row = streamList.querySelector(`.stream-card[data-stream-id="${CSS.escape(String(item.id))}"]`);
  if (!row) return;

  const avatarEl = row.querySelector('.stream-card-avatar');
  const usernameEl = row.querySelector('.stream-card-username');
  const statusEl = row.querySelector('.stream-card-status');
  const favCountEl = row.querySelector('.stream-card-fav-count');
  const tagsEl = row.querySelector('.stream-card-tags');

  if (avatarEl && meta.avatarUrl) avatarEl.src = meta.avatarUrl;
  if (usernameEl) usernameEl.textContent = meta.username;
  if (statusEl) statusEl.textContent = meta.status;
  if (favCountEl) favCountEl.textContent = formatCompactNumber(meta.favoritedCount);

  // Tags depend on meta (status, age) which wasn't available on first paint —
  // rebuild them now that it's here, same set used in the initial render.
  if (tagsEl) {
    tagsEl.innerHTML = `
      <span class="stream-card-tag">${escapeHtml(item.gender)}</span>
      ${meta.country ? `<span class="stream-card-tag">${escapeHtml(meta.country)}</span>` : ''}
      ${meta.status ? `<span class="stream-card-tag">${escapeHtml(meta.status)}</span>` : ''}
      ${meta.age ? `<span class="stream-card-tag">${escapeHtml(meta.age)}</span>` : ''}
    `;
  }
}

// Recompute the filtered dataset once, then render both views from it,
// instead of each render function filtering independently.
function refreshViews() {
  state.currentFilteredDataset = computeFilteredDataset();
  renderFeed();
  renderStreamList();
}

// Same as refreshViews(), but jumps back to whichever stream the user was
// actually watching instead of resetting scroll to the top of the feed.
// Used specifically for the automatic background live-status refresh —
// the user didn't ask for this rebuild, so it shouldn't relocate them.
// (A manual filter change still uses plain refreshViews(): resetting to
// the top there is expected, since the user deliberately changed the view.)
function refreshViewsPreservingPosition() {
  const previousItemId = state.currentVisibleItemId;
  refreshViews();

  if (previousItemId == null) return;
  const newIdx = state.currentFilteredDataset.findIndex(item => item.id === previousItemId);
  if (newIdx === -1) return; // the stream the user was watching is gone from this filter now

  const targetSlide = document.getElementById(`slide-${newIdx}`);
  if (targetSlide) targetSlide.scrollIntoView({ behavior: 'auto', block: 'start' });
}

// ---------- Drawers ----------

function openStreamDrawer() {
  closeAllDrawers();
  state.isDrawerOpen = true;
  clearTimeout(state.controlsTimer);
  drawerOverlay.classList.add('active');
  streamDrawer.classList.add('active');
}

function openQualityDrawer(idx, hlsInstance) {
  state.currentActiveIdx = idx;
  if (!hlsInstance || !hlsInstance.levels) return;

  const item = state.currentFilteredDataset[idx];

  qualityList.innerHTML = '';

  // Auto Option — when auto is active, show which quality it actually resolved to
  const isAutoActive = hlsInstance.autoLevelEnabled;
  const activeLevelObj = isAutoActive ? hlsInstance.levels[hlsInstance.currentLevel] : null;
  const activeLevelName = activeLevelObj
    ? getLevelDisplayName(activeLevelObj)
    : state.resolvedLevelNames[idx];

  const autoItem = document.createElement('div');
  autoItem.className = `quality-item ${isAutoActive ? 'selected' : ''}`;
  autoItem.innerHTML = `
    <span>Auto</span>
    ${isAutoActive && activeLevelName ? `<span class="quality-active-tag">${escapeHtml(activeLevelName)}</span>` : ''}
  `;
  autoItem.addEventListener('click', () => {
    hlsInstance.currentLevel = -1;
    if (item) state.userPrefs[item.id] = { ...getUserPrefs(item.id), qualityName: null };
    closeAllDrawers();
  });
  qualityList.appendChild(autoItem);

  const seenNames = new Set();

  // Sort by resolution (then bitrate as a tiebreaker/fallback) from highest
  // to lowest, right after "Auto" — without losing each level's original
  // index, since hls.currentLevel must reference the index in hls.levels.
  const sortedLevels = hlsInstance.levels
    .map((lvl, levelIndex) => ({ lvl, levelIndex }))
    .sort((a, b) => {
      const heightDiff = (b.lvl.height || 0) - (a.lvl.height || 0);
      if (heightDiff !== 0) return heightDiff;
      return (b.lvl.bitrate || 0) - (a.lvl.bitrate || 0);
    });

  sortedLevels.forEach(({ lvl, levelIndex }) => {
    const displayName = getLevelDisplayName(lvl);

    if (seenNames.has(displayName)) return;
    seenNames.add(displayName);

    const isHD = isHDResolution(lvl.height, displayName);
    const isManuallySelected = !isAutoActive && hlsInstance.currentLevel === levelIndex;
    const qItem = document.createElement('div');
    qItem.className = `quality-item ${isManuallySelected ? 'selected' : ''}`;
    qItem.innerHTML = `
      <span>${escapeHtml(displayName)}</span>
      ${isHD ? '<span class="hd-badge visible">HD</span>' : ''}
    `;
    qItem.addEventListener('click', () => {
      hlsInstance.currentLevel = levelIndex;
      if (item) state.userPrefs[item.id] = { ...getUserPrefs(item.id), qualityName: displayName };
      closeAllDrawers();
    });
    qualityList.appendChild(qItem);
  });

  closeAllDrawers();
  state.isDrawerOpen = true;
  clearTimeout(state.controlsTimer);
  drawerOverlay.classList.add('active');
  qualityDrawer.classList.add('active');
}

function closeAllDrawers() {
  state.isDrawerOpen = false;
  drawerOverlay.classList.remove('active');
  streamDrawer.classList.remove('active');
  qualityDrawer.classList.remove('active');
  infoDrawer.classList.remove('active');
  showControls();
}

// ---------- Model Info ----------

// "hairColorBrown" -> "Brown", "eyeColorBlue" -> "Blue"
function stripEnumPrefix(value, prefix) {
  if (!value) return '';
  const stripped = value.startsWith(prefix) ? value.slice(prefix.length) : value;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

// Shared goal-bar markup, used both inline on the feed slide and inside
// the info drawer, so the visual/logic stays in exactly one place.
function buildGoalBarHtml(goal) {
  if (!goal) return '';
  const percent = goal.goal > 0 ? Math.min(100, (goal.spent / goal.goal) * 100) : 0;
  const percentLabel = percent.toFixed(1);
  return `
    <div class="goal-bar">
      <div class="goal-fill" style="width:${percent}%"></div>
      <div class="goal-icon">${GoalIcon}</div>
      <div class="goal-label">
        <span class="goal-amount">Goal: ${escapeHtml(goal.left)} tk</span>
        ${goal.description ? `
          <span class="goal-desc">
            <span class="goal-desc-track">
              <span class="goal-desc-copy">${escapeHtml(goal.description)}</span>
              <span class="goal-desc-copy" aria-hidden="true">${escapeHtml(goal.description)}</span>
            </span>
          </span>
        ` : ''}
      </div>
      <div class="goal-percent">${percentLabel}%</div>
    </div>
  `;
}

// Only scroll the goal description when it's actually longer than the space
// available for it — short descriptions just sit still instead of scrolling
// pointlessly. Call this right after inserting buildGoalBarHtml()'s output
// into the DOM (its width can only be measured once it's actually rendered).
function activateGoalDescMarquee(container) {
  container.querySelectorAll('.goal-desc').forEach(descEl => {
    const track = descEl.querySelector('.goal-desc-track');
    if (!track) return;

    // The track holds two copies of the text back-to-back, so one copy's
    // width is half of the track's full scrollWidth.
    const singleCopyWidth = track.scrollWidth / 2;
    if (singleCopyWidth <= descEl.clientWidth) return; // fits already, leave static

    const PIXELS_PER_SECOND = 40; // scroll speed, tune to taste
    const duration = Math.max(4, singleCopyWidth / PIXELS_PER_SECOND);
    track.style.animationDuration = `${duration}s`;
    descEl.classList.add('marquee');
  });
}

function renderSocialLink(name, entry) {
  // Per the API shape: a social entry can be "" (absent) or { link, name }.
  if (!entry || typeof entry !== 'object' || !entry.link) return '';
  const label = entry.name || name;
  const iconHtml = name === 'instagram' ? `<span class="social-icon">${InstagramIcon}</span>` : '';
  return `<a class="info-social-link" href="${escapeHtml(entry.link)}" target="_blank" rel="noopener noreferrer">${iconHtml}${escapeHtml(label)}</a>`;
}

// Country code -> flag icon (falls back to a globe icon when no country
// data is available at all, per user.country / availableDisplayedCountries,
// or when the flag image itself fails to load — see the error listener
// attached in renderModelInfo).
function renderFlagOrGlobe(countryCode) {
  if (!countryCode) return `<span class="location-icon">${GlobeIcon}</span>`;
  const code = String(countryCode).toLowerCase();
  return `<img class="info-flag-icon" src="https://assets.chapturist.com/assets/common/components/ui/CountryFlag/images/${encodeURIComponent(code)}.svg" alt="${escapeHtml(countryCode.toUpperCase())}">`;
}

function renderModelInfo(data, fallbackItem) {
  const user = data?.user?.user;
  if (!user) {
    infoContent.innerHTML = `<div class="info-error-msg">No info available for this model.</div>`;
    return;
  }

  const social = data.user.socialLinks || {};
  const topPosition = data.user.modelTopPosition;
  const feed = data.user.feed;
  const goal = data.cam?.goal;

  // Fall back to the first available displayed country when "country" is
  // missing/empty.
  const countryCode = user.country || (user.availableDisplayedCountries && user.availableDisplayedCountries[0]) || '';

  const coverHtml = user.previewUrl
    ? `<img class="info-cover" src="${escapeHtml(user.previewUrl)}" alt="">`
    : '';

  const badges = [
    user.isHd ? '<span class="info-badge accent">HD</span>' : '',
    user.isVr ? `<span class="info-badge vr-badge" title="VR">${VrIcon}</span>` : '',
    user.isMobile ? `<span class="info-badge icon-only" title="Mobile">${MobileIcon}</span>` : '',
  ].filter(Boolean).join('');

  const locationParts = [user.city, user.region, countryCode]
    .filter(part => part && String(part).trim() !== '')
    .map(part => escapeHtml(part));

  const socialLinksHtml = ['twitter', 'instagram', 'snapchat', 'facebook']
    .map(key => renderSocialLink(key, social[key]))
    .filter(Boolean)
    .join('');

  const hallOfFameHtml = user.hallOfFame
    ? `<div class="info-stat-item">
         <div class="info-stat-label">Hall of Fame</div>
         <div class="info-stat-value info-hall-of-fame">🏆 ${escapeHtml(user.hallOfFame.year)} · #${escapeHtml(user.hallOfFame.position)}</div>
       </div>`
    : '';

  const topPositionHtml = topPosition
    ? `<div class="info-stat-item">
         <div class="info-stat-label">Top Position</div>
         <div class="info-stat-value">#${escapeHtml(topPosition.position)}${topPosition.continent ? ` · ${escapeHtml(topPosition.continent)}` : ''}</div>
       </div>`
    : '';

  const goalHtml = goal
    ? `<div>
         <div class="info-section-title">Goal</div>
         ${buildGoalBarHtml(goal)}
       </div>`
    : '';

  // Whether there's anything worth hiding behind the "more" button at all.
  const hasExtraDetails = Boolean(
    user.age || topPosition || user.hallOfFame ||
    locationParts.length || countryCode ||
    (user.languages && user.languages.length) ||
    user.ethnicity || user.hairColor || user.eyeColor
  );

  const moreBtnHtml = hasExtraDetails
    ? `<button class="info-more-btn" id="infoMoreBtn" aria-expanded="false" aria-label="Show more details">${moreIcon}</button>`
    : '';

  infoContent.innerHTML = `
    ${(coverHtml || moreBtnHtml) ? `
      <div class="info-cover-wrap ${coverHtml ? '' : 'no-cover'}">
        ${coverHtml}
        ${moreBtnHtml}
      </div>
    ` : ''}

    <div class="info-header-row">
      <img class="info-avatar ${user.isOnline ? 'online' : ''}" src="${escapeHtml(user.avatarUrl || state.streamMeta[fallbackItem?.id]?.avatarUrl || '')}" alt="${escapeHtml(user.username)}">

      <div class="info-name-block">
        <div class="info-username-pill">
          <span>${escapeHtml(user.username)}</span>
          ${user.isApprovedModel ? `<span class="pill-verified-icon" title="Verified">${VerifiedIcons}</span>` : ''}
          ${user.isLive ? `<span class="info-live-row"><span class="live-badge">LIVE</span></span>` : ''}
        </div>
        <div class="info-fav-count"><span class="stat-icon heart-icon">${HeartIcon}</span>${escapeHtml(user.favoritedCount ?? 0)}</div>
      </div>

      ${countryCode ? `<div class="info-flag-corner">${renderFlagOrGlobe(countryCode)}</div>` : ''}
    </div>

    
    ${user.previousUsername ? `<div class="info-previous-username">formerly @${escapeHtml(user.previousUsername)}</div>` : ''}

    ${badges ? `<div class="info-badges-row">${badges}</div>` : ''}

    <div class="info-extra-details" id="infoExtraDetails" hidden>
      <div class="info-stats-grid">
        ${user.age ? `
          <div class="info-stat-item">
            <div class="info-stat-label">Age</div>
            <div class="info-stat-value">${escapeHtml(user.age)}</div>
          </div>` : ''}
        ${topPositionHtml}
        ${hallOfFameHtml}
      </div>

      ${locationParts.length || countryCode || (user.languages && user.languages.length) || user.ethnicity || user.hairColor || user.eyeColor ? `
        <div>
          <div class="info-section-title">Details</div>
          <div class="info-stats-grid">
            ${locationParts.length || countryCode ? `
              <div class="info-stat-item">
                <div class="info-stat-label">Location</div>
                <div class="info-stat-value info-location-value">
                  ${renderFlagOrGlobe(countryCode)}
                  <span>${locationParts.length ? locationParts.join(', ') : escapeHtml(countryCode.toUpperCase())}</span>
                </div>
              </div>` : ''}
            ${user.languages && user.languages.length ? `
              <div class="info-stat-item">
                <div class="info-stat-label">Languages</div>
                <div class="info-stat-value">${escapeHtml(user.languages.join(', ').toUpperCase())}</div>
              </div>` : ''}
            ${user.ethnicity ? `
              <div class="info-stat-item">
                <div class="info-stat-label">Ethnicity</div>
                <div class="info-stat-value">${escapeHtml(stripEnumPrefix(user.ethnicity, 'ethnicity'))}</div>
              </div>` : ''}
            ${user.hairColor ? `
              <div class="info-stat-item">
                <div class="info-stat-label">Hair</div>
                <div class="info-stat-value">${escapeHtml(stripEnumPrefix(user.hairColor, 'hairColor'))}</div>
              </div>` : ''}
            ${user.eyeColor ? `
              <div class="info-stat-item">
                <div class="info-stat-label">Eyes</div>
                <div class="info-stat-value">${escapeHtml(stripEnumPrefix(user.eyeColor, 'eyeColor'))}</div>
              </div>` : ''}
          </div>
        </div>
      ` : ''}
    </div>

    ${goalHtml}

    ${socialLinksHtml ? `
      <div>
        <div class="info-section-title">Social</div>
        <div class="info-social-row">${socialLinksHtml}</div>
      </div>
    ` : ''}

    ${feed ? `
      <div class="info-section-title">Feed: ${feed.available ? 'Available' : 'Unavailable'}${feed.hasNewPosts ? ' · New posts' : ''}</div>
    ` : ''}
  `;

  const moreBtn = infoContent.querySelector('#infoMoreBtn');
  const extraDetails = infoContent.querySelector('#infoExtraDetails');
  if (moreBtn && extraDetails) {
    moreBtn.addEventListener('click', () => {
      const isHidden = extraDetails.hasAttribute('hidden');
      if (isHidden) {
        extraDetails.removeAttribute('hidden');
      } else {
        extraDetails.setAttribute('hidden', '');
      }
      moreBtn.setAttribute('aria-expanded', String(isHidden));
    });
  }

  // If a flag image URL doesn't resolve to a real image, fall back to the
  // globe icon instead of showing a broken image icon. There can be more
  // than one flag in the drawer at once (header corner + Details section),
  // so attach this to every match, not just the first.
  infoContent.querySelectorAll('.info-flag-icon').forEach(flagImg => {
    flagImg.addEventListener('error', () => {
      flagImg.outerHTML = `<span class="location-icon">${GlobeIcon}</span>`;
    }, { once: true });
  });

  activateGoalDescMarquee(infoContent);
}

async function openInfoDrawer(item) {
  closeAllDrawers();
  state.isDrawerOpen = true;
  clearTimeout(state.controlsTimer);
  drawerOverlay.classList.add('active');
  infoDrawer.classList.add('active');

  infoContent.innerHTML = `<div class="info-loading-msg">Loading…</div>`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(getInfoUrl(item.id), { cache: 'no-store', signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`Info API responded with ${res.status}`);
    const data = await res.json();
    renderModelInfo(data, item);
  } catch (err) {
    console.error('Failed to load model info:', err);
    infoContent.innerHTML = `<div class="info-error-msg">Couldn't load model info. Try again later.</div>`;
  }
}

function jumpToStream(index) {
  const targetSlide = document.getElementById(`slide-${index}`);
  if (targetSlide) {
    targetSlide.scrollIntoView({ behavior: 'smooth' });
    closeAllDrawers();
  }
}

// ---------- Controls ----------

// Updates the mute button's icon/label to match a given muted state, without
// necessarily being triggered by a click — used both by toggleMute() and by
// initOrGetHls() when silently re-applying a saved preference.
function syncMuteButtonUi(idx, muted) {
  const slide = document.getElementById(`slide-${idx}`);
  if (!slide) return;
  const iconContainer = slide.querySelector('.vol-icon');
  const label = slide.querySelector('.vol-label');
  if (!iconContainer || !label) return;

  if (muted) {
    iconContainer.innerHTML = muteIcon;
    label.innerText = 'Mute';
  } else {
    iconContainer.innerHTML = volumeIcon;
    label.innerText = 'Sound';
  }
}

function toggleMute(btn, idx) {
  const slide = document.getElementById(`slide-${idx}`);
  const video = slide.querySelector('video');

  video.muted = !video.muted;
  syncMuteButtonUi(idx, video.muted);

  const item = state.currentFilteredDataset[idx];
  if (item) {
    state.userPrefs[item.id] = { ...getUserPrefs(item.id), muted: video.muted };
  }
}

function toggleFullscreen(idx) {
  const slide = document.getElementById(`slide-${idx}`);
  const video = slide.querySelector('video');

  if (!document.fullscreenElement) {
    if (video.requestFullscreen) video.requestFullscreen();
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
  }
}

// ---------- Filters ----------

function updateFilterUI() {
  clearPendingFilterUpdates(); // a manual change makes any pending auto-update moot

  navLiveBtn.classList.toggle('active', state.isLiveOnlyFilterActive);

  const filterColor = state.nameFilterState === 'T' ? '#A352FF'
    : state.nameFilterState === 'F' ? '#FF2079'
    : '';

  navFilterBtn.classList.toggle('active', Boolean(state.nameFilterState));
  navFilterBtn.style.color = filterColor;
  navFilterAllBtn.classList.toggle('active', !state.nameFilterState);
  navFilterFBtn.classList.toggle('active', state.nameFilterState === 'F');
  navFilterTBtn.classList.toggle('active', state.nameFilterState === 'T');

  refreshViews();
}

navHomeBtn.addEventListener('click', () => {
  state.isLiveOnlyFilterActive = false;
  state.nameFilterState = null;
  updateFilterUI();
});

// TODO: decide what "Add" does.
navAddBtn.addEventListener('click', () => {});

navLiveBtn.addEventListener('click', () => {
  state.isLiveOnlyFilterActive = !state.isLiveOnlyFilterActive;
  updateFilterUI();
});

navFilterBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  navFilterDropdown.hidden = !navFilterDropdown.hidden;
});

navFilterAllBtn.addEventListener('click', () => {
  state.nameFilterState = null;
  navFilterDropdown.hidden = true;
  updateFilterUI();
});

navFilterFBtn.addEventListener('click', () => {
  state.nameFilterState = state.nameFilterState === 'F' ? null : 'F';
  navFilterDropdown.hidden = true;
  updateFilterUI();
});

navFilterTBtn.addEventListener('click', () => {
  state.nameFilterState = state.nameFilterState === 'T' ? null : 'T';
  navFilterDropdown.hidden = true;
  updateFilterUI();
});

// Close the F/T dropdown on any click outside it.
document.addEventListener('click', (e) => {
  if (!navFilterDropdown.hidden && !e.target.closest('.nav-filter-wrapper')) {
    navFilterDropdown.hidden = true;
  }
});

drawerOverlay.addEventListener('click', closeAllDrawers);
document.getElementById('closeStreamDrawerBtn').addEventListener('click', closeAllDrawers);
document.getElementById('closeQualityDrawerBtn').addEventListener('click', closeAllDrawers);
document.getElementById('closeInfoDrawerBtn').addEventListener('click', closeAllDrawers);

// ---------- Observer ----------

function setupObserver() {
  const filteredDataset = state.currentFilteredDataset;
  state.observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const slide = entry.target;
      const video = slide.querySelector('video');
      const idx = parseInt(slide.dataset.index, 10);
      const item = filteredDataset[idx];

      if (entry.isIntersecting) {
        state.visibleSlideIndices.add(idx);

        // If either kind of "Live Only" membership update is pending
        // (a visible countdown for the user's own dropped-out stream, or a
        // silent deferral for some other stream) and the user just moved to
        // a different stream, apply it now instead of waiting — this is
        // exactly the natural transition point both were waiting for.
        // Deferred to the next tick so we don't rebuild the feed (renderFeed)
        // from inside this same observer callback batch.
        if ((state.filterUpdateCountdownTimer || state.pendingListUpdate) && state.currentVisibleItemId !== item.id) {
          clearPendingFilterUpdates();
          setTimeout(() => refreshViewsPreservingPosition(), 0);
        }

        state.currentVisibleItemId = item.id;
        initOrGetHls(video, item, idx);
        video.play().catch(() => {});
        ensureMetaLoaded(item.id).then(meta => applySlideMeta(idx, item, meta));
      } else {
        state.visibleSlideIndices.delete(idx);
        video.pause();
        destroySlideHls(idx, video);
      }
    });
  }, { threshold: 0.6 });

  document.querySelectorAll('.slide').forEach(slide => state.observer.observe(slide));
}

// ---------- Init ----------
// Updates the total live-count badge on the navbar's Live button — counts
// every live stream in the whole dataset, regardless of any active filter.
function updateNavLiveCount() {
  const count = dataset.filter(item => isStreamLive(item.id)).length;
  if (count > 0) {
    navLiveCountBadge.textContent = String(count);
    navLiveCountBadge.hidden = false;
  } else {
    navLiveCountBadge.hidden = true;
  }
}

async function init() {
  await fetchLiveNowData(); // wait for initial live status before first render
  updateNavLiveCount();
  refreshViews();
  showControls();
  setInterval(pollLiveStatus, LIVE_POLL_INTERVAL_MS);
  setInterval(pollVisibleMeta, META_POLL_INTERVAL_MS);
}

// Refreshes status/goal/favoritedCount only for the stream(s) currently
// visible on screen — scrolled-off slides are left with their last-known
// (cached) values until they become visible again.
async function pollVisibleMeta() {
  await Promise.all(
    Array.from(state.visibleSlideIndices).map(async (idx) => {
      const item = state.currentFilteredDataset[idx];
      if (!item) return;
      const meta = await refreshMetaForId(item.id);
      applySlideMeta(idx, item, meta);
    })
  );
}

init();
