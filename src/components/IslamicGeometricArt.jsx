import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hexToRgba } from '../theme/palette';

/**
 * Eight-point Islamic geometric star (Rub al-Hizb) built from two nested
 * counter-rotating squares. Uses native driver for smooth 60fps animation.
 */
export const RubAlHizbStar = ({
  size = 110,
  primaryColor = '#FDE68A',
  secondaryColor = '#2DD4BF',
  opacity = 0.28,
  speedMs = 28000,
  style,
}) => {
  const [spinA] = useState(() => new Animated.Value(0));
  const [spinB] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.timing(spinA, {
        toValue: 1,
        duration: speedMs,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const loopB = Animated.loop(
      Animated.timing(spinB, {
        toValue: 1,
        duration: Math.round(speedMs * 1.4),
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loopA.start();
    loopB.start();
    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [spinA, spinB, speedMs]);

  const rotA = spinA.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rotB = spinB.interpolate({ inputRange: [0, 1], outputRange: ['405deg', '45deg'] });
  const boxSize = Math.round(size * 0.72);
  const radius = Math.max(8, Math.round(boxSize * 0.14));

  return (
    <View
      pointerEvents="none"
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity }, style]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: boxSize,
          height: boxSize,
          borderRadius: radius,
          borderWidth: 1.5,
          borderColor: primaryColor,
          backgroundColor: hexToRgba(primaryColor, 0.06),
          transform: [{ rotate: rotA }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          width: boxSize,
          height: boxSize,
          borderRadius: radius,
          borderWidth: 1.5,
          borderColor: secondaryColor,
          backgroundColor: hexToRgba(secondaryColor, 0.06),
          transform: [{ rotate: rotB }],
        }}
      />
    </View>
  );
};

/**
 * Breathing circular halo ring that gently pulses behind medallions and icons.
 */
export const PulsingHaloRing = ({
  size = 90,
  color = '#F59E0B',
  minScale = 0.96,
  maxScale = 1.08,
  duration = 2600,
  style,
  children,
}) => {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, duration]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [minScale, maxScale] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });

  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.8,
          borderColor: color,
          backgroundColor: hexToRgba(color, 0.14),
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      {children}
    </View>
  );
};

/**
 * Multi-colored Islamic jewel accent bar spanning top headers & hero cards.
 */
export const IslamicMosaicRibbon = ({ height = 3.5, style }) => {
  const colors = ['#059669', '#F59E0B', '#14B8A6', '#4F46E5', '#E11D48', '#0284C7'];
  return (
    <View pointerEvents="none" style={[{ flexDirection: 'row', width: '100%', height, overflow: 'hidden' }, style]}>
      {colors.map((c, idx) => (
        <View key={idx} style={{ flex: 1, backgroundColor: c }} />
      ))}
    </View>
  );
};

/**
 * Floating luminous Islamic crescent, star, and jewel accents for hero & splash backgrounds.
 */
export const FloatingIslamicSparkles = ({ dense = false }) => {
  const [floatA] = useState(() => new Animated.Value(0));
  const [floatB] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(floatA, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatA, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(floatB, { toValue: 1, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatB, { toValue: 0, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [floatA, floatB]);

  const yA = floatA.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const yB = floatB.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] });
  const opA = floatA.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });
  const opB = floatB.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0.3] });

  const items = dense
    ? [
        { icon: 'moon', color: '#FDE68A', size: 16, top: '12%', left: '10%', y: yA, op: opA },
        { icon: 'sparkles', color: '#5EEAD4', size: 15, top: '18%', right: '11%', y: yB, op: opB },
        { icon: 'star', color: '#A5B4FC', size: 12, top: '38%', left: '7%', y: yB, op: opA },
        { icon: 'sparkles', color: '#FDA4AF', size: 14, bottom: '28%', right: '9%', y: yA, op: opB },
        { icon: 'star', color: '#FCD34D', size: 11, bottom: '18%', left: '13%', y: yA, op: opA },
      ]
    : [
        { icon: 'moon', color: '#FDE68A', size: 13, top: 14, right: 86, y: yA, op: opA },
        { icon: 'sparkles', color: '#5EEAD4', size: 12, bottom: 52, right: 20, y: yB, op: opB },
        { icon: 'star', color: '#A5B4FC', size: 10, top: 54, left: '44%', y: yB, op: opA },
      ];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((it, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            top: it.top,
            bottom: it.bottom,
            left: it.left,
            right: it.right,
            opacity: it.op,
            transform: [{ translateY: it.y }],
          }}
        >
          <Ionicons name={it.icon} size={it.size} color={it.color} />
        </Animated.View>
      ))}
    </View>
  );
};

/**
 * Animated 4-bar colorful equalizer displayed when audio playback is active.
 */
export const LiveWaveBars = ({ active = true, color = '#14B8A6', height = 16 }) => {
  const [b1] = useState(() => new Animated.Value(0.35));
  const [b2] = useState(() => new Animated.Value(0.7));
  const [b3] = useState(() => new Animated.Value(0.45));
  const [b4] = useState(() => new Animated.Value(0.8));

  useEffect(() => {
    if (!active) {
      b1.setValue(0.4);
      b2.setValue(0.4);
      b3.setValue(0.4);
      b4.setValue(0.4);
      return;
    }
    const mk = (val, d1, d2) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: d1, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.25, duration: d2, useNativeDriver: true }),
        ])
      );
    const anims = [mk(b1, 280, 320), mk(b2, 360, 260), mk(b3, 240, 340), mk(b4, 310, 290)];
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [active, b1, b2, b3, b4]);

  const bars = [
    { val: b1, c: color },
    { val: b2, c: '#F59E0B' },
    { val: b3, c: '#6366F1' },
    { val: b4, c: '#E11D48' },
  ];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2.5, height }}>
      {bars.map((b, idx) => (
        <Animated.View
          key={idx}
          style={{
            width: 3,
            height,
            borderRadius: 2,
            backgroundColor: b.c,
            transform: [{ scaleY: b.val }],
          }}
        />
      ))}
    </View>
  );
};
