import React, { useMemo, useRef } from 'react';
import { Image, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';
import { homography, project, Pt } from './vision';
import { colors, themed } from '../theme';

/**
 * Foto com os 4 cantos do tabuleiro arrastáveis e a grade 8×8 desenhada por cima,
 * para a pessoa conferir se as casas caíram certinho antes de ler as peças.
 */
export function CornerEditor({
  uri,
  imgW,
  imgH,
  corners,
  onChange,
  width,
  maxHeight,
}: {
  uri: string;
  imgW: number;
  imgH: number;
  corners: Pt[];
  onChange: (c: Pt[]) => void;
  width: number;
  maxHeight: number;
}) {
  const k = Math.min(width / imgW, maxHeight / imgH);
  const w = imgW * k;
  const h = imgH * k;
  const latest = useRef(corners);
  latest.current = corners;

  const lines = useMemo(() => {
    const H = homography(corners);
    const out: { a: Pt; b: Pt; edge: boolean }[] = [];
    for (let i = 0; i <= 8; i++) {
      out.push({ a: project(H, i, 0), b: project(H, i, 8), edge: i === 0 || i === 8 });
      out.push({ a: project(H, 0, i), b: project(H, 8, i), edge: i === 0 || i === 8 });
    }
    return out;
  }, [corners]);

  return (
    <View style={{ width: w, height: h }}>
      <Image source={{ uri }} style={{ width: w, height: h, borderRadius: 12 }} resizeMode="stretch" />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Polygon points={corners.map(([x, y]) => `${x * k},${y * k}`).join(' ')} fill={colors.red} fillOpacity={0.12} />
        {lines.map((l, i) => (
          <Line
            key={i}
            x1={l.a[0] * k}
            y1={l.a[1] * k}
            x2={l.b[0] * k}
            y2={l.b[1] * k}
            stroke={l.edge ? colors.red : '#FFFFFF'}
            strokeOpacity={l.edge ? 1 : 0.75}
            strokeWidth={l.edge ? 2.5 : 1.2}
          />
        ))}
        {corners.map(([x, y], i) => (
          <Circle key={i} cx={x * k} cy={y * k} r={5} fill={colors.red} />
        ))}
      </Svg>
      {corners.map((_, i) => (
        <Handle key={i} index={i} k={k} imgW={imgW} imgH={imgH} latest={latest} onChange={onChange} />
      ))}
    </View>
  );
}

const HANDLE = 44;

function Handle({
  index,
  k,
  imgW,
  imgH,
  latest,
  onChange,
}: {
  index: number;
  k: number;
  imgW: number;
  imgH: number;
  latest: React.MutableRefObject<Pt[]>;
  onChange: (c: Pt[]) => void;
}) {
  const start = useRef<Pt>([0, 0]);
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          start.current = latest.current[index];
        },
        onPanResponderMove: (_, g) => {
          const x = Math.min(Math.max(start.current[0] + g.dx / k, 0), imgW - 1);
          const y = Math.min(Math.max(start.current[1] + g.dy / k, 0), imgH - 1);
          const next = latest.current.map((p, i) => (i === index ? ([x, y] as Pt) : p));
          onChange(next);
        },
      }),
    [index, k, imgW, imgH, latest, onChange],
  );
  const [x, y] = latest.current[index];
  return (
    <View
      {...responder.panHandlers}
      accessibilityLabel={`Canto ${index + 1} do tabuleiro`}
      style={[styles.handle, { left: x * k - HANDLE / 2, top: y * k - HANDLE / 2 }]}
    >
      <View style={styles.handleDot} />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    handle: { position: 'absolute', width: HANDLE, height: HANDLE, alignItems: 'center', justifyContent: 'center' },
    handleDot: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 3,
      borderColor: '#FFFFFF',
      backgroundColor: colors.red,
      opacity: 0.9,
    },
  }),
);
