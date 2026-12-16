# CinemaBox TV — Requirements

- Build a lightweight streaming-style TV interface for Android TV Box and Google TV.
- Match the supplied visual direction: dark cinematic backdrop, navy/charcoal surfaces, amber-gold highlights, rounded poster cards.
- Optimize for wide TV screens at 1080p and 4K, with readable sizing from a distance.
- Support remote/keyboard navigation: Arrow keys, Enter/Space, and Escape/Backspace.
- Keep focus states high contrast and visible on nav items, buttons, and media cards.
- Include top navigation for Home, Live TV, Movies, and Series.
- Include a hero feature with genre, title, description, and primary action.
- Include poster shelves with concise labels and category badges.
- Display folders vertically inside each top-level section, with a clear active-folder state.
- Display catalog cards in a five-card-per-row TV grid with vertical page scrolling.
- Selecting a title opens a detail view with description, rating, and cast chips.
- Live TV must expose a small in-section preview before opening the player full screen.
- Movie and series playback must expose play/pause, seek backward/forward, full-screen, and subtitle controls.
- Keep the current player source replaceable by Xtream stream URLs and provider subtitle tracks.
- Package the application as a landscape Android TV app named GOLDEN BOX with application ID `com.goldenbox.tv`.
- Leave clear integration seams for TMDB metadata/images, online subtitles, and Xtream playlists; do not require secrets in this prototype.
- Use sample content only; do not imply the sample catalog is connected to a real service.
