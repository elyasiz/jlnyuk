import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import { native, onCelebrate, useReduceMotion } from '../lib/motion';
import { colors, T } from './ui';

const KINDS = {
  saved: { text: 'Yeay, tersimpan! 🐾', icons: ['🐾', '⭐', '✨'], rise: true },
  visited: { text: 'Hore, udah dikunjungi! 🎉', icons: ['🎉', '🐾', '✨', '🎊'], rise: false },
  love: { text: 'Asik, jadi ikut! 💕', icons: ['💕', '💗', '🐾'], rise: true },
  sad: { text: 'Yah, nanti ya… 🥺', icons: ['🥺', '💧'], rise: false },
} as const;
type Kind = keyof typeof KINDS;
const COUNT = 14;

/** Lapisan perayaan: tulisan kecil dan partikel yang tidak menghalangi sentuhan. */
export function CelebrationHost() {
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [show, setShow] = useState<{ id: number; kind: Kind } | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const toast = useRef(new Animated.Value(0)).current;
  const counter = useRef(0);

  useEffect(
    () =>
      onCelebrate((kind) => {
        setShow({ id: ++counter.current, kind });
        progress.setValue(0);
        toast.setValue(0);
        Animated.parallel([
          Animated.timing(progress, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: native }),
          Animated.sequence([
            Animated.spring(toast, { toValue: 1, useNativeDriver: native }),
            Animated.delay(1300),
            Animated.timing(toast, { toValue: 0, duration: 250, useNativeDriver: native }),
          ]),
        ]).start(({ finished }) => finished && setShow((s) => (s && s.id === counter.current ? null : s)));
      }),
    [progress, toast],
  );

  if (!show) return null;
  const cfg = KINDS[show.kind];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {!reduce &&
        Array.from({ length: COUNT }, (_, i) => {
          const x = ((i * 53 + 17) % 100) / 100 * (width - 30) + 5;
          const drift = ((i % 5) - 2) * 18;
          const from = cfg.rise ? height - 100 : -30;
          const to = cfg.rise ? height * 0.3 + (i % 4) * 30 : height * 0.75;
          return (
            <Animated.Text
              key={`${show.id}-${i}`}
              style={{
                position: 'absolute', left: x, top: 0, fontSize: 18 + (i % 3) * 6,
                opacity: progress.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
                  { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, drift] }) },
                  { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 90}deg`] }) },
                ],
              }}
            >
              {cfg.icons[i % cfg.icons.length]}
            </Animated.Text>
          );
        })}
      <Animated.View
        style={{
          position: 'absolute', top: 70, alignSelf: 'center', backgroundColor: '#fff', borderRadius: 24, borderWidth: 2, borderColor: colors.border,
          paddingHorizontal: 18, paddingVertical: 10, opacity: toast,
          transform: [{ translateY: toast.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }, { scale: toast.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
        }}
      >
        <T semi>{cfg.text}</T>
      </Animated.View>
    </View>
  );
}
