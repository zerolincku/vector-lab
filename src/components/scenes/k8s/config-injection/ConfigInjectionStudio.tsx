import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { RotateCcw } from 'lucide-react';
import { StudioTopBar } from '@/components/studio/StudioTopBar';
import {
  TimelineDock,
  toTimeScale,
  type KeyframeItem,
  type PlaybackSpeed,
} from '@/components/studio/TimelineDock';
import { InspectorSheet, QuickQuiz } from '@/components/studio/InspectorSheet';
import { FloatingLens } from '@/components/studio/FloatingLens';
import { ArchNode } from '@/components/primitives/ArchNode';
import { withBase } from '@/lib/url';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { buildConfigSteps, CONFIG_PATHS } from './scenarios';

gsap.registerPlugin(MotionPathPlugin);

export function ConfigInjectionStudio() {
  const [step, setStep] = useState(0);
  const [subPhase, setSubPhase] = useState(0);
  const [phaseNote, setPhaseNote] = useState('初始启动完成，三路配置一致');
  const [progress, setProgress] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');
  const prefersReduced = useReducedMotion();

  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);

  const frames = useMemo(() => buildConfigSteps(), []);
  const frame = frames[step] ?? frames[0];
  const keyframes: KeyframeItem[] = useMemo(
    () => frames.map((f) => ({ id: f.id, shortLabel: f.shortLabel, title: f.title })),
    [frames]
  );

  const maxPhase = useMemo(
    () => Math.max(0, ...frame.signals.map((s) => s.onArrivePhase)),
    [frame]
  );
  const effectivePhase = prefersReduced ? maxPhase : subPhase;
  const effectiveProgress = prefersReduced ? 1 : progress;
  const effectiveNote = prefersReduced ? '已同步完成' : phaseNote;
  const snap = frame.getSnapshot(effectivePhase);

  const resetTelemetry = useCallback(() => {
    setSubPhase(0);
    setProgress(0);
    setPhaseNote('信号传播中...');
  }, []);

  const goToStep = useCallback(
    (nextStep: number, replay = false) => {
      resetTelemetry();
      setStep(nextStep);
      if (replay) setReplayNonce((n) => n + 1);
    },
    [resetTelemetry]
  );

  const advanceAfterStep = useCallback(() => {
    setStep((prev) => {
      if (prev < frames.length - 1) {
        resetTelemetry();
        return prev + 1;
      }
      setIsPlaying(false);
      return prev;
    });
  }, [frames.length, resetTelemetry]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    tlRef.current?.kill();
    if (prefersReduced) return;

    const proxy = { p: 0 };
    const tl = gsap.timeline({
      onUpdate: () => setProgress(proxy.p),
      onComplete: () => {
        if (isPlaying) advanceAfterStep();
      },
    });
    tl.timeScale(toTimeScale(speedRef.current));
    tl.to(
      proxy,
      { p: 1, duration: frame.totalDuration + (isPlaying ? 1.4 : 0.2), ease: 'none' },
      0
    );

    frame.signals.forEach((sig) => {
      const el = svg.querySelector<SVGGElement>(`#${sig.id}`);
      const path = svg.querySelector<SVGPathElement>(`#path-${sig.pathId}`);
      if (!el || !path) return;
      gsap.set(el, { opacity: 0 });
      tl.fromTo(
        el,
        { opacity: 0 },
        {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.5], start: 0, end: 1 },
          duration: sig.duration,
          ease: 'power1.inOut',
        },
        sig.startAt
      )
        .to(el, { opacity: 1, duration: 0.16 }, sig.startAt)
        .to(el, { opacity: 0, duration: 0.18 }, sig.startAt + sig.duration - 0.18)
        .call(
          () => {
            setSubPhase((cur) => Math.max(cur, sig.onArrivePhase));
            setPhaseNote(sig.note);
          },
          [],
          sig.startAt + sig.duration
        );
    });

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [frame, replayNonce, isPlaying, advanceAfterStep, prefersReduced]);

  useEffect(() => {
    speedRef.current = speed;
    tlRef.current?.timeScale(toTimeScale(speed));
  }, [speed]);

  const targets = [
    {
      id: 'env',
      y: 52,
      title: '环境变量 env / envFrom',
      subtitle: '容器进程启动时一次性注入',
      value: snap.envLevel,
      stale: snap.envStale,
      hint: snap.envStale ? '不热更新 · 需重建 Pod' : '启动快照一致',
    },
    {
      id: 'sub',
      y: 168,
      title: '单文件挂载 volumeMounts.subPath',
      subtitle: '绑定具体文件 inode',
      value: snap.subPathLevel,
      stale: snap.subStale,
      hint: snap.subStale ? 'kubelet 跳过更新 · 需重建 Pod' : '挂载快照一致',
    },
    {
      id: 'dir',
      y: 284,
      title: '目录挂载 Volume（推荐）',
      subtitle: `软链接 ..data → ${snap.symlinkTarget}`,
      value: snap.dirLevel,
      stale: false,
      hint: snap.dirUpdated ? '已原子热更新 ✓（应用需重读）' : '支持原子热更新',
    },
  ];

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="05 · ConfigMap、Secret 与配置热更新"
        backHref={withBase('/kubernetes/')}
        backLabel="Kubernetes"
        totalSteps={frames.length}
        currentStep={step}
        onStepJump={(idx) => goToStep(idx)}
        rightSlot={
          <>
            <span className="pl-chip">{speed}x</span>
            <button
              type="button"
              className="pl-btn"
              style={{ height: 30, padding: '0 10px', fontSize: 12 }}
              onClick={() => {
                setSpeed(1);
                setIsPlaying(false);
                goToStep(0, true);
              }}
            >
              <RotateCcw size={12} />
              重置
            </button>
          </>
        }
      />

      <div className="pl-studio-grid">
        <section className="pl-canvas-card" aria-label="ConfigMap 三种注入方式对比画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pl-status-pill" data-tone={snap.tone}>
                <span className="pl-status-dot" />
                {snap.badge}
              </span>
              <span
                style={{
                  fontFamily: 'var(--pl-font-mono)',
                  fontSize: 11,
                  color: 'var(--pl-ink-muted)',
                }}
              >
                {effectiveNote}
              </span>
            </div>

            <span className="pl-chip">
              目标配置：
              <strong
                style={{
                  color: snap.cmLevel === 'debug' ? 'var(--pl-violet)' : 'var(--pl-blue)',
                }}
              >
                LOG_LEVEL={snap.cmLevel}
              </strong>
            </span>
          </div>

          <div className="pl-canvas-body pl-canvas-body--lens">
            <svg
              ref={svgRef}
              className="pl-canvas-svg"
              viewBox="0 0 960 440"
              role="img"
              aria-label="ConfigMap 注入与热更新传播矢量图"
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
                <filter id="pl-pkt-shadow" x="-30%" y="-40%" width="160%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="3"
                    stdDeviation="4"
                    floodColor="#0f172a"
                    floodOpacity="0.16"
                  />
                </filter>
              </defs>

              {Object.entries(CONFIG_PATHS).map(([key, d]) => {
                const active = snap.activePaths.includes(key as keyof typeof CONFIG_PATHS);
                const dashed = key === 'kubeletEnv' || key === 'kubeletSub';
                return (
                  <path
                    key={key}
                    id={`path-${key}`}
                    d={d}
                    fill="none"
                    stroke={
                      active
                        ? key === 'kubeletDir' || step === 3
                          ? 'var(--pl-sage)'
                          : 'var(--pl-blue)'
                        : 'var(--pl-svg-line-idle)'
                    }
                    strokeWidth={active ? 1.9 : 1.15}
                    strokeDasharray={dashed && step === 2 ? '4 5' : active ? '5 6' : undefined}
                    className={active ? 'vc-animated-dash' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* ConfigMap 源 */}
              <ArchNode
                x={34}
                y={148}
                width={178}
                height={144}
                badge={`配置对象 · ${snap.cmRev}`}
                title="ConfigMap / Secret"
                subtitle="app-config"
                accent={snap.cmLevel === 'debug' ? 'compute' : 'control'}
                active={snap.activeNodes.includes('cm')}
                statusColor={snap.cmLevel === 'debug' ? 'var(--pl-violet)' : 'var(--pl-blue)'}
                pulse
              >
                <line x1={13} y1={68} x2={165} y2={68} stroke="var(--pl-border-subtle)" />
                <text
                  x={13}
                  y={92}
                  fill="var(--pl-ink-muted)"
                  fontSize={9.2}
                  fontFamily="var(--pl-font-mono)"
                >
                  LOG_LEVEL:
                </text>
                <rect
                  x={13}
                  y={102}
                  width={152}
                  height={28}
                  rx={6}
                  fill={snap.cmLevel === 'debug' ? 'var(--pl-violet-soft)' : 'var(--pl-blue-soft)'}
                />
                <text
                  x={89}
                  y={120}
                  textAnchor="middle"
                  fill={snap.cmLevel === 'debug' ? 'var(--pl-violet)' : 'var(--pl-blue)'}
                  fontSize={12}
                  fontWeight={700}
                  fontFamily="var(--pl-font-mono)"
                >
                  {snap.cmLevel}
                </text>
              </ArchNode>

              {/* kubelet */}
              <ArchNode
                x={298}
                y={152}
                width={178}
                height={136}
                badge="节点同步"
                title="kubelet"
                subtitle="周期性拉取与软链切换"
                accent="control"
                active={snap.activeNodes.includes('kubelet')}
              >
                <line x1={13} y1={68} x2={165} y2={68} stroke="var(--pl-border-subtle)" />
                <rect
                  x={13}
                  y={82}
                  width={152}
                  height={38}
                  rx={6}
                  fill="var(--pl-surface-soft)"
                  stroke="var(--pl-border)"
                />
                <text
                  x={89}
                  y={99}
                  textAnchor="middle"
                  fill="var(--pl-ink-muted)"
                  fontSize={8.5}
                  fontFamily="var(--pl-font-mono)"
                >
                  当前目录软链
                </text>
                <text
                  x={89}
                  y={113}
                  textAnchor="middle"
                  fill="var(--pl-ink)"
                  fontSize={9.5}
                  fontWeight={680}
                  fontFamily="var(--pl-font-mono)"
                >
                  ..data → {snap.symlinkTarget}
                </text>
              </ArchNode>

              {/* 右侧 Pod 容器内的三种挂载 */}
              <g transform="translate(550, 24)">
                <rect
                  width={378}
                  height={392}
                  rx={12}
                  fill="var(--pl-svg-zone-bg)"
                  stroke="var(--pl-border-strong)"
                />
                <text x={18} y={26} fill="var(--pl-ink)" fontSize={12.5} fontWeight={680}>
                  Pod 内运行中容器：web-app
                </text>
              </g>

              {targets.map((t) => {
                const isUpdated = t.value === 'debug';
                const stroke = t.stale
                  ? 'var(--pl-amber)'
                  : isUpdated
                    ? 'var(--pl-sage)'
                    : 'var(--pl-border-strong)';
                const bg = t.stale
                  ? 'var(--pl-amber-soft)'
                  : isUpdated
                    ? 'var(--pl-sage-soft)'
                    : 'var(--pl-surface)';
                const badgeColor = t.stale
                  ? 'var(--pl-amber)'
                  : isUpdated
                    ? 'var(--pl-sage)'
                    : 'var(--pl-blue)';
                return (
                  <g key={t.id} transform={`translate(574, ${t.y + 16})`}>
                    <rect
                      width={330}
                      height={88}
                      rx={10}
                      fill={bg}
                      stroke={stroke}
                      strokeWidth={1.35}
                      filter="url(#pl-card-shadow)"
                    />
                    <text x={14} y={24} fill="var(--pl-ink)" fontSize={11.5} fontWeight={660}>
                      {t.title}
                    </text>
                    <text
                      x={14}
                      y={42}
                      fill="var(--pl-ink-muted)"
                      fontSize={9.2}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {t.subtitle}
                    </text>
                    <text x={14} y={70} fill={badgeColor} fontSize={9.5} fontWeight={650}>
                      {t.hint}
                    </text>
                    <rect
                      x={242}
                      y={50}
                      width={74}
                      height={26}
                      rx={6}
                      fill="var(--pl-surface)"
                      stroke={stroke}
                      strokeWidth={1.1}
                    />
                    <text
                      x={279}
                      y={67}
                      textAnchor="middle"
                      fill={badgeColor}
                      fontSize={11}
                      fontWeight={700}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {t.value}
                    </text>
                  </g>
                );
              })}

              <g key={`${step}-${replayNonce}`}>
                {frame.signals.map((sig) => (
                  <g
                    id={sig.id}
                    key={sig.id}
                    filter="url(#pl-pkt-shadow)"
                    style={{ opacity: 0, pointerEvents: 'none' }}
                  >
                    <rect
                      x={-34}
                      y={-11.5}
                      width={68}
                      height={23}
                      rx={11.5}
                      fill="var(--pl-surface)"
                      stroke={sig.color}
                      strokeWidth={1.4}
                    />
                    <text
                      x={0}
                      y={3.4}
                      textAnchor="middle"
                      fill={sig.color}
                      fontSize={8.8}
                      fontWeight={700}
                    >
                      {sig.label}
                    </text>
                  </g>
                ))}
              </g>
            </svg>

            <FloatingLens
              title="实时配置对比"
              badge={<span className="pl-yaml-badge">{snap.cmRev}</span>}
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel="实时配置对比"
              defaultWidth={344}
            >
              {snap.diffLines.map((line, i) => (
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
            { id: 'modes', label: '方式对比' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            step < frames.length - 1
              ? `继续第 ${step + 2} 步`
              : '前往第 06 节：Deployment、ReplicaSet 与回滚'
          }
          onPrimaryCta={() => {
            if (step < frames.length - 1) goToStep(step + 1);
            else window.location.href = withBase('/kubernetes/04-deployment-rollout/');
          }}
        >
          {inspectorTab === 'story' ? (
            <>
              <div>
                <div className="pl-step-eyebrow">
                  第 {step + 1} / {frames.length} 步 · {frame.tag}
                </div>
                <h2 className="pl-inspector-title">{frame.title}</h2>
                <p className="pl-inspector-desc">{frame.description}</p>
              </div>
              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">env</div>
                  <div
                    className="pl-tel-val"
                    style={{ color: snap.envStale ? 'var(--pl-amber)' : 'var(--pl-sage)' }}
                  >
                    {snap.envLevel}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">subPath</div>
                  <div
                    className="pl-tel-val"
                    style={{ color: snap.subStale ? 'var(--pl-amber)' : 'var(--pl-sage)' }}
                  >
                    {snap.subPathLevel}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">目录挂载</div>
                  <div
                    className="pl-tel-val"
                    style={{
                      color: snap.dirLevel === 'debug' ? 'var(--pl-sage)' : 'var(--pl-blue)',
                    }}
                  >
                    {snap.dirLevel}
                  </div>
                </div>
              </div>
              <div className="pl-formula-card">{frame.formula}</div>
              <QuickQuiz
                quiz={{
                  id: 'cm-hotreload-quiz',
                  question: '修改 ConfigMap 后，哪种注入方式不需要重启 Pod 即可同步新文件内容？',
                  options: ['环境变量 / subPath', 'Volume 目录挂载'],
                  correctIndex: 1,
                  explanation:
                    'kubelet 会周期性原子替换目录挂载下的 ..data 软链接；env 和 subPath 均不会自动热更新。',
                }}
              />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="pl-step-eyebrow">三种注入路径</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  热更新能力对比
                </h2>
                <p className="pl-inspector-desc" style={{ fontSize: 13 }}>
                  汇总三种注入方式的热更新能力、同步原理与生效条件。
                </p>
              </div>
              {[
                {
                  name: '环境变量 env / envFrom',
                  hot: '不支持',
                  hotColor: 'var(--pl-amber)',
                  reason: '进程启动时一次性注入，运行中改配置不会改变已有进程环境变量。',
                  action: '必须滚动重建 Pod',
                },
                {
                  name: '单文件挂载 subPath',
                  hot: '不支持',
                  hotColor: 'var(--pl-amber)',
                  reason: '直接绑定原文件 inode，kubelet 周期同步时会跳过该挂载点。',
                  action: '必须滚动重建 Pod',
                },
                {
                  name: '目录挂载 Volume（推荐）',
                  hot: '支持原子同步',
                  hotColor: 'var(--pl-sage)',
                  reason: 'kubelet 切换 ..data 软链接让文件内容原子更新（仍有同步延迟）。',
                  action: '无需重启 Pod，但应用需主动重读文件',
                },
              ].map((item) => (
                <div
                  key={item.name}
                  style={{
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--pl-surface-soft)',
                    border: '1px solid var(--pl-border)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 640, color: 'var(--pl-ink)' }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 640, color: item.hotColor }}>
                      {item.hot}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                    {item.reason}
                  </div>
                  <div style={{ fontSize: 11.5, lineHeight: 1.5, color: 'var(--pl-ink-muted)' }}>
                    生效方式：{item.action}
                  </div>
                </div>
              ))}
              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--pl-coral-soft)',
                  border: '1px solid var(--pl-coral-border)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 640, color: 'var(--pl-ink)' }}>
                    Secret 安全提醒
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 640, color: 'var(--pl-coral)' }}>
                    base64 ≠ 加密
                  </span>
                </div>
                <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                  Secret 默认只是 base64 编码，任何人拿到读取权限都能直接解码。生产必须开启 etcd
                  静态加密、收紧 RBAC，或接入外部密钥管理（如 KMS / External Secrets）。
                </div>
              </div>
            </div>
          )}
        </InspectorSheet>
      </div>

      <TimelineDock
        keyframes={keyframes}
        currentStep={step}
        onStepChange={(idx) => goToStep(idx, true)}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        speed={speed}
        onSpeedChange={setSpeed}
        externalProgress={effectiveProgress}
        onReplayStep={() => {
          resetTelemetry();
          setReplayNonce((n) => n + 1);
        }}
      />
    </div>
  );
}
