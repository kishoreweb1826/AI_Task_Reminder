# HUNTER

HUNTER is an Android voice assistant with tasks, local reminders, live answers, and an on-device music player. `hunter/` contains the Expo SDK 57 app. `hunter-backend/` contains the FastAPI API.

## Connect the services

1. Create a Supabase project. In the SQL Editor, run the [task migration](supabase/migrations/20261202000000_hunter_tasks.sql) once. Copy the project URL and its publishable or legacy `anon` key. The app supports email confirmation and shows a sign-in prompt after confirmation. [Supabase setup](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native)
2. Create a key in Groq Console. Fill `hunter-backend/.env` using `hunter-backend/.env.example`. The Groq key belongs on the server. [Groq quickstart](https://console.groq.com/docs/quickstart)
3. Fill `hunter/.env` using `hunter/.env.example`. Enter your Supabase URL and public key. Use the PC's current LAN IPv4 address in `EXPO_PUBLIC_API_URL` for development, or your Render HTTPS URL when deployed. Both `.env` files are ignored by Git.

If DDGS web search returns no results, set `TAVILY_API_KEY` in the backend `.env` or Render environment. HUNTER then uses Tavily Basic Search for web queries. [Tavily free credits](https://docs.tavily.com/documentation/api-credits)

To enable **Music → YouTube**, set `YOUTUBE_API_KEY` in the backend `.env` and in the Render service environment when deployed. The Google Cloud project must have YouTube Data API v3 enabled. The app searches public music videos and plays them in YouTube's visible player. Playback stops when you close the player or leave HUNTER. [YouTube Data API setup](https://developers.google.com/youtube/v3/getting-started) · [YouTube player policies](https://developers.google.com/youtube/terms/developer-policies-guide)

## Run locally on Windows

Use Node.js 24 LTS and Python 3.13. This workspace also has portable runtimes under `.hunter-tools/`. To use those copies, run the following from the workspace root in each terminal.

```powershell
$hunterTools = (Resolve-Path .hunter-tools).Path
$env:Path = "$hunterTools\node-v24.23.0-win-x64;$hunterTools\python\tools;$env:Path"
```

In the backend terminal, install the dependencies with PowerShell and start the API.

```powershell
Set-Location hunter-backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000/docs`. The phone should see `{"status":"ok"}` at `http://<PC-IPv4>:8000/health` when connected to the same Wi-Fi. To check Groq before configuring Supabase, fill the Groq key, leave both backend Supabase values blank, set `HUNTER_ALLOW_LOCAL_AI=true`, and start Uvicorn on `127.0.0.1` for the Swagger test. Set the flag back to `false` when Supabase is configured.

In the Android app terminal, install dependencies and start Expo.

```powershell
Set-Location hunter
npm.cmd ci
npx.cmd expo start --go --clear
```

Open the QR code on an Android phone running the SDK 57 version of Expo Go. Use the development APK for background playback and lock-screen controls. [Compatible Expo Go builds](https://expo.dev/go) · [Expo Audio configuration](https://docs.expo.dev/versions/v57.0.0/sdk/audio/)

## Deploy the API and build Android APKs

1. Push the workspace source to a GitHub repository and connect it as a new Render Blueprint. The included `render.yaml` selects `hunter-backend/`, the free Python service, and `/health`. Fill the Groq key, Supabase URL, and public key in Render. Check the deployed `/health` endpoint. [Render Blueprints](https://render.com/docs/infrastructure-as-code)
2. From `hunter/`, run `npx.cmd eas-cli@latest login`, then `npx.cmd eas-cli@latest init` to link the Expo project. Add the three `EXPO_PUBLIC_*` variables in the Expo dashboard for the `development` and `preview` environments. The preview APK can use the Render HTTPS URL or, for testing on the same Wi-Fi or hotspot, the PC's private IPv4 address. [Expo build variables](https://docs.expo.dev/eas/environment-variables/)
3. Build and install the development APK. Connect it to Metro to test notifications and music. Once device tests pass, build the preview APK for installation without Metro. [Expo APK builds](https://docs.expo.dev/build-reference/apk/)

```powershell
npx.cmd eas-cli@latest build --profile development --platform android
npx.cmd expo start --dev-client --clear
npx.cmd eas-cli@latest build --profile preview --platform android
```

## Android checks

- Sign up and sign in, then record a question about Chennai weather or type `Convert 100 USD to INR`. Check that HUNTER shows the transcription and speaks its reply. Try recent ISRO news to check web grounding.
- Add a task in the UI and another by voice. Edit a due time, complete a task, delete it, then tap **Undo** within eight seconds. Each sign-in should see its own tasks and task history.
- Grant notifications, create a reminder two minutes ahead, lock the phone, and verify the alert. If Android asks for **Alarms & reminders** access, enable it in the app's system settings. A scheduled reminder can fire with the network disconnected. Each phone schedules its own reminders using the same task identifier.
- Put a local MP3 or FLAC file in the phone's Music folder, grant music access, and select the track. Check the mini player, volume, seek, and lock-screen playback. Starting a voice recording pauses the music.
- In **Music → YouTube**, search for a song, open a result, and play it. Verify that selecting a video pauses local playback and that switching apps closes the YouTube player. **Open in YouTube** opens the selected video in the YouTube app or system browser.

Run `npm.cmd run typecheck` and `npm.cmd run export:android` from `hunter/` to verify the TypeScript and Android bundle locally.
