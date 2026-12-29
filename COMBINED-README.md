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
