# AcuPulse Web Controller (Sole Connect)

A responsive web version of the **AcuPulse** smart acupressure footwear Flutter application, built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**.

## Features

- **Web Bluetooth ESP32 Control**: Connects directly to the `esp32_vibration_control` firmware using the browser's `navigator.bluetooth` API with the exact GATT Service and Characteristic UUIDs:
  - Service UUID: `4fafc201-1fb5-459e-8fcc-c5c9c331914b`
  - Command Characteristic (PWM / Session Commands): `beb5483e-36e1-4688-b7f5-ea07361b26a8`
  - Footstep Counter Characteristic (GPIO 34 Piezo Notifications): `d8794d01-5d9c-49a6-8968-07e3240e340a`
  - Battery Service / Level: `0000180f-0000-1000-8000-00805f9b34fb` / `00002a19-0000-1000-8000-00805f9b34fb`
- **Demo / Mock Device Mode**: Test all therapy controls, countdown timers, PWM intensity sliders, piezo footstep detection, LED blink feedback, and BLE packet logs without physical hardware.
- **Responsive Dashboard**: Adapts from a mobile-friendly bottom-tab layout to a desktop/tablet sidebar dashboard while preserving AcuPulse's `#005A71` / `#62FAE3` / `#F8F9FF` visual identity.
- **Backend + Offline Fallback**: Integrates with the FastAPI backend (`/api/v1`) and automatically falls back to `localStorage` when running standalone without a backend server.

---

## Running Locally

```bash
cd web_app
npm install
npm run dev
```

Then open the local URL printed by Vite (typically `http://localhost:5173`).

### Optional: Connecting to the FastAPI Backend

By default, the web app targets `http://127.0.0.1:8000/api/v1`. To override this, create a `.env` file in `web_app/`:

```env
VITE_API_URL=http://127.0.0.1:8000/api/v1
```

---

## Browser Requirements for Web Bluetooth

- **Supported**: **Google Chrome** (Desktop & Android), **Microsoft Edge**, and other Chromium-based browsers on `http://localhost` or `https://`.
- **Not Supported**: Safari (iOS/macOS) and Firefox do not support the Web Bluetooth API. In those browsers, the app automatically displays a compatibility notice and allows full testing via **Mock Device Mode**.

---

## Using Mock / Demo Device Mode

1. On the **Welcome** screen, click **Launch Instant Demo Mode (No Hardware Needed)**, **or**
2. Navigate to **Devices → Pair New Device** and click **Connect Mock / Demo Device**.
3. On the **Therapy** dashboard:
   - Drag the **Pulsing Gesture Pad** or move the **Intensity Slider** (`1–10`) to transmit simulated `0–255` PWM packets.
   - Click **Simulate Piezo Step** or **Auto-Walk** to trigger GPIO 34 footstep events and watch the GPIO 26 LED indicator blink.
   - Use **Start Session**, **Pause**, **Resume**, **End**, and **Emergency Stop** to verify all session states.
