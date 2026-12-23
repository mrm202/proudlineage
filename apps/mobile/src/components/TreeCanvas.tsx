import React, { useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text as RNText, View } from 'react-native';
import { Canvas, Line, RoundedRect, Text, matchFont, vec } from '@shopify/react-native-skia';
import {
  buildCulledTreeLayout,
  type LayoutEdgeInput,
  type LayoutPersonInput,
} from '../lib/spatialIndex';

interface TreeCanvasProps {
  persons: LayoutPersonInput[];
  edges: LayoutEdgeInput[];
  focalPersonId: string;
  onSelectPerson: (personId: string) => void;
}

export function TreeCanvas({ persons, edges, focalPersonId, onSelectPerson }: TreeCanvasProps) {
  const [viewportSize, setViewportSize] = useState({ width: 380, height: 480 });
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [zoom, setZoom] = useState(1);

  const font = useMemo(
    () =>
      matchFont({
        fontFamily: 'System',
        fontSize: 13,
        fontWeight: '600',
      }),
    [],
  );
  const smallFont = useMemo(
    () =>
      matchFont({
        fontFamily: 'System',
        fontSize: 11,
        fontWeight: '400',
      }),
    [],
  );

  const { index, nodes, visibleEdges } = useMemo(
    () => buildCulledTreeLayout(persons, edges, focalPersonId, 3),
    [persons, edges, focalPersonId],
  );

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Viewport culling: query only nodes intersecting the active pan/zoom viewport
  const visibleNodes = useMemo(() => {
    const worldViewport = {
      minX: -pan.x / zoom - 60,
      minY: -pan.y / zoom - 60,
      maxX: (-pan.x + viewportSize.width) / zoom + 60,
      maxY: (-pan.y + viewportSize.height) / zoom + 60,
    };
    return index.queryViewport(worldViewport);
  }, [index, pan, zoom, viewportSize]);

  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gesture) => {
          setPan((prev) => ({ x: prev.x + gesture.dx * 0.25, y: prev.y + gesture.dy * 0.25 }));
        },
        onPanResponderRelease: (evt, gesture) => {
          if (Math.abs(gesture.dx) < 5 && Math.abs(gesture.dy) < 5) {
            const worldX = (evt.nativeEvent.locationX - pan.x) / zoom;
            const worldY = (evt.nativeEvent.locationY - pan.y) / zoom;
            const hit = visibleNodes.find(
              (n) =>
                worldX >= n.box.minX &&
                worldX <= n.box.maxX &&
                worldY >= n.box.minY &&
                worldY <= n.box.maxY,
            );
            if (hit) onSelectPerson(hit.id);
          }
        },
      }),
    [pan, zoom, visibleNodes, onSelectPerson],
  );

  // Semantic LOD: collapse cards into compact generational pills below zoom 0.55
  const semanticPillMode = zoom < 0.55;

  return (
    <View
      style={styles.container}
      onLayout={(e) => setViewportSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      {...panResponder.panHandlers}
    >
      <Canvas style={styles.canvas}>
        {visibleEdges.map((edge) => {
          if (!visibleNodeIds.has(edge.from_person_id) && !visibleNodeIds.has(edge.to_person_id)) {
            return null;
          }
          const n1 = nodeMap.get(edge.from_person_id);
          const n2 = nodeMap.get(edge.to_person_id);
          if (!n1 || !n2) return null;
          const x1 = ((n1.box.minX + n1.box.maxX) / 2) * zoom + pan.x;
          const y1 = ((n1.box.minY + n1.box.maxY) / 2) * zoom + pan.y;
          const x2 = ((n2.box.minX + n2.box.maxX) / 2) * zoom + pan.x;
          const y2 = ((n2.box.minY + n2.box.maxY) / 2) * zoom + pan.y;
          const color =
            edge.graph_domain === 'PARTNERSHIP'
              ? '#D97706'
              : edge.graph_domain === 'LEGAL_SOCIAL'
                ? '#059669'
                : '#312E81';
          return <Line key={edge.id} p1={vec(x1, y1)} p2={vec(x2, y2)} color={color} strokeWidth={2} />;
        })}

        {visibleNodes.map((node) => {
          const x = node.box.minX * zoom + pan.x;
          const y = node.box.minY * zoom + pan.y;
          const w = (node.box.maxX - node.box.minX) * zoom;
          const h = (semanticPillMode ? 32 : node.box.maxY - node.box.minY) * zoom;
          const isFocal = node.id === focalPersonId;
          return (
            <React.Fragment key={node.id}>
              <RoundedRect
                x={x}
                y={y}
                width={w}
                height={h}
                r={12 * zoom}
                color={isFocal ? '#1E1B4B' : '#FFFFFF'}
              />
              <Text
                x={x + 10 * zoom}
                y={y + 22 * zoom}
                text={node.data.display_name.slice(0, 18)}
                font={font}
                color={isFocal ? '#FDE68A' : '#1E1B4B'}
              />
              {!semanticPillMode && (
                <Text
                  x={x + 10 * zoom}
                  y={y + 44 * zoom}
                  text={node.data.kinshipTitle.slice(0, 22)}
                  font={smallFont}
                  color={isFocal ? '#E0E7FF' : '#C2410C'}
                />
              )}
            </React.Fragment>
          );
        })}
      </Canvas>

      {/* Explicit + / - zoom controls (no multi-finger pinch required) */}
      <View style={styles.zoomControls}>
        <Pressable
          accessibilityLabel="Zoom in"
          onPress={() => setZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(2))))}
          style={styles.zoomBtn}
        >
          <RNText style={styles.zoomBtnText}>+</RNText>
        </Pressable>
        <Pressable
          accessibilityLabel="Zoom out"
          onPress={() => setZoom((z) => Math.max(0.4, Number((z - 0.2).toFixed(2))))}
          style={styles.zoomBtn}
        >
          <RNText style={styles.zoomBtnText}>−</RNText>
        </Pressable>
      </View>

      <View style={styles.hudPill}>
        <RNText style={styles.hudText}>
          Skia GPU • Rendering {visibleNodes.length}/{nodes.length} culled nodes
        </RNText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 420,
    backgroundColor: '#FAF7F2',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E7DFD3',
  },
  canvas: {
    flex: 1,
  },
  zoomControls: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    gap: 8,
  },
  zoomBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1E1B4B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  hudPill: {
    position: 'absolute',
    left: 12,
    top: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7DFD3',
  },
  hudText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E1B4B',
  },
});
