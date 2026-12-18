import { useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, categoryOf } from '../lib/categories';
import { notify } from '../lib/dialog';
import { validate, type Errors } from '../lib/logic';
import { deletePhoto, pickPhoto } from '../lib/photos';
import type { PlaceInput, Priority } from '../lib/types';
import { DateField } from './DateField';
import { Photo } from './Photo';
import { useStore } from '../lib/store';
import { Button, Chip, colors, FONTS, Icon, T } from './ui';

export function PlaceForm({ initial, onSubmit, onCancel }: {
  initial: PlaceInput; onSubmit: (v: PlaceInput) => Promise<void>; onCancel: () => void;
}) {
  const { nickname } = useStore();
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [picking, setPicking] = useState(false);
  const busy = useRef(false); // cegah simpan ganda akibat tap beruntun
  const insets = useSafeAreaInsets();

  const set = <K extends keyof PlaceInput>(key: K, v: PlaceInput[K]) => {
    setValue((old) => ({ ...old, [key]: v }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };

  const choosePhoto = async () => {
    try {
      const path = await pickPhoto();
      if (!path) return;
      if (value.photo_path !== initial.photo_path) deletePhoto(value.photo_path);
      set('photo_path', path);
    } catch {
      notify('Photo not added', 'Check your storage space. The rest of the form is safe.');
    }
  };

  const cancel = () => {
    if (value.photo_path !== initial.photo_path) deletePhoto(value.photo_path);
    onCancel();
  };

  const save = async () => {
    const found = validate(value);
    setErrors(found);
    if (Object.keys(found).length || busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await onSubmit(value);
    } catch {
      setFailed(true);
      busy.current = false;
      setSaving(false);
    }
  };

  const invalid = Object.values(errors).some(Boolean);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={insets.top + 44}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={value.photo_path ? 'Change photo' : 'Add photo'} onPress={choosePhoto}>
            {value.photo_path ? (
              <Photo path={value.photo_path} category={value.category_id} width="100%" height={200} radius={26} />
            ) : (
              <View style={styles.drop}>
                <T size={44}>📸</T>
                <T semi>Add a photo</T>
                <T muted size={12}>Tap to choose from your gallery</T>
              </View>
            )}
          </Pressable>
          {!!value.photo_path && (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
              <Chip label="Change" icon="camera-flip-outline" onPress={choosePhoto} />
              <Chip label="Remove" icon="trash-can-outline" onPress={() => {
                if (value.photo_path !== initial.photo_path) deletePhoto(value.photo_path);
                set('photo_path', '');
              }} />
            </View>
          )}
        </View>
        <Field label="Place Name *" error={errors.name}>
          <Input value={value.name} onChangeText={(v) => set('name', v)} accessibilityLabel="Place Name" placeholder="e.g. Kopi Toko Djawa" />
        </Field>
        <Field label="Category *" error={errors.category_id}>
          <Pressable accessibilityRole="button" accessibilityLabel="Category" onPress={() => setPicking(true)} style={styles.input}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {!!value.category_id && <T>{categoryOf(value.category_id).emoji}</T>}
              <T muted={!value.category_id} style={{ flex: 1 }}>{value.category_id ? categoryOf(value.category_id).name : 'Choose a category'}</T>
              <Icon name="chevron-down" size={20} color={colors.muted} />
            </View>
          </Pressable>
        </Field>
        <Field label="Address">
          <Input value={value.address} onChangeText={(v) => set('address', v)} accessibilityLabel="Address" />
        </Field>
        <Field label="City">
          <Input value={value.city} onChangeText={(v) => set('city', v)} accessibilityLabel="City" />
        </Field>
        <Field label="Google Maps Link" error={errors.maps_url}>
          <Input value={value.maps_url} onChangeText={(v) => set('maps_url', v)} accessibilityLabel="Google Maps Link" placeholder="https://maps.app.goo.gl/..." autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        </Field>
        <Field label="Notes">
          <Input value={value.notes} onChangeText={(v) => set('notes', v)} accessibilityLabel="Notes" multiline style={{ minHeight: 96, textAlignVertical: 'top' }} />
        </Field>
        <Field label="Priority">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['Low', 'Medium', 'High'] as Priority[]).map((p) => (
              <Chip key={p} label={p} active={value.priority === p} onPress={() => set('priority', p)} />
            ))}
          </View>
        </Field>
        <Field label="Planned Date">
          <DateField value={value.planned_date} onChange={(v) => set('planned_date', v)} />
        </Field>
        <View style={styles.invite}>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: value.invite_on }} accessibilityLabel="Ajak teman" onPress={() => {
            set('invite_on', !value.invite_on);
            if (!value.invite_on && !value.invite_from) set('invite_from', nickname);
          }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T size={26}>💌</T>
            <View style={{ flex: 1 }}>
              <T semi>Ajak teman?</T>
              <T muted size={12}>Mereka bisa jawab "Ayo!" atau "Nanti aja deh"</T>
            </View>
            <View style={[styles.toggle, value.invite_on && { backgroundColor: colors.primary, alignItems: 'flex-end' }]}>
              <View style={styles.knob} />
            </View>
          </Pressable>
          {value.invite_on && (
            <View style={{ gap: 10 }}>
              <Input value={value.invite_message} onChangeText={(v) => set('invite_message', v)} accessibilityLabel="Pesan ajakan" placeholder="Ke sini yuk, weekend ini? 🥺" maxLength={140} />
              <Input value={value.invite_from} onChangeText={(v) => set('invite_from', v)} accessibilityLabel="Namamu" placeholder="Namamu (panggilan)" maxLength={24} />
              {!!errors.invite_from && <T size={12} style={{ color: colors.danger }}>{errors.invite_from}</T>}
            </View>
          )}
        </View>
        <Field label="Estimated Budget (Rp)" error={errors.budget}>
          <Input value={value.budget} onChangeText={(v) => set('budget', v)} accessibilityLabel="Estimated Budget" keyboardType="number-pad" />
        </Field>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {invalid && <T size={13} style={{ color: colors.danger }}>Please check the highlighted fields.</T>}
        {failed && <T size={13} style={{ color: colors.danger }}>Could not save. Tap Retry to try again.</T>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Cancel" variant="secondary" onPress={cancel} />
          <View style={{ flex: 1 }}>
            <Button title={saving ? 'Saving…' : failed ? 'Retry' : 'Save Place'} icon="heart" disabled={saving} onPress={save} />
          </View>
        </View>
      </View>

      <Modal visible={picking} transparent animationType="fade" onRequestClose={() => setPicking(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPicking(false)}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            {CATEGORIES.map((c) => (
              <Pressable key={c.id} accessibilityRole="button" style={styles.option} onPress={() => { set('category_id', c.id); setPicking(false); }}>
                <T size={22}>{c.emoji}</T>
                <T semi={value.category_id === c.id}>{c.name}</T>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <T semi size={13}>{label}</T>
      {children}
      {!!error && <T size={12} style={{ color: colors.danger }}>{error}</T>}
    </View>
  );
}

function Input({ style, ...props }: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, styles.inputText, style]} />;
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border, borderRadius: 18, padding: 14 },
  invite: { backgroundColor: colors.soft, borderRadius: 24, padding: 14, gap: 12 },
  toggle: { width: 50, height: 30, borderRadius: 15, backgroundColor: '#B9CBDD', padding: 3, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  drop: { height: 180, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', gap: 4 },
  inputText: { fontSize: 15, fontFamily: FONTS.regular, color: colors.text },
  footer: { padding: 12, gap: 8, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 8 },
  option: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 24, minHeight: 50 },
});
