# Tasbeeh (مسبحة) App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free, offline, Arabic tasbeeh (prayer-bead counter) app shipped as a PWA for all devices plus an Android APK that adds a floating bubble and true background auto-counting.

**Architecture:** One Vite + TypeScript web app. Pure counting logic lives in `src/core/` (unit-tested, no DOM). UI is plain TS modules rendering into `#app`. Capacitor wraps the same build into an Android app; a custom Kotlin Capacitor plugin (`Tasbeeh`) runs a foreground service that owns the count while auto-count or the bubble is active, and hands the result back to the web layer.

**Tech Stack:** Node LTS, Vite, TypeScript, Vitest (+ jsdom), vite-plugin-pwa, Capacitor (latest stable major) with `@capacitor/android`, Kotlin, JUnit 4.

**Spec:** `docs/superpowers/specs/2026-12-11-tasbeeh-app-design.md`

## Global Constraints

- Cost is zero: no paid services, no paid libraries. Hosting = GitHub Pages; APK = GitHub Releases.
- No network calls at runtime of any kind: no analytics, no update checks, no fonts/CDN at runtime (bundle fonts or use system Arabic fonts).
- No accounts, no ads, no tracking. All data stays on the device.
- Full Arabic UI: `<html lang="ar" dir="rtl">`. Every user-facing string is Arabic.
- Fully offline after first load (service worker precaches everything). The APK bundles the web files and never loads them remotely.
- Anything essential is at most 2 taps from the main screen. The main screen is the tasbeeh counter.
- Counts must never be lost or double-counted. Persist after every change.
- Default auto-count target 100, max 1000. Auto-count requires a target.
- Target presets: 33 / 100 / 1000 / custom / none.
- Long vibration on round completion; short vibration every 33 counts.
- Placeholder app name: "مسبحة". Android applicationId: `app.misbaha.tasbeeh`.
- Android permissions: `SYSTEM_ALERT_WINDOW` (bubble), `POST_NOTIFICATIONS` (13+), `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `VIBRATE`. Explain before requesting each one; the app keeps working without them, minus that feature.
- Signing keystore is generated once and kept out of git.

## Review Focus

1. **Corrupt or old saved data** (manual edits, a schema change, a half-written save): the app must start with defaults and must not crash. → test in Task 4.
2. **Clock jumps during web auto-count** (user changes the time, or the phone sleeps for hours): count never goes below its start and never above the target. → test in Task 2.
3. **The day changes mid-session / the user skips days**: the streak resets after a missed day and survives the gap from 23:59 to 00:01. → test in Task 3.
4. **Switching dhikr while auto-count or the bubble is running**: the running session keeps its own dhikr; the counts of other dhikr don't change. → test in Task 10 (`reconcile`).
5. **The app is killed while the native session runs, and the user reopens it**: the web side reads the native state on start and doesn't apply the same delta twice. → test in Task 10 and Kotlin test in Task 11.

---

### Task 0: Install the toolchain (owner approves each install)

Node and the Android SDK are missing on this machine (`node` is not found, Java is 1.8, there is no Android SDK).

- [ ] **Step 1:** Ask the owner to approve, then run `winget install OpenJS.NodeJS.LTS` and `winget install Google.AndroidStudio`.
- [ ] **Step 2:** The owner opens Android Studio once and completes the setup wizard (it installs the SDK and the bundled JDK).
- [ ] **Step 3:** Verify: `node -v` prints v20 or higher. `"$LOCALAPPDATA/Android/Sdk/platform-tools/adb" version` prints a version.

Tasks 1–9 need Node only. Tasks 10–13 need Android Studio.

---

### Task 1: Scaffold + counter core

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.ts`
- Create: `src/core/types.ts`, `src/core/counter.ts`
- Test: `src/core/counter.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // types.ts
  export type DhikrId = string;
  export interface Dhikr { id: DhikrId; text: string; custom: boolean }
  export interface CounterState { count: number; round: number; target: number | null } // round starts at 1
  export type TickEvent = 'tick' | 'milestone33' | 'roundComplete';
  // counter.ts
  export function increment(s: CounterState): { state: CounterState; event: TickEvent }
  export function reset(target: number | null): CounterState            // {count:0, round:1, target}
  export function setTarget(s: CounterState, target: number | null): CounterState // keeps round, resets count to 0 if count >= new target
  ```

