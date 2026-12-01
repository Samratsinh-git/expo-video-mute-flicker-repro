# expo-video: mute button / volume slider flicker on iOS

Repro for an expo-video bug. With `nativeControls`, tapping the mute button or dragging the volume slider makes them flicker and never settle on a real iPhone. The "mutedChange events" counter on screen keeps climbing after a single tap.

The simulator's inline volume button is inactive, so use a device.

```sh
npm install
npx expo run:ios --device
```

Seen with Expo SDK 54, expo-video 3.0.16, iPhone 11 Pro Max on iOS 27.2.1.
