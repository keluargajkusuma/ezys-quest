import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { owns, powerScore } from '@/lib/rules';
import { HAIR_COLORS, HAIR_STYLES, ITEMS, SKIN_TONES, type Item } from '@/lib/items';
import type { Character, ItemKind } from '@/lib/types';
import { Button, Card, H2, Label, Muted, Pill, Screen, s } from '@/components/ui';
import { Hero } from '@/components/Hero';
import { C, F } from '@/lib/theme';

const SECTIONS: { kind: ItemKind; title: string; note: string }[] = [
  { kind: 'skill', title: 'Skill', note: 'Kemampuan khusus yang langsung aktif di kuis dan tantangan.' },
  { kind: 'armor', title: 'Armor', note: 'Menambah DEF dan mengubah tampilan karakter.' },
  { kind: 'weapon', title: 'Weapon', note: 'Menambah ATK dan mengubah tampilan karakter.' },
];

export default function Profile() {
  const { snap, stats, refresh, act } = useSignedIn();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const c = snap.character;
  const power = powerScore(c.armor, c.weapon);

  const run = async (key: string, fn: Parameters<typeof act>[0]) => {
    setBusy(key);
    setError(null);
    try {
      await act(fn);
      setConfirm(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const save = (next: Character) => run('look', (st) => st.saveCharacter(next));
  const setLook = (patch: Partial<Character['look']>) => save({ ...c, look: { ...c.look, ...patch } });

  return (
    <Screen>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.h1}>Profil</Text>
        <Pill icon="coin" value={stats.coins.toLocaleString('id-ID')} color={C.amber} />
      </View>

      {!snap.profileReady ? (
        <Card style={{ borderWidth: 1, borderColor: C.amber }}>
          <Text style={[s.bodyMd, { color: C.amber }]}>Profil belum aktif</Text>
          <Muted>Ayah atau Bunda perlu memperbarui database dulu. Setelah itu skill dan equipment bisa dibeli.</Muted>
        </Card>
      ) : null}

      <Card style={{ alignItems: 'center', borderWidth: 1, borderColor: '#2DE2FF55' }}>
        <Hero c={c} size={c.display === 'full' ? 220 : 140} />
        <Text style={{ fontFamily: F.head, fontSize: 24, color: C.text, letterSpacing: 0.5 }}>{snap.childName.toUpperCase()}</Text>
        <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: C.cyan, letterSpacing: 1 }}>
          LV {stats.level} · {stats.title.toUpperCase()}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat label="ATK" value={power.atk} color={C.fire} />
          <Stat label="DEF" value={power.def} color={C.cyan} />
          <Stat label="POWER" value={power.total} color={C.amber} />
        </View>
      </Card>

      <H2>Penampilan</H2>
      <Card>
        <Label>TAMPILAN</Label>
        <Choices
          options={['Wajah', 'Seluruh badan']}
          selected={c.display === 'portrait' ? 0 : 1}
          onPick={(i) => save({ ...c, display: i === 0 ? 'portrait' : 'full' })}
        />
        <Label>WARNA KULIT</Label>
        <Swatches colors={SKIN_TONES} selected={c.look.skin} onPick={(i) => setLook({ skin: i })} />
        <Label>GAYA RAMBUT</Label>
        <Choices options={HAIR_STYLES} selected={c.look.hair} onPick={(i) => setLook({ hair: i })} />
        <Label>WARNA RAMBUT</Label>
        <Swatches colors={HAIR_COLORS} selected={c.look.hairColor} onPick={(i) => setLook({ hairColor: i })} />
      </Card>

      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}

      {SECTIONS.map((sec) => (
        <View key={sec.kind} style={{ gap: 10 }}>
          <H2>{sec.title}</H2>
          <Muted>{sec.note}</Muted>
          {ITEMS.filter((i) => i.kind === sec.kind).map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              owned={owns(snap, item.id)}
              equipped={c.armor === item.id || c.weapon === item.id}
              canBuy={snap.profileReady && stats.coins >= item.price}
              confirming={confirm === item.id}
              busy={busy === item.id}
              onAsk={() => setConfirm(item.id)}
              onCancel={() => setConfirm(null)}
              onBuy={() => run(item.id, (st) => st.buyItem(item.id))}
              onEquip={() => run(item.id, (st) => st.saveCharacter({ ...c, [item.kind]: item.id }))}
            />
          ))}
        </View>
      ))}
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ backgroundColor: C.bg, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 12, alignItems: 'center' }}>
      <Text style={{ fontFamily: F.bodyBold, fontSize: 10, color: C.muted, letterSpacing: 1 }}>{label}</Text>
      <Text style={{ fontFamily: F.head, fontSize: 18, color }}>{value}</Text>
    </View>
  );
}

function Choices({ options, selected, onPick }: { options: string[]; selected: number; onPick: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {options.map((o, i) => (
        <Pressable
          key={o}
          accessibilityRole="button"
          accessibilityState={{ selected: i === selected }}
          onPress={() => onPick(i)}
          style={{
            paddingVertical: 10, paddingHorizontal: 14, borderRadius: 4, borderWidth: 1,
            borderColor: i === selected ? C.cyan : C.line, backgroundColor: i === selected ? C.cyanDim : 'transparent',
          }}
        >
          <Text style={{ fontFamily: F.bodyMd, color: i === selected ? C.cyan : C.text }}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Swatches({ colors, selected, onPick }: { colors: string[]; selected: number; onPick: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {colors.map((col, i) => (
        <Pressable
          key={col}
          accessibilityRole="button"
          accessibilityLabel={`Warna ${i + 1}`}
          accessibilityState={{ selected: i === selected }}
          onPress={() => onPick(i)}
          style={{
            width: 40, height: 40, borderRadius: 4, backgroundColor: col,
            borderWidth: 3, borderColor: i === selected ? C.amber : C.line,
          }}
        />
      ))}
    </View>
  );
}

function ItemRow(p: {
  item: Item; owned: boolean; equipped: boolean; canBuy: boolean; confirming: boolean; busy: boolean;
  onAsk: () => void; onCancel: () => void; onBuy: () => void; onEquip: () => void;
}) {
  const { item } = p;
  const isGear = item.kind !== 'skill';
  return (
    <View style={[s.card, { padding: 14, gap: 8 }, p.equipped && { borderWidth: 1, borderColor: C.cyan }]}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.bodyMd}>{item.name}</Text>
          <Muted>{item.desc}</Muted>
        </View>
        {item.color ? <View style={{ width: 26, height: 26, borderRadius: 4, backgroundColor: item.color, borderWidth: 2, borderColor: item.trim }} /> : null}
      </View>
      {p.owned ? (
        isGear ? (
          p.equipped
            ? <Label>DIPAKAI</Label>
            : <Button title="Pakai" kind="ghost" busy={p.busy} onPress={p.onEquip} />
        ) : <Label>AKTIF</Label>
      ) : p.confirming ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={`Ya, beli ${item.price} koin`} busy={p.busy} onPress={p.onBuy} style={{ flex: 1 }} />
          <Button title="Batal" kind="ghost" disabled={p.busy} onPress={p.onCancel} />
        </View>
      ) : (
        <Button
          title={p.canBuy ? `Beli · ${item.price.toLocaleString('id-ID')} koin` : `${item.price.toLocaleString('id-ID')} koin · belum cukup`}
          kind={p.canBuy ? 'primary' : 'ghost'}
          disabled={!p.canBuy}
          onPress={p.onAsk}
        />
      )}
    </View>
  );
}
