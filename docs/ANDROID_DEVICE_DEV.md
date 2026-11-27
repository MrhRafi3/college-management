# Physical Android Device Local Development

Android's `10.0.2.2` default in `AppConfig` only works on the Android Emulator.
On a physical Android phone, use one of the following:

## Option 1: Mac LAN IP (Wi-Fi)
1. Find your Mac's LAN IP (`ipconfig getifaddr en0`, e.g. `192.168.110.233`).
2. Start the backend (`npm -w backend run start:dev` — listens on `0.0.0.0:3001`).
3. Run Flutter with `--dart-define`:
   ```bash
   cd mobile && flutter run -d <device-id> --dart-define=API_BASE_URL=http://192.168.110.233:3001/api/v1
   ```

## Option 2: USB `adb reverse` (works even if Wi-Fi AP isolates clients)
1. Forward port 3001 over USB:
   ```bash
   adb reverse tcp:3001 tcp:3001
   ```
2. Run Flutter pointing to `localhost`:
   ```bash
   cd mobile && flutter run -d <device-id> --dart-define=API_BASE_URL=http://localhost:3001/api/v1
   ```

> Cleartext HTTP is permitted only in `debug` builds via `mobile/android/app/src/debug/res/xml/network_security_config.xml`. Release builds enforce HTTPS.
