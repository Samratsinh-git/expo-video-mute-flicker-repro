import { useEvent } from "expo";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";

const source = require("./assets/sample.mp4");

export default function App() {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    // Same setup as the app where it happens.
    p.timeUpdateEventInterval = 0.25;
    p.staysActiveInBackground = false;
    p.showNowPlayingNotification = false;
    p.play();
  });

  // Counts mutedChange events so the loop is visible without a device log.
  const { muted } = useEvent(player, "mutedChange", { muted: player.muted });
  const { volume } = useEvent(player, "volumeChange", { volume: player.volume });
  const [mutedEvents, setMutedEvents] = useState(0);
  useEffect(() => {
    const sub = player.addListener("mutedChange", () => setMutedEvents((n) => n + 1));
    return () => sub.remove();
  }, [player]);

  return (
    <SafeAreaView style={styles.container}>
      <VideoView
        player={player}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture={false}
        style={styles.video}
      />
      <View style={styles.info}>
        <Text>Tap the mute button in the player controls once, or drag its volume slider.</Text>
        <Text style={styles.stat}>muted: {String(muted)}</Text>
        <Text style={styles.stat}>volume: {volume.toFixed(2)}</Text>
        <Text style={styles.stat}>mutedChange events: {mutedEvents}</Text>
      </View>
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  video: { width: "100%", aspectRatio: 16 / 9 },
  info: { padding: 16, gap: 8 },
  stat: { fontVariant: ["tabular-nums"], fontSize: 16 },
});
