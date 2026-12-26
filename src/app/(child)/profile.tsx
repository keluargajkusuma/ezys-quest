import { useCallback, useRef, useState } from 'react';
import Svg, { Circle, Line } from 'react-native-svg';
import { Image, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { owns, skillLevels, skillState, type SkillState } from '@/lib/rules';
import { allBattles, battleStats } from '@/lib/boss';
import { badges } from '@/lib/badges';
import { BadgeMedal } from '@/components/BadgeMedal';
import { BossArt } from '@/components/BossArt';
import { Pop } from '@/components/motion';
import {
  GEAR_ITEMS, LEVEL_UP_PRICES, MAX_SKILL_LEVEL, RUST_AFTER_DAYS, SKILL_BRANCHES, SKILLS, skillById, skillEffect, skillItemId, TRAINING_TEXT,
  type Item, type SkillDef, type SkillId,
} from '@/lib/items';
import type { ItemKind, Snapshot } from '@/lib/types';
import { Bar, Button, Card, H2, Label, Muted, Pill, Screen, s } from '@/components/ui';
import { SKILL_ART } from '@/components/art';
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
  const [picked, setPicked] = useState<SkillId>('spark');

  const c = snap.character;
  const tab = SECTIONS.find((x) => x.kind === gearTab) ?? SECTIONS[0];
  const tier = GEAR_ITEMS.filter((i) => i.kind === gearTab).sort((a, b) => a.price - b.price);
  // Battles use the best gear Ezy owns; equipping only changes the look.
  const { atk, def } = battleStats(snap.purchases, undefined, skillLevels(snap));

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
  const pickedDef = skillById(picked) ?? SKILLS[0];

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
        <Pop trigger={`${c.armor}|${c.weapon}`}>
          <Hero c={{ ...c, display: 'full' }} size={300} animated />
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

      {error ? <Text style={{ color: C.danger, fontFamily: F.body }}>{error}</Text> : null}

      <H2>Skill tree</H2>
      <Muted>
        Start in the centre and grow outwards. Outer skills need the skills next to them, and some need two branches at
        once. Each level costs coins and needs training. Skills get rusty if you skip training for {RUST_AFTER_DAYS} days.
        Swipe sideways to see the whole tree.
      </Muted>
      <SkillTree snap={snap} picked={picked} onPick={(id) => { setPicked(id); setConfirm(null); }} />
      <SkillRow
        key={pickedDef.id}
        def={pickedDef}
        st={skillState(snap, pickedDef.id)}
        needs={needs(snap, pickedDef)}
        coins={stats.coins}
        ready={snap.profileReady}
        confirming={confirm === pickedDef.id}
        busy={busy === pickedDef.id}
        onAsk={() => setConfirm(pickedDef.id)}
        onCancel={() => setConfirm(null)}
        onBuy={(level) => run(pickedDef.id, (st) => st.buyItem(skillItemId(pickedDef.id, level)))}
      />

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

      <Badges snap={snap} />
      <HallOfFame snap={snap} />
    </Screen>
  );
}

