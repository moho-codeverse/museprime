# MusePrime + MultiMuseAI + Agentverse — Combined Project

One combined project for Moho: MusePrime base (Tauri 2 + Rust + TypeScript/React-style frontend), Agentverse feature panel, MultiMuseAI feature concepts implemented as original code.

## Architecture
- Base: MusePrime fork code (`shihabx01/museprime`, Apache-2.0), upstream features untouched.
- Agentverse panel: `src/agentverse.ts` + `src/agentverse.css`, wired in `src/main.ts` via `initAgentverse()`. Additive only.
- Native Agentverse Rust/egui app remains separate source (`agentverse-fix-src` v3.2.0, 160 tests) — its features are reimplemented in TypeScript here, not copied.
- MultiMuseAI: concepts only (HQ 3D office, debate/Decision Card, relay, Spaces Hub, trend, note map, Character Bible). No APK code/assets copied.
- State: localStorage panel state. Cloud voice engines key-gated selectors, keys sessionStorage only, never in code.
- Ban-risk additions excluded: no new multi-account session automation, per-account proxy, auto-approve clicking, quota/avatar scraping, token pooling.

## Feature matrix
| Feature | MusePrime | MultiMuseAI | Agentverse | Combined |
|---|---|---|---|---|
| Account hub / switcher | ✅ upstream | ✅ slots | website connect | upstream kept |
| Prompt/Skill Vault | ✅ | ✅ presets | ✅ | kept + Character Bible |
| Encrypted backup | ✅ | ✅ JSON | ✅ AES-GCM | kept |
| WhatsApp/Telegram Web | ✅ | — | link | kept |
| Office/HQ view | — | ✅ 3D island | ✅ modern/HQ | ✅ panel |
| Command Chat @Name | — | group chat | ✅ | ✅ |
| Debate + Decision Card | — | ✅ | ✅ | ✅ |
| Relay AI-to-AI | telegram relay | ✅ estafet | ✅ | ✅ |
| Company org/budget/approval | — | — | ✅ Paperclip-style | ✅ |
| Crew/SOP pipeline | — | — | ✅ | ✅ |
| Spaces Hub/Notes/Trend | notebook | ✅ | ✅ | ✅ |
| Voice command BN/HI/EN | — | — | ✅ | ✅ push-to-talk |
| Voice meeting | — | — | ✅ | ✅ |
| Voice engines Meta/ElevenLabs/OpenAI/Azure/Gemini/local | — | — | ✅ | ✅ selector |
| Computer use gate | — | — | ✅ | ✅ UI gate |
| EN/বাংলা, sky blue-white Glass | partial | — | ✅ | ✅ |

## Setup / build
Prereqs: Node 20+, Rust stable, Tauri 2 prerequisites per OS.
```bash
npm ci
npm run build        # frontend tsc + vite
npm run tauri dev    # desktop dev
npm run tauri build  # Windows MSI/portable, macOS dmg, Linux AppImage/deb
```
- Windows: MSVC + WebView2. SmartScreen More info -> Run anyway (unsigned).
- Android: `npm run tauri android build` (Android SDK/NDK, Java 17).
- iOS: unsigned IPA, SideStore/AltStore sideload, no $99 fee. Needs Mac/Xcode or CI.
- macOS: unsigned dmg, `xattr -cr` if Gatekeeper blocks.
- Linux: AppImage `chmod +x`, or deb install.

## Licenses
- MusePrime: Apache-2.0, see `LICENSE`. Keep notices.
- Agentverse panel code: original, written for Moho.
- MultiMuseAI: feature concepts only, no copied code/assets/design.
- Fonts/icons: check upstream notices before redistribution.

## Status / honest partials
- Frontend build verified. Panel local state, not yet wired into upstream account/broadcast backend.
- Cloud voice live needs user's own API keys. Computer gate is permission UI, not actuator.
- GitHub fork/push pending Moho granting Muse app repository access.

