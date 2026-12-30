import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { StudioTopBar } from '@/components/studio/StudioTopBar';
import {
  TimelineDock,
  type KeyframeItem,
  type PlaybackSpeed,
} from '@/components/studio/TimelineDock';
import { InspectorSheet, QuickQuiz } from '@/components/studio/InspectorSheet';
import { FloatingLens } from '@/components/studio/FloatingLens';
import { ScenarioSwitcher } from '@/components/studio/ScenarioSwitcher';
import { withBase } from '@/lib/url';
import {
  buildRolloutFrames,
  ROLLOUT_MODE_LABELS,
  TOTAL_REPLICAS,
  type RolloutMode,
  type RsPodSlot,
} from './scenarios';

function slotColor(state: RsPodSlot['state'], version: 'v1' | 'v2') {
  if (state === 'failed') {
    return {
      bg: 'var(--pl-coral-soft)',
      stroke: 'var(--pl-coral)',
      text: 'var(--pl-coral)',
      label: '未就绪',
    };
  }
  if (state === 'draining') {
    return {
      bg: 'var(--pl-surface-soft)',
      stroke: 'var(--pl-amber-border)',
      text: 'var(--pl-amber)',
      label: '退场中',
    };
  }
  if (state === 'creating') {
    return {
      bg: 'var(--pl-blue-soft)',
      stroke: 'var(--pl-blue)',
      text: 'var(--pl-blue)',
      label: '启动中',
    };
  }
  if (version === 'v2') {
    return {
      bg: 'var(--pl-violet-soft)',
      stroke: 'var(--pl-violet-border)',
      text: 'var(--pl-violet)',
      label: '就绪',
    };
  }
  return {
    bg: 'var(--pl-sage-soft)',
    stroke: 'var(--pl-sage-border)',
    text: 'var(--pl-sage)',
    label: '就绪',
  };
}

function ReplicaSetCard({
  x,
  title,
  subtitle,
  slots,
  accent,
}: {
  x: number;
  title: string;
  subtitle: string;
  slots: RsPodSlot[];
  accent: string;
}) {
  return (
    <g transform={`translate(${x}, 98)`}>
      <rect
        width={378}
        height={214}
        rx={12}
        fill="var(--pl-surface)"
        stroke={slots.length > 0 ? accent : 'var(--pl-border-strong)'}
        strokeWidth={slots.length > 0 ? 1.4 : 1}
        strokeDasharray={slots.length === 0 ? '4 4' : undefined}
        filter="url(#pl-card-shadow)"
      />
      <text x={18} y={28} fill="var(--pl-ink)" fontSize={13.5} fontWeight={680}>
        {title}
      </text>
      <text
        x={360}
        y={28}
        textAnchor="end"
        fill="var(--pl-ink-muted)"
        fontSize={10}
        fontFamily="var(--pl-font-mono)"
      >
        {subtitle}
      </text>
      <line x1={18} y1={42} x2={360} y2={42} stroke="var(--pl-border-subtle)" />

      {slots.length === 0 ? (
        <text
          x={189}
          y={132}
          textAnchor="middle"
          fill="var(--pl-ink-faint)"
          fontSize={11}
          fontFamily="var(--pl-font-mono)"
        >
          当前副本 0（模板保留用于回滚）
        </text>
      ) : (
        slots.map((slot, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const sx = 18 + col * 116;
          const sy = 60 + row * 68;
          const st = slotColor(slot.state, slot.version);
          return (
            <g key={slot.id} transform={`translate(${sx}, ${sy})`}>
              <rect
                width={108}
                height={56}
                rx={8}
                fill={st.bg}
                stroke={st.stroke}
                strokeWidth={1.25}
                strokeDasharray={slot.state === 'draining' ? '4 3' : undefined}
              />
              <text
                x={10}
                y={21}
                fill="var(--pl-ink)"
                fontSize={10.5}
                fontWeight={650}
                fontFamily="var(--pl-font-mono)"
              >
                {slot.id}
              </text>
              <text x={10} y={42} fill={st.text} fontSize={9.5} fontWeight={650}>
                {slot.version} · {st.label}
              </text>
            </g>
          );
        })
      )}
    </g>
  );
}

