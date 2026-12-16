import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { Button, H2, Label, Muted, Pill, Screen, s } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { Reward } from '@/lib/types';

const STATUS = { pending: 'Menunggu persetujuan', approved: 'Disetujui', rejected: 'Ditolak, koin kembali' } as const;

export default function Shop() {
  const { snap, stats, refresh, act } = useSignedIn();
  const [busy, setBusy] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // In-app confirmation (no system dialog), so it also works in the web preview.
  const buy = async (r: Reward) => {
    setBusy(r.id);
    setError(null);
    try {
      await act((st) => st.redeem(r.id));
      setConfirm(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const rewards = snap.rewards.filter((r) => r.active).sort((a, b) => a.price - b.price);
  const history = [...snap.redemptions].reverse().slice(0, 8);

  return (
    <Screen>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.h1}>Toko hadiah</Text>
        <Pill icon="coin" value={stats.coins.toLocaleString('id-ID')} color={C.amber} />
      </View>
      <Muted>Harga dan daftar hadiah diatur Ayah atau Bunda. Setiap penukaran perlu persetujuan mereka.</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {rewards.map((r) => {
          const pending = snap.redemptions.some((x) => x.rewardId === r.id && x.status === 'pending');
          const afford = stats.coins >= r.price;
          return (
            <View key={r.id} style={[s.card, { width: '48%', flexGrow: 1, padding: 14, gap: 6 }]}>
              <Label color="#B8C2CF">{r.category.toUpperCase()}</Label>
              <Text style={[s.bodyMd, { minHeight: 40 }]}>{r.name}</Text>
              <Text style={{ fontFamily: F.bodyBold, color: C.amber }}>{r.price.toLocaleString('id-ID')} koin</Text>
              {confirm === r.id ? (
                <View style={{ gap: 6 }}>
                  <Button title="Ya, tukar" busy={busy === r.id} onPress={() => buy(r)} />
                  <Button title="Batal" kind="ghost" disabled={busy === r.id} onPress={() => setConfirm(null)} />
                </View>
              ) : (
                <Button
                  title={pending ? 'Menunggu' : afford ? 'Tukar' : 'Koin kurang'}
                  kind={pending || !afford ? 'ghost' : 'primary'}
                  disabled={pending || !afford}
                  onPress={() => setConfirm(r.id)}
                />
              )}
            </View>
          );
        })}
      </View>
      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}
      <H2>Riwayat penukaran</H2>
      {history.length === 0 ? <Muted>Belum ada penukaran.</Muted> : null}
      {history.map((x) => {
        const r = snap.rewards.find((y) => y.id === x.rewardId);
        const color = x.status === 'approved' ? C.cyan : x.status === 'rejected' ? C.danger : C.amber;
        return (
          <View key={x.id} style={[s.card, { backgroundColor: C.cardDim, padding: 12, gap: 4 }]}>
            <Text style={s.bodyMd}>{r?.name ?? 'Hadiah'} · {x.price.toLocaleString('id-ID')} koin</Text>
            <Muted style={{ color }}>{STATUS[x.status]}</Muted>
          </View>
        );
      })}
    </Screen>
  );
}