- [ ] **Step 1:** Run `git init`, then `npm create vite@latest . -- --template vanilla-ts`, then `npm i -D vitest jsdom`. Add `"test": "vitest run"` to package.json. Set `<html lang="ar" dir="rtl">`. Add `node_modules`, `dist`, `*.keystore`, `keystore.properties` to `.gitignore`.
- [ ] **Step 2: Write failing tests** in `counter.test.ts`:
  - `increment({count:0,round:1,target:100})` → count 1, event `'tick'`
  - `increment({count:32,round:1,target:100})` → count 33, event `'milestone33'`
  - `increment({count:99,round:1,target:100})` → `{count:0, round:2, target:100}`, event `'roundComplete'` (roundComplete wins over milestone33)
  - `increment({count:32,round:1,target:33})` → count 0, round 2, `'roundComplete'`
  - `increment({count:5000,round:1,target:null})` → count 5001 (no cap); the event is `'milestone33'` exactly when the new count % 33 === 0
  - `setTarget({count:50,round:2,target:100}, 33)` → `{count:0, round:2, target:33}`
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `counter.ts` (pure functions, no mutation).
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit with message `feat: scaffold and counter core`.

---

### Task 2: Web auto-count from elapsed time

**Files:**
- Create: `src/core/autoCount.ts`
- Test: `src/core/autoCount.test.ts`

**Interfaces:**
- Consumes: `CounterState` (Task 1)
- Produces:
  ```ts
  export interface AutoSession { dhikrId: DhikrId; startCount: number; startRound: number; target: number; intervalMs: number; startedAt: number }
  export const AUTO_DEFAULT_TARGET = 100, AUTO_MAX_TARGET = 1000, AUTO_MIN_INTERVAL_MS = 1000, AUTO_MAX_INTERVAL_MS = 5000, AUTO_DEFAULT_INTERVAL_MS = 1500;
  export function autoProgress(s: AutoSession, now: number): { count: number; done: boolean; ticksSinceStart: number }
  ```
  `count = min(target, startCount + floor((now - startedAt) / intervalMs))`, and `done` when count === target. A negative elapsed time counts as 0. `ticksSinceStart = count - startCount`. The session stops at the end of the round: the caller then applies `roundComplete` once (count → 0, round+1).

- [ ] **Step 1: Write failing tests:**
  - start 0, interval 1500, target 100, now = startedAt + 15000 → count 10, not done
  - now = startedAt + 10 hours → count 100, done, ticksSinceStart 100
  - now = startedAt − 60000 (clock went back) → count = startCount, ticks 0
  - startCount 40, target 100, now = +30000 → count 60, ticks 20
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `autoProgress`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: elapsed-time auto count`.

---

### Task 3: Stats and streak

**Files:**
- Create: `src/core/stats.ts`
- Test: `src/core/stats.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface Stats { total: number; byDay: Record<string, number> } // key = local date 'YYYY-MM-DD'
  export function dayKey(d: Date): string                    // local time
  export function addTaps(s: Stats, n: number, d: Date): Stats
  export function todayCount(s: Stats, d: Date): number
  export function weekCount(s: Stats, d: Date): number       // last 7 days including today
  export function streak(s: Stats, d: Date): number          // consecutive days with >0 ending today, or ending yesterday if today is 0
  ```
  Keep `byDay` to the last 400 days (prune on `addTaps`).

- [ ] **Step 1: Write failing tests:**
  - taps on Dec 9, 10, 11 → `streak(Dec 11)` = 3. With nothing on Dec 11 → `streak(Dec 11)` = 2 (the streak is still alive today).
  - taps on Dec 8 and Dec 11 → `streak(Dec 11)` = 1
  - taps at 23:59 on Dec 10 and 00:01 on Dec 11 → two different `dayKey`s, streak 2
  - `addTaps` with n = 0 → no new day key
  - `weekCount` ignores the day 8 days ago
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `stats.ts`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: stats and streak`.

---

### Task 4: App state + persistence

**Files:**
- Create: `src/core/dhikrList.ts`, `src/storage/store.ts`
- Test: `src/storage/store.test.ts` (jsdom environment)

