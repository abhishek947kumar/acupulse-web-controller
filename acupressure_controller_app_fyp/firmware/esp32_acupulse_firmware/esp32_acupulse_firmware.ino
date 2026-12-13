/**
 * AcuPulse ESP32 Firmware
 * 
 * Circuit Architecture: ESP32 Acupressure & Energy Harvesting Controller
 * 
 * Hardware Connections:
 *  - GPIO 34: Footstep Detection Analog Input (ADC1_CH6)
 *             Connected to the 11:1 Voltage Divider (100kΩ / 10kΩ) after the 
 *             Bridge Rectifier & 1N4007 blocking diode from the Piezo Array.
 *  - GPIO 26: LED Indicator (Digital Output via 220Ω current-limiting resistor)
 *  - GPIO 25: Motor Control PWM Output (Via BC547 NPN transistor base 1kΩ resistor)
 *  - VIN:     5V / Battery Input rail with 470µF decoupling capacitor & flyback diode
 * 
 * BLE Services & Characteristics:
 *  - Service UUID: 4fafc201-1fb5-459e-8fcc-c5c9c331914b
 *  - Command Characteristic: beb5483e-36e1-4688-b7f5-ea07361b26a8 (WRITE / WRITE_NR)
 *  - Step Characteristic:    d8794d01-5d9c-49a6-8968-07e3240e340a (NOTIFY / READ)
 */

#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// --- Pin Definitions ---
const int PIEZO_PIN   = 34; // Piezo Footstep Detection & Harvesting Node (ADC1_CH6 - Input only)
const int LED_PIN     = 26; // LED Indicator (Digital Output - blinks on footstep)
const int MOTOR_PIN   = 25; // Vibration Motor PWM Pin (via BC547 NPN Transistor)

// --- PWM Motor Settings ---
const int PWM_FREQ        = 5000;
const int PWM_RESOLUTION  = 8; // 8-bit: 0 - 255
const int PWM_CHANNEL     = 0;

// --- Voltage Divider & Dynamic Step Detection Settings ---
// The schematic features an 11:1 voltage divider (100kΩ + 10kΩ):
// V_in = V_adc * (110kΩ / 10kΩ) = V_adc * 11.0
// When a 4700µF storage capacitor is connected, the ADC pin sits at a steady DC voltage.
// We use a timed, non-locking Dynamic Spike Detector:
//  - Sampled every 10ms (100 Hz) to prevent sub-millisecond baseline tracking collapse.
//  - STEP_SPIKE_THRESHOLD = 60 ADC counts (~48mV at ADC pin, ~0.53V at piezo).
//  - STEP_RELEASE_TIMEOUT_MS = 300ms: Strict timeout ensures no lockup even if foot remains resting.
const int STEP_SPIKE_THRESHOLD = 60; // ADC spike required above ambient baseline to count as a step
const unsigned long DEBOUNCE_MS = 250; // Minimum time between footsteps (prevents double counts)
const unsigned long STEP_RELEASE_TIMEOUT_MS = 300; // Force-release step state to prevent deadlock
const unsigned long LED_PULSE_MS = 200; // Time LED stays ON for each step (220Ω current limit)
const unsigned long SAMPLE_INTERVAL_MS = 10; // 100Hz fixed sampling rate
const float VOLTAGE_DIVIDER_RATIO = 11.0f; // 11:1 divider (100k + 10k) / 10k

// --- UUID Definitions (Matching Flutter BleConfig) ---
#define SERVICE_UUID           "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define COMMAND_CHAR_UUID      "beb5483e-36e1-4688-b7f5-ea07361b26a8"
#define STEP_CHAR_UUID         "d8794d01-5d9c-49a6-8968-07e3240e340a"

// --- Global State Variables ---
BLEServer* pServer = nullptr;
BLECharacteristic* pCommandCharacteristic = nullptr;
BLECharacteristic* pStepCharacteristic = nullptr;

bool deviceConnected = false;
bool oldDeviceConnected = false;

uint32_t stepCount = 0;
bool isStepped = false;
unsigned long lastStepTime = 0;
unsigned long ledOffTime = 0;

// Dynamic baseline tracking variable
float baselineAdc = 2440.0f;

volatile int currentMotorSpeed = 0;
int cachedIntensityPwm = 153; // Default level 3 (60%)
volatile uint8_t activePattern = 0; // 0=Steady, 1=Calming Wave, 2=Rhythmic Pulse, 3=Ramp-Up
volatile bool isMotorActive = false;
volatile unsigned long patternStartTime = 0;
unsigned long lastPatternTick = 0;

