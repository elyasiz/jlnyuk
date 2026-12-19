import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Animasi native hanya didukung di Android dan iOS. */
export const native = Platform.OS !== 'web';

/** True bila pengguna mengaktifkan "Kurangi gerakan" di perangkatnya. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduce(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

type Kind = 'saved' | 'visited' | 'love' | 'sad';
type Listener = (kind: Kind) => void;
const listeners = new Set<Listener>();

/** Memicu perayaan kecil (toast + partikel) dari mana saja. */
export const celebrate = (kind: Kind) => listeners.forEach((l) => l(kind));
export const onCelebrate = (l: Listener) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
