import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { dayKey, formatValue } from '@/lib/rules';
import { Card, H2, Label, Muted, Screen, s } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C } from '@/lib/theme';
import { KIND_LABEL } from '@/components/kinds';


const STATUS = { pending: 'Menunggu persetujuan', approved: 'Disetujui', rejected: 'Ditolak' } as const;

export default function Fitness() {
  const { snap, refresh } = useSignedIn();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const today = dayKey(new Date());
  const recent = [...snap.submissions].reverse().slice(0, 8);

  return (
    <Screen>
      <Text style={s.h1}>Tantangan fisik</Text>
      <Muted>Kerjakan, catat hasilnya, lalu Ayah atau Bunda menyetujui. XP dan koin masuk setelah disetujui.</Muted>
      {snap.challenges.filter((c) => c.active).map((c) => {
        const k = KIND_LABEL[c.kind];
        const todays = snap.submissions.filter((x) => x.challengeId === c.id && dayKey(x.createdAt) === today && x.status !== 'rejected');
        return (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: c.id } })}>
            <Card style={[s.row, { padding: 14 }]}>
              <View style={{ width: 52, height: 52, borderRadius: 6, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={k.icon} size={26} color={k.color} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Label color={k.color}>{k.label}</Label>
                <Text style={s.bodyMd}>{c.title}</Text>
                <Muted>Target {formatValue(c.kind, c.target)} · +{c.xp} XP · +{c.coins} koin</Muted>
              </View>
              {todays.length ? <Label>HARI INI ✓</Label> : <Icon name="chevron" size={18} color={C.muted} />}
            </Card>
          </Pressable>
        );
      })}

      <H2>Riwayat</H2>
      {recent.length === 0 ? <Muted>Belum ada tantangan yang dikirim.</Muted> : null}
      {recent.map((x) => {
        const c = snap.challenges.find((y) => y.id === x.challengeId);
        const color = x.status === 'approved' ? C.cyan : x.status === 'rejected' ? C.danger : C.amber;
        return (
          <Card key={x.id} dim style={{ padding: 12, gap: 4 }}>
            <Text style={s.bodyMd}>{c?.title ?? 'Tantangan'} · {c ? formatValue(c.kind, x.value) : x.value}</Text>
            <Muted style={{ color }}>{STATUS[x.status]} · {new Date(x.createdAt).toLocaleDateString('id-ID')}</Muted>
          </Card>
        );
      })}
    </Screen>
  );
}
