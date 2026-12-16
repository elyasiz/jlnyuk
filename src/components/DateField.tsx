import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { formatDate, fromDateString, toDateString } from '../lib/logic';
import { Button, colors, Icon, T } from './ui';

export function DateField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const date = value ? fromDateString(value) : new Date();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            // iOS langsung menampilkan tanggal hari ini; Android menunggu pilihan
            if (Platform.OS === 'ios' && !value) onChange(toDateString(date));
            setOpen(true);
          }}
          style={{ flex: 1, flexDirection: 'row', gap: 8, padding: 14 }}
        >
          <Icon name="calendar" size={18} color={colors.muted} />
          <T muted={!value}>{value ? formatDate(value) : 'Choose a date'}</T>
        </Pressable>
        {!!value && (
          <Pressable accessibilityLabel="Clear date" onPress={() => { onChange(''); setOpen(false); }} style={{ padding: 14 }}>
            <Icon name="close" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {open && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          accentColor={colors.primary}
          onValueChange={(_, d) => {
            if (Platform.OS !== 'ios') setOpen(false);
            onChange(toDateString(d));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
      {open && Platform.OS === 'ios' && <Button title="Done" variant="secondary" onPress={() => setOpen(false)} />}
    </View>
  );
}