// --- Motor Control Helper ---
void writeHardwarePwm(int speed) {
  int outputPwm = 0;
  if (speed > 0) {
    // 1027 coin vibration motors require ~2.0V-2.3V minimum starting threshold to overcome inertia.
    // Map non-zero speed (1-255) to hardware PWM (110-255) so the motor spins reliably even at low slider settings.
    outputPwm = map(constrain(speed, 1, 255), 1, 255, 110, 255);
  }

  #if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
    ledcWrite(MOTOR_PIN, outputPwm);
  #else
    ledcWrite(PWM_CHANNEL, outputPwm);
  #endif
}

void applyMotorPwm(int speed) {
  speed = constrain(speed, 0, 255);
  currentMotorSpeed = speed;
  isMotorActive = (speed > 0);
  if (isMotorActive) {
    patternStartTime = millis();
  }
  writeHardwarePwm(speed);
  Serial.printf("[Motor] Requested: %d (Pattern: %u) on GPIO %d\n", speed, activePattern, MOTOR_PIN);
}

// --- BLE Server Callbacks ---
class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) override {
    deviceConnected = true;
    Serial.println("[BLE] Mobile client connected!");
    // Push current step count immediately to synchronize mobile app
    if (pStepCharacteristic != nullptr) {
      pStepCharacteristic->setValue((uint8_t*)&stepCount, sizeof(stepCount));
      pStepCharacteristic->notify();
      Serial.printf("[BLE] Initial step count pushed to app: %u\n", stepCount);
    }
  }

  void onDisconnect(BLEServer* pServer) override {
    deviceConnected = false;
    Serial.println("[BLE] Mobile client disconnected!");
    // Stop motor on disconnect for safety
    applyMotorPwm(0);
  }
};

// --- Command Characteristic Callback (Motor / Session commands) ---
class CommandCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* pCharacteristic) override {
    uint8_t* data = pCharacteristic->getData();
    size_t length = pCharacteristic->getLength();

    if (length == 0) return;

    // Single-byte packet: Direct PWM slider value (0-255)
    if (length == 1) {
      int pwmVal = data[0];
      Serial.printf("[BLE] Direct Slider Speed: %d\n", pwmVal);
      applyMotorPwm(pwmVal);
      return;
    }

    // Multi-byte packet: [command, intensity, durationMinutes, optionalPatternId]
    uint8_t cmd = data[0];

    if (cmd == 0x06) { // SET_PATTERN: [0x06, patternId]
      uint8_t patternId = (length > 1) ? data[1] : 0;
      activePattern = patternId % 4;
      patternStartTime = millis();
      if (isMotorActive && activePattern == 0) {
        writeHardwarePwm(currentMotorSpeed);
      }
      Serial.printf("[BLE] CMD Set Pattern -> %u\n", activePattern);
      return;
    }

    uint8_t intensity = (length > 1) ? data[1] : 3;
    if (length > 3) {
      activePattern = data[3] % 4;
    }

    // Map 1-5 intensity scale to PWM 0-255
    int targetPwm = map(constrain((int)intensity, 1, 5), 1, 5, 51, 255);
    cachedIntensityPwm = targetPwm;

    switch (cmd) {
      case 0x01: // START
        Serial.printf("[BLE] CMD Start (Intensity: %d -> PWM: %d, Pattern: %u)\n", intensity, targetPwm, activePattern);
        applyMotorPwm(targetPwm);
        break;

      case 0x02: // PAUSE
        Serial.println("[BLE] CMD Pause -> Motor Stopped");
        applyMotorPwm(0);
        break;

      case 0x03: // RESUME
        Serial.printf("[BLE] CMD Resume -> Restoring PWM: %d (Pattern: %u)\n", cachedIntensityPwm, activePattern);
        applyMotorPwm(cachedIntensityPwm);
        break;

      case 0x04: // STOP
        Serial.println("[BLE] CMD Stop -> Motor Stopped");
        applyMotorPwm(0);
        break;

      case 0x05: // SET_INTENSITY
        Serial.printf("[BLE] CMD Set Intensity (%d -> PWM: %d)\n", intensity, targetPwm);
        if (currentMotorSpeed > 0) {
          applyMotorPwm(targetPwm);
        }
        break;

      default:
        Serial.printf("[BLE] Unknown command code: 0x%02X\n", cmd);
        break;
    }
  }
};

