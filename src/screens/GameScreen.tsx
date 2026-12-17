/* eslint-disable react-hooks/refs */
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LEVELS, PuzzlePiece, ShapeKind } from "../data/levels";
import { kidFeedback } from "../utils/feedback";

interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GameScreenProps {
  levelIndex?: number;
  onLevelComplete?: (levelId: number, rewardEmoji: string) => void;
}

const DROP_TOLERANCE_PX = 75;

function renderShapeIcon(shape: ShapeKind, color: string, isOutline = false) {
  const baseStyle = {
    borderColor: color,
    backgroundColor: isOutline ? "transparent" : color,
  };

  switch (shape) {
    case "circle":
      return <View style={[styles.circle, baseStyle]} />;
    case "square":
      return <View style={[styles.square, baseStyle]} />;
    case "triangle":
      return (
        <View
          style={[
            styles.triangle,
            isOutline
              ? {
                  borderBottomColor: color,
                  opacity: 0.35,
                }
              : {
                  borderBottomColor: color,
                },
          ]}
        />
      );
    case "star":
    default:
      return (
        <View style={[styles.starWrapper, isOutline && { opacity: 0.35 }]}>
          <View style={[styles.starTriangleUp, { borderBottomColor: color }]} />
          <View style={[styles.starTriangleDown, { borderTopColor: color }]} />
        </View>
      );
  }
}

interface DraggablePieceCardProps {
  piece: PuzzlePiece;
  isMatched: boolean;
  targetBoxesRef: React.RefObject<Record<string, RectBox>>;
  onMatchSuccess: (pieceId: string) => void;
  onMismatch: () => void;
}

function DraggablePieceCard({
  piece,
  isMatched,
  targetBoxesRef,
  onMatchSuccess,
  onMismatch,
}: DraggablePieceCardProps) {
  const [pan] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [scale] = useState(() => new Animated.Value(1));
  const cardRef = useRef<React.ComponentRef<typeof Animated.View>>(null);
  const originRef = useRef<RectBox>({ x: 0, y: 0, width: 112, height: 112 });
  const isMatchedRef = useRef(isMatched);

  useEffect(() => {
    isMatchedRef.current = isMatched;
    if (!isMatched) {
      pan.setValue({ x: 0, y: 0 });
      scale.setValue(1);
    }
  }, [isMatched, pan, scale]);

  const measureCardOrigin = () => {
    cardRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        originRef.current = { x, y, width, height };
      }
    });
  };

  const resetPosition = useCallback(() => {
    Animated.parallel([
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        friction: 6,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [pan, scale]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isMatchedRef.current,
        onMoveShouldSetPanResponder: () => !isMatchedRef.current,
        onPanResponderGrant: () => {
          measureCardOrigin();
          Animated.spring(scale, {
            toValue: 1.12,
            friction: 5,
            tension: 120,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_evt, gestureState) => {
          const currentCenterX =
            originRef.current.x + originRef.current.width / 2 + gestureState.dx;
          const currentCenterY =
            originRef.current.y +
            originRef.current.height / 2 +
            gestureState.dy;

          const matchedTargetBox = targetBoxesRef.current[piece.id];
          let hitAnyTarget = false;
          let hitCorrectTarget = false;

          Object.entries(targetBoxesRef.current).forEach(([targetId, box]) => {
            const targetCenterX = box.x + box.width / 2;
            const targetCenterY = box.y + box.height / 2;
            const distance = Math.hypot(
              currentCenterX - targetCenterX,
              currentCenterY - targetCenterY,
            );

            if (distance <= DROP_TOLERANCE_PX) {
              hitAnyTarget = true;
              if (targetId === piece.id) {
                hitCorrectTarget = true;
              }
            }
          });

          if (hitCorrectTarget && matchedTargetBox) {
            Animated.parallel([
              Animated.timing(pan, {
                toValue: {
                  x:
                    matchedTargetBox.x +
                    matchedTargetBox.width / 2 -
                    (originRef.current.x + originRef.current.width / 2),
                  y:
                    matchedTargetBox.y +
                    matchedTargetBox.height / 2 -
                    (originRef.current.y + originRef.current.height / 2),
                },
                duration: 140,
                useNativeDriver: true,
              }),
              Animated.timing(scale, {
                toValue: 1.05,
                duration: 140,
                useNativeDriver: true,
              }),
            ]).start(() => {
              onMatchSuccess(piece.id);
            });
          } else {
            if (hitAnyTarget) {
              onMismatch();
            }
            resetPosition();
          }
        },
        onPanResponderTerminate: () => {
          resetPosition();
        },
      }),
    [
      onMatchSuccess,
      onMismatch,
      pan,
      piece.id,
      resetPosition,
      scale,
      targetBoxesRef,
    ],
  );

  if (isMatched) {
    return <View style={styles.piecePlaceholder} />;
  }

  return (
    <Animated.View
      ref={cardRef}
      onLayout={measureCardOrigin}
      {...panResponder.panHandlers}
      style={[
        styles.pieceCard,
        {
          transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }],
        },
      ]}
    >
      {renderShapeIcon(piece.shape, piece.color, false)}
    </Animated.View>
  );
}

