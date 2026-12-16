import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { ContentType, Title } from './data';

export type XtreamProfile = { server: string; username: string; password: string };
export type XtreamFolders = Record<'Home' | 'Live TV' | 'Movies' | 'Series', string[]>;
export type XtreamCatalog = { titles: Title[]; folders: XtreamFolders; warnings: string[] };

const fallbackPoster = '/manus-storage/public/async-images/xH0LbKZRTiv94OK5IGgL3M/image-3.webp';

function baseUrl(profile: XtreamProfile) {
  return profile.server.trim().replace(/\/+$/, '').replace(/\/player_api\.php$/i, '');
}

function apiUrl(profile: XtreamProfile, action: string, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ username: profile.username, password: profile.password, action, ...extra });
  return `${baseUrl(profile)}/player_api.php?${params.toString()}`;
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number, action: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new Error(`Xtream request timed out while loading ${action}`)), milliseconds); });
  return Promise.race([promise, timeout]).finally(() => { if (timer) clearTimeout(timer); });
}

async function request<T>(profile: XtreamProfile, action: string, extra: Record<string, string> = {}): Promise<T> {
  const url = apiUrl(profile, action, extra);
  let status = 200;
  let rawData: unknown;
  try {
    if (Capacitor.isNativePlatform()) {
      const response = await withTimeout(CapacitorHttp.get({ url, headers: { Accept: 'application/json' } }), 25000, action);
      status = response.status;
      rawData = response.data;
    } else {
      const response = await withTimeout(fetch(url, { headers: { Accept: 'application/json' } }), 25000, action);
      status = response.status;
      rawData = await response.json();
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('timed out')) throw error;
    throw new Error(`Cannot reach Xtream server. Check the server URL and make sure it is online: ${baseUrl(profile)}`);
  }
  if (status < 200 || status >= 300) throw new Error(`Xtream server returned HTTP ${status}`);
  const data = (typeof rawData === 'string' ? JSON.parse(rawData) : rawData) as T & { user_info?: { auth?: number; status?: string } };
  if (data.user_info && (data.user_info.auth === 0 || data.user_info.status === 'Disabled')) throw new Error('Xtream login was rejected');
  return data;
}

function year(value: unknown) {
  const parsed = Number.parseInt(String(value || ''), 10);
  return Number.isFinite(parsed) && parsed > 1900 ? parsed : new Date().getFullYear();
}

function rating(value: unknown) {
  const parsed = Number.parseFloat(String(value || '0'));
  return Number.isFinite(parsed) ? Math.min(10, Math.max(0, parsed)) : 0;
}

function titleBase(id: string, name: string, type: ContentType, genre: string, poster: string | undefined, description: string | undefined, itemYear: unknown, itemRating: unknown): Title {
  return { id, title: name || 'Untitled', type, genre: genre || 'General', year: year(itemYear), rating: rating(itemRating), runtime: type === 'Live TV' ? 'Live now' : 'On demand', description: description || 'Available from your Xtream provider.', poster: poster || fallbackPoster, cast: [], badge: type === 'Live TV' ? 'LIVE' : undefined, source: 'xtream' };
}

