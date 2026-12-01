# expo-video: mute button / volume slider flicker on iOS

Repro for an expo-video bug. With `nativeControls`, tapping the mute button makes it (and the volume slider) flip between muted and unmuted by itself, about 100 times a second, and it never settles. The "mutedChange events" counter on screen keeps climbing after you stop tapping.

```sh
npm install
npx expo run:ios --device --configuration Release
```

Then tap the mute button in the player controls at a normal pace. On our iPhone it started looping within about ten taps.

Use a real device. The simulator's inline volume button is inactive.

Seen with Expo SDK 54, expo-video 3.0.16, iPhone 11 Pro Max on iOS 27.2.1. The same code is on `main`.

## Why this app has `UIDesignRequiresCompatibility`

The loop needs two opposite writes to `AVPlayer.isMuted` within one round trip to the out-of-process player (about 10 to 25 ms). With the key set, AVKit's older playback controls write `isMuted` themselves, from a MediaExperience notification handler, shortly after a tap. In our logs, 8 of 23 taps were followed within 40 ms by such a write of the opposite value. Without the key, 0 of 50 taps were, and taps never started the loop.

The key isn't needed to hit the bug, only to make it easy. Without it, the same app loops when:

- the main thread is busy (blocking it for 100 ms every 250 ms and tapping started the loop), or
- two opposite raw writes are made back to back, e.g. `player.isMuted = true; player.isMuted = false` on the same AVPlayer in one main-thread turn.

## What happens

`VideoPlayer.isMuted.didSet` (and `volume.didSet`) always writes the value back to the AVPlayer, also when the change came from the AVPlayer itself through KVO. KVO for `isMuted` doesn't fire inside the setter. It arrives later, carrying the out-of-process player's state. When two opposite writes are in flight, each late KVO flips the property, `didSet` writes that stale value back, and the echo of that write flips it again, indefinitely.

Writing back only when `ref.isMuted != isMuted` (and the same for `volume`) stops it.

## Evidence

`evidence/` holds device-log excerpts made with temporary instrumentation (`evidence/instrumentation.diff`: a swizzled `-[AVPlayer setMuted:]` with stacks, KVO logging, a main-thread lag monitor):

1. `1-burst-in-clean-app.log`: two opposite raw writes, no key, no taps, start the loop.
2. `2-tap-loop-with-UIDesignRequiresCompatibility.log`: a tap, then AVKit's own write of the opposite value from a MediaExperience notification, then the loop. Stacks included.
3. `3-tap-loop-clean-app-under-main-thread-stall.log`: no key, the main thread blocked 300 ms every 600 ms, taps start the loop.

Each `W` line is a `setMuted:` call (`src=didSet` is expo-video writing back, `src=other` is AVKit). Each `K` line is a KVO callback (`origin=remote` means it did not fire inside a setter).
