import './styles.css';
import { folders as demoFolders, sectionCopy, sections, titles as demoTitles, type Section, type Title } from './data';
import { loadSeriesStream, loadXtreamCatalog, loadXtreamSection, type XtreamCategoryIds, type XtreamFolders, type XtreamProfile, type XtreamSection } from './xtream';

const heroImage = '/manus-storage/public/async-images/xH0LbKZRTiv94OK5IGgL3M/image-1.webp';
let titles: Title[] = demoTitles;
let folders: XtreamFolders = { ...demoFolders };
let categoryIds: XtreamCategoryIds = { 'Live TV': {}, Movies: {}, Series: {} };
let activeSection: Section = 'Home';
let activeFolder = folders.Home[0];
let focusedId = 'play-featured';
let selectedTitle: Title | null = null;
let playerTitle: Title | null = null;
let playerFullscreen = false;
let subtitlesOn = true;
let settingsOpen = false;
let providerState: 'demo' | 'loading' | 'connected' | 'error' = 'demo';
let providerMessage = 'Demo library — add your Xtream connection in Settings';
let contentOffset = 0;
let canLoadMore = false;
let query = '';

const demoVideo = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';

const app = document.querySelector<HTMLDivElement>('#app')!;

function loadXtreamProfile(): XtreamProfile {
  try {
    const stored = localStorage.getItem('goldenbox.xtream.profile');
    return stored ? { server: '', username: '', password: '', ...JSON.parse(stored) } : { server: '', username: '', password: '' };
  } catch { return { server: '', username: '', password: '' }; }
}

let xtreamProfile = loadXtreamProfile();

function escapeAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function visibleTitles() {
  const base = activeSection === 'Home' ? titles : titles.filter((item) => item.type === activeSection);
  const hasXtreamResults = base.some((item) => item.source === 'xtream');
  const filteredByFolder = hasXtreamResults || activeFolder.toLowerCase().startsWith('all') || ['Continue watching', 'Trending now', 'New releases', 'Top rated'].includes(activeFolder)
    ? base
    : base.filter((item) => item.genre.toLowerCase().includes(activeFolder.replace(/s$/, '').toLowerCase()) || (activeFolder === 'Trending' && (item.rating >= 8.5 || item.badge === 'Featured')) || (activeFolder === 'Entertainment' && item.type === 'Live TV'));
  return query.trim() ? filteredByFolder.filter((item) => item.title.toLowerCase().includes(query.toLowerCase())) : filteredByFolder;
}

function card(title: Title) {
  return `<button class="poster-card focusable" data-focus="card-${title.id}" data-title="${title.id}" aria-label="Open details for ${title.title}">
    <span class="poster-wrap"><img src="${title.poster}" alt="${title.title} poster" loading="lazy" />${title.badge ? `<span class="badge">${title.badge}</span>` : ''}<span class="play-hint">▶</span></span>
    <span class="poster-title">${title.title}</span>
    <span class="poster-meta">${title.type} · ${title.year}</span>
  </button>`;
}

