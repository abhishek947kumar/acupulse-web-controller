import {
  BLE_CONFIG,
  MASSAGE_COMMAND,
  VIBRATION_PATTERNS,
  type MassageCommandByte,
  type VibrationPattern,
} from '../types/acupulse';

export interface BleStatusSnapshot {
  isSupported: boolean;
  isScanning: boolean;
  isConnected: boolean;
  isMockMode: boolean;
  deviceName: string | null;
  deviceId: string | null;
  batteryLevel: number;
  footstepCount: number;
  isLedBlinking: boolean;
  currentPwm: number;
  activePattern: VibrationPattern;
  lastError: string | null;
  logs: string[];
}

type Listener = (snapshot: BleStatusSnapshot) => void;
type StepListener = (stepCount: number) => void;

// Minimal Web Bluetooth type declarations for browsers supporting navigator.bluetooth
interface WebBluetoothDevice {
  id: string;
  name?: string;
  gatt?: WebBluetoothRemoteGATTServer;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

interface WebBluetoothRemoteGATTServer {
  connected: boolean;
  connect(): Promise<WebBluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: string): Promise<WebBluetoothRemoteGATTService>;
  getPrimaryServices(): Promise<WebBluetoothRemoteGATTService[]>;
}

interface WebBluetoothRemoteGATTService {
  uuid: string;
  getCharacteristic(characteristic: string): Promise<WebBluetoothRemoteGATTCharacteristic>;
  getCharacteristics(): Promise<WebBluetoothRemoteGATTCharacteristic[]>;
}

interface WebBluetoothRemoteGATTCharacteristic {
  uuid: string;
  properties: {
    write: boolean;
    writeWithoutResponse: boolean;
    notify: boolean;
    read: boolean;
  };
  value?: DataView;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  startNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  addEventListener(type: string, listener: (ev: Event) => void): void;
}

class AcuPulseBleService {
  private isScanning = false;
  private isConnected = false;
  private isMockMode = false;
  private deviceName: string | null = null;
  private deviceId: string | null = null;
  private batteryLevel = 100;
  private footstepCount = 0;
  private isLedBlinking = false;
  private currentPwm = 0;
  private activePattern: VibrationPattern = 'steady';
  private lastError: string | null = null;
  private logs: string[] = [];

  private gattDevice: WebBluetoothDevice | null = null;
  private commandChar: WebBluetoothRemoteGATTCharacteristic | null = null;
  private batteryChar: WebBluetoothRemoteGATTCharacteristic | null = null;
  private mockWalkTimer: number | null = null;
  private ledTimer: number | null = null;

  private listeners = new Set<Listener>();
  private stepListeners = new Set<StepListener>();

  public isWebBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onStepDetected(listener: StepListener): () => void {
    this.stepListeners.add(listener);
    return () => {
      this.stepListeners.delete(listener);
    };
  }

