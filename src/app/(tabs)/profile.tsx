import Constants from 'expo-constants';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SharedCard } from '../../components/SharedCard';
import { Button, colors, T } from '../../components/ui';
import { confirm, notify } from '../../lib/dialog';
import { pickText, shareText } from '../../lib/files';
import { stats, toDateString } from '../../lib/logic';
import { useStore } from '../../lib/store';

const card = { backgroundColor: colors.card, borderRadius: 26, borderWidth: 2, borderColor: colors.border, padding: 16, gap: 10 };

export default function Profile() {
  const { places, group, exportBackup, importBackup } = useStore();
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();
  const s = stats(places);

  const run = async (task: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      notify(failure, e instanceof Error ? e.message : '');
    } finally {
      setBusy(false);
    }
  };

  const onExport = () =>
    run(async () => shareText(`listmain-backup-${toDateString(new Date())}.json`, await exportBackup()), 'Export failed');

  const onImport = () =>
    run(async () => {
      const text = await pickText();
      if (text === null) return;
      if (!(await confirm('Import backup?', group ? 'The places will be added to the shared list and visible to all members.' : 'Places that are also in the backup will be replaced.', 'Import'))) return;
      notify('Import complete', `${await importBackup(text)} place(s) restored.`);
    }, 'Import failed');

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 16 }}>
      <T semi size={26}>Profile 🐣</T>
      <SharedCard />
      <View style={card}>
        <T semi size={17}>Data Management</T>
        <T muted size={13}>
          {s.total} place(s), {s.visited} visited. {group ? 'This is the shared list.' : 'Your data is stored only on this device. Export a backup regularly so you do not lose it.'}
        </T>
        <Button title="Export backup" icon="export-variant" onPress={onExport} disabled={busy || !places.length} />
        <Button title="Import backup" icon="import" variant="secondary" onPress={onImport} disabled={busy} />
      </View>
      <View style={card}>
        <T semi size={17}>About</T>
        <T>listmain! {Constants.expoConfig?.version}</T>
        <T muted size={13}>Never forget a place you want to visit.</T>
      </View>
    </ScrollView>
  );
}