export function DeploymentRolloutStudio() {
  const [mode, setMode] = useState<RolloutMode>('rollout');
  const [maxSurge, setMaxSurge] = useState(1);
  const [maxUnavailable, setMaxUnavailable] = useState(1);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');

  const frames = useMemo(
    () => buildRolloutFrames(mode, maxSurge, maxUnavailable),
    [mode, maxSurge, maxUnavailable]
  );
  const safeStep = Math.min(step, frames.length - 1);
  const frame = frames[safeStep] ?? frames[0];
  const keyframes: KeyframeItem[] = useMemo(
    () => frames.map((f) => ({ id: f.id, shortLabel: f.shortLabel, title: f.title })),
    [frames]
  );

  const minAvailable = TOTAL_REPLICAS - maxUnavailable;
  const maxTotal = TOTAL_REPLICAS + maxSurge;
  const totalReady = frame.oldReady + frame.newReady;
  const pendingNew = frame.newCreating + frame.newFailed;

  const updateSurge = (val: number) => {
    setMaxSurge(val);
    if (val === 0 && maxUnavailable === 0) setMaxUnavailable(1);
    setStep(0);
    setIsPlaying(false);
  };

  const updateUnavailable = (val: number) => {
    setMaxUnavailable(val);
    if (val === 0 && maxSurge === 0) setMaxSurge(1);
    setStep(0);
    setIsPlaying(false);
  };

  const pillTone =
    frame.tone === 'sage'
      ? 'sage'
      : frame.tone === 'amber'
        ? 'amber'
        : frame.tone === 'coral'
          ? 'coral'
          : 'blue';

  const barScale = 6;
  const maxBarWidth = 6 * 92;
  const unitW = maxBarWidth / barScale;

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="06 · Deployment、ReplicaSet 与回滚"
        backHref={withBase('/kubernetes/')}
        backLabel="Kubernetes"
        totalSteps={frames.length}
        currentStep={safeStep}
        onStepJump={setStep}
        rightSlot={
          <>
            <span className="pl-chip">{speed}x</span>
            <button
              type="button"
              className="pl-btn"
              style={{ height: 30, padding: '0 10px', fontSize: 12 }}
              onClick={() => {
                setMode('rollout');
                setMaxSurge(1);
                setMaxUnavailable(1);
                setStep(0);
                setIsPlaying(false);
                setSpeed(1);
              }}
            >
              <RotateCcw size={12} />
              重置
            </button>
          </>
        }
      />

      <div className="pl-studio-grid">
        <section className="pl-canvas-card" aria-label="Deployment 滚动更新窗口画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pl-status-pill" data-tone={pillTone}>
                <span className="pl-status-dot" />
                {frame.statusText}
              </span>
              <span
                style={{
                  fontFamily: 'var(--pl-font-mono)',
                  fontSize: 11,
                  color: 'var(--pl-ink-muted)',
                }}
              >
                版本记录 #{frame.revision}
              </span>
            </div>

            <span className="pl-chip">共 3 个场景</span>
          </div>

          <ScenarioSwitcher
            ariaLabel="选择发布场景"
            options={(Object.keys(ROLLOUT_MODE_LABELS) as RolloutMode[]).map((id) => ({
              id,
              label: ROLLOUT_MODE_LABELS[id],
            }))}
            activeId={mode}
            onSelect={(id) => {
              setMode(id as RolloutMode);
              setStep(0);
              setIsPlaying(false);
            }}
          />

          <div className="pl-canvas-body pl-canvas-body--lens">
            <svg
              className="pl-canvas-svg"
              viewBox="0 0 960 440"
              role="img"
              aria-label="Deployment 双 ReplicaSet 滚动切换窗口矢量图"
            >
              <defs>
                <filter id="pl-card-shadow" x="-12%" y="-14%" width="124%" height="136%">
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation="4"
                    floodColor="#0f172a"
                    floodOpacity="0.06"
                  />
                </filter>
              </defs>

              <g transform="translate(52, 22)">
                <rect
                  width={856}
                  height={52}
                  rx={10}
                  fill="var(--pl-surface)"
                  stroke="var(--pl-blue-border)"
                  strokeWidth={1.3}
                  filter="url(#pl-card-shadow)"
                />
                <text x={20} y={31} fill="var(--pl-ink)" fontSize={13} fontWeight={680}>
                  Deployment：web（目标 {TOTAL_REPLICAS} 副本）
                </text>
                <text
                  x={836}
                  y={31}
                  textAnchor="end"
                  fill="var(--pl-blue)"
                  fontSize={10.5}
                  fontWeight={640}
                  fontFamily="var(--pl-font-mono)"
                >
                  最多多开 {maxSurge} · 最多少 {maxUnavailable} · 就绪≥{minAvailable} · 活跃≤
                  {maxTotal}
                </text>
              </g>

              <path d="M 241 74 L 241 98" stroke="var(--pl-border-strong)" strokeWidth={1.5} />
              <path
                d="M 719 74 L 719 98"
                stroke="var(--pl-violet)"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                className="vc-animated-dash"
              />
              <path
                d="M 430 205 L 530 205"
                stroke="var(--pl-blue)"
                strokeWidth={1.8}
                strokeDasharray="5 4"
                className="vc-animated-dash"
              />
              <text
                x={480}
                y={196}
                textAnchor="middle"
                fill="var(--pl-blue)"
                fontSize={10}
                fontWeight={650}
              >
                平滑交接
              </text>

              <ReplicaSetCard
                x={52}
                title={mode === 'rollback' ? '旧 ReplicaSet (v2)' : '旧 ReplicaSet (v1)'}
                subtitle={
                  frame.oldDraining > 0
                    ? `就绪 ${frame.oldReady} · 退场中 ${frame.oldDraining}`
                    : `就绪 ${frame.oldReady}`
                }
                slots={frame.oldSlots}
                accent="var(--pl-blue-border)"
              />

              <ReplicaSetCard
                x={530}
                title={mode === 'rollback' ? '历史 ReplicaSet (v1)' : '新 ReplicaSet (v2)'}
                subtitle={
                  frame.newFailed > 0
                    ? `就绪 0 · 失败 ${frame.newFailed}`
                    : frame.newCreating > 0
                      ? `就绪 ${frame.newReady} · 启动中 ${frame.newCreating}`
                      : `就绪 ${frame.newReady}`
                }
                slots={frame.newSlots}
                accent="var(--pl-violet)"
              />

              <g transform="translate(52, 336)">
                <rect
                  width={856}
                  height={84}
                  rx={10}
                  fill="var(--pl-surface)"
                  stroke="var(--pl-border)"
                />
                <text x={20} y={24} fill="var(--pl-ink)" fontSize={11.5} fontWeight={650}>
                  容量标尺（活跃 {frame.activeTotal} / 上限 {maxTotal} · 就绪 {totalReady} / 下限{' '}
                  {minAvailable}
                  {frame.oldDraining > 0 ? ` · 另有 ${frame.oldDraining} 个旧版退场中` : ''}）
                </text>
                <g transform="translate(20, 38)">
                  <rect width={maxBarWidth} height={22} rx={6} fill="var(--pl-surface-muted)" />
                  <rect
                    width={Math.min(barScale, frame.oldReady) * unitW}
                    height={22}
                    rx={6}
                    fill="var(--pl-blue)"
                    style={{ transition: 'width 260ms ease' }}
                  />
                  <rect
                    x={Math.min(barScale, frame.oldReady) * unitW}
                    width={Math.min(barScale - frame.oldReady, frame.newReady) * unitW}
                    height={22}
                    rx={4}
                    fill="var(--pl-violet)"
                    style={{ transition: 'x 260ms ease, width 260ms ease' }}
                  />
                  <rect
                    x={Math.min(barScale, totalReady) * unitW}
                    width={Math.min(barScale - totalReady, pendingNew) * unitW}
                    height={22}
                    rx={4}
                    fill={frame.newFailed > 0 ? 'var(--pl-coral)' : 'var(--pl-amber)'}
                    fillOpacity={frame.newFailed > 0 ? 0.85 : 0.6}
                    style={{ transition: 'x 260ms ease, width 260ms ease' }}
                  />
                  <line
                    x1={minAvailable * unitW}
                    y1={-4}
                    x2={minAvailable * unitW}
                    y2={26}
                    stroke="var(--pl-sage)"
                    strokeWidth={2}
                  />
                  <text
                    x={minAvailable * unitW}
                    y={38}
                    textAnchor="middle"
                    fill="var(--pl-sage)"
                    fontSize={9.5}
                    fontWeight={680}
                    fontFamily="var(--pl-font-mono)"
                  >
                    下限 {minAvailable}
                  </text>
                  <line
                    x1={maxTotal * unitW}
                    y1={-4}
                    x2={maxTotal * unitW}
                    y2={26}
                    stroke="var(--pl-coral)"
                    strokeWidth={2}
                    strokeDasharray="3 2"
                  />
                  <text
                    x={maxTotal * unitW}
                    y={38}
                    textAnchor="middle"
                    fill="var(--pl-coral)"
                    fontSize={9.5}
                    fontWeight={680}
                    fontFamily="var(--pl-font-mono)"
                  >
                    上限 {maxTotal}
                  </text>
                </g>

                <g transform="translate(610, 48)" fontSize={10} fill="var(--pl-ink-muted)">
                  <rect x={0} y={-8} width={10} height={10} rx={2} fill="var(--pl-blue)" />
                  <text x={15} y={1}>
                    旧版就绪
                  </text>
                  <rect x={80} y={-8} width={10} height={10} rx={2} fill="var(--pl-violet)" />
                  <text x={95} y={1}>
                    新版就绪
                  </text>
                  <rect
                    x={160}
                    y={-8}
                    width={10}
                    height={10}
                    rx={2}
                    fill={frame.newFailed > 0 ? 'var(--pl-coral)' : 'var(--pl-amber)'}
                    fillOpacity={0.75}
                  />
                  <text x={175} y={1}>
                    {frame.newFailed > 0 ? '新版失败' : '新版启动'}
                  </text>
                </g>
              </g>
            </svg>

            <FloatingLens
              title="实时配置对比"
              badge={<span className="pl-yaml-badge">rev #{frame.revision}</span>}
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel="实时配置对比"
              defaultWidth={344}
            >
              {frame.yamlLines.map((line, i) => (
                <div key={i} className={`pl-yaml-line ${line.cls}`}>
                  {line.txt}
                </div>
              ))}
            </FloatingLens>
          </div>
        </section>

        <InspectorSheet
          tabs={[
            { id: 'story', label: '讲解' },
            { id: 'strategy', label: '调节策略' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            safeStep < frames.length - 1
              ? `继续第 ${safeStep + 2} 步`
              : '前往第 07 节：DaemonSet、Job 与 CronJob'
          }
          onPrimaryCta={() => {
            if (safeStep < frames.length - 1) setStep(safeStep + 1);
            else window.location.href = withBase('/kubernetes/06-daemonset-job/');
          }}
        >
          {inspectorTab === 'story' ? (
            <>
              <div>
                <div className="pl-step-eyebrow">
                  第 {safeStep + 1} / {frames.length} 步 · {frame.tag}
                </div>
                <h2 className="pl-inspector-title">{frame.title}</h2>
                <p className="pl-inspector-desc">{frame.description}</p>
              </div>
              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">就绪总数</div>
                  <div
                    className="pl-tel-val"
                    style={{
                      color: totalReady >= minAvailable ? 'var(--pl-sage)' : 'var(--pl-coral)',
                    }}
                  >
                    {totalReady} / {TOTAL_REPLICAS}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">下限保护</div>
                  <div className="pl-tel-val">≥ {minAvailable}</div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">活跃 / 上限</div>
                  <div
                    className="pl-tel-val"
                    style={{
                      color: frame.activeTotal <= maxTotal ? 'var(--pl-ink)' : 'var(--pl-coral)',
                    }}
                  >
                    {frame.activeTotal} / {maxTotal}
                  </div>
                </div>
              </div>
              <div className="pl-formula-card">{frame.formula}</div>
              <QuickQuiz
                quiz={{
                  id: 'deploy-rollback-quiz',
                  question: '为什么执行 kubectl rollout undo 能几乎秒级回滚？',
                  options: ['重新下载旧镜像', '复用保留的旧 ReplicaSet'],
                  correctIndex: 1,
                  explanation:
                    'Deployment 不会删除历史 ReplicaSet，而是把它缩容至 0 保留记录，回滚只需反向切换副本数。',
                }}
              />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div className="pl-step-eyebrow">实时调整参数</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  滚动窗口策略
                </h2>
                <p className="pl-inspector-desc" style={{ fontSize: 13 }}>
                  不允许二者同时为
                  0（否则既不能先多开、也不能先关旧，必然卡死）。切换数值后会自动重算左侧全部步骤。
                </p>
              </div>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  maxSurge（换版时最多多开几个）
                </div>
                <div className="pl-seg" style={{ width: '100%' }}>
                  {[0, 1, 2].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="pl-seg-btn"
                      style={{ flex: 1 }}
                      data-active={maxSurge === v}
                      onClick={() => updateSurge(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  maxUnavailable（换版时最多少几个可用）
                </div>
                <div className="pl-seg" style={{ width: '100%' }}>
                  {[0, 1, 2].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="pl-seg-btn"
                      style={{ flex: 1 }}
                      data-active={maxUnavailable === v}
                      onClick={() => updateUnavailable(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </InspectorSheet>
      </div>

      <TimelineDock
        keyframes={keyframes}
        currentStep={safeStep}
        onStepChange={setStep}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        speed={speed}
        onSpeedChange={setSpeed}
        intervalMs={5200}
      />
    </div>
  );
}