export default function GameScreen({
  levelIndex = 0,
  onLevelComplete,
}: GameScreenProps) {
  const [currentIdx, setCurrentIdx] = useState(levelIndex);
  const level = LEVELS[currentIdx] ?? LEVELS[0];

  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [showReward, setShowReward] = useState(false);

  const targetRefs = useRef<
    Record<string, React.ComponentRef<typeof View> | null>
  >({});
  const targetBoxesRef = useRef<Record<string, RectBox>>({});
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [rewardScale] = useState(() => new Animated.Value(0.6));

  const targets = useMemo<PuzzlePiece[]>(() => {
    const copy = [...level.pieces];
    if (level.id % 2 === 0) {
      copy.reverse();
    }
    return copy;
  }, [level]);

  const measureAllTargets = () => {
    targets.forEach((target) => {
      const node = targetRefs.current[target.id];
      node?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          targetBoxesRef.current[target.id] = { x, y, width, height };
        }
      });
    });
  };

  const isLevelDone = matchedIds.length === level.pieces.length;
  const completedLevelRef = useRef<number | null>(null);

  useEffect(() => {
    kidFeedback.init();
    return () => {
      kidFeedback.cleanup();
    };
  }, []);

  useEffect(() => {
    if (!isLevelDone || level.pieces.length === 0) return;
    if (completedLevelRef.current === level.id) return;

    completedLevelRef.current = level.id;
    setShowReward(true);
    kidFeedback.triggerReward();
    rewardScale.setValue(0.6);
    Animated.spring(rewardScale, {
      toValue: 1,
      friction: 5,
      tension: 90,
      useNativeDriver: true,
    }).start();
    onLevelComplete?.(level.id, level.rewardEmoji);
  }, [
    isLevelDone,
    level.id,
    level.pieces.length,
    level.rewardEmoji,
    onLevelComplete,
    rewardScale,
  ]);

  const triggerGentleShake = () => {
    kidFeedback.triggerMismatch();
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 6,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 60,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleMatchSuccess = (pieceId: string) => {
    kidFeedback.triggerMatch();
    setMatchedIds((prev) =>
      prev.includes(pieceId) ? prev : [...prev, pieceId],
    );
  };

  const handleNextLevel = () => {
    setShowReward(false);
    setMatchedIds([]);
    completedLevelRef.current = null;
    rewardScale.setValue(0.6);
    setCurrentIdx((prev) => (prev + 1) % LEVELS.length);
  };

  const handleRestartLevel = () => {
    setShowReward(false);
    setMatchedIds([]);
    completedLevelRef.current = null;
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <View style={styles.container} onLayout={measureAllTargets}>
        <View style={styles.topBar}>
          <View style={styles.progressRow}>
            {level.pieces.map((piece) => {
              const done = matchedIds.includes(piece.id);
              return (
                <View
                  key={piece.id}
                  style={[styles.progressDot, done && styles.progressDotActive]}
                />
              );
            })}
          </View>

          <Pressable
            onPress={handleRestartLevel}
            style={styles.iconButton}
            accessibilityLabel="Yeniden başlat"
          >
            <Text style={styles.iconText}>↻</Text>
          </Pressable>
        </View>

        <Animated.View
          style={[
            styles.rowContainer,
            { transform: [{ translateX: shakeAnim }] },
          ]}
        >
          {targets.map((target) => {
            const isMatched = matchedIds.includes(target.id);
            return (
              <View
                key={target.id}
                ref={(el) => {
                  targetRefs.current[target.id] = el;
                }}
                onLayout={measureAllTargets}
                style={[
                  styles.targetSlot,
                  { borderColor: target.color },
                  isMatched && { backgroundColor: `${target.color}22` },
                ]}
              >
                {renderShapeIcon(target.shape, target.color, !isMatched)}
              </View>
            );
          })}
        </Animated.View>

        <View style={styles.rowContainer}>
          {level.pieces.map((piece) => (
            <DraggablePieceCard
              key={`${level.id}-${piece.id}`}
              piece={piece}
              isMatched={matchedIds.includes(piece.id)}
              targetBoxesRef={targetBoxesRef}
              onMatchSuccess={handleMatchSuccess}
              onMismatch={triggerGentleShake}
            />
          ))}
        </View>

        {showReward && (
          <View style={styles.rewardOverlay}>
            <Animated.View
              style={[
                styles.rewardCard,
                { transform: [{ scale: rewardScale }] },
              ]}
            >
              <Text style={styles.rewardEmoji}>{level.rewardEmoji}</Text>
              <Pressable onPress={handleNextLevel} style={styles.nextButton}>
                <Text style={styles.nextButtonText}>▶</Text>
              </Pressable>
            </Animated.View>
          </View>
        )}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFDF7",
    justifyContent: "space-between",
    paddingVertical: 44,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressRow: {
    flexDirection: "row",
    gap: 10,
  },
  progressDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#E5E7EB",
  },
  progressDotActive: {
    backgroundColor: "#FFB703",
  },
  iconButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 28,
    color: "#334155",
  },
  rowContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    zIndex: 5,
  },
  targetSlot: {
    width: 112,
    height: 112,
    borderRadius: 24,
    borderWidth: 3,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  pieceCard: {
    width: 112,
    height: 112,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 10,
  },
  piecePlaceholder: {
    width: 112,
    height: 112,
  },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 4,
  },
  square: {
    width: 62,
    height: 62,
    borderRadius: 12,
    borderWidth: 4,
  },
  triangle: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 34,
    borderRightWidth: 34,
    borderBottomWidth: 62,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#FFD166",
  },
  starWrapper: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  starTriangleUp: {
    position: "absolute",
    top: 4,
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 30,
    borderRightWidth: 30,
    borderBottomWidth: 44,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  starTriangleDown: {
    position: "absolute",
    bottom: 4,
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 30,
    borderRightWidth: 30,
    borderTopWidth: 44,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  starIcon: {
    fontSize: 64,
    lineHeight: 72,
  },
  rewardOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  rewardCard: {
    width: 240,
    paddingVertical: 32,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    gap: 24,
  },
  rewardEmoji: {
    fontSize: 88,
  },
  nextButton: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
  },
  nextButtonText: {
    fontSize: 36,
    color: "#FFFFFF",
    marginLeft: 4,
  },
});