void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("\n==========================================");
  Serial.println("  AcuPulse ESP32 Footstep & BLE Controller ");
  Serial.println("==========================================");

  // 1. Configure Hardware Pins
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // Piezo / Harvesting Sense on GPIO 34 (ADC1_CH6 - Input only)
  pinMode(PIEZO_PIN, INPUT);
  // Configure ADC width & attenuation for accurate voltage divider reading (0 to 3.3V)
  analogReadResolution(12);
  analogSetPinAttenuation(PIEZO_PIN, ADC_11db); // Full-scale input voltage ~3.3V

  // 2. Configure Motor PWM
  #if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
    ledcAttach(MOTOR_PIN, PWM_FREQ, PWM_RESOLUTION);
    ledcWrite(MOTOR_PIN, 0);
  #else
    ledcSetup(PWM_CHANNEL, PWM_FREQ, PWM_RESOLUTION);
    ledcAttachPin(MOTOR_PIN, PWM_CHANNEL);
    ledcWrite(PWM_CHANNEL, 0);
  #endif

  // 3. Calibrate Ambient ADC Baseline (to handle storage capacitor or DC bias)
  long sum = 0;
  for (int i = 0; i < 30; i++) {
    sum += analogRead(PIEZO_PIN);
    delay(10);
  }
  baselineAdc = sum / 30.0f;
  Serial.printf("[Calibrate] Baseline ADC: %.1f (~%.2fV)\n", 
                baselineAdc, (baselineAdc / 4095.0f) * 3.3f * VOLTAGE_DIVIDER_RATIO);
  Serial.printf("[Calibrate] Step will trigger when ADC exceeds: %.1f\n", baselineAdc + STEP_SPIKE_THRESHOLD);

  // 4. Sequential Startup Hardware Test (observe LED and feel Motor)
  Serial.println("[Self-Test] Step 1: Pulsing GPIO 26 (LED) HIGH for 400ms...");
  digitalWrite(26, HIGH);
  delay(400);
  digitalWrite(26, LOW);
  delay(200);

  Serial.println("[Self-Test] Step 2: Pulsing GPIO 25 (Motor Transistor) HIGH for 600ms...");
  #if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
    ledcWrite(MOTOR_PIN, 255); // 100% duty cycle for test
  #else
    ledcWrite(PWM_CHANNEL, 255);
  #endif
  delay(600);
  #if defined(ESP_ARDUINO_VERSION_MAJOR) && ESP_ARDUINO_VERSION_MAJOR >= 3
    ledcWrite(MOTOR_PIN, 0);
  #else
    ledcWrite(PWM_CHANNEL, 0);
  #endif
  Serial.println("[Self-Test] Complete. If motor did not buzz, check transistor wiring & power.");

  // 5. Initialize BLE
  BLEDevice::init("esp32_vibration_control");
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());

  BLEService* pService = pServer->createService(SERVICE_UUID);

  // Motor Control Characteristic (Write)
  pCommandCharacteristic = pService->createCharacteristic(
    COMMAND_CHAR_UUID,
    BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR
  );
  pCommandCharacteristic->setCallbacks(new CommandCallbacks());

  // Step Counter Characteristic (Notify + Read)
  pStepCharacteristic = pService->createCharacteristic(
    STEP_CHAR_UUID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pStepCharacteristic->addDescriptor(new BLE2902());
  
  // Set initial step value = 0
  pStepCharacteristic->setValue((uint8_t*)&stepCount, sizeof(stepCount));

  pService->start();

  // 6. Start Advertising
  BLEAdvertising* pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06); // Functions that help with iPhone connections
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();

  Serial.println("[BLE] Advertising started as 'esp32_vibration_control'");
  Serial.printf("[Ready] LED Pin: GPIO %d | Motor Pin: GPIO %d | Piezo: GPIO %d\n", LED_PIN, MOTOR_PIN, PIEZO_PIN);
}

// Variables for timed sampling and baseline adaptation
unsigned long lastSampleTime = 0;
unsigned long lastBaselineUpdateTime = 0;