export async function loadXtreamCatalog(profile: XtreamProfile): Promise<XtreamCatalog> {
  if (!profile.server || !profile.username || !profile.password) throw new Error('Enter the Xtream server, username, and password first');
  await request(profile, 'get_user_info');

  const results = await Promise.allSettled([
    request<Array<{ category_id: string; category_name: string }>>(profile, 'get_live_categories'),
    request<Array<Record<string, unknown>>>(profile, 'get_live_streams', { limit: '500', start: '0' }),
    request<Array<{ category_id: string; category_name: string }>>(profile, 'get_vod_categories'),
    request<Array<Record<string, unknown>>>(profile, 'get_vod_streams', { limit: '200', start: '0' }),
    request<Array<{ category_id: string; category_name: string }>>(profile, 'get_series_categories'),
    request<Array<Record<string, unknown>>>(profile, 'get_series', { limit: '200', start: '0' }),
  ]);
  const warnings: string[] = [];
  const value = <T>(index: number, fallback: T): T => {
    const result = results[index];
    if (result.status === 'fulfilled') return result.value as T;
    warnings.push(result.reason instanceof Error ? result.reason.message : `Xtream request ${index + 1} failed`);
    return fallback;
  };
  const liveCategories = value(0, [] as Array<{ category_id: string; category_name: string }>);
  const liveStreams = value(1, [] as Array<Record<string, unknown>>);
  const vodCategories = value(2, [] as Array<{ category_id: string; category_name: string }>);
  const vodStreams = value(3, [] as Array<Record<string, unknown>>);
  const seriesCategories = value(4, [] as Array<{ category_id: string; category_name: string }>);
  const series = value(5, [] as Array<Record<string, unknown>>);
  if (!liveStreams.length && !vodStreams.length && !series.length) throw new Error(warnings[0] || 'Xtream returned no content');

  const categoryName = (categories: Array<{ category_id: string; category_name: string }>, id: unknown) => categories.find((category) => category.category_id === String(id))?.category_name || 'General';
  const mediaUrl = (kind: 'live' | 'movie', id: unknown, extension: unknown) => `${baseUrl(profile)}/${kind}/${encodeURIComponent(profile.username)}/${encodeURIComponent(profile.password)}/${id}.${extension || (kind === 'live' ? 'ts' : 'mp4')}`;

  const liveTitles = liveStreams.map((item, index) => {
    const id = String(item.stream_id || `live-${index}`);
    const title = titleBase(`xtream-live-${id}`, String(item.name || 'Live channel'), 'Live TV', categoryName(liveCategories, item.category_id), String(item.stream_icon || '') || undefined, undefined, new Date().getFullYear(), item.rating);
    return { ...title, streamUrl: mediaUrl('live', item.stream_id || id, item.stream_type || 'ts'), streamType: String(item.stream_type || 'ts') };
  });

  const vodTitles = vodStreams.map((item, index) => {
    const id = String(item.stream_id || `movie-${index}`);
    const title = titleBase(`xtream-movie-${id}`, String(item.name || 'Untitled movie'), 'Movie', categoryName(vodCategories, item.category_id), String(item.stream_icon || item.cover || '') || undefined, String(item.plot || ''), item.year, item.rating);
    return { ...title, streamUrl: mediaUrl('movie', item.stream_id || id, item.container_extension || 'mp4'), streamType: String(item.container_extension || 'mp4') };
  });

  const seriesTitles = series.map((item, index) => {
    const id = String(item.series_id || `series-${index}`);
    return { ...titleBase(`xtream-series-${id}`, String(item.name || 'Untitled series'), 'Series', categoryName(seriesCategories, item.category_id), String(item.cover || '') || undefined, String(item.plot || ''), item.year, item.rating), seriesId: id };
  });

  const names = (items: Array<{ category_id: string; category_name: string }>, fallback: string) => items.map((item) => item.category_name).filter(Boolean).slice(0, 40).length ? items.map((item) => item.category_name).filter(Boolean).slice(0, 40) : [fallback];
  return {
    titles: [...liveTitles, ...vodTitles, ...seriesTitles],
    folders: { Home: ['All titles', 'Continue watching', 'Trending now', 'New releases', 'Top rated'], 'Live TV': ['All channels', ...names(liveCategories, 'General')], Movies: ['All movies', ...names(vodCategories, 'General')], Series: ['All series', ...names(seriesCategories, 'General')] },
    warnings,
  };
}

export async function loadSeriesStream(profile: XtreamProfile, seriesId: string) {
  const data = await request<{ episodes?: Record<string, Array<Record<string, unknown>>> }>(profile, 'get_series_info', { series_id: seriesId });
  const seasons = Object.values(data.episodes || {}).flat();
  const episode = seasons.find((item) => item.id || item.episode_num) || null;
  if (!episode) throw new Error('No playable episode was returned for this series');
  const extension = String(episode.container_extension || 'mp4');
  return { url: `${baseUrl(profile)}/series/${encodeURIComponent(profile.username)}/${encodeURIComponent(profile.password)}/${episode.id}.${extension}`, type: extension };
}
