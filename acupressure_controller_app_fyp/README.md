# AcuPulse API Integration Update

This project has been updated from a navigation-only prototype to a fully functional client-server system connected to the FastAPI backend. 

Below is a summary of the integration changes, files modified, and instructions to run both the backend and frontend.

---

## Recent Frontend Changes

1.  **Added Third-Party Dependencies (`pubspec.yaml`)**:
    *   `http`: Handles clean, standardized REST requests.
    *   `flutter_secure_storage`: Stores user authentication (JWT) tokens securely.
2.  **API Client Layer (`lib/services/api_client.dart`)**:
    *   Created to centralize all REST operations (`GET`, `POST`, `PATCH`).
    *   Injects the Bearer JWT authorization token dynamically into HTTP headers.
    *   Handles common HTTP status errors (e.g., redirecting on `401 Unauthorized`).
3.  **Global State Manager (`lib/services/state_manager.dart`)**:
    *   Manages user profiles, connected device statuses, session lifecycles, and logs.
    *   Uses Flutter's native `ChangeNotifier` to notify listening screens when state changes.
4.  **Route Guard & State Provider (`lib/main.dart`)**:
    *   Implemented `AppStateProvider` (InheritedNotifier) to distribute state updates.
    *   Validates stored user tokens on app launch (`/users/me`) and auto-routes authenticated users.
5.  **Sign Up & Login Forms (`lib/screens/create_account_screen.dart`)**:
    *   Added form controllers, validation, and a toggle between Register and Login modes.
6.  **Paired Hardware Registry (`lib/screens/connect_device_screen.dart` & `lib/screens/my_devices_screen.dart`)**:
    *   Integrates `/devices/` endpoints to pair, display, calibrate, and disconnect physical soles.
7.  **Vibration Therapy Sessions (`lib/screens/therapy_control_gesture_pad_screen.dart`)**:
    *   Replaced mock countdowns with a real Dart `Timer`.
    *   Binds "Start", "Pause", "Resume", and "End" actions to log session duration and intensity to the backend.
8.  **Session Log History (`lib/screens/therapy_history_screen.dart`)**:
    *   Fetches completed sessions dynamically from the backend history database.
9.  **Logout & Profile (`lib/screens/patient_profile_screen.dart` & `lib/widgets/app_drawer.dart`)**:
    *   Displays real active user details and clears tokens upon logout.

---

## Running the Project

### 1. Run the Backend
1. Navigate to the backend directory:
   ```powershell
   cd acupressure_controller_app_fyp/backend
   ```
2. Activate the virtual environment:
   * **PowerShell**: `.\venv\Scripts\Activate.ps1`
   * **Command Prompt**: `.\venv\Scripts\activate.bat`
   *(If PowerShell complains about script execution policy, run: `Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process`)*
3. Upgrade database schema:
   ```powershell
   alembic upgrade head
   ```
4. Start the server:
   ```powershell
   uvicorn app.main:app --reload
   ```

### 2. Run the Frontend (Web/Chrome)
To avoid spaces in Windows path causing compilation hook failures (e.g., `objective_c` build errors):
1. Move the `flutter` SDK folder out of Downloads to **`C:\flutter`**.
2. Run these commands to compile and build:
   ```powershell
   $env:PUB_CACHE="C:\pub_cache"
   & "C:\flutter\bin\flutter.bat" clean
   & "C:\flutter\bin\flutter.bat" pub get
   & "C:\flutter\bin\flutter.bat" build web
   ```
3. Run the compiled web folder using Python's static server:
   ```powershell
   cd build/web
   python -m http.server 8080
   ```
4. Visit `http://localhost:8080` in Chrome.
