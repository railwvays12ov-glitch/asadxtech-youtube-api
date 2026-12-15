# YouTube Downloader API

YouTube video and audio download links. Hosted on Vercel, usable from the bot and anywhere else.

## Endpoints

All endpoints except health need the API key, as header `x-api-key: YOUR_KEY` or query `?key=YOUR_KEY`.

- `GET /api/health` — service status, whether the API key is set
- `GET /api/download?url=<YouTube link>&format=mp4` — video download link
- `GET /api/download?url=<YouTube link>&format=mp3` — audio download link

The home page is a simple downloader: paste a YouTube link, choose MP4 or MP3, enter the API key, and tap the download button.

## Environment variables (Vercel project settings)

- `API_KEY` — any long random text you choose, 25 or more characters. The bot and your other projects send this key.

After adding or changing environment variables, redeploy the project.

## Notes

- Download links come from free services tried in a chain, so one being down does not break the API.
- Video is usually 360p with sound. Audio is usually 128kbps.
- Download links expire after some hours, request a fresh one when needed.

- Source lives on GitHub (ASDxTECH). Pushing to the main branch auto-deploys on Vercel.
