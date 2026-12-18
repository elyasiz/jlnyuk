import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { notify } from '../lib/dialog';
import { myAnswer } from '../lib/logic';
import { useStore } from '../lib/store';
import type { Answer, Place } from '../lib/types';
import { Button, colors, FONTS, T } from './ui';

/** Ajakan ke teman: jawab "Ayo!" atau "Nanti aja deh". */
export function InviteCard({ place }: { place: Place }) {
  const { nickname, setNickname, answer } = useStore();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const invite = place.invite;
  if (!invite) return null;

  const mine = invite.from.toLowerCase() === nickname.toLowerCase();
  const mineAnswer = myAnswer(place, nickname);
  const names = (a: Answer) => Object.entries(invite.replies).filter(([, v]) => v === a).map(([n]) => n);

  const respond = async (a: Answer) => {
    setBusy(true);
    try {
      if (!nickname && !name.trim()) return notify('Isi namamu dulu ya', 'Supaya temanmu tahu siapa yang jawab.');
      await answer(place.id, a, nickname || name);
      if (!nickname) await setNickname(name);
    } catch (e) {
      notify('Belum terkirim', 'Cek koneksi internetmu, lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const row = (emoji: string, label: string, list: string[]) =>
    list.length > 0 && <T size={14}>{emoji} {label}: {list.join(', ')}</T>;

  return (
    <View style={{ backgroundColor: colors.soft, borderRadius: 26, padding: 16, gap: 10 }}>
      <T semi size={13} muted>💌 {mine ? 'Ajakanmu' : `Ajakan dari ${invite.from}`}</T>
      <T semi size={18}>{invite.message || 'Ke sini yuk? 🥺'}</T>

      {!mine && (
        <>
          {!nickname && (
            <TextInput
              accessibilityLabel="Namamu"
              placeholder="Namamu (panggilan)"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
              maxLength={24}
              style={{ backgroundColor: '#fff', borderRadius: 18, padding: 12, fontSize: 16, fontFamily: FONTS.regular, color: colors.text }}
            />
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button title="Ayo! 💕" variant={mineAnswer === 'yes' ? 'primary' : 'secondary'} disabled={busy} onPress={() => respond('yes')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Nanti aja deh 🥺" variant={mineAnswer === 'later' ? 'primary' : 'secondary'} disabled={busy} onPress={() => respond('later')} />
            </View>
          </View>
        </>
      )}

      {row('💕', 'Ayo', names('yes'))}
      {row('🥺', 'Nanti aja deh', names('later'))}
      {!names('yes').length && !names('later').length && <T muted size={13}>Belum ada yang jawab.</T>}
    </View>
  );
}
