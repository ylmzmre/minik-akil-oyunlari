export type ShapeKind = "circle" | "square" | "triangle" | "star";

export interface PuzzlePiece {
  id: string;
  shape: ShapeKind;
  color: string;
}

export interface LevelConfig {
  id: number;
  rewardEmoji: string;
  pieces: PuzzlePiece[];
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    rewardEmoji: "🌟",
    pieces: [
      { id: "l1-circle", shape: "circle", color: "#FF6B6B" },
      { id: "l1-square", shape: "square", color: "#4ECDC4" },
    ],
  },
  {
    id: 2,
    rewardEmoji: "🚀",
    pieces: [
      { id: "l2-circle", shape: "circle", color: "#FF6B6B" },
      { id: "l2-triangle", shape: "triangle", color: "#FFD166" },
      { id: "l2-square", shape: "square", color: "#4ECDC4" },
    ],
  },
  {
    id: 3,
    rewardEmoji: "🌈",
    pieces: [
      { id: "l3-star", shape: "star", color: "#A66CFF" },
      { id: "l3-circle", shape: "circle", color: "#FF6B6B" },
      { id: "l3-triangle", shape: "triangle", color: "#FFD166" },
    ],
  },
];
