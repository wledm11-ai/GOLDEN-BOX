import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { ContentType, Title } from './data';

export type XtreamProfile = { server: string; username: string; password: string };
export type XtreamSection = 'Live TV' | 'Movies' | 'Series';
export type XtreamFolders = Record<'Home' | 'Live TV' | 'Movies' | 'Series', string[]>;
export type XtreamCategoryIds = Record<'Live TV' | 'Movies' | 'Series', Record<string, string>>;
export type XtreamCatalog = { titles: Title[]; folders: XtreamFolders; warnings: string[]; categoryIds: XtreamCategoryIds };

const fallbackPoster = '/manus-storage/public/async-images/xH0LbKZRTiv94OK5IGgL3M/image-3.webp';

type Category = { category_id: string; category_name: string };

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
    throw new Error(`Cannot reach Xtream server. Check the server URL: ${baseUrl(profile)}`);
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

function categoryNames(items: Category[], fallback: string) {
  const names = items.map((item) => item.category_name).filter(Boolean).slice(0, 80);
  return names.length ? names : [fallback];
}

function categoryMap(items: Category[]) {
  return Object.fromEntries(items.flatMap((item) => {
    const name = String(item.category_name || '').trim();
    return name ? [[name, String(item.category_id)], [name.toLowerCase(), String(item.category_id)]] : [];
  }));
}

function records(value: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(value)) return value.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  if (value && typeof value === 'object') return Object.values(value).filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  return [];
}

export async function loadXtreamCatalog(profile: XtreamProfile): Promise<XtreamCatalog> {
  if (!profile.server || !profile.username || !profile.password) throw new Error('Enter the Xtream server, username, and password first');
  await request(profile, 'get_user_info');
  const results = await Promise.allSettled([
    request<Category[]>(profile, 'get_live_categories'),
    request<Category[]>(profile, 'get_vod_categories'),
    request<Category[]>(profile, 'get_series_categories'),
  ]);
  const warnings: string[] = [];
  const value = (index: number) => {
    const result = results[index];
    if (result.status === 'fulfilled') return result.value;
    warnings.push(result.reason instanceof Error ? result.reason.message : 'Could not load provider categories');
    return [] as Category[];
  };
  const liveCategories = value(0);
  const vodCategories = value(1);
  const seriesCategories = value(2);
  const folders: XtreamFolders = {
    Home: ['All titles', 'Continue watching', 'Trending now', 'New releases', 'Top rated'],
    'Live TV': ['All channels', ...categoryNames(liveCategories, 'General')],
    Movies: ['All movies', ...categoryNames(vodCategories, 'General')],
    Series: ['All series', ...categoryNames(seriesCategories, 'General')],
  };
  return { titles: [], folders, warnings, categoryIds: { 'Live TV': categoryMap(liveCategories), Movies: categoryMap(vodCategories), Series: categoryMap(seriesCategories) } };
}

export async function loadXtreamSection(profile: XtreamProfile, section: XtreamSection, categoryId?: string, start = 0, limit = 500): Promise<Title[]> {
  const extra: Record<string, string> = { limit: String(limit), start: String(start) };
  if (categoryId) extra.category_id = categoryId;
  const streamRequest = async (action: string) => {
    const first = records(await request<unknown>(profile, action, extra));
    if (first.length || !categoryId) return first;
    const categoryOnly = records(await request<unknown>(profile, action, { category_id: categoryId }));
    if (categoryOnly.length) return start ? categoryOnly.slice(start, start + limit) : categoryOnly.slice(0, limit);
    return records(await request<unknown>(profile, action, { limit: String(limit), start: String(start) }));
  };
  if (section === 'Live TV') {
    const categories = await request<Category[]>(profile, 'get_live_categories');
    const streams = await streamRequest('get_live_streams');
    const categoryName = (id: unknown) => categories.find((item) => item.category_id === String(id))?.category_name || 'General';
    return streams.map((item, index) => {
      const id = String(item.stream_id || `live-${index}`);
      const title = titleBase(`xtream-live-${id}`, String(item.name || 'Live channel'), 'Live TV', categoryName(item.category_id), String(item.stream_icon || '') || undefined, undefined, new Date().getFullYear(), item.rating);
      return { ...title, streamUrl: `${baseUrl(profile)}/live/${encodeURIComponent(profile.username)}/${encodeURIComponent(profile.password)}/${item.stream_id || id}.${item.stream_type || 'ts'}`, streamType: String(item.stream_type || 'ts') };
    });
  }
  if (section === 'Movies') {
    const categories = await request<Category[]>(profile, 'get_vod_categories');
    const streams = await streamRequest('get_vod_streams');
    const categoryName = (id: unknown) => categories.find((item) => item.category_id === String(id))?.category_name || 'General';
    return streams.map((item, index) => {
      const id = String(item.stream_id || `movie-${index}`);
      const title = titleBase(`xtream-movie-${id}`, String(item.name || 'Untitled movie'), 'Movie', categoryName(item.category_id), String(item.stream_icon || item.cover || '') || undefined, String(item.plot || ''), item.year, item.rating);
      const extension = String(item.container_extension || 'mp4');
      return { ...title, streamUrl: `${baseUrl(profile)}/movie/${encodeURIComponent(profile.username)}/${encodeURIComponent(profile.password)}/${item.stream_id || id}.${extension}`, streamType: extension };
    });
  }
  const categories = await request<Category[]>(profile, 'get_series_categories');
  const series = await streamRequest('get_series');
  const categoryName = (id: unknown) => categories.find((item) => item.category_id === String(id))?.category_name || 'General';
  return series.map((item, index) => {
    const id = String(item.series_id || `series-${index}`);
    return { ...titleBase(`xtream-series-${id}`, String(item.name || 'Untitled series'), 'Series', categoryName(item.category_id), String(item.cover || '') || undefined, String(item.plot || ''), item.year, item.rating), seriesId: id };
  });
}

export async function loadSeriesStream(profile: XtreamProfile, seriesId: string) {
  const data = await request<{ episodes?: Record<string, Array<Record<string, unknown>>> }>(profile, 'get_series_info', { series_id: seriesId });
  const episode = Object.values(data.episodes || {}).flat().find((item) => item.id || item.episode_num) || null;
  if (!episode) throw new Error('No playable episode was returned for this series');
  const extension = String(episode.container_extension || 'mp4');
  return { url: `${baseUrl(profile)}/series/${encodeURIComponent(profile.username)}/${encodeURIComponent(profile.password)}/${episode.id}.${extension}`, type: extension };
}
