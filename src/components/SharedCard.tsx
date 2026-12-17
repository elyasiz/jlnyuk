import { useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import { confirm, notify } from '../lib/dialog';
import { sharingAvailable } from '../lib/remote';
import { useStore } from '../lib/store';
import { Button, colors, T } from './ui';

export function SharedCard() {
  const { group, offline, createGroup, joinGroup, leaveGroup, personalCount, reload } = useStore();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      const known = e instanceof Error && /code|full|rejected/i.test(e.message);
      notify('Could not do that', known ? (e as Error).message : 'Check your internet connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const askUpload = async () => {
    const n = await personalCount();
    return n > 0 && confirm('Copy your places?', `Add your ${n} personal place(s) to the shared list? Members will see them. Cancel keeps them private.`, 'Copy');
  };

  const invite = () =>
    Share.share({ message: `Join my listmain! list. Open Profile > Shared List and enter this code: ${group}` }).catch(() => {});

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 }}>
      <T semi size={17}>Shared List</T>
      {!sharingAvailable ? (
        <T muted size={13}>Sharing is not set up in this build yet.</T>
      ) : group ? (
        <>
          <T muted size={13}>Anyone with this code can see, add, edit, and delete places. Only give it to people you trust.</T>
          <T semi size={24} selectable>{group}</T>
          {offline && <T size={13} style={{ color: colors.danger }}>Offline. Changes need an internet connection.</T>}
          <Button title="Share code" icon="share-variant" onPress={invite} />
          <Button title="Refresh" icon="refresh" variant="secondary" disabled={busy} onPress={() => run(reload)} />
          <Button
            title="Leave shared list"
            variant="danger"
            disabled={busy}
            onPress={async () => {
              if (await confirm('Leave shared list?', `Save the code ${group} if you want to join again.`, 'Leave', true)) run(leaveGroup);
            }}
          />
        </>
      ) : (
        <>
          <T muted size={13}>Keep one list together with friends or family.</T>
          <Button title="Create shared list" icon="account-multiple-plus" disabled={busy} onPress={() => run(async () => createGroup(await askUpload()))} />
          <TextInput
            accessibilityLabel="Invite code"
            placeholder="Invite code"
            placeholderTextColor={colors.muted}
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 16, color: colors.text }}
          />
          <Button title="Join with code" variant="secondary" disabled={busy || !code.trim()} onPress={() => run(async () => { await joinGroup(code, await askUpload()); setCode(''); })} />
        </>
      )}
    </View>
  );
}
