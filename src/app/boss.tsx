import { feel } from '@/lib/feedback';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSignedIn } from '@/lib/AppContext';
import { allBattles, battleStats, challengeDamage, missDamage, weekMissDamage } from '@/lib/boss';
import { skillLevels } from '@/lib/rules';
import { storage } from '@/lib/storage';
import { Card, H2, Label, Muted, Screen, TopBar, s } from '@/components/ui';
import { BossArt } from '@/components/BossArt';
import { Hero } from '@/components/Hero';
import { Float, Hit, SlideBar } from '@/components/motion';
import { C, F } from '@/lib/theme';

const SEEN_KEY = 'ezysquest:boss-seen';

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export default function BossScreen() {
  const { snap, refresh } = useSignedIn();
  const battles = allBattles(snap);
  const b = battles[battles.length - 1];
  const last = battles.length > 1 ? battles[battles.length - 2] : null;
  const { atk, def } = battleStats(snap.purchases, undefined, skillLevels(snap));
  const monthly = b.kind === 'month';
  const next = monthly ? 'next month' : 'on Monday';
  const period = monthly
    ? `${new Date(b.week + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${new Date(b.end + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
    : `Week of ${shortDate(b.week + 'T12:00:00')}`;

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  // Bars slide from what Ezy saw last time, and the boss shakes if it took damage since.
  const key = `${SEEN_KEY}:${b.week}`;
  const [from] = useState(() => {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as { bossHp: number; heroHp: number }) : { bossHp: b.boss.hp, heroHp: b.heroMax };
  });
  useEffect(() => {
    storage.setItem(key, JSON.stringify({ bossHp: b.bossHp, heroHp: b.heroHp }));
  }, [key, b.bossHp, b.heroHp]);
  const hit = from.bossHp > b.bossHp ? 1 : 0;
  useEffect(() => {
    if (hit) feel.hit();
  }, [hit]);

  return (
    <Screen>
      <TopBar title={monthly ? 'Monthly boss' : 'Weekly boss'} sub={`${period} · ${b.daysLeft} day${b.daysLeft === 1 ? '' : 's'} left`} />

      <Card style={{ alignItems: 'center', borderWidth: 1, borderColor: b.boss.color + '66', gap: 8 }}>
        <Label color={b.boss.color}>BOSS</Label>
        <Text style={{ fontFamily: F.head, fontSize: 26, color: C.text, letterSpacing: 1 }}>{b.boss.name.toUpperCase()}</Text>
        <Muted>Powered up to match your ATK {b.scaledTo.atk} · DEF {b.scaledTo.def}</Muted>
        <Hit trigger={hit}>
          <Float distance={6} duration={1300}>
            <BossArt boss={b.boss} size={180} defeated={b.status === 'won'} />
          </Float>
        </Hit>
        <View style={{ alignSelf: 'stretch', gap: 4 }}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Muted>Boss HP</Muted>
            <Muted>{b.bossHp} / {b.boss.hp}</Muted>
          </View>
          <SlideBar from={from.bossHp / b.boss.hp} to={b.bossHp / b.boss.hp} color="#FF5A5F" track={C.bg} />
        </View>
      </Card>

      <Card style={[s.row, { gap: 14 }]}>
        <Hero c={snap.character} size={120} mode="full" animated swing={hit} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontFamily: F.head, fontSize: 18, color: C.text }}>{snap.childName.toUpperCase()}</Text>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Muted>Your HP</Muted>
            <Muted>{b.heroHp} / {b.heroMax}</Muted>
          </View>
          <SlideBar from={from.heroHp / b.heroMax} to={b.heroHp / b.heroMax} color={C.cyan} track={C.bg} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Label color={C.fire}>ATK {atk}</Label>
            <Label color={C.cyan}>DEF {def}</Label>
          </View>
        </View>
      </Card>

      {b.status === 'won' ? (
        <Card style={{ backgroundColor: C.amberDim, borderWidth: 1, borderColor: C.amber }}>
          <Text style={[s.bodyMd, { color: C.amber, fontFamily: F.head, fontSize: 18 }]}>VICTORY!</Text>
          <Text style={s.body}>Treasure chest: +{b.boss.coins} coins and +{b.boss.xp} XP. A new boss arrives {next}.</Text>
        </Card>
      ) : b.status === 'lost' ? (
        <Card style={{ backgroundColor: C.dangerDim, borderWidth: 1, borderColor: C.danger }}>
          <Text style={[s.bodyMd, { color: C.danger, fontFamily: F.head, fontSize: 18 }]}>DEFEATED</Text>
          <Text style={s.body}>Rest up and train. A new boss arrives {next}. Better gear and fewer unfinished quests will help.</Text>
        </Card>
      ) : (
        <Card dim>
          <H2>How to fight</H2>
          <Muted>Every answer right on the first try hits for {3 + atk}. Every approved fitness challenge hits for {challengeDamage(atk)}.</Muted>
          {monthly ? (
            <Muted>
              At the end of each week the boss hits back for {weekMissDamage(def, b.boss.power)} for every weekly quest left unfinished
              (4 subject quests, the fitness quest and the Myobrace). A stronger weapon raises ATK, stronger armor raises DEF.
              Each new boss grows to match your gear, and so does its treasure chest.
            </Muted>
          ) : (
            <Muted>
              At the end of each day the boss hits back for {missDamage(def, b.boss.power)} for every daily quest you skipped.
            </Muted>
          )}
          <Muted>Win before {monthly ? 'the month' : 'Sunday'} ends to open a chest: +{b.boss.coins} coins and +{b.boss.xp} XP.</Muted>
        </Card>
      )}

      <H2>Battle log</H2>
      {b.log.length === 0 ? <Muted>No hits yet. Start a quest stage to strike first!</Muted> : null}
      {[...b.log].reverse().map((e, i) => (
        <View key={i} style={[s.row, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1 }}>
            <Text style={[s.body, { fontSize: 14 }]}>{e.who === 'hero' ? e.text : `Boss strikes: ${e.text}`}</Text>
            <Muted style={{ fontSize: 12 }}>{shortDate(e.at)}</Muted>
          </View>
          <Text style={{ fontFamily: F.head, fontSize: 16, color: e.who === 'hero' ? C.amber : C.danger }}>
            {e.who === 'hero' ? `-${e.dmg} boss` : `-${e.dmg} you`}
          </Text>
        </View>
      ))}

      {last ? (
        <Muted style={{ marginTop: 8 }}>
          Last boss: {last.boss.name}, {last.status === 'won' ? 'defeated. Chest opened!' : 'got away.'}
        </Muted>
      ) : null}
    </Screen>
  );
}