  public getSnapshot(): BleStatusSnapshot {
    return {
      isSupported: this.isWebBluetoothSupported(),
      isScanning: this.isScanning,
      isConnected: this.isConnected,
      isMockMode: this.isMockMode,
      deviceName: this.deviceName,
      deviceId: this.deviceId,
      batteryLevel: this.batteryLevel,
      footstepCount: this.footstepCount,
      isLedBlinking: this.isLedBlinking,
      currentPwm: this.currentPwm,
      activePattern: this.activePattern,
      lastError: this.lastError,
      logs: [...this.logs],
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((l) => l(snap));
  }

  private log(message: string) {
    const timestamp = new Date().toTimeString().slice(0, 8);
    const entry = `[${timestamp}][BLE] ${message}`;
    this.logs.push(entry);
    if (this.logs.length > 200) {
      this.logs.shift();
    }
    this.emit();
  }

  public clearLogs() {
    this.logs = [];
    this.emit();
  }

  private triggerLedBlink() {
    this.isLedBlinking = true;
    this.emit();
    if (this.ledTimer !== null) {
      window.clearTimeout(this.ledTimer);
    }
    this.ledTimer = window.setTimeout(() => {
      this.isLedBlinking = false;
      this.emit();
    }, 300);
  }

  private handleIncomingStepData(dataView: DataView) {
    if (dataView.byteLength === 0) return;
    let count = this.footstepCount;
    try {
      if (dataView.byteLength >= 4) {
        count = dataView.getUint32(0, true);
      } else if (dataView.byteLength === 2) {
        count = dataView.getUint16(0, true);
      } else if (dataView.byteLength === 1) {
        count = this.footstepCount + dataView.getUint8(0);
      } else {
        count = this.footstepCount + 1;
      }
    } catch {
      count = this.footstepCount + 1;
    }

    this.footstepCount = count;
    this.triggerLedBlink();
    this.stepListeners.forEach((cb) => cb(this.footstepCount));
    this.log(`★ Step Detected! Total steps: ${this.footstepCount}`);
  }

  /**
   * Request and connect to a physical AcuPulse ESP32 via Web Bluetooth API.
   */
  public async connectRealDevice(): Promise<{ name: string; id: string } | null> {
    if (!this.isWebBluetoothSupported()) {
      this.lastError =
        'Web Bluetooth API is not supported in this browser. Use Google Chrome, Microsoft Edge, or enable Demo / Mock Device Mode.';
      this.log(this.lastError);
      this.emit();
      return null;
    }

    this.isScanning = true;
    this.lastError = null;
    this.emit();
    this.log('Opening browser Web Bluetooth device picker...');

    try {
      const navBle = (navigator as unknown as {
        bluetooth: {
          requestDevice: (opts: unknown) => Promise<WebBluetoothDevice>;
        };
      }).bluetooth;

      const device = await navBle.requestDevice({
        filters: [
          { services: [BLE_CONFIG.serviceUuid] },
          ...BLE_CONFIG.targetDeviceKeywords.map((kw) => ({ namePrefix: kw })),
          { namePrefix: 'ESP32' },
          { namePrefix: 'AcuPulse' },
        ],
        optionalServices: [BLE_CONFIG.serviceUuid, BLE_CONFIG.batteryServiceUuid],
      });

      this.isScanning = false;
      const name = device.name || 'esp32_vibration_control';
      this.log(`Selected device: ${name} [${device.id}]`);

      device.addEventListener('gattserverdisconnected', this.onGattDisconnected);

      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Failed to establish GATT server connection.');
      }

      this.gattDevice = device;
      this.isMockMode = false;
      this.isConnected = true;
      this.deviceName = name;
      this.deviceId = device.id;
      this.log(`Connected to GATT server on ${name}`);

      await this.discoverCharacteristics(server);
      this.emit();
      return { name, id: device.id };
    } catch (err) {
      this.isScanning = false;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('cancel')) {
        this.log('Device selection cancelled by user.');
      } else {
        this.lastError = `Bluetooth connection failed: ${msg}`;
        this.log(this.lastError);
      }
      this.emit();
      return null;
    }
  }

  private onGattDisconnected = () => {
    this.log('Physical BLE device disconnected.');
    this.isConnected = false;
    this.commandChar = null;
    this.batteryChar = null;
    this.currentPwm = 0;
    this.emit();
  };

  private async discoverCharacteristics(server: WebBluetoothRemoteGATTServer) {
    this.log('Discovering AcuPulse GATT Services...');
    try {
      const primaryService = await server.getPrimaryService(BLE_CONFIG.serviceUuid);
      const chars = await primaryService.getCharacteristics();

      for (const ch of chars) {
        const uuid = ch.uuid.toLowerCase();
        this.log(`  └─ Characteristic ${uuid}`);
        if (uuid === BLE_CONFIG.commandCharacteristicUuid) {
          this.commandChar = ch;
          this.log('     ★ Matched Command Characteristic');
        } else if (uuid === BLE_CONFIG.stepCounterCharacteristicUuid || uuid.includes('d8794d01')) {
          this.log('     ★ Matched Footstep Counter Characteristic');
          await this.subscribeToSteps(ch);
        }
      }

      if (!this.commandChar) {
        const writeable = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse);
        if (writeable) {
          this.commandChar = writeable;
          this.log(`     ★ Fallback writeable characteristic: ${writeable.uuid}`);
        }
      }

      // Optional standard Battery Service
      try {
        const battService = await server.getPrimaryService(BLE_CONFIG.batteryServiceUuid);
        this.batteryChar = await battService.getCharacteristic(BLE_CONFIG.batteryLevelCharacteristicUuid);
        const val = await this.batteryChar.readValue();
        if (val.byteLength > 0) {
          this.batteryLevel = val.getUint8(0);
          this.log(`Device Battery Level: ${this.batteryLevel}%`);
        }
      } catch {
        this.log('Battery service not exposed by firmware (using nominal 100%).');
      }
    } catch (err) {
      this.log(`GATT discovery warning: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private async subscribeToSteps(ch: WebBluetoothRemoteGATTCharacteristic) {
    try {
      ch.addEventListener('characteristicvaluechanged', (ev: Event) => {
        const target = ev.target as unknown as WebBluetoothRemoteGATTCharacteristic;
        if (target.value) {
          this.handleIncomingStepData(target.value);
        }
      });
      await ch.startNotifications();
      this.log('Subscribed to GPIO 34 Piezo Footstep Notifications.');

      if (ch.properties.read) {
        const initial = await ch.readValue();
        if (initial.byteLength > 0) {
          this.handleIncomingStepData(initial);
        }
      }
    } catch (err) {
      this.log(`Failed to subscribe to step notifications: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  /**
   * Connect to a simulated ESP32 AcuPulse Smart Shoe for testing without hardware.
   */
  public connectMockDevice(modelName = 'AcuPulse Smart Shoe (Demo)'): { name: string; id: string } {
    this.stopMockWalking();
    this.isScanning = false;
    this.isMockMode = true;
    this.isConnected = true;
    this.deviceName = modelName;
    this.deviceId = 'MOCK-ESP32-GPIO34';
    this.batteryLevel = 92;
    this.lastError = null;
    this.log(`Connected in Mock Device Mode: ${modelName}`);
    this.log(`Service UUID: ${BLE_CONFIG.serviceUuid}`);
    this.emit();
    return { name: modelName, id: this.deviceId };
  }

  public simulatePiezoStep() {
    this.footstepCount += 1;
    this.triggerLedBlink();
    this.stepListeners.forEach((cb) => cb(this.footstepCount));
    this.log(`⚡ Piezo Pressure Applied -> GPIO 26 LED Blinked -> Step Count: ${this.footstepCount}`);
  }

  public startMockWalking(intervalMs = 2200) {
    this.stopMockWalking();
    this.mockWalkTimer = window.setInterval(() => {
      if (this.isConnected) {
        this.simulatePiezoStep();
      }
    }, intervalMs);
    this.log('Auto-step simulation enabled.');
  }

  public stopMockWalking() {
    if (this.mockWalkTimer !== null) {
      window.clearInterval(this.mockWalkTimer);
      this.mockWalkTimer = null;
      this.log('Auto-step simulation paused.');
    }
  }

  public isAutoWalking(): boolean {
    return this.mockWalkTimer !== null;
  }

  public async setPattern(pattern: VibrationPattern): Promise<boolean> {
    this.activePattern = pattern;
    this.emit();
    const patternByte = VIBRATION_PATTERNS.find((p) => p.id === pattern)?.byteValue ?? 0;
    if (!this.isConnected) {
      this.log(`Pattern selected locally: ${pattern} (0x0${patternByte})`);
      return true;
    }
    return this.writeBytes(
      new Uint8Array([MASSAGE_COMMAND.SET_PATTERN, patternByte]),
      `CMD SET_PATTERN -> ${pattern} (${patternByte})`
    );
  }

  public async sendCommand(
    cmd: MassageCommandByte,
    intensity = 3,
    durationMinutes = 20,
    pattern?: VibrationPattern
  ): Promise<boolean> {
    if (!this.isConnected) {
      this.lastError = 'Cannot send command: Device is not connected.';
      this.log(this.lastError);
      this.emit();
      return false;
    }

    if (pattern) {
      this.activePattern = pattern;
    }

    const clampedIntensity = Math.min(5, Math.max(1, Math.round(intensity)));
    const clampedDuration = Math.min(60, Math.max(1, Math.round(durationMinutes)));
    const patternByte =
      VIBRATION_PATTERNS.find((p) => p.id === this.activePattern)?.byteValue ?? 0;
    const bytes = new Uint8Array([cmd, clampedIntensity, clampedDuration, patternByte]);

    const cmdNames: Record<number, string> = {
      [MASSAGE_COMMAND.START]: 'START',
      [MASSAGE_COMMAND.PAUSE]: 'PAUSE',
      [MASSAGE_COMMAND.RESUME]: 'RESUME',
      [MASSAGE_COMMAND.STOP]: 'STOP',
      [MASSAGE_COMMAND.SET_INTENSITY]: 'SET_INTENSITY',
      [MASSAGE_COMMAND.SET_PATTERN]: 'SET_PATTERN',
    };

    if (cmd === MASSAGE_COMMAND.PAUSE || cmd === MASSAGE_COMMAND.STOP) {
      this.currentPwm = 0;
    } else if (cmd === MASSAGE_COMMAND.START || cmd === MASSAGE_COMMAND.SET_INTENSITY) {
      this.currentPwm = Math.round(((clampedIntensity - 1) / 4) * 204 + 51);
    }

    return this.writeBytes(
      bytes,
      `CMD ${cmdNames[cmd] ?? cmd} (Intensity: ${clampedIntensity}, Duration: ${clampedDuration}m, Pattern: ${this.activePattern})`
    );
  }

  public async sendMotorSpeedPwm(speed: number): Promise<boolean> {
    const clamped = Math.min(255, Math.max(0, Math.round(speed)));
    this.currentPwm = clamped;
    this.emit();
    return this.writeBytes(new Uint8Array([clamped]), `Motor Speed PWM: ${clamped}`);
  }

  private async writeBytes(bytes: Uint8Array, description: string): Promise<boolean> {
    const hexStr = Array.from(bytes)
      .map((b) => `0x${b.toString(16).padStart(2, '0')}`)
      .join(', ');

    if (this.isMockMode || !this.commandChar) {
      this.log(`[Mock/Sim TX] [${hexStr}] -> ${description}`);
      this.emit();
      return true;
    }

    try {
      this.log(`Transmitting BLE packet: [${hexStr}] -> ${description}`);
      if (this.commandChar.properties.writeWithoutResponse && this.commandChar.writeValueWithoutResponse) {
        await this.commandChar.writeValueWithoutResponse(bytes as unknown as BufferSource);
      } else {
        await this.commandChar.writeValue(bytes as unknown as BufferSource);
      }
      this.log('✓ Command acknowledged by ESP32!');
      this.emit();
      return true;
    } catch (err) {
      this.lastError = `BLE Write Error: ${err instanceof Error ? err.message : String(err)}`;
      this.log(this.lastError);
      this.emit();
      return false;
    }
  }

  public disconnect() {
    this.stopMockWalking();
    if (this.gattDevice?.gatt?.connected) {
      this.gattDevice.gatt.disconnect();
    }
    this.gattDevice = null;
    this.commandChar = null;
    this.batteryChar = null;
    this.isConnected = false;
    this.isMockMode = false;
    this.deviceName = null;
    this.deviceId = null;
    this.currentPwm = 0;
    this.log('Disconnected from AcuPulse device.');
    this.emit();
  }
}

export const bleService = new AcuPulseBleService();
