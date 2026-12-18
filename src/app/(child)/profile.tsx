import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { owns, skillState, type SkillState } from '@/lib/rules';
import { battleStats } from '@/lib/boss';
import { Pop } from '@/components/motion';
import {
  GEAR_ITEMS, HAIR_COLORS, HAIR_STYLES, LEVEL_UP_PRICES, MAX_SKILL_LEVEL, RUST_AFTER_DAYS, SKILLS, SKIN_TONES, skillItemId,
  type Item, type SkillDef,
} from '@/lib/items';
import type { Character, ItemKind } from '@/lib/types';
import { Bar, Button, Card, H2, Label, Muted, Pill, Screen, s } from '@/components/ui';
import { GearIcon, Hero } from '@/components/Hero';
import { C, F } from '@/lib/theme';

const SECTIONS: { kind: ItemKind; title: string; note: string }[] = [
  { kind: 'armor', title: 'Armor', note: 'DEF cuts the damage the weekly boss does when you skip quests. Your best armor always counts in battle; equip any one you like for your look.' },
  { kind: 'weapon', title: 'Weapon', note: 'ATK adds damage to every correct answer and approved challenge against the weekly boss. Your best weapon always counts in battle.' },
];

export default function Profile() {
  const { snap, stats, refresh, act } = useSignedIn();
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gearTab, setGearTab] = useState<ItemKind>('armor');

  const c = snap.character;
  const tab = SECTIONS.find((x) => x.kind === gearTab) ?? SECTIONS[0];
  const tier = GEAR_ITEMS.filter((i) => i.kind === gearTab).sort((a, b) => a.price - b.price);
  // Battles use the best gear Ezy owns; equipping only changes the look.
  const { atk, def } = battleStats(snap.purchases);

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
        <Text style={s.h1}>Profile</Text>
        <Pill icon="coin" value={stats.coins.toLocaleString('en-US')} color={C.amber} />
      </View>

      {!snap.profileReady ? (
        <Card style={{ borderWidth: 1, borderColor: C.amber }}>
          <Text style={[s.bodyMd, { color: C.amber }]}>Profile not ready yet</Text>
          <Muted>A parent needs to update the database first. Then you can unlock skills and buy gear.</Muted>
        </Card>
      ) : null}

      <Card style={{ alignItems: 'center', borderWidth: 1, borderColor: '#2DE2FF55' }}>
        <Pop trigger={`${c.armor}|${c.weapon}|${c.display}`}>
          <Hero c={c} size={c.display === 'full' ? 260 : 140} animated />
        </Pop>
        <Text style={{ fontFamily: F.head, fontSize: 24, color: C.text, letterSpacing: 0.5 }}>{snap.childName.toUpperCase()}</Text>
        <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: C.cyan, letterSpacing: 1 }}>
          LV {stats.level} · {stats.title.toUpperCase()}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat label="ATK" value={atk} color={C.fire} />
          <Stat label="DEF" value={def} color={C.cyan} />
          <Stat label="POWER" value={atk + def} color={C.amber} />
        </View>
      </Card>

      <H2>Look</H2>
      <Card>
        <Label>VIEW</Label>
        <Choices
          options={['Face', 'Full body']}
          selected={c.display === 'portrait' ? 0 : 1}
          onPick={(i) => save({ ...c, display: i === 0 ? 'portrait' : 'full' })}
        />
        <Label>SKIN TONE</Label>
        <Swatches colors={SKIN_TONES} selected={c.look.skin} onPick={(i) => setLook({ skin: i })} />
        <Label>HAIR STYLE</Label>
        <Choices options={HAIR_STYLES} selected={c.look.hair} onPick={(i) => setLook({ hair: i })} />
        <Label>HAIR COLOUR</Label>
        <Swatches colors={HAIR_COLORS} selected={c.look.hairColor} onPick={(i) => setLook({ hairColor: i })} />
      </Card>

      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}

      <H2>Skills</H2>
      <Muted>
        Unlock a skill, then train it to level up. Each level also costs coins. Skills get rusty if you skip training
        for {RUST_AFTER_DAYS} days, and rusty skills slowly lose points.
      </Muted>
      {SKILLS.map((def) => (
        <SkillRow
          key={def.id}
          def={def}
          st={skillState(snap, def.id)}
          coins={stats.coins}
          ready={snap.profileReady}
          confirming={confirm === def.id}
          busy={busy === def.id}
          onAsk={() => setConfirm(def.id)}
          onCancel={() => setConfirm(null)}
          onBuy={(level) => run(def.id, (st) => st.buyItem(skillItemId(def.id, level)))}
        />
      ))}

      <H2>Gear</H2>
      <View>
        <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 8 }}>
          {SECTIONS.map((sec) => {
            const on = gearTab === sec.kind;
            return (
              <Pressable
                key={sec.kind}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setGearTab(sec.kind)}
                style={{
                  paddingVertical: 10, paddingHorizontal: 22, borderTopLeftRadius: 8, borderTopRightRadius: 8,
                  backgroundColor: on ? C.card : C.cardDim, borderWidth: 1, borderBottomWidth: 0,
                  borderColor: on ? C.cyan : C.line, marginBottom: -1, zIndex: on ? 2 : 1,
                }}
              >
                <Text style={{ fontFamily: F.head, letterSpacing: 1, color: on ? C.cyan : C.muted }}>{sec.title.toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={[s.card, { borderWidth: 1, borderColor: C.cyan, gap: 10 }]}>
          <Muted>{tab.note}</Muted>
          {tier.map((item, i) => {
            const prevOwned = i === 0 || owns(snap, tier[i - 1].id);
            return (
              <ItemRow
                key={item.id}
                item={item}
                tier={i + 1}
                owned={owns(snap, item.id)}
                locked={!prevOwned}
                lockedBy={i > 0 ? tier[i - 1].name : ''}
                equipped={c.armor === item.id || c.weapon === item.id}
                canBuy={snap.profileReady && prevOwned && stats.coins >= item.price}
                confirming={confirm === item.id}
                busy={busy === item.id}
                onAsk={() => setConfirm(item.id)}
                onCancel={() => setConfirm(null)}
                onBuy={() => run(item.id, (st) => st.buyItem(item.id))}
                onEquip={() => run(item.id, (st) => st.saveCharacter({ ...c, [item.kind]: item.id }))}
              />
            );
          })}
        </View>
      </View>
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
          accessibilityLabel={`Colour ${i + 1}`}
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

function SkillRow(p: {
  def: SkillDef; st: SkillState; coins: number; ready: boolean; confirming: boolean; busy: boolean;
  onAsk: () => void; onCancel: () => void; onBuy: (level: number) => void;
}) {
  const { def, st } = p;
  const next = st.paidLevel + 1;
  const price = st.unlocked ? LEVEL_UP_PRICES[st.paidLevel - 1] : def.unlockPrice;
  const maxed = st.paidLevel >= MAX_SKILL_LEVEL;
  const canPay = p.ready && p.coins >= (price ?? 0);
  const status = !st.unlocked ? 'LOCKED' : st.rusty ? `RUSTY · ${st.idleDays} DAYS IDLE` : 'FRESH';
  const statusColor = !st.unlocked ? C.muted : st.rusty ? C.fire : C.cyan;
  return (
    <View style={[s.card, { padding: 14, gap: 8 }, st.rusty && { borderWidth: 1, borderColor: C.fire }]}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.bodyMd}>{def.name}</Text>
        <Text style={{ fontFamily: F.head, color: st.unlocked ? C.amber : C.muted }}>
          {st.unlocked ? `LV ${st.level}${st.level < st.paidLevel ? ` / ${st.paidLevel}` : ''}` : 'LV 0'}
        </Text>
      </View>
      <Label color={statusColor}>{status}</Label>
      <Muted>{def.effect(Math.max(1, st.level))}</Muted>
      <Muted style={{ fontSize: 12 }}>Train with: {def.training}</Muted>
      {st.unlocked && !maxed ? (
        <View style={{ gap: 4 }}>
          <Bar ratio={st.nextAt ? Math.min(st.points, st.nextAt) / st.nextAt : 1} height={8} color={st.canLevelUp ? C.amber : C.cyan} />
          <Muted style={{ fontSize: 12 }}>{st.points} / {st.nextAt} training points for level {next}</Muted>
        </View>
      ) : null}
      {st.unlocked && st.level < st.paidLevel ? (
        <Muted style={{ fontSize: 12, color: C.fire }}>Rust dropped this skill below the level you paid for. Train it to get it back.</Muted>
      ) : null}
      {maxed ? (
        <Label color={C.amber}>MAX LEVEL</Label>
      ) : p.confirming ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={`Yes, pay ${price} coins`} busy={p.busy} onPress={() => p.onBuy(next)} style={{ flex: 1 }} />
          <Button title="Cancel" kind="ghost" disabled={p.busy} onPress={p.onCancel} />
        </View>
      ) : !st.unlocked ? (
        <Button
          title={canPay ? `Unlock · ${price} coins` : `${price} coins to unlock`}
          kind={canPay ? 'primary' : 'ghost'} disabled={!canPay} onPress={p.onAsk}
        />
      ) : st.canLevelUp ? (
        <Button
          title={canPay ? `Level up to ${next} · ${price} coins` : `${price} coins to level up`}
          kind={canPay ? 'primary' : 'ghost'} disabled={!canPay} onPress={p.onAsk}
        />
      ) : null}
    </View>
  );
}

function ItemRow(p: {
  item: Item; tier: number; owned: boolean; locked: boolean; lockedBy: string; equipped: boolean; canBuy: boolean; confirming: boolean; busy: boolean;
  onAsk: () => void; onCancel: () => void; onBuy: () => void; onEquip: () => void;
}) {
  const { item } = p;
  const price = item.price.toLocaleString('en-US');
  return (
    <View style={[s.card, { backgroundColor: C.cardDim, padding: 12, gap: 8, opacity: p.locked ? 0.55 : 1 }, p.equipped && { borderWidth: 1, borderColor: C.cyan }]}>
      <View style={s.row}>
        <View style={{ width: 56, height: 56, borderRadius: 6, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
          <GearIcon id={item.id} size={46} locked={p.locked} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Label color={C.muted}>TIER {p.tier}</Label>
          <Text style={s.bodyMd}>{item.name}</Text>
          <Muted>{item.desc}</Muted>
        </View>
      </View>
      {p.owned ? (
        p.equipped
          ? <Label>EQUIPPED</Label>
          : <Button title="Equip" kind="ghost" busy={p.busy} onPress={p.onEquip} />
      ) : p.locked ? (
        <Muted style={{ fontSize: 12 }}>Locked · own {p.lockedBy} first</Muted>
      ) : p.confirming ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={`Yes, buy for ${price} coins`} busy={p.busy} onPress={p.onBuy} style={{ flex: 1 }} />
          <Button title="Cancel" kind="ghost" disabled={p.busy} onPress={p.onCancel} />
        </View>
      ) : (
        <Button
          title={p.canBuy ? `Buy · ${price} coins` : `${price} coins · not enough`}
          kind={p.canBuy ? 'primary' : 'ghost'}
          disabled={!p.canBuy}
          onPress={p.onAsk}
        />
      )}
    </View>
  );
}
