import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { dayKey, FITNESS_COIN_BOOST, formatValue, owns } from '@/lib/rules';
import { Button, Card, Label, Muted, Screen, TopBar, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { KIND_LABEL } from '@/components/kinds';
import { C, F } from '@/lib/theme';

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snap, act } = useSignedIn();
  const c = snap.challenges.find((x) => x.id === id);
  const [value, setValue] = useState(0);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  if (!c) {
    return (
      <Screen>
        <TopBar title="Tantangan" />
        <Muted>Tantangan tidak ditemukan.</Muted>
      </Screen>
    );
  }

  const k = KIND_LABEL[c.kind];
  const boosted = owns(snap, 'skill-fit');
  const coins = c.coins + (boosted ? Math.ceil(c.coins * FITNESS_COIN_BOOST) : 0);
  const today = dayKey(new Date());
  const pendingToday = snap.submissions.find(
    (x) => x.challengeId === c.id && dayKey(x.createdAt) === today && x.status !== 'rejected',
  );

  const toggleTimer = () => {
    if (running) {
      if (timer.current) clearInterval(timer.current);
      setRunning(false);
    } else {
      timer.current = startTicker(value, setValue);
      setRunning(true);
    }
  };

  const step = c.kind === 'distance' ? 0.1 : c.kind === 'timed' ? 5 : 1;
  const bump = (d: number) => setValue((v) => Math.max(0, Math.round((v + d) * 10) / 10));

  const send = async () => {
    if (running) toggleTimer();
    setBusy(true);
    setError(null);
    try {
      await act((st) => st.submitChallenge(c.id, value));
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const display = c.kind === 'timed'
    ? `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
    : c.kind === 'distance' ? value.toFixed(1) : String(value);
  const unit = c.kind === 'timed' ? `target ${formatValue('timed', c.target)}` : c.kind === 'distance' ? `km dari ${c.target} km` : `dari ${c.target} kali`;

  return (
    <Screen>
      <TopBar title="Tantangan fisik" />
      <Card style={{ gap: 16, padding: 18 }}>
        <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Label color={k.color}>{k.label}</Label>
            <Text style={{ fontFamily: F.head, fontSize: 24, color: C.text }}>{c.title}</Text>
          </View>
          <Muted style={{ textAlign: 'right' }}>+{c.xp} XP{'\n'}+{coins} koin</Muted>
        </View>
        {boosted ? <Label color={C.amber}>SKILL OTOT BAJA AKTIF: +20% KOIN</Label> : null}

        {pendingToday ? (
          <View style={[s.row, { backgroundColor: C.amberDim, borderRadius: 6, padding: 12 }]}>
            <Icon name="clock" color={C.amber} />
            <Text style={[s.body, { flex: 1, fontSize: 14 }]}>
              {pendingToday.status === 'approved'
                ? `Hari ini sudah disetujui: ${formatValue(c.kind, pendingToday.value)}. Mantap!`
                : `Sudah dikirim hari ini (${formatValue(c.kind, pendingToday.value)}). Menunggu persetujuan Ayah atau Bunda.`}
            </Text>
          </View>
        ) : (
          <>
            <View style={[s.row, { justifyContent: 'center', gap: 20 }]}>
              {c.kind !== 'timed' ? <Step icon="minus" onPress={() => bump(-step)} label="Kurangi" /> : null}
              <View style={{ alignItems: 'center', minWidth: 130 }}>
                <Text style={{ fontFamily: F.head, fontSize: 56, color: value >= c.target ? C.cyan : C.text }}>{display}</Text>
                <Muted>{unit}</Muted>
              </View>
              {c.kind !== 'timed' ? <Step icon="plus" onPress={() => bump(step)} label="Tambah" /> : null}
            </View>
            {c.kind === 'timed' ? (
              <Button title={running ? 'Stop' : value ? 'Lanjutkan timer' : 'Mulai timer'} kind="ghost" onPress={toggleTimer} />
            ) : null}
            <Muted>
              {c.kind === 'reps' && 'Tekan + setiap selesai satu gerakan, atau isi jumlahnya setelah selesai.'}
              {c.kind === 'timed' && 'Mulai timer, tahan posisi, lalu tekan Stop. Waktunya tercatat otomatis.'}
              {c.kind === 'distance' && 'Catat jarak dari aplikasi lari atau jam tangan. Sambungan otomatis ke sensor menyusul.'}
            </Muted>
            {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}
            <Button title="Kirim untuk disetujui" onPress={send} busy={busy} disabled={value <= 0} />
          </>
        )}
      </Card>
    </Screen>
  );
}

/** Counts whole seconds up from `fromSeconds`, using the wall clock so it stays accurate. */
function startTicker(fromSeconds: number, onTick: (seconds: number) => void) {
  const start = Date.now() - fromSeconds * 1000;
  return setInterval(() => onTick(Math.floor((Date.now() - start) / 1000)), 250);
}

function Step({ icon, onPress, label }: { icon: 'plus' | 'minus'; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ width: 60, height: 60, borderRadius: 8, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={28} />
    </Pressable>
  );
}
