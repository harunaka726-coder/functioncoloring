import { DEFAULT_REGION_COLOR } from '../constants/defaults';

export type PaintColorMap = Record<string, string>;

/** 永続カラーマップから色を取得（関数増減時は親/子シグネチャから継承） */
export function lookupPaintColor(
  signature: string,
  map: PaintColorMap,
): string {
  if (!signature) return DEFAULT_REGION_COLOR;
  const exact = map[signature];
  if (exact && isPaintedColor(exact)) return exact;

  const parts = signature.split('|').filter(Boolean);

  // 関数追加: パートを順に外した祖先を探す（複数回追加にも対応）
  const queue: string[][] = [parts];
  const seen = new Set<string>([signature]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (let i = 0; i < cur.length; i += 1) {
      const parentParts = [...cur.slice(0, i), ...cur.slice(i + 1)];
      const parent = parentParts.join('|');
      if (!parent || seen.has(parent)) continue;
      seen.add(parent);
      const color = map[parent];
      if (color && isPaintedColor(color)) return color;
      if (parentParts.length > 0) queue.push(parentParts);
    }
  }

  // 関数削除・変形: 共通 id:bit が多い塗済みキーを採用
  let bestColor: string | null = null;
  let bestScore = 0;
  for (const [key, color] of Object.entries(map)) {
    if (!isPaintedColor(color)) continue;
    const keyParts = key.split('|').filter(Boolean);
    if (parts.every((p) => keyParts.includes(p)) && keyParts.length > parts.length) {
      return color;
    }
    const keyMap = Object.fromEntries(keyParts.map((p) => p.split(':')));
    let score = 0;
    for (const p of parts) {
      const [id, bit] = p.split(':');
      if (keyMap[id] === bit) score += 2;
      else if (keyMap[id] != null) score -= 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestColor = color;
    }
  }
  if (bestColor && bestScore > 0) return bestColor;

  return DEFAULT_REGION_COLOR;
}

export function mergePaintColors(
  map: PaintColorMap,
  updates: PaintColorMap,
): PaintColorMap {
  return { ...map, ...updates };
}

export function isPaintedColor(color: string): boolean {
  return color.toUpperCase() !== DEFAULT_REGION_COLOR.toUpperCase();
}
