import type { ReactNode } from 'react';

export type NodeAccent = 'control' | 'data' | 'compute' | 'warn' | 'danger' | 'neutral';

const ACCENT_MAP: Record<NodeAccent, string> = {
  control: 'var(--pl-blue)',
  data: 'var(--pl-sage)',
  compute: 'var(--pl-violet)',
  warn: 'var(--pl-amber)',
  danger: 'var(--pl-coral)',
  neutral: 'var(--pl-border-strong)',
};

const SOFT_MAP: Record<NodeAccent, string> = {
  control: 'var(--pl-blue-soft)',
  data: 'var(--pl-sage-soft)',
  compute: 'var(--pl-violet-soft)',
  warn: 'var(--pl-amber-soft)',
  danger: 'var(--pl-coral-soft)',
  neutral: 'var(--pl-surface-muted)',
};

interface ArchNodeProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: NodeAccent;
  active?: boolean;
  dimmed?: boolean;
  statusColor?: string;
  pulse?: boolean;
  children?: ReactNode;
}

/**
 * 白瓷立体架构节点（纯净白卡 + 柔和环境投影，仅在激活时点亮语义描边与淡彩角标）
 */
export function ArchNode({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  badge,
  accent = 'control',
  active = false,
  dimmed = false,
  statusColor,
  pulse = false,
  children,
}: ArchNodeProps) {
  const color = ACCENT_MAP[accent];
  const soft = SOFT_MAP[accent];

  return (
    <g
      transform={`translate(${x}, ${y})`}
      style={{
        opacity: dimmed ? 0.44 : 1,
        transition: 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* 柔和外光环（仅激活态） */}
      {active && (
        <rect
          x={-3.5}
          y={-3.5}
          width={width + 7}
          height={height + 7}
          rx={13}
          fill={soft}
          fillOpacity={0.55}
          stroke={color}
          strokeOpacity={0.28}
          strokeWidth={1.2}
        />
      )}

      {/* AeroKube 锐利 10px 卡片 */}
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={10}
        fill="var(--pl-surface)"
        stroke={active ? color : 'var(--pl-border-strong)'}
        strokeWidth={active ? 1.4 : 1}
        filter="url(#pl-card-shadow)"
      />

      {/* 状态点 */}
      {statusColor && (
        <g transform={`translate(${width - 15}, 17)`}>
          {pulse && (
            <circle
              className="vc-pulse-ring"
              cx={0}
              cy={0}
              r={5.2}
              fill="none"
              stroke={statusColor}
              strokeWidth={1.4}
            />
          )}
          <circle cx={0} cy={0} r={3.5} fill={statusColor} />
        </g>
      )}

      {/* 角标 */}
      {badge && (
        <text
          x={13}
          y={20}
          fill={active ? color : 'var(--pl-ink-faint)'}
          fontSize={8.8}
          fontWeight={700}
          fontFamily="var(--pl-font-mono)"
          letterSpacing="0.06em"
        >
          {badge}
        </text>
      )}

      {/* 标题 */}
      <text
        x={13}
        y={badge ? 38 : 26}
        fill="var(--pl-ink)"
        fontSize={12.8}
        fontWeight={660}
        fontFamily="var(--pl-font-sans)"
        letterSpacing="-0.02em"
      >
        {title}
      </text>

      {/* 副标题 */}
      {subtitle && (
        <text
          x={13}
          y={badge ? 53 : 42}
          fill="var(--pl-ink-muted)"
          fontSize={9.6}
          fontFamily="var(--pl-font-mono)"
        >
          {subtitle}
        </text>
      )}

      {children}
    </g>
  );
}
