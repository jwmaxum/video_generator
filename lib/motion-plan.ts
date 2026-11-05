export const MAX_MOTION_SCENES = 150;

export const MOTION_BEAT_LIMITS = {
  headline: 64,
  caption: 160,
  labels: 4,
  label: 32,
} as const;

export interface MotionPlanScene {
  script: string;
  metricLabel: string;
  startSeconds: number;
  endSeconds: number;
}

export interface MotionBeat {
  headline: string;
  caption: string;
  labels: string[];
}

export function parseMotionBeats(value: unknown, expectedCount: number): MotionBeat[] | null {
  if (!Array.isArray(value) || value.length !== expectedCount
    || expectedCount < 1 || expectedCount > MAX_MOTION_SCENES) return null;

  const beats: MotionBeat[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const { headline, caption, labels } = item as Record<string, unknown>;
    if (typeof headline !== 'string' || headline.length > MOTION_BEAT_LIMITS.headline
      || typeof caption !== 'string' || caption.length > MOTION_BEAT_LIMITS.caption
      || !Array.isArray(labels) || labels.length > MOTION_BEAT_LIMITS.labels) return null;
    const cleanLabels: string[] = [];
    for (const label of labels) {
      if (typeof label !== 'string' || !label.trim() || label.length > MOTION_BEAT_LIMITS.label) return null;
      cleanLabels.push(label.trim());
    }
    beats.push({ headline: headline.trim(), caption: caption.trim(), labels: cleanLabels });
  }
  return beats;
}
