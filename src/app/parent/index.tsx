import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { formatValue } from '@/lib/rules';
import { SUBJECTS, shortTopic } from '@/lib/questions';
import { Button, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C, F } from '@/lib/theme';

const WEEK = 7 * 86400000;

export default function ParentHome() {
  const { snap, stats, refresh, act, signOut, demo } = useSignedIn();
  const [busy, setBusy] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const [since, setSince] = useState(0);
  useFocusEffect(useCallback(() => { setSince(Date.now() - WEEK); refresh(); }, [refresh]));

  const week = snap.attempts.filter((a) => new Date(a.createdAt).getTime() >= since);
  const avg = week.length ? Math.round((week.reduce((t, a) => t + a.correct / a.total, 0) / week.length) * 100) : null;
  const fitWeek = snap.submissions.filter((x) => x.status === 'approved' && new Date(x.createdAt).getTime() >= since).length;

  const weakest = SUBJECTS.map((subj) => {
    const xs = snap.attempts.filter((a) => a.subject === subj);
    return { subj, n: xs.length, pct: xs.length ? Math.round((xs.reduce((t, a) => t + a.correct / a.total, 0) / xs.length) * 100) : null };
  });

  const pending = [
    ...snap.submissions.filter((x) => x.status === 'pending').map((x) => {
      const c = snap.challenges.find((y) => y.id === x.challengeId);
      return {
        kind: 'submission' as const, id: x.id, createdAt: x.createdAt, label: 'TANTANGAN FISIK',
        title: `${c?.title ?? 'Tantangan'}: ${c ? formatValue(c.kind, x.value) : x.value}`,
        detail: `${new Date(x.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}${c ? ` · target ${formatValue(c.kind, c.target)} · +${c.xp} XP, +${c.coins} koin` : ''}`,
      };
    }),
    ...snap.redemptions.filter((x) => x.status === 'pending').map((x) => {
      const r = snap.rewards.find((y) => y.id === x.rewardId);
      return {
        kind: 'redemption' as const, id: x.id, createdAt: x.createdAt, label: 'PENUKARAN HADIAH',
        title: r?.name ?? 'Hadiah',
        detail: `${x.price.toLocaleString('id-ID')} koin · saldo ${snap.childName} sekarang ${stats.coins.toLocaleString('id-ID')} koin`,
      };
    }),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const review = async (kind: 'submission' | 'redemption', id: string, ok: boolean) => {
    setBusy(id);
    try {
      await act((st) => st.review(kind, id, ok));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.pBg }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[s.screen, { gap: 14 }]}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={async () => { setPulling(true); await refresh(); setPulling(false); }} />}
      >
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <View>
            <Text style={[s.h1, { color: C.pText }]}>Mode orang tua</Text>
            <Text style={[s.muted, { color: C.pMuted }]}>
              {snap.childName}: Level {stats.level} · {stats.xp.toLocaleString('id-ID')} XP · {stats.coins.toLocaleString('id-ID')} koin
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Keluar" onPress={signOut} style={{ padding: 10 }}>
            <Icon name="logout" color={C.pText} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat value={String(week.length)} label="kuis minggu ini" />
          <Stat value={avg === null ? '-' : `${avg}%`} label="rata-rata skor" />
          <Stat value={String(fitWeek)} label="fisik disetujui" />
        </View>
        <Text style={[s.muted, { color: C.pMuted }]}>
          {weakest.map((w) => `${w.subj} ${w.pct === null ? 'belum ada' : `${w.pct}%`}`).join(' · ')}
          {stats.streak ? ` · streak ${stats.streak} hari` : ''}
        </Text>

        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.h2, { color: C.pText }]}>Menunggu persetujuan</Text>
          <Text style={[s.muted, { color: C.pMuted }]}>{pending.length} item</Text>
        </View>
        {pending.length === 0 ? <Text style={[s.muted, { color: C.pMuted }]}>Tidak ada yang perlu disetujui.</Text> : null}
        {pending.map((p) => (
          <View key={p.id} style={{ backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 10 }}>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1, color: C.pAccent }}>{p.label}</Text>
              <Text style={[s.bodyMd, { color: C.pText }]}>{p.title}</Text>
              <Text style={[s.muted, { color: C.pMuted }]}>{p.detail}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Tolak" kind="light" style={{ flex: 1 }} disabled={busy === p.id} onPress={() => review(p.kind, p.id, false)} />
              <Button title="Setujui" kind="dark" style={{ flex: 1 }} busy={busy === p.id} onPress={() => review(p.kind, p.id, true)} />
            </View>
          </View>
        ))}

        <Text style={[s.h2, { color: C.pText }]}>Aktivitas terakhir</Text>
        {[...snap.attempts].reverse().slice(0, 5).map((a) => (
          <Text key={a.id} style={[s.muted, { color: C.pMuted }]}>
            {new Date(a.createdAt).toLocaleDateString('id-ID')} · {a.subject} {shortTopic(a.topic)}: {a.correct}/{a.total}
          </Text>
        ))}
        {snap.attempts.length === 0 ? <Text style={[s.muted, { color: C.pMuted }]}>Belum ada kuis.</Text> : null}

        <Button title="Atur tantangan dan hadiah" kind="dark" onPress={() => router.push('/parent/manage')} />
        {demo ? (
          <Text style={[s.muted, { color: C.pMuted }]}>Mode demo: data hanya ada di HP ini. Keluar lalu masuk sebagai Ezy untuk mencoba sisi anak.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 12 }}>
      <Text style={{ fontFamily: F.head, fontSize: 22, color: C.pText }}>{value}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.pMuted }}>{label}</Text>
    </View>
  );
}
