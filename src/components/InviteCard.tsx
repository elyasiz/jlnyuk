import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { notify } from '../lib/dialog';
import { myAnswer } from '../lib/logic';
import { celebrate } from '../lib/motion';
import { useStore } from '../lib/store';
import type { Answer, Place } from '../lib/types';
import { Button, colors, FONTS, Icon, T } from './ui';

const box = { backgroundColor: '#fff', borderRadius: 18, padding: 12, fontSize: 16, fontFamily: FONTS.regular, color: colors.text } as const;

/** Ajakan ke teman: jawab "Ayo!" / "Nanti aja deh", lalu saling membalas pesan. */
export function InviteCard({ place }: { place: Place }) {
  const { nickname, setNickname, answer, comment } = useStore();
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const invite = place.invite;
  if (!invite) return null;

  const mine = invite.from.toLowerCase() === nickname.toLowerCase();
  const mineAnswer = myAnswer(place, nickname);
  const names = (a: Answer) => Object.entries(invite.replies).filter(([, v]) => v === a).map(([n]) => n);
  const need = !nickname;

  const run = async (task: (who: string) => Promise<void>) => {
    if (need && !name.trim()) return notify('Isi namamu dulu ya', 'Supaya temanmu tahu siapa yang jawab.');
    setBusy(true);
    try {
      const who = nickname || name;
      await task(who);
      if (need) await setNickname(name);
    } catch {
      notify('Belum terkirim', 'Cek koneksi internetmu, lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    text.trim() &&
    run(async (who) => {
      await comment(place.id, text, who);
      setText('');
    });

  const row = (emoji: string, label: string, list: string[]) =>
    list.length > 0 && <T size={14}>{emoji} {label}: {list.join(', ')}</T>;

  return (
    <View style={{ backgroundColor: colors.soft, borderRadius: 26, padding: 16, gap: 10 }}>
      <T semi size={13} muted>💌 {mine ? 'Ajakanmu' : `Ajakan dari ${invite.from}`}</T>
      <T semi size={18}>{invite.message || 'Ke sini yuk? 🥺'}</T>

      {need && <TextInput accessibilityLabel="Namamu" placeholder="Namamu (panggilan)" placeholderTextColor={colors.muted} value={name} onChangeText={setName} maxLength={24} style={box} />}

      {!mine && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button title="Ayo! 💕" variant={mineAnswer === 'yes' ? 'primary' : 'secondary'} disabled={busy} onPress={() => run(async (who) => { await answer(place.id, 'yes', who); celebrate('love'); })} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Nanti aja deh 🥺" variant={mineAnswer === 'later' ? 'primary' : 'secondary'} disabled={busy} onPress={() => run(async (who) => { await answer(place.id, 'later', who); celebrate('sad'); })} />
          </View>
        </View>
      )}

      {row('💕', 'Ayo', names('yes'))}
      {row('🥺', 'Nanti aja deh', names('later'))}
      {!names('yes').length && !names('later').length && <T muted size={13}>Belum ada yang jawab.</T>}

      <View style={{ gap: 6, marginTop: 4 }}>
        {invite.comments.map((c) => {
          const me = c.name.toLowerCase() === nickname.toLowerCase();
          return (
            <View key={c.id} style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: me ? colors.primary : '#fff', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 }}>
              {!me && <T semi size={11} muted>{c.name}</T>}
              <T selectable>{c.text}</T>
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          accessibilityLabel="Balas"
          placeholder="Balas ajakan…"
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          maxLength={140}
          style={[box, { flex: 1 }]}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Kirim balasan" disabled={busy || !text.trim()} onPress={send} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', opacity: busy || !text.trim() ? 0.5 : 1 }}>
          <Icon name="send" size={20} color={colors.navy} />
        </Pressable>
      </View>
    </View>
  );
}