function playerMarkup(title: Title, fullscreen = false, preview = false) {
  const source = title.streamUrl || demoVideo;
  return `<div class="player-shell ${fullscreen ? 'player-fullscreen' : 'player-preview'}" data-player="true">
    <div class="video-frame">
      <video class="media-video" poster="${title.poster}" preload="metadata" ${fullscreen ? 'autoplay muted' : ''}>
        <source src="${escapeAttribute(source)}" type="${title.streamType === 'ts' ? 'video/mp2t' : 'video/mp4'}" />
        ${subtitlesOn ? '<track kind="subtitles" src="/subtitles/demo-ar.vtt" srclang="ar" label="العربية" default />' : ''}
      </video>
      <div class="video-empty"><span class="video-mark">▶</span><strong>${preview ? 'Live preview' : 'GOLDEN BOX player'}</strong><small>${preview ? 'Press Enter for full screen' : (title.streamUrl ? 'Xtream stream' : 'Demo source — connect your provider to play')}</small></div>
      <div class="player-topline"><span class="quality-pill">${title.type === 'Live TV' ? 'LIVE' : '4K UHD'}</span><span>${title.title}</span><button class="player-close focusable" data-focus="player-close" data-action="close-player" aria-label="Close player">×</button></div>
      <div class="player-controls"><button class="player-control focusable" data-focus="player-play" data-action="play-pause" aria-label="Play or pause">▶</button><button class="player-control focusable" data-focus="player-back" data-action="seek-back" aria-label="Back ten seconds">↶</button><button class="player-control focusable" data-focus="player-forward" data-action="seek-forward" aria-label="Forward ten seconds">↷</button><div class="player-progress"><span></span></div><span class="player-time">00:00 / 02:14</span><button class="player-control text-control focusable ${subtitlesOn ? 'enabled' : ''}" data-focus="player-subtitles" data-action="subtitles" aria-label="Toggle subtitles">CC</button><button class="player-control text-control focusable" data-focus="player-fullscreen" data-action="toggle-fullscreen" aria-label="Toggle full screen">⛶</button></div>
    </div>
  </div>`;
}

function render() {
  const copy = sectionCopy[activeSection];
  const list = visibleTitles();
  const hero = titles[0] || demoTitles[0];
  const livePreviewTitle = titles.find((item) => item.type === 'Live TV') || demoTitles.find((item) => item.type === 'Live TV') || demoTitles[0];
  const shelf = list;
  app.innerHTML = `
    <main class="app-shell" style="--hero-image: url('${heroImage}')">
      <div class="ambient-glow"></div>
      <header class="topbar">
        <button class="brand focusable" data-focus="brand" aria-label="GOLDEN BOX home"><span class="aperture"><i></i></span><span class="brand-name">GOLDEN<span> BOX</span></span><small>TV</small></button>
        <nav class="nav-pills" aria-label="Primary navigation">
          ${sections.map((section) => `<button class="nav-item focusable ${activeSection === section ? 'active' : ''}" data-focus="nav-${section}" data-section="${section}">${section}</button>`).join('')}
        </nav>
        <div class="utility-actions">
          <button class="icon-button focusable" data-focus="search" data-action="search" aria-label="Search">⌕</button>
          <button class="icon-button focusable" data-focus="settings" data-action="settings" aria-label="Settings">⚙</button>
        </div>
      </header>

      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow">${copy.eyebrow} <span class="live-dot"></span></p>
          <h1 id="hero-title">${activeSection === 'Home' ? hero.title : copy.title}</h1>
          <p class="hero-tags">${activeSection === 'Home' ? hero.genre : 'Curated collection'} <span>·</span> 4K <span>·</span> Dolby Atmos</p>
          <p class="hero-description">${activeSection === 'Home' ? hero.description : copy.description}</p>
          <div class="hero-actions">
            <button class="primary-cta focusable" data-focus="play-featured" data-action="play">▶ <span>${activeSection === 'Home' ? 'Play featured' : 'Explore shelf'}</span></button>
            <button class="ghost-cta focusable" data-focus="info-featured" data-action="info">More info <span>→</span></button>
          </div>
        </div>
        <div class="hero-poster"><img src="${hero.poster}" alt="${hero.title} poster" /><div class="poster-shine"></div></div>
        <div class="hero-vignette"></div>
      </section>

      ${activeSection === 'Live TV' ? `<section class="live-stage" aria-label="Live TV preview">
        <div class="live-stage-heading"><div><p class="eyebrow">Live channel preview</p><h2>Watch before you open</h2></div><span class="live-now-pill"><i></i> Live now</span></div>
        <div class="live-stage-layout">
          ${playerMarkup(livePreviewTitle, false, true)}
          <div class="live-channel-list"><p class="folder-label">Channels</p>${titles.filter((item) => item.type === 'Live TV').map((channel) => `<button class="channel-item focusable" data-focus="channel-${channel.id}" data-title="${channel.id}"><span class="channel-thumb"><img src="${channel.poster}" alt="" /></span><span><b>${channel.title}</b><small>${channel.genre}</small></span><em>LIVE</em></button>`).join('')}<button class="channel-item focusable" data-focus="channel-demo" data-action="open-player"><span class="channel-thumb channel-icon">▶</span><span><b>World Cinema</b><small>Featured stream</small></span><em>LIVE</em></button></div>
        </div>
      </section>` : ''}

      <section class="content-area" aria-label="Content folders and cards">
        <div class="section-heading"><div><p class="eyebrow">Your library</p><h2>${activeSection === 'Home' ? 'Browse your library' : `${activeSection} library`}</h2></div><span class="shelf-count">${shelf.length} titles</span></div>
        <div class="library-layout">
          <aside class="folder-rail" aria-label="Folders">
            <p class="folder-label">Folders</p>
            ${folders[activeSection].map((folder) => `<button class="folder-item focusable ${activeFolder === folder ? 'active' : ''}" data-focus="folder-${folder}" data-folder="${folder}"><span class="folder-icon">▱</span>${folder}</button>`).join('')}
          </aside>
          <div class="catalog-grid">${shelf.length ? shelf.map(card).join('') : '<p class="empty-state">No titles loaded for this section yet.</p>'}${canLoadMore && providerState === 'connected' ? '<button class="load-more focusable" data-focus="load-more" data-action="load-more">＋ Load more</button>' : ''}</div>
        </div>
      </section>

    </main>
    ${selectedTitle ? detailsModal(selectedTitle) : ''}
    ${playerTitle ? `<div class="player-overlay ${playerFullscreen ? 'is-fullscreen' : ''}" data-action="close-player">${playerMarkup(playerTitle, playerFullscreen, false)}</div>` : ''}
    ${settingsOpen ? settingsModal() : ''}
    <div class="toast" role="status" aria-live="polite"></div>
  `;
  bindEvents();
  restoreFocus();
}