## Upstream features kept — nothing cut (verified)
Diff vs upstream: 3 files, 138 insertions, 0 deletions. Only new `src/agentverse.ts`, `src/agentverse.css`, 2-line hook in `src/main.ts`.
Kept untouched: multi-account switcher/slots, Android switcher, WhatsApp/Telegram Web unlimited + mobile-fit, Prompt/Skill Vault live push, 1-tap encrypted backup, bug report + Telegram relay + live fix tracker, account card delete, proxy settings upstream, PIN, auto-update, all platform builds (Windows MSI/portable, Android APK, iOS IPA, Linux AppImage/deb, macOS dmg).
No new ban-risk automation added beyond upstream existing code.

## Agentverse upstream wiring (2026-12-29)
- Bridge: `registerAgentverseBridge()` in src/agentverse.ts, registered in
  src/main.ts bindEvents() (only main.ts change besides import hook).
- Hooks used: accounts from ManagerSnapshot, native send via Tauri
  `send_direct_message` (same path as PrimeHub sendNativeDirectPrompt),
  web accounts via exported `setBroadcastPromptDraft()` + Broadcast tab,
  notes via `upsert_note` command, toast via snapshot.notice.
- Command Chat: @all = native accounts parallel + web prompt in Broadcast;
  @Name matches account alias; @A then @B chain relays reply sequentially.
  Debate sends to up to 4 native accounts, Decision Card saved as note.
  Relay forwards last native reply. Voice text uses same routing.
- Panel extras: search (workers/notes/tasks/log/accounts), Export/Import
  JSON backup, localStorage persistence unchanged.
- Still local: office/company/crew/SOP/spaces/meeting/computer gate state,
  cloud voice engines key-gated selectors, web-account paste is manual
  (upstream design). No new account automation added.

## Computer Use Backend plan (2026-12-30)
UI-ready now (Computer tab): capability cards Screen / Keyboard / Mouse /
Camera / Files / Clipboard / Shell, each Single (ask every time) / Always
(allowlisted only) / Off, master All Agents toggle, allowlist, access log,
red STOP (forces every capability OFF). Delete/send/pay always confirm,
nothing uploads without permission, camera never background.

Actuator = Tauri Rust plugin (next step, not yet wired). Command stubs:
```rust
#[tauri::command] async fn av_screen_capture(monitor: u32) -> Result<String,String> // xcap/screenshots -> PNG base64, permission checked
#[tauri::command] async fn av_mouse(action: String, x: i32, y: i32, button: String) -> Result<(),String> // enigo / SendInput
#[tauri::command] async fn av_keyboard(text: String, keys: Vec<String>) -> Result<(),String> // enigo type + shortcut
#[tauri::command] async fn av_camera_snap() -> Result<String,String> // nokhwa, OS prompt, one frame only
#[tauri::command] async fn av_file_read(path: String) -> Result<String,String> // Tauri fs scope, allowlisted folders only
#[tauri::command] async fn av_file_write(path: String, content: String) -> Result<(),String> // confirm before overwrite/delete
#[tauri::command] async fn av_clipboard_read() -> Result<String,String> // confirm each read
#[tauri::command] async fn av_shell_run(cmd: String, args: Vec<String>) -> Result<String,String> // allowlisted programs only, logged, timeout
#[tauri::command] async fn av_stop_all() -> Result<(),String> // kill shell children, clear session grants
```
Every command checks: master access mode + per-capability mode + app
allowlist + session grant, writes access log, honours STOP. Frontend calls
via `invoke("av_...", {...})` only after user grant in the Computer tab.

## Skydive / Freefall / OpenSky research (legitimate ideas only)
- OpenAI Skydive (proprietary, concept only): continuous live screen video +
  voice tokens replacing screenshot->think->click loop, much faster actions.
- Freefall (MIT, walidboulanouar/freefall): BYOK/local models, MCP server as
  hands for coding agents, dry-run/background/drive/guide modes, double-Esc
  emergency stop, change-gated screen frames. Ideas taken: modes, stop, MCP.
- OpenSky/Opensky (MIT, saadkamal/opensky): cross-platform Windows/Linux/Mac,
  signed installers, auto-update, live voice+screen, local Whisper STT.
  Ideas taken: Windows-first signed build, local STT.
- Open Skydive (Apache-2.0): privacy/approval controls, local ASR/OCR, click
  confirmation. Ideas taken: confirm pill, policy engine.
- Excluded: unsafe shared gateways, shared/leaked keys, quota bypass, token
  pooling, session harvesting, subscription reuse tricks. Own keys/local
  models only.
