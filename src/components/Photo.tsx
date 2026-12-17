import { useEffect, useState } from 'react';
import { Image, View, type DimensionValue } from 'react-native';
import { photoUri } from '../lib/photos';
import { categoryOf } from '../lib/categories';
import { T } from './ui';

/** Foto tempat; placeholder bila tidak ada atau gagal dimuat. */
export function Photo({ path, category, width, height, radius = 18 }: {
  path: string; category: string; width: DimensionValue; height: number; radius?: number;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [path]);
  const box = { width, height, borderRadius: radius };
  if (path && !failed) {
    return <Image source={{ uri: photoUri(path) }} style={box} onError={() => setFailed(true)} />;
  }
  const { emoji, tint } = categoryOf(category);
  return (
    <View style={[box, { backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }]}>
      <T size={Math.min(height / 2.6, 64)}>{emoji}</T>
    </View>
  );
}
