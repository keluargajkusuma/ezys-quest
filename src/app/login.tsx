import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/lib/AppContext';
import { Button, Card, Muted, Screen, s } from '@/components/ui';
import { Avatar } from '@/components/Icon';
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
      <View style={{ alignItems: 'center', gap: 12, marginTop: 40, marginBottom: 12 }}>
        <View style={{ borderWidth: 2, borderColor: C.cyan, borderRadius: 8, padding: 8, backgroundColor: C.card }}>
          <Avatar size={88} />
        </View>
        <Text style={{ fontFamily: F.head, fontSize: 32, color: C.text, letterSpacing: 1 }}>EZY&apos;S QUEST</Text>
        <Muted>Belajar, latihan, naik level.</Muted>
      </View>

      {demo ? (
        <Card>
          <Text style={s.bodyMd}>Mode demo</Text>
          <Muted>Supabase belum diatur, jadi data hanya tersimpan di HP ini. Pilih mau masuk sebagai siapa.</Muted>
          <Button title="Masuk sebagai Ezy" onPress={() => go(() => signInDemo('child'))} busy={busy} />
          <Button title="Masuk sebagai orang tua" kind="ghost" onPress={() => go(() => signInDemo('parent'))} disabled={busy} />
        </Card>
      ) : (
        <Card>
          <Text style={s.bodyMd}>Masuk</Text>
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
            accessibilityLabel="Kata sandi"
            placeholder="Kata sandi"
            placeholderTextColor={C.muted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={input}
          />
          <Button title="Masuk" onPress={() => go(() => signIn(email.trim(), password))} busy={busy} disabled={!email || !password} />
        </Card>
      )}
      {msg ? <Text style={{ color: C.danger, fontFamily: F.body }}>{msg}</Text> : null}
    </Screen>
  );
}

const input = {
  minHeight: 50, borderRadius: 6, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg,
  color: C.text, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15,
};