**Interfaces:**
- Consumes: Tasks 1–3 types
- Produces:
  ```ts
  // dhikrList.ts
  export const PRESET_DHIKR: Dhikr[] // ids: subhanallah, alhamdulillah, allahuakbar, lailahaillallah, astaghfirullah, salawat, subhanallahwabihamdihi, lahawla
  // store.ts
  export type Mode = 'auto' | 'bubble' | 'manual';
  export interface Settings { theme: 'system'|'light'|'dark'; fontScale: number /*0.9–1.6*/; vibrateEachTick: boolean /*default false*/; autoIntervalMs: number; modeChosen: boolean; mode: Mode }
  export interface AppState { version: 1; activeDhikr: DhikrId; customDhikr: Dhikr[]; counters: Record<DhikrId, CounterState>; stats: Stats; settings: Settings; autoSession: AutoSession | null; nativeApplied: { seq: number; ticks: number } | null; adhkarProgress: Record<string, { day: string; remaining: Record<string, number> }> }
  export const STORAGE_KEY = 'misbaha.v1';
  export function defaultState(): AppState                 // activeDhikr 'subhanallah', target 100 for each preset
  export function load(storage?: Storage): AppState        // returns defaultState() on missing, unparsable, or wrong version; fills missing fields from defaults
  export function save(state: AppState, storage?: Storage): void
  export function counterFor(state: AppState, id: DhikrId): CounterState
  ```

- [ ] **Step 1: Write failing tests:** save then load round-trips. Missing key → `defaultState()`. `'{garbage'` → default, no throw. `{version: 99}` → default. A partial object with `counters` but no `settings` → keeps the counters and gets default settings. A storage whose `setItem` throws → `save` doesn't throw.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `dhikrList.ts` and `store.ts`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: persisted app state`.

---

### Task 5: Main tasbeeh screen (manual mode)

**Files:**
- Create: `src/ui/app.ts` (simple hash router: `#/` tasbeeh, `#/adhkar`, `#/stats`, `#/settings`, `#/about`), `src/ui/tasbeeh.ts`, `src/ui/dhikrPicker.ts`, `src/ui/haptics.ts`, `src/styles.css`
- Modify: `src/main.ts`
- Test: `src/ui/tasbeeh.test.ts` (jsdom)

**Interfaces:**
- Consumes: Tasks 1, 3, 4
- Produces:
  - `haptics.ts`: `vibrate(kind: 'tick'|'milestone33'|'roundComplete', settings: Settings): void` → `navigator.vibrate` with patterns `15` / `60` / `[200,80,200]`. `'tick'` only fires when `vibrateEachTick` is on. It's a no-op if the API is missing.
  - `tasbeeh.ts`: `renderTasbeeh(root: HTMLElement, store: { get(): AppState; update(fn: (s: AppState) => AppState): void }): void`

Layout: the dhikr text at the top (it opens the picker), a huge count number, "الدورة N" under it, the target chip (33 / 100 / 1000 / مخصص / بدون), and a reset button that asks for confirmation. **The whole central area is the tap target.** A bottom nav has 4 icons: المسبحة، الأذكار، الإحصائيات، الإعدادات. Each tap calls `increment`, `addTaps(stats, 1, new Date())`, `vibrate`, and saves.

The dhikr picker shows the presets, the custom dhikr list, and an "إضافة ذكر" input. Choosing a dhikr sets `activeDhikr`. Each dhikr keeps its own counter.

- [ ] **Step 1: Write failing tests:** render with `defaultState`. Click the tap area 3 times → the display shows `3` and `stats.total === 3`. Switch to `alhamdulillah` → the display shows `0`. Switch back → `3`. With target 33, 33 clicks → the display shows `0` and `الدورة 2`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the screen, the picker, haptics, and the styles. Styles: RTL, system Arabic font stack (`"Noto Naskh Arabic", "Geeza Pro", "Segoe UI", Tahoma, sans-serif`), CSS variables for light/dark, `font-size: calc(1rem * var(--font-scale))`, a calm palette, and a count font size ≥ 22vw.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then run `npm run dev` and check it by hand at a 375px width.
- [ ] **Step 5:** Commit with message `feat: main tasbeeh screen`.

---

### Task 6: Auto mode (web) + mode picker

**Files:**
- Create: `src/ui/modePicker.ts`, `src/ui/autoControls.ts`
- Modify: `src/ui/tasbeeh.ts`
- Test: `src/ui/autoControls.test.ts` (jsdom, `vi.useFakeTimers()`)

