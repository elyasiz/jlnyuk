import { useEffect, useState } from 'react';
import { Image, View, type DimensionValue } from 'react-native';
import { photoUri } from '../lib/photos';
import { colors, Icon, type IconName } from './ui';

/** Foto tempat; placeholder bila tidak ada atau gagal dimuat. */
export function Photo({ path, icon, width, height, radius = 12 }: {
  path: string; icon: IconName; width: DimensionValue; height: number; radius?: number;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [path]);
  const box = { width, height, borderRadius: radius };
  if (path && !failed) {
    return <Image source={{ uri: photoUri(path) }} style={box} onError={() => setFailed(true)} />;
  }
  return (
    <View style={[box, { backgroundColor: '#FDEBE2', alignItems: 'center', justifyContent: 'center' }]}>
      <Icon name={icon} size={Math.min(height / 2.2, 56)} color={colors.primary} />
    </View>
  );
}
