import type { NodeAccent } from '@/components/primitives/ArchNode';
import type { QuizSpec } from '@/components/studio/InspectorSheet';

export type LessonTone = 'blue' | 'sage' | 'amber' | 'coral' | 'violet';

export interface DiffLine {
  cls: '' | 'pl-yaml-line--del' | 'pl-yaml-line--add';
  txt: string;
}

export interface TelemetryCell {
  label: string;
  value: string;
  tone?: LessonTone;
}

export interface FlowZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  dashed?: boolean;
}

export interface FlowPath {
  id: string;
  d: string;
  label?: string;
  labelX?: number;
  labelY?: number;
  dashed?: boolean;
}

export type NodeInnerItem =
  | {
      kind: 'pill';
      text: string;
      tone?: LessonTone;
      mono?: boolean;
    }
  | {
      kind: 'kv';
      key: string;
      val: string;
      tone?: LessonTone;
    }
  | {
      kind: 'bar';
      label: string;
      pct: number;
      tone?: LessonTone;
      valueText?: string;
    }
  | {
      kind: 'slots';
      items: Array<{ label: string; tone?: LessonTone; dashed?: boolean }>;
    }
  | {
      kind: 'note';
      text: string;
      tone?: LessonTone;
      mono?: boolean;
    };

export interface FlowNodeState {
  title?: string;
  subtitle?: string;
  badge?: string;
  accent?: NodeAccent;
  active?: boolean;
  dimmed?: boolean;
  statusTone?: LessonTone;
  pulse?: boolean;
  items?: NodeInnerItem[];
}

export interface FlowNodeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: NodeAccent;
  defaultItems?: NodeInnerItem[];
}

export interface FlowSignal {
  id: string;
  pathId: string;
  label: string;
  tone: LessonTone;
  startAt: number;
  duration: number;
  reverse?: boolean;
  onArrivePhase: number;
  note: string;
}

export interface FlowSnapshot {
  statusBadge: string;
  statusTone: LessonTone;
  lensBadge: string;
  lensTone?: 'sage' | 'blue';
  lensLines: DiffLine[];
  activePaths?: string[];
  pathTones?: Record<string, LessonTone>;
  nodes?: Record<string, FlowNodeState>;
  telemetry: [TelemetryCell, TelemetryCell, TelemetryCell];
}

export interface FlowStep {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  formula: string;
  totalDuration: number;
  signals: FlowSignal[];
  getSnapshot: (phase: number) => FlowSnapshot;
}

export interface FlowScenario {
  id: string;
  label: string;
  steps: FlowStep[];
}

export interface CompanionCard {
  title: string;
  badge?: string;
  badgeTone?: LessonTone;
  lines: Array<{ label: string; text: string; tone?: LessonTone }>;
}

export interface CompanionTabSpec {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  desc: string;
  cards: CompanionCard[];
}

export interface K8sLessonSpec {
  lessonLabel: string;
  canvasAriaLabel: string;
  svgAriaLabel: string;
  lensTitle: string;
  nextLabel: string;
  nextHref: string;
  viewBox?: string;
  zones?: FlowZone[];
  nodes: FlowNodeDef[];
  paths: FlowPath[];
  scenarios: FlowScenario[];
  quiz: QuizSpec;
  companion: CompanionTabSpec;
}
