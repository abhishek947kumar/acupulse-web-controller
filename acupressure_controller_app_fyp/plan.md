# AcuPulse — API Integration Plan

This document maps every screen in the current Flutter frontend to the backend API work needed to make it functional. Right now the app is a **navigation-only prototype**: every list, status, and profile value is hardcoded, `TextField`s in the signup form have no controllers, the countdown timer in the session screen doesn't actually run, and Bluetooth scanning is a 2-second fake delay. Nothing persists across screens or app restarts.

---

## 0. Foundation work required before any screen-level API wiring

These aren't visible on any single screen, but every screen below depends on them:

| Piece | Why it's needed |
|---|---|
| **HTTP client / API service layer** (e.g. `lib/services/api_client.dart` using `dio` or `http`) | Centralizes base URL, headers, error handling. No such layer exists today — each screen would otherwise duplicate networking code. |
| **Auth/session storage** (`flutter_secure_storage`) | Store JWT/access token after login/signup, attach to every subsequent request, read on app launch to decide the initial route. |
| **State management** (Provider/Riverpod/Bloc) | Currently every screen is isolated `Statefulwidget`/`StatelessWidget` with local state only. Patient identity, connected device, and active session need to be shared across `MyDevicesScreen`, `TherapyControlGesturePadScreen`, `TherapyHistoryScreen`, and `PatientProfileScreen`. |
| **Route guards in `main.dart`** | Today any route is reachable directly (`Navigator.pushNamed`) with no check for "is logged in" or "is a device paired." Post-API, `/select-therapy`, `/therapy-control`, `/my-devices`, `/therapy-history`, `/patient-profile` should redirect to `/` or `/create-account` if there's no valid session token. |
| **A real login screen** | `create_account_screen.dart` only signs up new users — there is no login form anywhere, yet the landing screen's button is labeled "Create Account / **Login**". This needs to be built (or the existing form needs a login/signup toggle) and wired to `POST /api/auth/login`. |
| **Bluetooth layer** (`flutter_blue_plus` or similar) | `connect_device_screen.dart` currently fakes scanning/pairing entirely in Dart. Real BLE discovery, pairing, and characteristic read/write for the AcuPulse footwear needs to sit alongside the REST API (the REST API tracks *which* device belongs to *which* patient in the backend; BLE handles the live hardware link). |

---

## 1. `acupulse_connect_flow_screen.dart` — Landing / Connection Wizard

**Current logic:** Static welcome screen. "Connect Device" → `/connect-device`. "Create Account / Login" → `/create-account`. No API calls at all.

**API to connect:**
- `GET /api/auth/session` (or read stored token locally) on screen load, to decide whether to auto-redirect a returning, already-logged-in user with a paired device straight to `/select-therapy` instead of making them tap through again.

**Post-API functionality:** Becomes a smart entry point — new users go through Create Account → Connect Device; returning users with a valid session skip straight to therapy selection. No visual changes needed, just routing logic added to `initState`/`build`.

---

## 2. `create_account_screen.dart` — Registration

**Current logic:** Three `TextField`s (Full Name, Email, Password) with **no `TextEditingController`s** — input is not even being captured right now. "Sign Up" button ignores the form entirely and just navigates to `/connect-device`.

**API to connect:**
- `POST /api/auth/register` — body: `{ fullName, email, password }` → response: `{ patientCode, token, user }`
- (New) `POST /api/auth/login` — body: `{ email, password }` → response: `{ token, user }`, for the missing login path.

**Functionality after connection:**
- Wire up `TextEditingController`s and form validation (required fields, email format, password strength).
- On "Sign Up" tap: show loading state → call register endpoint → on success, store the returned token securely and navigate to `/connect-device`; on failure (duplicate email, weak password, network error), show inline error text instead of navigating.
- Add a toggle/tab for "Login" vs "Sign Up" so returning users aren't forced through registration.
- The `patientCode` returned here (e.g. `ACU-2026-P99` — currently hardcoded on the profile screen) should come from this response and be cached for `patient_profile_screen.dart`.

---

## 3. `connect_device_screen.dart` — Bluetooth Pairing

