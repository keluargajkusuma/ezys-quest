import { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useSignedIn } from '@/lib/AppContext';
import { formatValue } from '@/lib/rules';
import { Button, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { ChallengeKind } from '@/lib/types';

const KINDS: { kind: ChallengeKind; label: string; unit: string }[] = [
  { kind: 'reps', label: 'Hitungan', unit: 'kali' },
  { kind: 'timed', label: 'Waktu', unit: 'detik' },
  { kind: 'distance', label: 'Jarak', unit: 'km' },
];

export default function Manage() {
  const { snap, act } = useSignedIn();
  const [err, setErr] = useState<string | null>(null);

  // New challenge form
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ChallengeKind>('reps');
  const [target, setTarget] = useState('');
  const [xp, setXp] = useState('40');
  const [coins, setCoins] = useState('15');
  // New reward form
  const [rName, setRName] = useState('');
  const [rCat, setRCat] = useState('');
  const [rPrice, setRPrice] = useState('');

  const run = async (fn: () => Promise<void>, reset?: () => void) => {
    setErr(null);
    try {
      await fn();
      reset?.();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const num = (v: string) => Number(v.replace(',', '.'));
  const challengeOk = title.trim() && num(target) > 0 && num(xp) >= 0 && num(coins) >= 0;
  const rewardOk = rName.trim() && num(rPrice) > 0;

  return (
    <Screen light>
      <TopBar title="Atur tantangan dan hadiah" light />
      {err ? <Text style={{ color: '#B3261E', fontFamily: F.body }}>{err}</Text> : null}

      <Text style={[s.h2, { color: C.pText }]}>Tantangan fisik</Text>
      {snap.challenges.map((c) => (
        <Row key={c.id} title={c.title} sub={`${formatValue(c.kind, c.target)} · +${c.xp} XP · +${c.coins} koin`}
          on={c.active} onToggle={(v) => run(() => act((st) => st.setChallengeActive(c.id, v)))} />
      ))}
      <View style={box}>
        <Text style={[s.bodyMd, { color: C.pText }]}>Tambah tantangan</Text>
        <Field label="Nama" value={title} onChange={setTitle} placeholder="Misalnya Squat Master" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {KINDS.map((k) => (
            <Pressable key={k.kind} accessibilityRole="button" accessibilityState={{ selected: kind === k.kind }} onPress={() => setKind(k.kind)}
              style={{ flex: 1, minHeight: 44, borderRadius: 6, borderWidth: 1, borderColor: kind === k.kind ? C.pText : C.pLine, backgroundColor: kind === k.kind ? C.pText : C.pCard, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bodyMd, color: kind === k.kind ? '#FFFFFF' : C.pText }}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field label={`Target (${KINDS.find((k) => k.kind === kind)!.unit})`} value={target} onChange={setTarget} numeric />
          <Field label="XP" value={xp} onChange={setXp} numeric />
          <Field label="Koin" value={coins} onChange={setCoins} numeric />
        </View>
        <Button title="Tambah tantangan" kind="dark" disabled={!challengeOk}
          onPress={() => run(() => act((st) => st.addChallenge({ title: title.trim(), kind, target: num(target), xp: num(xp), coins: num(coins) })),
            () => { setTitle(''); setTarget(''); })} />
      </View>

      <Text style={[s.h2, { color: C.pText }]}>Hadiah</Text>
      {[...snap.rewards].sort((a, b) => a.price - b.price).map((r) => (
        <Row key={r.id} title={r.name} sub={`${r.category} · ${r.price.toLocaleString('id-ID')} koin`}
          on={r.active} onToggle={(v) => run(() => act((st) => st.setRewardActive(r.id, v)))} />
      ))}
      <View style={box}>
        <Text style={[s.bodyMd, { color: C.pText }]}>Tambah hadiah</Text>
        <Field label="Nama hadiah" value={rName} onChange={setRName} placeholder="Misalnya Nonton bioskop" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field label="Kategori" value={rCat} onChange={setRCat} placeholder="Pengalaman" />
          <Field label="Harga (koin)" value={rPrice} onChange={setRPrice} numeric />
        </View>
        <Button title="Tambah hadiah" kind="dark" disabled={!rewardOk}
          onPress={() => run(() => act((st) => st.addReward({ name: rName.trim(), category: rCat.trim() || 'Lainnya', price: Math.round(num(rPrice)) })),
            () => { setRName(''); setRCat(''); setRPrice(''); })} />
      </View>
      <Text style={[s.muted, { color: C.pMuted }]}>Matikan sakelar untuk menyembunyikan tantangan atau hadiah tanpa menghapus riwayatnya.</Text>
    </Screen>
  );
}

const box = { backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 10 };

function Row({ title, sub, on, onToggle }: { title: string; sub: string; on: boolean; onToggle: (v: boolean) => void }) {
  return (
    <View style={[box, { flexDirection: 'row', alignItems: 'center' }]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.bodyMd, { color: on ? C.pText : C.pMuted }]}>{title}</Text>
        <Text style={[s.muted, { color: C.pMuted }]}>{sub}</Text>
      </View>
      <Switch accessibilityLabel={`Aktifkan ${title}`} value={on} onValueChange={onToggle} trackColor={{ true: C.pOk, false: '#C9C2B3' }} />
    </View>
  );
}

function Field({ label, value, onChange, placeholder, numeric }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ fontFamily: F.bodyMd, fontSize: 12, color: C.pMuted }}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#8A93A0"
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        style={{ minHeight: 46, borderWidth: 1, borderColor: C.pLine, borderRadius: 6, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.pText, backgroundColor: '#FBFAF7' }} />
    </View>
  );
}
