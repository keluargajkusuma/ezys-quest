import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { Button, Card, Muted, Screen, s } from '@/components/ui';
import { Hero } from '@/components/Hero';
import { DEFAULT_CHARACTER } from '@/lib/items';
import { C, F } from '@/lib/theme';

export default function Login() {
  const { demo, signIn, signInDemo, error } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(error);

  const go = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      router.replace('/');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 12, marginTop: 16, marginBottom: 12 }}>
        <Hero c={SPLASH_HERO} mode="full" size={260} animated />
        <Text style={{ fontFamily: F.head, fontSize: 32, color: C.text, letterSpacing: 1 }}>EZY&apos;S QUEST</Text>
        <Muted>Learn, train, level up.</Muted>
      </View>

      {demo ? (
        <Card>
          <Text style={s.bodyMd}>Demo mode</Text>
          <Muted>Supabase is not set up, so data stays on this phone only. Choose who to sign in as.</Muted>
          <Button title="Sign in as Ezy" onPress={() => go(() => signInDemo('child'))} busy={busy} />
          <Button title="Sign in as parent" kind="ghost" onPress={() => go(() => signInDemo('parent'))} disabled={busy} />
        </Card>
      ) : (
        <Card>
          <Text style={s.bodyMd}>Sign in</Text>
          <TextInput
            accessibilityLabel="Email"
            placeholder="Email"
            placeholderTextColor={C.muted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={input}
          />
          <TextInput
            accessibilityLabel="Password"
            placeholder="Password"
            placeholderTextColor={C.muted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={input}
          />
          <Button title="Sign in" onPress={() => go(() => signIn(email.trim(), password))} busy={busy} disabled={!email || !password} />
        </Card>
      )}
      {msg ? <Text style={{ color: C.danger, fontFamily: F.body }}>{msg}</Text> : null}
    </Screen>
  );
}

/** The front page shows Ezy in the top gear, as something to aim for. */
const SPLASH_HERO = { ...DEFAULT_CHARACTER, armor: 'armor-dragon', weapon: 'weapon-dragon' };

const input = {
  minHeight: 50, borderRadius: 6, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg,
  color: C.text, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15,
};