**Current logic:** `_startScan()` sets `_isScanning = true`, waits 2 fake seconds via `Future.delayed`, then populates `_devices` with two hardcoded strings (`'AcuPulse Footwear Left (L-8840)'`, `'AcuPulse Footwear Right (R-8841)'`). Tapping "Pair" just does `Navigator.pushReplacementNamed(context, '/select-therapy')` — no actual pairing occurs.

**API/hardware to connect:**
- **BLE scan** (`FlutterBluePlus.startScan`) replacing `_startScan()`'s fake delay — real nearby AcuPulse hardware discovery.
- **BLE connect** to the chosen device on "Pair" tap.
- `POST /api/devices/pair` — body: `{ patientId, deviceId, deviceName, side (left/right) }` → registers the physical device against the logged-in patient's account in the backend so it shows up later in `MyDevicesScreen` and can be looked up across app reinstalls/other devices (e.g. a clinician's tablet).

**Functionality after connection:**
- Scan list shows real nearby hardware instead of a fixed 2-item mock.
- "Pair" performs the actual BLE connection handshake, then registers the pairing with the backend, then navigates — with error handling if BLE pairing fails or the backend rejects it (e.g. device already claimed by another account).

---

## 4. `my_devices_screen.dart` — Device Status Dashboard

**Current logic:** Fully static — "AcuPulse Sole Active" with a hardcoded green check icon, and battery percentages hardcoded at `85%` / `88%`.

