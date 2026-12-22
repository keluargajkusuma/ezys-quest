import { useState } from 'react';
import { Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button } from '@/components/ui';
import { C, F } from '@/lib/theme';

/** A "Watch video" button that loads a proof video and plays it inline, for parent mode. */
export function VideoProof({ load }: { load: () => Promise<string> }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (url) return <Player url={url} />;
  return (
    <View style={{ gap: 6 }}>
      <Button
        title="Watch video" kind="light" busy={busy}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            setUrl(await load());
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      {error ? <Text style={{ fontFamily: F.body, color: C.pAccent }}>{error}</Text> : null}
    </View>
  );
}

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.play();
  });
  return (
    <View style={{ borderRadius: 8, overflow: 'hidden', backgroundColor: '#000' }}>
      <VideoView player={player} style={{ width: '100%', aspectRatio: 9 / 16, maxHeight: 420 }} nativeControls contentFit="contain" />
    </View>
  );
}
