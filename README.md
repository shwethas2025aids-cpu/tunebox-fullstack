# TuneBox — Full-stack music streaming starter

A responsive React music streaming interface with an Express/MongoDB API, JWT authentication, playlists, favourites, playback, search, share links, and Socket.IO trending updates.

## Requirements
- Node.js 18+
- MongoDB (local or MongoDB Atlas) for persistent users, songs and playlists

## Run locally
1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a strong `JWT_SECRET`.
2. From this folder run:
   ```bash
   npm run install:all
   npm run dev
   ```
3. Open `http://localhost:5173`.

The API runs on `http://localhost:5000`. If MongoDB is not configured or unavailable, the app serves demo tracks and supports temporary in-memory accounts for UI testing; those accounts are lost when the API restarts. For persistent accounts and playlists, connect MongoDB.

## Production build
```bash
npm run build
npm start --prefix server
```
Serve `client/dist` from a static host and set `CLIENT_URL` plus `VITE_API_URL` for your deployment.

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/songs`, `GET /api/songs/trending`, `POST /api/songs/:id/play`
- `GET /api/me`, `POST /api/me/favorites/:songId`
- `PATCH /api/me/profile`, `POST /api/me/playlists`
- `GET /api/me/playlists/:index`, `POST /api/me/playlists/:index/songs/:songId`
- `PUT /api/me/playlists/:index/visibility`
- `GET /api/shared/:userId/:index` (public playlists only)
- Socket.IO event: `trending:update`

## Notes
- Demo tracks use SoundHelix sample audio and remote artwork for demonstration. Replace them with audio you own or are licensed to stream.
- To populate MongoDB with a catalogue, insert documents matching the Song schema in `server/src/index.js`.
- Playlist owners can publish or make playlists private from the playlist view. Public links open the shared playlist view using the `shared` query parameter.
- Add rate limiting, email verification, password reset, moderation, upload validation, and production secrets management before public deployment.