**Interfaces:**
- Consumes: `autoProgress`, `AUTO_*` (Task 2); the platform bridge `getPlatform()` (Task 10). Until Task 10 exists, use `isNative = false`.
- Produces: `renderModePicker(root, store, onDone)`. It shows 3 cards: «🔊 الجهاز يعد»، «🫧 فقاعة عائمة» (only when `isNative`; on the web it shows the note «متاحة في نسخة أندرويد»)، «👆 عداد يدوي». It sets `settings.mode` and `modeChosen`. It opens on first launch, and from a mode button on the main screen.

Auto controls (web path): «ابدأ» creates an `AutoSession` (the target is the counter's target; if that is null or above 1000, it uses 100 and tells the user). A 250ms interval while visible, plus a `visibilitychange` handler, recompute `autoProgress` and write the count. The stats get the **delta** of ticks since the last applied value, kept in memory, so nothing is double-counted. When `done`: apply `roundComplete` (count 0, round+1), long vibration, clear `autoSession`. «إيقاف» freezes the current count. An interval slider runs from 1 to 5 seconds. Reloading the page with an active `autoSession` resumes it.

- [ ] **Step 1: Write failing tests:** start with target 33 and interval 1000, advance 10s → count 10, stats +10. Hide the page, advance 60s, show it → the counter is round+1 with count 0, `autoSession === null`, and stats grew by exactly 33. Stop at 5s → count 5 stays, and advancing time changes nothing. Re-render from saved state with an active session → it resumes.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: auto count and mode picker`.

---

### Task 7: Stats, settings, about screens

**Files:**
- Create: `src/ui/statsView.ts`, `src/ui/settingsView.ts`, `src/ui/aboutView.ts`
- Test: `src/ui/screens.test.ts`

Stats shows: اليوم / هذا الأسبوع / المجموع, and «🔥 N يوم متتالي». Settings has: the theme (تلقائي / فاتح / داكن), font size (A− / A+), «اهتزاز مع كل تسبيحة» (shown only when `isNative`), and «تغيير طريقة التسبيح». About shows: the app name, the version from `import.meta.env.APP_VERSION` (injected from package.json in `vite.config.ts`), the text «مجاني بالكامل، بدون إعلانات، وبياناتك على جهازك فقط», and a plain link to the GitHub Releases page. That link is static text and is never fetched.

- [ ] **Step 1: Write failing tests:** stats with fixed data shows the right numbers. Toggling the theme sets `data-theme` on `<html>` and persists it. The font buttons clamp to 0.9–1.6.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: stats, settings, about`.

---

### Task 8: Adhkar content + screen

**Files:**
- Create: `src/data/adhkar.ts`, `src/ui/adhkarView.ts`
- Test: `src/data/adhkar.test.ts`, `src/ui/adhkarView.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ZikrItem { id: string; text: string; repeat: number; note?: string /* virtue/source */ }
  export interface AdhkarSection { id: 'morning'|'evening'|'afterPrayer'|'sleep'; title: string; items: ZikrItem[] }
  export const ADHKAR: AdhkarSection[]
  ```

The content is the full Hisn al-Muslim sections for morning, evening, after-prayer and sleep, transcribed exactly. Produce `docs/adhkar-review.md` listing every item for the owner to review. **This content does not ship until the owner approves it.**

The screen: a section list → a card list. Tapping a card decrements its remaining count (with a light vibration). At 0 the card dims, it scrolls to the next card, and a «تقبّل الله» message shows when the section ends. The remaining counts reset each day, using `AppState.adhkarProgress` (defined in Task 4). `note` sits behind a small «الفضل» toggle.

- [ ] **Step 1: Write failing tests:** every item has `repeat >= 1` and non-empty text, and ids are unique. In the view: tapping a repeat-3 card 3 times marks it done. The progress resets when the day changes.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the data, the review doc, and the view.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat: adhkar sections`.

---

### Task 9: PWA + GitHub Pages deploy

**Files:**
- Modify: `vite.config.ts` (add `vite-plugin-pwa`: `registerType: 'autoUpdate'`, precache everything, a manifest with `name: 'مسبحة'`, `lang: 'ar'`, `dir: 'rtl'`, `display: 'standalone'`, theme colors, icons 192/512/maskable)
- Create: `public/icons/*` (a simple bead-ring SVG icon rendered to PNG), `.github/workflows/pages.yml` (build on push to `main`, deploy `dist`)
- Set `base` in `vite.config.ts` from the env var `BASE_PATH` (default `/`).

- [ ] **Step 1:** Run `npm run build && npx vite preview`. In the browser pane, load the page, set the network offline, reload. Expected: the app still loads and the count persists.
- [ ] **Step 2:** Lighthouse/DevTools reports the manifest as installable with no errors.
- [ ] **Step 3:** Commit with message `feat: PWA and pages deploy`. Pushing to GitHub waits for the owner's GitHub account and their explicit go-ahead.

---

### Task 10: Capacitor Android + platform bridge

**Files:**
- Create: `capacitor.config.ts` (`appId: 'app.misbaha.tasbeeh'`, `appName: 'مسبحة'`, `webDir: 'dist'`), the `android/` project (via `npx cap add android`)
- Create: `src/platform/bridge.ts`, `src/platform/reconcile.ts`
- Test: `src/platform/reconcile.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // bridge.ts
  export interface NativeSession { seq: number; dhikrId: DhikrId; text: string; count: number; round: number; target: number | null; ticks: number; running: boolean; kind: 'auto'|'bubble' }
  export interface TasbeehNative {
    start(o: { kind: 'auto'|'bubble'; dhikrId: DhikrId; text: string; count: number; round: number; target: number | null; intervalMs: number; vibrateEachTick: boolean }): Promise<{ seq: number }>
    stop(): Promise<NativeSession>
    getState(): Promise<NativeSession | null>
    canDrawOverlays(): Promise<{ granted: boolean }>
    requestOverlayPermission(): Promise<void>
    requestNotificationPermission(): Promise<{ granted: boolean }>
    addListener(e: 'update', cb: (s: NativeSession) => void): Promise<{ remove(): void }>
  }
  export function getPlatform(): { isNative: boolean; native: TasbeehNative | null } // via Capacitor.isNativePlatform() + registerPlugin<TasbeehNative>('Tasbeeh')
  // reconcile.ts
  export function reconcile(state: AppState, s: NativeSession, now: Date): AppState
  ```
- **Sync contract** (the core of "no lost or double counts"):
  - On `start`, native takes ownership of that dhikr's counter and returns a new monotonically increasing `seq`.
  - Native keeps `ticks`, the total increments since start.
  - `reconcile` writes `counters[s.dhikrId] = {count, round, target}` and adds `s.ticks − appliedTicks` to stats. `appliedTicks` is stored in `state.nativeApplied = {seq, ticks}` (defined in Task 4).
  - A session with a different `seq` resets `appliedTicks` to 0 first.
  - Call `reconcile` on app start, on resume, on every `update` event, and with the result of `stop()`.
  - While a native session runs, the UI shows that dhikr's live count. Manual taps on that dhikr go through to native.

- [ ] **Step 1: Write failing tests** for `reconcile`:
  - ticks 10 → stats +10. The same session again with ticks 10 → +0. Then ticks 15 → +5.
  - A new seq with ticks 3 → +3.
  - It only touches `counters[s.dhikrId]`; other counters are unchanged.
  - Reconciling the same `stop()` result twice → stats unchanged the second time.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Run `npm i @capacitor/core @capacitor/android && npm i -D @capacitor/cli`, then `npx cap add android`. Implement `bridge.ts` and `reconcile.ts`, and wire them into `tasbeeh.ts`/`autoControls.ts`: on native, auto and bubble call `native.start` instead of the web timer.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then `npm run build && npx cap sync android` succeeds.
- [ ] **Step 5:** Commit with message `feat: capacitor android and native bridge`.

---

### Task 11: Kotlin service — auto-count with notification

**Files:**
- Create: `android/app/src/main/java/app/misbaha/tasbeeh/CounterCore.kt`, `TasbeehService.kt`, `TasbeehPlugin.kt`
- Modify: `MainActivity.kt` (`registerPlugin(TasbeehPlugin::class.java)`), `AndroidManifest.xml` (permissions from Global Constraints; `<service android:foregroundServiceType="specialUse">` with property `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` = "user-started prayer counter")
- Test: `android/app/src/test/java/app/misbaha/tasbeeh/CounterCoreTest.kt`

**Interfaces:**
- Consumes: the `TasbeehNative` contract (Task 10). Field names must match exactly.
- Produces: `CounterCore` is a Kotlin port of `increment` (same rules as Task 1) plus a `ticks` field. `TasbeehService` persists `{seq, dhikrId, text, count, round, target, ticks, running, kind}` to SharedPreferences after every tick, so a killed process restores it and `getState` returns it.

Auto: a `Handler` loop every `intervalMs`. Each tick calls `CounterCore.increment`, and haptics follow the same patterns as `haptics.ts` (tick only if `vibrateEachTick`). The ongoing notification shows «سبحان الله — 45 / 100 · الدورة 1» with a «إيقاف» action. At `roundComplete` in auto mode: long vibration, stop the loop, `running=false`, and replace the notification with «اكتملت 100 تسبيحة ✨» (dismissible). The plugin emits `update` to the web layer on each tick. On Android 13+, before the first auto start, the web UI explains «عشان يظهر لك العدد في الإشعارات» and then calls `requestNotificationPermission`. If the user refuses, auto-count still runs, just without the visible notification.

- [ ] **Step 1: Write failing JUnit tests:** the same cases as Task 1's counter tests. A save/restore round-trip of the session JSON keeps `seq` and `ticks`.
- [ ] **Step 2:** Run `cd android && ./gradlew test`. Expected: FAIL.
- [ ] **Step 3:** Implement `CounterCore`, the service, and the plugin.
- [ ] **Step 4:** Run `./gradlew test`. Expected: PASS. Then run `./gradlew assembleDebug` and install it on the owner's phone or an emulator. Start auto at 1s with target 33, switch to another app for 40s, come back. Expected: the notification updated live, the round completed, the app shows round 2 with count 0, and stats grew by 33.
- [ ] **Step 5:** Commit with message `feat: android auto-count service`.

---

### Task 12: Floating bubble

**Files:**
- Create: `android/app/src/main/java/app/misbaha/tasbeeh/BubbleView.kt`
- Modify: `TasbeehService.kt`, `TasbeehPlugin.kt`, `src/ui/modePicker.ts` / `tasbeeh.ts` (the permission explainer)

The bubble is a `WindowManager` overlay (`TYPE_APPLICATION_OVERLAY`), a circle of about 64dp showing the count, inside the same foreground service (`kind: 'bubble'`). Tap = `increment` + vibration + `update` event. Drag moves it, and it snaps to the nearest screen edge. Dragging it onto a «✕» target that appears at the bottom closes it (stop + reconcile). Long-press opens the app. Bubble rounds keep looping, which differs from auto mode.

Before requesting a permission, the web UI shows an Arabic explainer: «عشان تظهر الفقاعة فوق التطبيقات، أندرويد يطلب إذن "الظهور فوق التطبيقات"». If the permission is denied, show «تقدر تفعّله بعدين من الإعدادات» and fall back to manual mode.

- [ ] **Step 1:** Add a JUnit test: in bubble kind, `roundComplete` keeps `running = true`.
- [ ] **Step 2:** Run `./gradlew test`. Expected: FAIL. Implement, then `./gradlew test`. Expected: PASS.
- [ ] **Step 3:** On the device: open the bubble, switch to another app, tap 40 times with target 33, close the bubble. Expected: the app shows round 2 with count 7, and stats grew by exactly 40. Killing the app from recents while the bubble runs keeps the bubble counting, and reopening the app shows the live count.
- [ ] **Step 4:** Commit with message `feat: floating bubble`.

---

### Task 13: Release APK + README

**Files:**
- Modify: `android/app/build.gradle` (`signingConfigs.release` read from `android/keystore.properties`, which is gitignored; set `versionName` from package.json)
- Create: `README.md` (in Arabic: what the app is, how to install the PWA on iPhone and Android, how to install the APK, and how to build)

- [ ] **Step 1:** Run `keytool -genkeypair -v -keystore misbaha-release.keystore -alias misbaha -keyalg RSA -keysize 2048 -validity 10000` (with the JDK bundled with Android Studio). The owner chooses and keeps the passwords. Tell the owner plainly to back up the keystore and passwords.
- [ ] **Step 2:** Run `npm run build && npx cap sync android && cd android && ./gradlew assembleRelease`. Expected: `app/build/outputs/apk/release/app-release.apk` exists and installs on a phone.
- [ ] **Step 3:** Commit with message `chore: release build and README`. Creating the GitHub Release and uploading the APK waits for the owner's explicit go-ahead.
