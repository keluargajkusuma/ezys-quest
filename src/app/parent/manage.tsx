import { useState } from 'react';
import { FITNESS_COINS, FITNESS_GOAL } from '@/lib/weekly';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useSignedIn } from '@/lib/AppContext';
import { formatValue } from '@/lib/rules';
import { Button, Screen, TopBar, s } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { ChallengeEdit } from '@/lib/store';
import type { Challenge, ChallengeKind } from '@/lib/types';

const KINDS: { kind: ChallengeKind; label: string; unit: string }[] = [
  { kind: 'reps', label: 'Reps', unit: 'reps' },
  { kind: 'timed', label: 'Time', unit: 'seconds' },
  { kind: 'distance', label: 'Distance', unit: 'km' },
];

/** The database refuses more. */
const MAX_XP = 500;

const unitOf = (kind: ChallengeKind) => KINDS.find((k) => k.kind === kind)!.unit;
const num = (v: string) => Number(v.replace(',', '.'));

/** Reads a target as typed: whole reps and seconds, kilometres to one decimal like Ezy's counter. */
const readTarget = (kind: ChallengeKind, v: string) => (kind === 'distance' ? Math.round(num(v) * 10) / 10 : Math.round(num(v)));

export default function Manage() {
  const { snap, act } = useSignedIn();
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  // New challenge form
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ChallengeKind>('reps');
  const [target, setTarget] = useState('');
  const [xp, setXp] = useState('40');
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

  const challengeOk = title.trim() && readTarget(kind, target) > 0 && num(xp) >= 0 && num(xp) <= MAX_XP;
  const rewardOk = rName.trim() && num(rPrice) > 0;

  return (
    <Screen light>
      <TopBar title="Challenges and rewards" light />
      {err ? <Text style={{ color: '#B3261E', fontFamily: F.body }}>{err}</Text> : null}

      <Text style={[s.h2, { color: C.pText }]}>Fitness challenges</Text>
      {snap.challenges.map((c) => editing === c.id ? (
        <EditChallenge key={c.id} c={c} onCancel={() => setEditing(null)}
          onSave={(v) => run(() => act((st) => st.updateChallenge(c.id, v)), () => setEditing(null))} />
      ) : (
        <Row key={c.id} title={c.title} sub={`${formatValue(c.kind, c.target)} a week · +${c.xp} XP a session`}
          on={c.active} onToggle={(v) => run(() => act((st) => st.setChallengeActive(c.id, v)))}
          onEdit={() => { setErr(null); setEditing(c.id); }}
          extra={{
            title: 'Video proof required', label: `Require a video for ${c.title}`, on: !!c.videoRequired,
            onToggle: (v) => run(() => act((st) => st.setChallengeVideo(c.id, v))),
          }} />
      ))}
      <View style={box}>
        <Text style={[s.bodyMd, { color: C.pText }]}>Add a challenge</Text>
        <Field label="Name" value={title} onChange={setTitle} placeholder="For example Squat Master" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {KINDS.map((k) => (
            <Pressable key={k.kind} accessibilityRole="button" accessibilityState={{ selected: kind === k.kind }} onPress={() => setKind(k.kind)}
              style={{ flex: 1, minHeight: 44, borderRadius: 6, borderWidth: 1, borderColor: kind === k.kind ? C.pText : C.pLine, backgroundColor: kind === k.kind ? C.pText : C.pCard, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bodyMd, color: kind === k.kind ? '#FFFFFF' : C.pText }}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field label={`Weekly target (${unitOf(kind)})`} value={target} onChange={setTarget} numeric />
          <Field label="XP" value={xp} onChange={setXp} numeric />
          <Text style={[s.muted, { color: C.pMuted }]}>Everything Ezy does in a week adds up. A full weekly target pays {FITNESS_COINS} coins, part of it pays that part, for up to {FITNESS_GOAL} challenges a week. Keep at least {FITNESS_GOAL} challenges on, or the fitness quest cannot be finished.</Text>
        </View>
        <Button title="Add challenge" kind="dark" disabled={!challengeOk}
          onPress={() => run(() => act((st) => st.addChallenge({ title: title.trim(), kind, target: readTarget(kind, target), xp: Math.round(num(xp)), coins: FITNESS_COINS })),
            () => { setTitle(''); setTarget(''); })} />
      </View>

      <Text style={[s.h2, { color: C.pText }]}>Rewards</Text>
      {[...snap.rewards].sort((a, b) => a.price - b.price).map((r) => (
        <Row key={r.id} title={r.name} sub={`${r.category} · ${r.price.toLocaleString('en-US')} coins`}
          on={r.active} onToggle={(v) => run(() => act((st) => st.setRewardActive(r.id, v)))} />
      ))}
      <View style={box}>
        <Text style={[s.bodyMd, { color: C.pText }]}>Add a reward</Text>
        <Field label="Reward name" value={rName} onChange={setRName} placeholder="For example Movie night" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field label="Category" value={rCat} onChange={setRCat} placeholder="Experience" />
          <Field label="Price (coins)" value={rPrice} onChange={setRPrice} numeric />
        </View>
        <Button title="Add reward" kind="dark" disabled={!rewardOk}
          onPress={() => run(() => act((st) => st.addReward({ name: rName.trim(), category: rCat.trim() || 'Other', price: Math.round(num(rPrice)) })),
            () => { setRName(''); setRCat(''); setRPrice(''); })} />
      </View>
      <Text style={[s.muted, { color: C.pMuted }]}>Turn a switch off to hide a challenge or reward without deleting its history.</Text>
    </Screen>
  );
}

const box = { backgroundColor: C.pCard, borderWidth: 1, borderColor: C.pLine, borderRadius: 8, padding: 14, gap: 10 };

type Toggle = { title: string; label: string; on: boolean; onToggle: (v: boolean) => void };

function EditChallenge({ c, onSave, onCancel }: { c: Challenge; onSave: (v: ChallengeEdit) => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(c.title);
  const [target, setTarget] = useState(String(c.target));
  const [xp, setXp] = useState(String(c.xp));
  const [busy, setBusy] = useState(false);
  const ok = title.trim() && readTarget(c.kind, target) > 0 && xp.trim() && num(xp) >= 0 && num(xp) <= MAX_XP;
  const save = async () => {
    setBusy(true);
    await onSave({ title: title.trim(), target: readTarget(c.kind, target), xp: Math.round(num(xp)) });
    setBusy(false);
  };
  return (
    <View style={[box, { borderColor: C.pText }]}>
      <Field label="Challenge name" value={title} onChange={setTitle} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Field label={`New weekly target (${unitOf(c.kind)})`} value={target} onChange={setTarget} numeric />
        <Field label="XP per session" value={xp} onChange={setXp} numeric />
      </View>
      <Text style={[s.muted, { color: C.pMuted }]}>A new XP value also counts for sessions Ezy already did, so the level can change. A new target counts from Ezy&apos;s next session.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title="Cancel" kind="light" onPress={onCancel} style={{ flex: 1 }} />
        <Button title="Save" kind="dark" onPress={save} disabled={!ok} busy={busy} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function Row({ title, sub, on, onToggle, onEdit, extra }: { title: string; sub: string; on: boolean; onToggle: (v: boolean) => void; onEdit?: () => void; extra?: Toggle }) {
  return (
    <View style={box}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={[s.bodyMd, { color: on ? C.pText : C.pMuted }]}>{title}</Text>
          <Text style={[s.muted, { color: C.pMuted }]}>{sub}</Text>
        </View>
        {onEdit ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${title}`} onPress={onEdit} style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bodyMd, color: C.pText, textDecorationLine: 'underline' }}>Edit</Text>
          </Pressable>
        ) : null}
        <Switch accessibilityLabel={`Turn on ${title}`} value={on} onValueChange={onToggle} trackColor={{ true: C.pOk, false: '#C9C2B3' }} />
      </View>
      {extra ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.pLine, marginTop: 8, paddingTop: 8 }}>
          <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: extra.on ? C.pText : C.pMuted }}>{extra.title}</Text>
          <Switch accessibilityLabel={extra.label} value={extra.on} onValueChange={extra.onToggle} trackColor={{ true: C.pOk, false: '#C9C2B3' }} />
        </View>
      ) : null}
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