function detailsModal(title: Title) {
  return `<div class="modal-backdrop" data-action="close-details"><section class="details-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" data-modal="true">
    <button class="modal-close focusable" data-focus="modal-close" data-action="close-details" aria-label="Close details">×</button>
    <div class="detail-image"><img src="${title.poster}" alt="${title.title} poster" /></div>
    <div class="detail-copy"><p class="eyebrow">${title.type} <span>·</span> ${title.year}</p><h2 id="detail-title">${title.title}</h2><div class="detail-metrics"><span class="rating">★ ${title.rating}</span><span>${title.runtime}</span><span>4K UHD</span></div><p>${title.description}</p><div class="cast"><span>Cast</span>${title.cast.map((person) => `<b>${person}</b>`).join('')}</div><div class="detail-actions"><button class="primary-cta focusable" data-focus="detail-play" data-action="play">▶ Play now</button><button class="ghost-cta focusable" data-focus="detail-subtitles" data-action="subtitles">CC Subtitles</button></div></div>
  </section></div>`;
}

function showToast(message: string) {
  const toast = document.querySelector<HTMLDivElement>('.toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.setTimeout(() => toast.classList.remove('visible'), 2200);
}

function settingsModal() {
  const saved = Boolean(xtreamProfile.server && xtreamProfile.username && xtreamProfile.password);
  return `<div class="modal-backdrop settings-backdrop" data-action="close-settings"><section class="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <button class="modal-close focusable" data-focus="settings-close" data-action="close-settings" aria-label="Close settings">×</button>
    <div class="settings-header"><span class="settings-icon">⚙</span><div><p class="eyebrow">Provider connection</p><h2 id="settings-title">Xtream IPTV</h2></div>${saved ? '<span class="saved-dot">Saved on this device</span>' : ''}</div>
    <p class="settings-intro">Save your provider connection once. GOLDEN BOX will restore it automatically the next time it opens.</p>
    <div class="settings-form">
      <label>Server URL<input class="text-input focusable" data-focus="xtream-server" data-field="server" value="${escapeAttribute(xtreamProfile.server)}" placeholder="https://provider.example.com" autocomplete="url" /></label>
      <label>Username<input class="text-input focusable" data-focus="xtream-username" data-field="username" value="${escapeAttribute(xtreamProfile.username)}" placeholder="Xtream username" autocomplete="username" /></label>
      <label>Password<input class="text-input focusable" data-focus="xtream-password" data-field="password" type="password" value="${escapeAttribute(xtreamProfile.password)}" placeholder="Xtream password" autocomplete="current-password" /></label>
    </div>
    <div class="settings-footer"><span class="settings-note">Stored locally on this device. Never commit these values to GitHub.</span><div class="detail-actions"><button class="ghost-cta focusable" data-focus="settings-cancel" data-action="close-settings">Cancel</button><button class="primary-cta focusable" data-focus="settings-save" data-action="save-xtream">Save connection</button></div></div>
  </section></div>`;
}

async function connectXtream() {
  if (!xtreamProfile.server || !xtreamProfile.username || !xtreamProfile.password) return;
  providerState = 'loading';
  providerMessage = 'Checking account and loading categories…';
  render();
  try {
    const catalog = await loadXtreamCatalog(xtreamProfile);
    titles = [];
    folders = catalog.folders;
    categoryIds = catalog.categoryIds;
    contentOffset = 0;
    canLoadMore = false;
    activeSection = 'Home';
    activeFolder = folders.Home[0];
    providerState = 'connected';
    providerMessage = `Connected. Select Live TV, Movies, or Series to load content`;
    render();
    showToast(catalog.warnings.length ? 'Connected with some category warnings.' : 'Xtream connected. Choose a section to load content.');
  } catch (error) {
    providerState = 'error';
    providerMessage = error instanceof Error ? error.message : 'Could not reach the Xtream server';
    render();
    showToast(providerMessage);
  }
}

async function loadSection(section: Section, folder: string, append = false) {
  if (section === 'Home' || providerState === 'demo' || providerState === 'loading') return;
  const xtreamSection = section as XtreamSection;
  const categoryId = categoryIds[xtreamSection][folder] || categoryIds[xtreamSection][folder.trim().toLowerCase()];
  const pageSize = 500;
  if (!append) { contentOffset = 0; titles = []; }
  providerState = 'loading';
  providerMessage = `Loading ${folder} (${contentOffset + 1}–${contentOffset + pageSize})…`;
  render();
  try {
    const page = await loadXtreamSection(xtreamProfile, xtreamSection, categoryId, contentOffset, pageSize);
    titles = append ? [...titles, ...page] : page;
    contentOffset += page.length;
    canLoadMore = page.length === pageSize && contentOffset < 70000;
    providerState = 'connected';
    providerMessage = `${titles.length} items loaded from ${folder}${canLoadMore ? ' · more available' : ''}`;
    render();
  } catch (error) {
    providerState = 'error';
    providerMessage = error instanceof Error ? error.message : `Could not load ${folder}`;
    render();
    showToast(providerMessage);
  }
}

async function startPlayback(title: Title) {
  if (title.seriesId && !title.streamUrl) {
    providerState = 'loading';
    providerMessage = `Loading ${title.title} episodes…`;
    render();
    try {
      const episode = await loadSeriesStream(xtreamProfile, title.seriesId);
      playerTitle = { ...title, streamUrl: episode.url, streamType: episode.type };
    } catch (error) {
      providerState = 'error';
      providerMessage = error instanceof Error ? error.message : 'Could not load the series episodes';
      render();
      showToast(providerMessage);
      return;
    }
  } else {
    playerTitle = title;
  }
  selectedTitle = null;
  playerFullscreen = true;
  providerState = providerState === 'loading' ? 'connected' : providerState;
  render();
}

function handleAction(action: string, target?: HTMLElement) {
  if (action === 'close-details') { selectedTitle = null; focusedId = 'card-emberfall'; render(); return; }
  if (action === 'close-player') { playerTitle = null; playerFullscreen = false; focusedId = 'nav-Live TV'; render(); return; }
  if (action === 'close-settings') { settingsOpen = false; focusedId = 'settings'; render(); return; }
  if (action === 'info') { selectedTitle = titles[0]; render(); return; }
  if (action === 'play') { if (selectedTitle) void startPlayback(selectedTitle); else if (titles[0]) void startPlayback(titles[0]); return; }
  if (action === 'open-player') { playerTitle = titles.find((item) => item.type === 'Live TV') || titles[0]; playerFullscreen = true; render(); return; }
  if (action === 'toggle-fullscreen') { playerFullscreen = !playerFullscreen; render(); return; }
  if (action === 'play-pause') { const video = document.querySelector<HTMLVideoElement>('.player-overlay video, .live-stage video'); if (video) video.paused ? video.play() : video.pause(); return; }
  if (action === 'seek-back' || action === 'seek-forward') { const video = document.querySelector<HTMLVideoElement>('.player-overlay video, .live-stage video'); if (video) video.currentTime = Math.max(0, video.currentTime + (action === 'seek-back' ? -10 : 10)); return; }
  if (action === 'subtitles') { subtitlesOn = !subtitlesOn; showToast(subtitlesOn ? 'Arabic subtitles enabled.' : 'Subtitles disabled.'); return; }
  if (action === 'search') {
    const value = window.prompt('Search GOLDEN BOX', query);
    if (value !== null) { query = value; activeSection = 'Home'; render(); }
    return;
  }
  if (action === 'settings') { settingsOpen = true; focusedId = 'xtream-server'; render(); return; }
  if (action === 'load-more') { void loadSection(activeSection, activeFolder, true); return; }
  if (action === 'save-xtream') {
    const fields = Array.from(document.querySelectorAll<HTMLInputElement>('[data-field]')).reduce<Record<string, string>>((result, input) => { result[input.dataset.field || ''] = input.value.trim(); return result; }, {});
    xtreamProfile = { server: fields.server || '', username: fields.username || '', password: fields.password || '' };
    try { localStorage.setItem('goldenbox.xtream.profile', JSON.stringify(xtreamProfile)); } catch { /* Storage may be unavailable. */ }
    settingsOpen = false;
    render();
    showToast(xtreamProfile.server && xtreamProfile.username && xtreamProfile.password ? 'Xtream connection saved on this device.' : 'Connection cleared. Add all three fields to save it.');
    if (xtreamProfile.server && xtreamProfile.username && xtreamProfile.password) void connectXtream();
    return;
  }
  if (target?.dataset.folder) {
    activeFolder = target.dataset.folder;
    focusedId = `folder-${activeFolder}`;
    render();
    void loadSection(activeSection, activeFolder);
    return;
  }
  if (target?.dataset.section) {
    activeSection = target.dataset.section as Section;
    const sectionFolders = folders[activeSection];
    activeFolder = activeSection === 'Home' ? sectionFolders[0] : (sectionFolders[1] || sectionFolders[0]);
    focusedId = `nav-${activeSection}`;
    render();
    void loadSection(activeSection, activeFolder);
  }
}

function bindEvents() {
  document.querySelectorAll<HTMLVideoElement>('.media-video').forEach((video) => {
    video.addEventListener('play', () => video.closest('.video-frame')?.classList.add('is-playing'));
    video.addEventListener('pause', () => video.closest('.video-frame')?.classList.remove('is-playing'));
  });
  document.querySelectorAll<HTMLElement>('[data-section]').forEach((el) => el.addEventListener('click', () => handleAction('', el)));
  document.querySelectorAll<HTMLElement>('[data-folder]').forEach((el) => el.addEventListener('click', () => handleAction('', el)));
  document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => el.addEventListener('click', (event) => {
    if (el.classList.contains('modal-backdrop') && event.target !== el) return;
    handleAction(el.dataset.action || '', el);
  }));
  document.querySelectorAll<HTMLElement>('[data-title]').forEach((el) => el.addEventListener('click', () => {
    const title = titles.find((item) => item.id === el.dataset.title) || null;
    if (title?.type === 'Live TV') { playerTitle = title; playerFullscreen = false; focusedId = 'player-play'; render(); return; }
    if (title?.source === 'xtream') { void startPlayback(title); return; }
    selectedTitle = title;
    focusedId = 'modal-close';
    render();
  }));
  document.querySelectorAll<HTMLElement>('.focusable').forEach((el) => el.addEventListener('focus', () => { focusedId = el.dataset.focus || focusedId; }));
}