void loop() {
  unsigned long currentMillis = millis();

  // Handle BLE disconnect re-advertising
  if (!deviceConnected && oldDeviceConnected) {
    delay(500); // Give the bluetooth stack the chance to get things ready
    pServer->startAdvertising();
    Serial.println("[BLE] Device disconnected. Restarted advertising.");
    oldDeviceConnected = deviceConnected;
  }
  if (deviceConnected && !oldDeviceConnected) {
    oldDeviceConnected = deviceConnected;
  }

  // --- 1. Fixed-Rate Sampling (every 10ms = 100 Hz) ---
  if (currentMillis - lastSampleTime >= SAMPLE_INTERVAL_MS) {
    lastSampleTime = currentMillis;

    int piezoVal = analogRead(PIEZO_PIN);

    // Calculate dynamic impact spike above resting baseline
    int spike = piezoVal - (int)baselineAdc;

    // --- 2. Dynamic Step Detection Logic ---
    // Trigger when a positive impact spike exceeds threshold and not already in stepped state
    if (spike > STEP_SPIKE_THRESHOLD && !isStepped) {
      if (currentMillis - lastStepTime >= DEBOUNCE_MS) {
        isStepped = true;
        lastStepTime = currentMillis;
        stepCount++;

        // Turn on physical LED and set turn-off deadline
        digitalWrite(LED_PIN, HIGH);
        ledOffTime = currentMillis + LED_PULSE_MS;

        // Calculate approximate input voltage before 11:1 divider
        float measuredAdcVoltage = (piezoVal / 4095.0f) * 3.3f;
        float estimatedHarvestVoltage = measuredAdcVoltage * VOLTAGE_DIVIDER_RATIO;

        Serial.printf("[Step Event] Detected! ADC: %d (Spike: +%d | Baseline: %.1f) | Steps: %u | Harvest: ~%.2fV\n", 
                      piezoVal, spike, baselineAdc, stepCount, estimatedHarvestVoltage);

        // Send BLE notification to Flutter App immediately
        if (deviceConnected && pStepCharacteristic != nullptr) {
          pStepCharacteristic->setValue((uint8_t*)&stepCount, sizeof(stepCount));
          pStepCharacteristic->notify();
          Serial.printf("[BLE] Step notification pushed to app! Count: %u\n", stepCount);
        }
      }
    }

    // --- 3. Deadlock-Free Step Release ---
    // Step state resets when spike subsides below release threshold OR when maximum step timeout expires
    if (isStepped) {
      bool spikeSubsided = (spike < (STEP_SPIKE_THRESHOLD / 2));
      bool timeoutExpired = (currentMillis - lastStepTime >= STEP_RELEASE_TIMEOUT_MS);
      if (spikeSubsided || timeoutExpired) {
        isStepped = false;
      }
    }

    // --- 4. Slow, Stable Baseline Adaptation (every 50ms) ---
    // Only adapt when the sensor is quiet (not experiencing a step impact)
    // to prevent footsteps from being absorbed into the baseline.
    if (!isStepped && (currentMillis - lastBaselineUpdateTime >= 50)) {
      lastBaselineUpdateTime = currentMillis;
      if (abs(spike) < 40) {
        // Very slow low-pass filter to track long-term thermal / capacitor charge drift
        baselineAdc = (baselineAdc * 0.98f) + (piezoVal * 0.02f);
      }
    }
  }

  // --- 5. Non-blocking LED Pulse Reset ---
  if (ledOffTime > 0 && currentMillis >= ledOffTime) {
    digitalWrite(LED_PIN, LOW);
    ledOffTime = 0;
  }

  // --- 6. Non-blocking Vibration Pattern Scheduler (every 40ms) ---
  if (isMotorActive && activePattern != 0 && (currentMillis - lastPatternTick >= 40)) {
    lastPatternTick = currentMillis;
    unsigned long elapsed = currentMillis - patternStartTime;
    int modulatedSpeed = currentMotorSpeed;

    if (activePattern == 1) {
      // Calming Wave: 2.4s smooth triangle modulation between 40% and 100%
      unsigned long phase = elapsed % 2400;
      float factor = (phase < 1200) ? (0.4f + 0.6f * (phase / 1200.0f)) : (1.0f - 0.6f * ((phase - 1200) / 1200.0f));
      modulatedSpeed = (int)(currentMotorSpeed * factor);
    } else if (activePattern == 2) {
      // Rhythmic Pulse: 500ms ON / 350ms OFF
      unsigned long phase = elapsed % 850;
      modulatedSpeed = (phase < 500) ? currentMotorSpeed : 0;
    } else if (activePattern == 3) {
      // Ramp-Up: 3.0s gradual rise from 30% to 100%, then hold
      float factor = min(1.0f, 0.3f + 0.7f * (elapsed / 3000.0f));
      modulatedSpeed = (int)(currentMotorSpeed * factor);
    }

    writeHardwarePwm(modulatedSpeed);
  }
}
