import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { native, useReduceMotion } from '../lib/motion';
import { T } from './ui';

const NAVY = '#1F3A5F';
const SKY = '#8FD3F7';
const PINK = '#FFB9C9';
const EDGE = '#BFE3F8';

const loop = (a: Animated.Value, to: number, ms: number, from = 0) =>
  Animated.loop(
    Animated.sequence([
      Animated.timing(a, { toValue: to, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(a, { toValue: from, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]),
  );

/**
 * Mimi, kucing putih bertelinga sky blue.
 * idleSleep: tertidur bila dibiarkan; perk: telinga tegak; peek: mengintip dari kardus.
 */
export function Mascot({ size = 72, sad, idleSleep, perk, peek }: {
  size?: number; sad?: boolean; idleSleep?: boolean; perk?: boolean; peek?: boolean;
}) {
  const u = size / 80;
  const reduce = useReduceMotion();
  const [sleeping, setSleeping] = useState(false);
  const [miaw, setMiaw] = useState(false);
  const [touches, setTouches] = useState(0);

  const v = useRef({
    breathe: new Animated.Value(0), blink: new Animated.Value(1), tail: new Animated.Value(0),
    ear: new Animated.Value(0), perk: new Animated.Value(0), jump: new Animated.Value(0),
    zzz: new Animated.Value(0), peek: new Animated.Value(0),
  }).current;

  // gerak terus-menerus; dimatikan bila pengguna memilih mengurangi gerakan
  useEffect(() => {
    if (reduce) return;
    const running = [loop(v.breathe, 1, 1600), loop(v.tail, 1, 900), loop(v.zzz, 1, 1400)];
    if (peek) running.push(loop(v.peek, 1, 1800));
    running.forEach((a) => a.start());
    const blink = setInterval(() => {
      Animated.sequence([
        Animated.timing(v.blink, { toValue: 0.1, duration: 90, useNativeDriver: native }),
        Animated.timing(v.blink, { toValue: 1, duration: 120, useNativeDriver: native }),
      ]).start();
    }, 3600);
    const twitch = setInterval(() => {
      Animated.sequence([
        Animated.timing(v.ear, { toValue: 1, duration: 110, useNativeDriver: native }),
        Animated.timing(v.ear, { toValue: 0, duration: 140, useNativeDriver: native }),
      ]).start();
    }, 5200);
    return () => {
      running.forEach((a) => a.stop());
      clearInterval(blink);
      clearInterval(twitch);
    };
  }, [reduce, peek, v]);

  useEffect(() => {
    Animated.spring(v.perk, { toValue: perk ? 1 : 0, useNativeDriver: native }).start();
  }, [perk, v]);

  // tidur bila dibiarkan beberapa detik
  useEffect(() => {
    if (!idleSleep || reduce) return;
    const t = setTimeout(() => setSleeping(true), 12000);
    return () => clearTimeout(t);
  }, [idleSleep, reduce, touches]);

  const tap = () => {
    setSleeping(false);
    setTouches((n) => n + 1);
    setMiaw(true);
    setTimeout(() => setMiaw(false), 1300);
    if (reduce) return;
    Animated.sequence([
      Animated.timing(v.jump, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.spring(v.jump, { toValue: 0, friction: 4, useNativeDriver: native }),
    ]).start();
  };

  const eye = (left: number) =>
    sleeping ? (
      <View style={{ position: 'absolute', top: 22 * u, left, width: 11 * u, height: 7 * u, borderBottomWidth: 2.5 * u, borderColor: NAVY, borderRadius: 6 * u }} />
    ) : (
      <Animated.View style={{ position: 'absolute', top: 19 * u, left, width: 8 * u, height: 11 * u, borderRadius: 5 * u, backgroundColor: NAVY, transform: [{ scaleY: v.blink }] }}>
        <View style={{ position: 'absolute', top: 2 * u, left: 1.5 * u, width: 3 * u, height: 3 * u, borderRadius: 2 * u, backgroundColor: '#fff' }} />
      </Animated.View>
    );

  const ear = (side: 'left' | 'right') => {
    const dir = side === 'left' ? -1 : 1;
    const rotate = Animated.add(
      Animated.multiply(v.ear, 14 * dir),
      Animated.multiply(v.perk, -6 * dir),
    ).interpolate({ inputRange: [-40, 40], outputRange: ['-40deg', '40deg'] });
    return (
      <Animated.View
        style={{
          position: 'absolute', top: 2 * u, [side]: 11 * u, width: 0, height: 0,
          borderLeftWidth: 11 * u, borderRightWidth: 11 * u, borderBottomWidth: 22 * u,
          borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: SKY,
          transform: [{ translateY: 11 * u }, { rotate }, { translateY: -11 * u }, { scaleY: v.perk.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }],
        }}
      >
        <View style={{ position: 'absolute', top: 9 * u, left: -5 * u, width: 0, height: 0, borderLeftWidth: 5 * u, borderRightWidth: 5 * u, borderBottomWidth: 11 * u, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: PINK }} />
      </Animated.View>
    );
  };

  const whisker = (side: 'left' | 'right', top: number, deg: number) => (
    <View style={{ position: 'absolute', top: top * u, [side]: -5 * u, width: 11 * u, height: 1.6 * u, borderRadius: u, backgroundColor: '#9AB5CC', transform: [{ rotate: `${side === 'left' ? deg : -deg}deg` }] }} />
  );

  const mouthPart = { width: 6 * u, height: 5 * u, borderColor: NAVY, borderRadius: 3 * u, borderBottomWidth: sad ? 0 : 2 * u, borderTopWidth: sad ? 2 * u : 0 } as const;

  return (
    <Pressable accessibilityRole="image" accessibilityLabel="Mimi, kucing maskot. Sentuh untuk menyapa" onPress={tap}>
      <Animated.View
        style={{
          width: 88 * u, height: 88 * u,
          transform: [
            { translateY: v.jump.interpolate({ inputRange: [0, 1], outputRange: [0, -14 * u] }) },
            { translateY: v.peek.interpolate({ inputRange: [0, 1], outputRange: [0, -7 * u] }) },
            { scale: v.breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) },
          ],
        }}
      >
        {/* ekor */}
        <Animated.View style={{ position: 'absolute', right: 4 * u, bottom: 2 * u, width: 11 * u, height: 26 * u, borderRadius: 7 * u, backgroundColor: '#fff', borderWidth: 2, borderColor: EDGE, transform: [{ translateY: 8 * u }, { rotate: v.tail.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '16deg'] }) }, { translateY: -8 * u }] }}>
          <View style={{ position: 'absolute', top: 0, width: '100%', height: 9 * u, borderRadius: 6 * u, backgroundColor: SKY }} />
        </Animated.View>
        {/* badan */}
        <View style={{ position: 'absolute', bottom: 0, left: 20 * u, width: 46 * u, height: 34 * u, borderRadius: 20 * u, backgroundColor: '#fff', borderWidth: 2, borderColor: EDGE }} />
        {/* kepala */}
        <View style={{ position: 'absolute', top: 12 * u, left: 10 * u, width: 66 * u, height: 54 * u, borderRadius: 28 * u, backgroundColor: '#fff', borderWidth: 2, borderColor: EDGE }}>
          {eye(17 * u)}
          {eye(40 * u)}
          <View style={{ position: 'absolute', top: 33 * u, left: 29 * u, width: 6 * u, height: 4 * u, borderRadius: 3 * u, backgroundColor: PINK }} />
          <View style={{ position: 'absolute', top: 38 * u, left: 24 * u, flexDirection: 'row' }}>
            <View style={mouthPart} />
            <View style={mouthPart} />
          </View>
          <View style={{ position: 'absolute', top: 33 * u, left: 6 * u, width: 9 * u, height: 5 * u, borderRadius: 4 * u, backgroundColor: PINK, opacity: 0.8 }} />
          <View style={{ position: 'absolute', top: 33 * u, right: 6 * u, width: 9 * u, height: 5 * u, borderRadius: 4 * u, backgroundColor: PINK, opacity: 0.8 }} />
          {whisker('left', 31, -8)}
          {whisker('left', 37, 8)}
          {whisker('right', 31, -8)}
          {whisker('right', 37, 8)}
        </View>
        {ear('left')}
        {ear('right')}
        {sleeping && (
          <Animated.View style={{ position: 'absolute', top: 0, right: -4 * u, opacity: v.zzz.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }), transform: [{ translateY: v.zzz.interpolate({ inputRange: [0, 1], outputRange: [6 * u, -6 * u] }) }] }}>
            <T semi size={14 * Math.max(u, 0.8)} muted>Zzz</T>
          </Animated.View>
        )}
        {miaw && (
          <View style={{ position: 'absolute', top: -14 * u, left: 54 * u, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 2, borderColor: EDGE }}>
            <T semi size={12}>Miaw! 🐾</T>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** Mimi mengintip dari kardus, untuk tampilan kosong. */
export function CatInBox({ size = 84, sad }: { size?: number; sad?: boolean }) {
  const u = size / 80;
  return (
    <View style={{ width: 100 * u, height: 92 * u, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: 0 }}>
        <Mascot size={size} sad={sad} peek />
      </View>
      <View style={{ width: 96 * u, height: 36 * u, borderRadius: 10 * u, backgroundColor: '#E7C48F', borderWidth: 2, borderColor: '#C9A06A', alignItems: 'center', justifyContent: 'center' }}>
        <T size={14 * u}>🐾</T>
      </View>
    </View>
  );
}