function restoreFocus() {
  const element = document.querySelector<HTMLElement>(`[data-focus="${focusedId}"]`) || document.querySelector<HTMLElement>('.focusable');
  element?.focus();
}

function moveFocus(direction: 'left' | 'right' | 'up' | 'down') {
  const active = document.activeElement as HTMLElement | null;
  const items = Array.from(document.querySelectorAll<HTMLElement>('.focusable')).filter((el) => el.offsetParent !== null);
  if (!active || !items.length) return;
  if (selectedTitle) {
    const index = items.indexOf(active);
    if (direction === 'left' || direction === 'up') items[Math.max(0, index - 1)]?.focus();
    if (direction === 'right' || direction === 'down') items[Math.min(items.length - 1, index + 1)]?.focus();
    return;
  }
  const rect = active.getBoundingClientRect();
  const candidates = items.map((el, index) => ({ el, index, rect: el.getBoundingClientRect() })).filter((item) => item.el !== active);
  const horizontal = direction === 'left' || direction === 'right';
  const forward = direction === 'right' || direction === 'down';
  const scored = candidates.filter(({ rect: r }) => horizontal ? (forward ? r.left > rect.right - 20 : r.right < rect.left + 20) : (forward ? r.top > rect.bottom - 20 : r.bottom < rect.top + 20)).sort((a, b) => {
    const aPrimary = horizontal ? Math.abs(a.rect.left - rect.left) : Math.abs(a.rect.top - rect.top);
    const bPrimary = horizontal ? Math.abs(b.rect.left - rect.left) : Math.abs(b.rect.top - rect.top);
    const aCross = horizontal ? Math.abs(a.rect.top - rect.top) : Math.abs(a.rect.left - rect.left);
    const bCross = horizontal ? Math.abs(b.rect.top - rect.top) : Math.abs(b.rect.left - rect.left);
    return (aCross - bCross) * 4 + aPrimary - bPrimary;
  });
  (scored[0]?.el || items[0]).focus();
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault(); moveFocus(event.key.replace('Arrow', '').toLowerCase() as 'left' | 'right' | 'up' | 'down');
  }
  if (event.key === 'Enter' || event.key === ' ') {
    const active = document.activeElement as HTMLElement | null;
    if (active && active.matches('.focusable')) { event.preventDefault(); active.click(); }
  }
  if (event.key === 'Escape' || event.key === 'Backspace') {
    if (playerTitle) { event.preventDefault(); playerTitle = null; playerFullscreen = false; render(); }
    else if (selectedTitle) { event.preventDefault(); selectedTitle = null; focusedId = 'card-emberfall'; render(); }
  }
});

render();
if (xtreamProfile.server && xtreamProfile.username && xtreamProfile.password) void connectXtream();
