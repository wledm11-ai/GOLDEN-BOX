export type ContentType = 'Movie' | 'Series' | 'Live TV';

export type Title = {
  id: string;
  title: string;
  type: ContentType;
  genre: string;
  year: number;
  rating: number;
  runtime: string;
  description: string;
  poster: string;
  cast: string[];
  badge?: string;
  streamUrl?: string;
  streamType?: string;
  seriesId?: string;
  source?: 'demo' | 'xtream';
};

const storage = '/manus-storage/public/async-images/xH0LbKZRTiv94OK5IGgL3M/';

export const titles: Title[] = [
  {
    id: 'emberfall', title: 'Emberfall', type: 'Movie', genre: 'Action, Fantasy', year: 2026,
    rating: 8.7, runtime: '2h 14m',
    description: 'A lone archer holds the last mountain gate as a burning army climbs toward the wall.',
    poster: `${storage}image-2.webp`, cast: ['Mara Voss', 'Kenji Vale', 'Sol Reyes'], badge: 'Featured',
  },
  {
    id: 'neon-circuit', title: 'Neon Circuit', type: 'Movie', genre: 'Sci-Fi, Action', year: 2025,
    rating: 8.2, runtime: '1h 58m',
    description: 'A courier outruns a city-wide blackout to deliver the one file that can reboot tomorrow.',
    poster: `${storage}image-3.webp`, cast: ['Iris Chen', 'Dax Morgan', 'Nia Park'],
  },
  {
    id: 'hollow-pines', title: 'Hollow Pines', type: 'Series', genre: 'Mystery, Drama', year: 2025,
    rating: 8.9, runtime: '8 episodes',
    description: 'A vanished radio host leaves a trail of lanterns through the forest where no map is accurate.',
    poster: `${storage}image-4.webp`, cast: ['Eli North', 'June Calder', 'Ravi Singh'], badge: 'Series',
  },
  {
    id: 'ringfall', title: 'Ringfall', type: 'Movie', genre: 'Sci-Fi, Adventure', year: 2024,
    rating: 7.8, runtime: '2h 06m',
    description: 'An astronaut wakes beneath a ringed planet with nine minutes to change the mission log.',
    poster: `${storage}image-5.webp`, cast: ['Tessa Ward', 'Omar Zane', 'Luca West'],
  },
  {
    id: 'velvet-hour', title: 'The Velvet Hour', type: 'Series', genre: 'Crime, Thriller', year: 2026,
    rating: 8.5, runtime: '10 episodes',
    description: 'A midnight deal turns a quiet hotel into the most dangerous room in the city.',
    poster: `${storage}image-4.webp`, cast: ['Ada Bell', 'Jules Hart', 'Mina Fox'], badge: 'Series',
  },
  {
    id: 'above-tide', title: 'Above the Tide', type: 'Movie', genre: 'Adventure, Drama', year: 2025,
    rating: 8.0, runtime: '1h 49m',
    description: 'Two climbers trace a frozen river above the clouds before spring erases their route.',
    poster: `${storage}image-2.webp`, cast: ['Noah Lin', 'Sana Cole', 'Theo Ray'],
  },
  {
    id: 'night-city', title: 'Night City', type: 'Movie', genre: 'Action, Crime', year: 2023,
    rating: 7.6, runtime: '2h 01m',
    description: 'One last drive through a sleepless metropolis becomes a race against the sunrise.',
    poster: `${storage}image-3.webp`, cast: ['Milo Grant', 'Aya Stone', 'Jae Kim'],
  },
  {
    id: 'aurora-live', title: 'Aurora Live', type: 'Live TV', genre: 'World, Culture', year: 2026,
    rating: 7.9, runtime: 'Live now',
    description: 'A live window into the night: music, city lights, and stories from around the world.',
    poster: `${storage}image-3.webp`, cast: ['GOLDEN BOX Live'], badge: 'LIVE',
  },
];

export const sections = ['Home', 'Live TV', 'Movies', 'Series'] as const;
export type Section = typeof sections[number];

export const sectionCopy: Record<Section, { eyebrow: string; title: string; description: string }> = {
  Home: { eyebrow: 'Tonight on GOLDEN BOX', title: 'Your night starts here.', description: 'A hand-picked shelf of worlds worth getting lost in.' },
  'Live TV': { eyebrow: 'Live now', title: 'Stay in the moment.', description: 'Channels and events ready for your next watch.' },
  Movies: { eyebrow: 'The movie shelf', title: 'Stories with a pulse.', description: 'Big worlds, sharp turns, and one more before bed.' },
  Series: { eyebrow: 'Series to stay with', title: 'The next episode is waiting.', description: 'Long-form stories built for the long weekend.' },
};

export const folders: Record<Section, string[]> = {
  Home: ['All titles', 'Continue watching', 'Trending now', 'New releases', 'Top rated'],
  'Live TV': ['All channels', 'News', 'Sports', 'Entertainment', 'Kids'],
  Movies: ['All movies', 'Action', 'Sci-Fi', 'Drama', 'Family'],
  Series: ['All series', 'Trending', 'Crime', 'Mystery', 'Comedy'],
};