function Badges({ snap }: { snap: Snapshot }) {
  const list = badges(snap);
  const got = list.filter((b) => b.earned);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)}
        style={[s.row, { justifyContent: 'space-between' }]}>
        <H2>Badges</H2>
        <View style={[s.row, { gap: 6 }]}>
          <Muted>{got.length} of {list.length}</Muted>
          <Text style={{ fontFamily: F.bodyMd, fontSize: 13, color: C.cyan }}>{open ? 'Hide' : 'Show all'}</Text>
        </View>
      </Pressable>
      {!open ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Show all badges" onPress={() => setOpen(true)}
          style={[s.card, { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10 }]}>
          {got.length ? got.map((b) => <BadgeMedal key={b.id} id={b.id} color={b.color} size={38} />) : (
            <Muted>No badges yet. Tap to see how to earn them.</Muted>
          )}
        </Pressable>
      ) : null}
      {open ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {list.map((b) => (
          <View key={b.id} style={[s.card, { width: '30%', flexGrow: 1, maxWidth: '32%', alignItems: 'center', padding: 10, gap: 4 }, !b.earned && { backgroundColor: C.cardDim }]}>
            <BadgeMedal id={b.id} color={b.color} size={52} locked={!b.earned} />
            <Text style={{ fontFamily: F.bodyMd, fontSize: 12, color: b.earned ? C.text : C.muted, textAlign: 'center' }}>{b.name}</Text>
            <Text style={{ fontFamily: F.body, fontSize: 10, color: C.muted, textAlign: 'center' }}>{b.how}</Text>
            {!b.earned && b.goal > 1 ? (
              <View style={{ alignSelf: 'stretch', gap: 2 }}>
                <Bar ratio={b.have / b.goal} height={4} color={b.color} />
                <Text style={{ fontFamily: F.body, fontSize: 10, color: C.muted, textAlign: 'center' }}>{b.have} / {b.goal}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </View> : null}
    </>
  );
}

function HallOfFame({ snap }: { snap: Snapshot }) {
  const won = allBattles(snap).filter((b) => b.status === 'won').reverse();
  return (
    <>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <H2>Hall of fame</H2>
        <Muted>{won.length} boss{won.length === 1 ? '' : 'es'} defeated</Muted>
      </View>
      {won.length === 0 ? (
        <Card dim>
          <Muted>Bosses you defeat will be shown here. Beat this week&apos;s boss to start your collection.</Muted>
        </Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {won.map((b) => (
            <View key={b.week} style={[s.card, { width: 132, alignItems: 'center', padding: 10, gap: 4 }]}>
              <BossArt boss={b.boss} size={96} />
              <Label color={C.amber}>DEFEATED</Label>
              <Text style={{ fontFamily: F.bodyMd, fontSize: 13, color: C.text, textAlign: 'center' }}>{b.boss.name}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 11, color: C.muted }}>
                {b.kind === 'month'
                  ? new Date(b.end + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                  : `Week of ${new Date(b.week + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </>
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

type Need = { name: string; level: number; met: boolean };
/** What a skill needs before it can be unlocked. Skills already unlocked stay unlocked. */
function needs(snap: Snapshot, def: SkillDef): Need[] {
  return (def.requires ?? []).map((n) => ({
    name: skillById(n.skill)?.name ?? n.skill,
    level: n.level,
    met: owns(snap, skillItemId(n.skill, n.level)),
  }));
}
const isBlocked = (snap: Snapshot, def: SkillDef) =>
  !owns(snap, skillItemId(def.id, 1)) && needs(snap, def).some((n) => !n.met);

function SkillBadge({ id, size, opacity = 1 }: { id: SkillId; size: number; opacity?: number }) {
  return <Image source={SKILL_ART[id]} style={{ width: size, height: size, opacity }} />;
}

const BRANCH_COLOR = { mind: C.cyan, body: C.fire, spirit: C.amber } as const;
const NODE = 54;
const RING = 112;
const SIZE = 2 * (3 * RING + 72);

function SkillTree({ snap, picked, onPick }: { snap: Snapshot; picked: SkillId; onPick: (id: SkillId) => void }) {
  const scroller = useRef<ScrollViewInstance>(null);
  const at = (d: SkillDef) => {
    const a = (d.pos.angle * Math.PI) / 180;
    return { x: SIZE / 2 + Math.cos(a) * d.pos.ring * RING, y: SIZE / 2 + Math.sin(a) * d.pos.ring * RING };
  };
  const colorOf = (d: SkillDef) => (d.branch === 'core' ? C.text : BRANCH_COLOR[d.branch]);
  return (
    <View style={[s.card, { padding: 0, overflow: 'hidden' }]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 4, paddingTop: 12, paddingHorizontal: 12 }}>
        {SKILL_BRANCHES.map((b) => (
          <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: BRANCH_COLOR[b.id] }} />
            <Text style={{ fontFamily: F.head, fontSize: 12, letterSpacing: 1, color: BRANCH_COLOR[b.id] }}>{b.name.toUpperCase()}</Text>
            <Text style={{ fontFamily: F.body, fontSize: 11, color: C.muted }}>{b.trains}</Text>
          </View>
        ))}
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator
        onLayout={(e) => scroller.current?.scrollTo({ x: (SIZE - e.nativeEvent.layout.width) / 2, animated: false })}
      >
        <View style={{ width: SIZE, height: SIZE }}>
          <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
            {[1, 2, 3].map((r) => (
              <Circle key={r} cx={SIZE / 2} cy={SIZE / 2} r={r * RING} stroke={C.line} strokeWidth={1} strokeDasharray="2 8" fill="none" />
            ))}
            {SKILLS.flatMap((d) =>
              (d.requires ?? []).map((n) => {
                const from = skillById(n.skill);
                if (!from) return null;
                const a = at(from);
                const b = at(d);
                const met = owns(snap, skillItemId(n.skill, n.level));
                return (
                  <Line
                    key={`${n.skill}-${d.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                    stroke={met ? colorOf(d) : C.line} strokeWidth={3} strokeDasharray={met ? undefined : '6 5'}
                  />
                );
              }),
            )}
          </Svg>
          {SKILLS.map((def) => {
            const st = skillState(snap, def.id);
            const blocked = isBlocked(snap, def);
            const on = picked === def.id;
            const color = colorOf(def);
            const ring = st.rusty ? C.fire : st.unlocked ? color : blocked ? C.line : color + '88';
            const p = at(def);
            return (
              <Pressable
                key={def.id}
                accessibilityRole="button"
                accessibilityLabel={`${def.name}, ${st.unlocked ? `level ${st.level}` : blocked ? 'locked' : 'ready to unlock'}`}
                accessibilityState={{ selected: on }}
                onPress={() => onPick(def.id)}
                style={{ position: 'absolute', left: p.x - 48, top: p.y - NODE / 2, width: 96, alignItems: 'center' }}
              >
                <View
                  style={{
                    width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: C.bg, borderWidth: on ? 3 : st.rusty ? 2 : 0, borderColor: on ? C.text : ring,
                  }}
                >
                  <SkillBadge id={def.id} size={on ? NODE - 6 : st.rusty ? NODE - 4 : NODE} opacity={st.unlocked ? 1 : blocked ? 0.25 : 0.55} />
                  {blocked ? <Text style={{ position: 'absolute', fontSize: 17 }}>🔒</Text> : null}
                </View>
                <View style={{ marginTop: -10, backgroundColor: C.card, borderRadius: 8, paddingHorizontal: 6, borderWidth: 1, borderColor: ring }}>
                  <Text style={{ fontFamily: F.bodyBold, fontSize: 10, color: st.unlocked ? C.amber : C.muted }}>LV {st.level}</Text>
                </View>
                <Text numberOfLines={2} style={{ fontFamily: F.bodyMd, fontSize: 11, color: on ? C.text : C.muted, textAlign: 'center', marginTop: 1 }}>
                  {def.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function SkillRow(p: {
  def: SkillDef; st: SkillState; needs: Need[]; coins: number; ready: boolean; confirming: boolean; busy: boolean;
  onAsk: () => void; onCancel: () => void; onBuy: (level: number) => void;
}) {
  const { def, st } = p;
  const blocked = !st.unlocked && p.needs.some((n) => !n.met);
  const next = st.paidLevel + 1;
  const price = st.unlocked ? LEVEL_UP_PRICES[st.paidLevel - 1] : def.unlockPrice;
  const maxed = st.paidLevel >= MAX_SKILL_LEVEL;
  const canPay = p.ready && p.coins >= (price ?? 0);
  const status = blocked ? 'LOCKED IN THE TREE' : !st.unlocked ? 'READY TO UNLOCK' : st.rusty ? `RUSTY · ${st.idleDays} DAYS IDLE` : 'FRESH';
  const statusColor = !st.unlocked ? C.muted : st.rusty ? C.fire : C.cyan;
  return (
    <View style={[s.card, { padding: 14, gap: 8 }, st.rusty && { borderWidth: 1, borderColor: C.fire }]}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.row}>
          <SkillBadge id={def.id} size={44} opacity={st.unlocked ? 1 : 0.55} />
          <Text style={s.bodyMd}>{def.name}</Text>
        </View>
        <Text style={{ fontFamily: F.head, color: st.unlocked ? C.amber : C.muted }}>
          {st.unlocked ? `LV ${st.level}${st.level < st.paidLevel ? ` / ${st.paidLevel}` : ''}` : 'LV 0'}
        </Text>
      </View>
      <Label color={statusColor}>{status}</Label>
      <Muted>{skillEffect(def, Math.max(1, st.level))}</Muted>
      <Muted style={{ fontSize: 12 }}>Train with: {TRAINING_TEXT[def.train]}</Muted>
      {!st.unlocked && p.needs.length ? (
        <View style={{ gap: 2 }}>
          <Label color={C.muted}>NEEDS</Label>
          {p.needs.map((n) => (
            <Text key={n.name} style={{ fontFamily: F.body, fontSize: 13, color: n.met ? C.cyan : C.muted }}>
              {n.met ? '✓' : '○'} {n.name} level {n.level}
            </Text>
          ))}
        </View>
      ) : null}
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
      ) : blocked ? (
        <Muted style={{ fontSize: 12 }}>Level up the skills it needs to open this one.</Muted>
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
          <GearIcon id={item.id} size={52} locked={p.locked} />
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