**API to connect:**
- `GET /api/devices` (patient's registered devices) — returns connection status, last-seen timestamp, and battery levels for each paired unit.
- Optionally, live battery values pulled directly from the BLE device's battery-service characteristic (BLE, not REST) if the app is actively connected, falling back to the last value the backend cached from the device's last sync.

**Functionality after connection:**
- Replace the single hardcoded card with a list built from the API/BLE response, one card per paired device (left/right sole), each showing real connection state and live battery %.
- Add pull-to-refresh and a loading/error state (currently there is no way to represent "no devices paired" or "fetch failed").
- "Active"/inactive icon should reflect actual current BLE connection status, not a hardcoded green check.

---

## 5. `select_therapy_focus_screen.dart` — Therapy Mode Selection

**Current logic:** Hardcoded `topics` list of 4 modes (Sadness/Depression, Anxiety Relief, Sleep Issues, Low Energy) with `code`, `name`, `desc`. Tapping a card passes the `code` as a route argument to `/therapy-control`.

**API to connect:**
- `GET /api/therapy/modes` — so available modes (and their descriptions/underlying pulse-pattern parameters) are configurable server-side by clinicians rather than baked into the app binary; useful if new modes are added or a mode needs to be disabled without an app release.

**Functionality after connection:**
- List renders from the API response instead of the local constant.
- Each mode's `code` still flows through to `therapy-control` exactly as it does now, but the mapping from `code` → actual pulse waveform/frequency parameters should live in the backend too, so it can be looked up when the session starts (see next section).
- (Optional) Could also filter by patient — e.g. a clinician restricts which modes a given patient is allowed to self-administer.

---

## 6. `therapy_control_gesture_pad_screen.dart` — Active Session Control

**Current logic:** This is the least-functional screen despite being the app's core purpose:
- `_secondsRemaining` is initialized to `1200` but **nothing ever decrements it** — there's no `Timer.periodic` anywhere. The `java_timer_mock` class is an empty stub with a broken/unused type declaration (`java_timer_mock? _timer;`) — this needs to be replaced with a real `dart:async Timer`.
- `_toggleSession()` only flips a boolean; it never actually starts, sends to, or logs anything.
- The intensity `Slider` (1.0–5.0) updates local state only — it isn't sent anywhere, meaning it never reaches the physical device.
- "Change Mode" just navigates back to `/select-therapy`, discarding session state.

**API/BLE to connect:**
- `Timer.periodic(Duration(seconds: 1))` to actually count down `_secondsRemaining` (pure Dart fix, not an API, but required for the countdown to mean anything).
- **BLE characteristic write** each time `_intensity` or session active-state changes — this is what actually pulses the hardware. This is the single most important missing piece functionally.
- `POST /api/sessions/start` — body: `{ patientId, deviceId, focusMode, intensity }` → returns `sessionId`, on "Start Session" tap.
- `PATCH /api/sessions/{sessionId}` — body: `{ intensity }` → fired (debounced) whenever the slider changes, so intensity adjustments are logged for the history screen.
- `POST /api/sessions/{sessionId}/pause` and `POST /api/sessions/{sessionId}/resume` — on "Pause Session" / re-tapping "Start Session".
- `POST /api/sessions/{sessionId}/end` — body: `{ durationSeconds, finalIntensity }` → fired when the timer reaches 0 or the user navigates away, so the completed session appears in `therapy_history_screen.dart`.

**Functionality after connection:**
- Countdown actually runs and reflects real elapsed time.
- Moving the slider actually changes the vibration intensity on the physical footwear in real time.
- Every session becomes a real, timestamped record instead of vanishing on navigation — this is what populates the (currently hardcoded) history list.

---

## 7. `therapy_history_screen.dart` — Session Logs

**Current logic:** Hardcoded 3-item `history` list (Today/Yesterday/July 31 entries) with fixed focus/duration/intensity values.

**API to connect:**
- `GET /api/sessions/history?patientId={id}` — returns the patient's actual past sessions (the records created by the `POST /api/sessions/*` calls above), ideally paginated.

**Functionality after connection:**
- List renders real session history instead of the 3 fixed entries; grows over time as real sessions complete.
- Add pagination/infinite scroll, empty state ("No sessions yet"), and loading/error states — none of which exist today since the list is a fixed-size constant.

---

## 8. `patient_profile_screen.dart` — Profile & Logout

**Current logic:** Hardcoded avatar (`NetworkImage` pointing to a stock Unsplash photo), name "Sole Connect User", `Patient Code: ACU-2026-P99`, email `user@acupulse.com`, and "Member Since: August 2026" — none of this reflects the actual logged-in user. "Logout" just does `pushNamedAndRemoveUntil` back to `/` with no session invalidation.

**API to connect:**
- `GET /api/patient/profile` — fetch the real logged-in patient's name, email, patient code, member-since date, and avatar URL on screen load.
- `POST /api/auth/logout` (or purely local) — invalidate/clear the stored token server-side (if the backend tracks sessions) in addition to clearing local secure storage.
- (Optional, not currently in the UI at all) `PATCH /api/patient/profile` if profile editing is ever added — right now there's no edit affordance.

**Functionality after connection:**
- All the currently-static fields become real, per-user data.
- Logout actually clears the stored auth token (currently it doesn't clear anything — it would still be "logged in" as far as any stored token is concerned, it just navigates away visually) before returning to the landing screen, and route guards (see Section 0) then correctly keep the user logged out on next launch.

---

## Summary Table

| Screen | Key Missing Backend Calls | Notes |
|---|---|---|
| Connect Flow | `GET /api/auth/session` | Smart routing for returning users |
| Create Account | `POST /api/auth/register`, `POST /api/auth/login` | Form isn't even wired to controllers yet; login flow doesn't exist |
| Connect Device | Real BLE scan/pair + `POST /api/devices/pair` | Currently 100% simulated |
| My Devices | `GET /api/devices` | Battery %/status are hardcoded |
| Select Therapy | `GET /api/therapy/modes` | Modes are a local constant |
| Therapy Control | `POST/PATCH /api/sessions/*` + real BLE writes + real `Timer` | Biggest gap — timer doesn't run, slider doesn't reach hardware |
| Therapy History | `GET /api/sessions/history` | 3 fixed rows today |
| Patient Profile | `GET /api/patient/profile`, `POST /api/auth/logout` | All fields hardcoded; logout doesn't clear any token |

## Suggested build order
1. Foundation (API client, secure token storage, state management, route guards).
2. Auth (register + missing login) — unblocks everything downstream.
3. Device pairing (BLE + `/api/devices/pair`) and My Devices dashboard.
4. Therapy modes fetch + session start/end lifecycle (biggest functional gap).
5. History and profile — thin read-only screens once sessions/auth exist.
