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
import { ScenarioSwitcher } from '@/components/studio/ScenarioSwitcher';
import { ArchNode } from '@/components/primitives/ArchNode';
import { withBase } from '@/lib/url';
import { useReducedMotion } from '@/lib/useReducedMotion';
import {
  buildPodScenario,
  POD_PATHS,
  POD_SCENARIO_LABELS,
  type PodScenarioId,
  type PodSnapshot,
} from './scenarios';

gsap.registerPlugin(MotionPathPlugin);

function probeColor(state: PodSnapshot['startup']) {
  if (state === 'ok') return 'var(--pl-sage)';
  if (state === 'fail') return 'var(--pl-coral)';
  if (state === 'checking') return 'var(--pl-amber)';
  return 'var(--pl-ink-faint)';
}

function probeLabel(state: PodSnapshot['startup']) {
  if (state === 'ok') return '通过';
  if (state === 'fail') return '失败';
  if (state === 'checking') return '检测中';
  return '待解锁';
}

export function PodLifecycleStudio() {
  const [scenario, setScenario] = useState<PodScenarioId>('boot');
  const [step, setStep] = useState(0);
  const [subPhase, setSubPhase] = useState(0);
  const [phaseNote, setPhaseNote] = useState('准备发射生命周期信号');
  const [progress, setProgress] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');
  const prefersReduced = useReducedMotion();

  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);

  const frames = useMemo(() => buildPodScenario(scenario), [scenario]);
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
  const effectiveNote = prefersReduced ? '已抵达并执行' : phaseNote;
  const snap = frame.getSnapshot(effectivePhase);

  const resetTelemetry = useCallback(() => {
    setSubPhase(0);
    setProgress(0);
    setPhaseNote('信号发射中（状态尚未变化）');
  }, []);

  const goToStep = useCallback(
    (nextStep: number, replay = false) => {
      resetTelemetry();
      setStep(nextStep);
      if (replay) setReplayNonce((n) => n + 1);
    },
    [resetTelemetry]
  );

  const selectScenario = useCallback(
    (next: PodScenarioId, play = false, replay = false) => {
      resetTelemetry();
      setScenario(next);
      setStep(0);
      setIsPlaying(play);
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
          motionPath: {
            path,
            align: path,
            alignOrigin: [0.5, 0.5],
            start: sig.reverse ? 1 : 0,
            end: sig.reverse ? 0 : 1,
          },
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

  const pillTone =
    snap.badgeTone === 'sage'
      ? 'sage'
      : snap.badgeTone === 'amber'
        ? 'amber'
        : snap.badgeTone === 'coral'
          ? 'coral'
          : 'blue';

  const appBg =
    snap.appState === 'running'
      ? 'var(--pl-sage-soft)'
      : snap.appState === 'deadlock'
        ? 'var(--pl-coral-soft)'
        : snap.appState === 'starting' ||
            snap.appState === 'draining' ||
            snap.appState === 'restarting'
          ? 'var(--pl-amber-soft)'
          : 'var(--pl-surface-soft)';

  const appStroke =
    snap.appState === 'running'
      ? 'var(--pl-sage)'
      : snap.appState === 'deadlock'
        ? 'var(--pl-coral)'
        : snap.appState === 'starting' ||
            snap.appState === 'draining' ||
            snap.appState === 'restarting'
          ? 'var(--pl-amber)'
          : 'var(--pl-border-strong)';

  const appText =
    snap.appState === 'running'
      ? '运行中'
      : snap.appState === 'starting'
        ? '启动预热中'
        : snap.appState === 'deadlock'
          ? '无响应（死锁）'
          : snap.appState === 'restarting'
            ? '销毁旧容器'
            : snap.appState === 'draining'
              ? '排空退出中'
              : snap.appState === 'stopped'
                ? '已优雅退出'
                : '等待 Init 完成';

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="04 · Pod 生命周期与三大探针"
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
                selectScenario('boot', false, true);
              }}
            >
              <RotateCcw size={12} />
              重置
            </button>
          </>
        }
      />

      <div className="pl-studio-grid">
        <section className="pl-canvas-card" aria-label="Pod 生命周期与探针画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pl-status-pill" data-tone={pillTone}>
                <span className="pl-status-dot" />
                {snap.statusBadge}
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

            <span className="pl-chip">共 4 个场景</span>
          </div>

          <ScenarioSwitcher
            ariaLabel="选择生命周期场景"
            options={(Object.keys(POD_SCENARIO_LABELS) as PodScenarioId[]).map((id) => ({
              id,
              label: POD_SCENARIO_LABELS[id],
            }))}
            activeId={scenario}
            onSelect={(id) => selectScenario(id as PodScenarioId)}
          />

          <div className="pl-canvas-body pl-canvas-body--lens">
            <svg
              ref={svgRef}
              className="pl-canvas-svg"
              viewBox="0 0 960 440"
              role="img"
              aria-label="Pod 生命周期与三大探针矢量图"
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

              {Object.entries(POD_PATHS).map(([key, d]) => {
                const active = snap.activePaths.includes(key as keyof typeof POD_PATHS);
                return (
                  <path
                    key={key}
                    id={`path-${key}`}
                    d={d}
                    fill="none"
                    stroke={active ? 'var(--pl-blue)' : 'var(--pl-svg-line-idle)'}
                    strokeWidth={active ? 1.85 : 1.05}
                    strokeDasharray={active ? '5 6' : undefined}
                    className={active ? 'vc-animated-dash' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 左侧 kubelet */}
              <ArchNode
                x={20}
                y={72}
                width={174}
                height={292}
                badge="节点代理"
                title="kubelet"
                subtitle="容器编排与探针执行"
                accent="control"
                active={snap.activeNodes.includes('kubelet')}
                statusColor="var(--pl-sage)"
                pulse={snap.activeNodes.includes('kubelet')}
              >
                <line x1={13} y1={68} x2={161} y2={68} stroke="var(--pl-border-subtle)" />
                {[
                  { name: '启动探针 Startup', st: snap.startup, y: 88 },
                  { name: '就绪探针 Readiness', st: snap.readiness, y: 152 },
                  { name: '存活探针 Liveness', st: snap.liveness, y: 216 },
                ].map((probe) => (
                  <g key={probe.name} transform={`translate(13, ${probe.y})`}>
                    <rect
                      width={148}
                      height={50}
                      rx={7}
                      fill="var(--pl-surface-soft)"
                      stroke={probeColor(probe.st)}
                      strokeWidth={probe.st === 'off' ? 1 : 1.3}
                    />
                    <circle cx={14} cy={19} r={3.2} fill={probeColor(probe.st)} />
                    <text x={24} y={22.5} fill="var(--pl-ink)" fontSize={9.6} fontWeight={620}>
                      {probe.name}
                    </text>
                    <text
                      x={14}
                      y={39}
                      fill={probeColor(probe.st)}
                      fontSize={9}
                      fontWeight={650}
                      fontFamily="var(--pl-font-mono)"
                    >
                      状态：{probeLabel(probe.st)}
                    </text>
                  </g>
                ))}
              </ArchNode>

              {/* 中间 Pod 沙盒 */}
              <g transform="translate(274, 52)">
                <rect
                  width={382}
                  height={336}
                  rx={12}
                  fill="var(--pl-svg-zone-bg)"
                  stroke={
                    snap.podPhase === 'BackOff' ? 'var(--pl-coral)' : 'var(--pl-border-strong)'
                  }
                  strokeWidth={snap.podPhase === 'BackOff' ? 1.5 : 1}
                  filter="url(#pl-card-shadow)"
                />
                <text x={18} y={26} fill="var(--pl-ink)" fontSize={13} fontWeight={680}>
                  Pod：web-7d9c4
                </text>
                <text
                  x={364}
                  y={26}
                  textAnchor="end"
                  fill="var(--pl-ink-muted)"
                  fontSize={9.5}
                  fontFamily="var(--pl-font-mono)"
                >
                  IP: 10.244.1.12（Pause 占位）
                </text>

                {/* InitContainer */}
                <g transform="translate(24, 48)">
                  <rect
                    width={334}
                    height={68}
                    rx={9}
                    fill={
                      snap.initState === 'done'
                        ? 'var(--pl-sage-soft)'
                        : snap.initState === 'running'
                          ? 'var(--pl-blue-soft)'
                          : 'var(--pl-surface)'
                    }
                    stroke={
                      snap.initState === 'done'
                        ? 'var(--pl-sage-border)'
                        : snap.initState === 'running'
                          ? 'var(--pl-blue)'
                          : 'var(--pl-border)'
                    }
                    strokeWidth={1.2}
                  />
                  <text x={16} y={26} fill="var(--pl-ink)" fontSize={11.5} fontWeight={650}>
                    InitContainer：db-migrate
                  </text>
                  <text
                    x={16}
                    y={46}
                    fill="var(--pl-ink-muted)"
                    fontSize={9.5}
                    fontFamily="var(--pl-font-mono)"
                  >
                    {snap.initState === 'done'
                      ? '已完成 · exitCode 0'
                      : snap.initState === 'running'
                        ? '串行执行数据库迁移...'
                        : '待启动'}
                  </text>
                </g>

                {/* 主容器 */}
                <g transform="translate(24, 134)">
                  <rect
                    width={334}
                    height={128}
                    rx={9}
                    fill={appBg}
                    stroke={appStroke}
                    strokeWidth={1.4}
                  />
                  <text x={16} y={28} fill="var(--pl-ink)" fontSize={12.5} fontWeight={680}>
                    主容器：app（:8080）
                  </text>
                  <text
                    x={318}
                    y={28}
                    textAnchor="end"
                    fill={appStroke}
                    fontSize={10}
                    fontWeight={680}
                  >
                    {appText}
                  </text>
                  <line x1={16} y1={42} x2={318} y2={42} stroke="var(--pl-border-subtle)" />
                  <text
                    x={16}
                    y={66}
                    fill="var(--pl-ink-secondary)"
                    fontSize={10}
                    fontFamily="var(--pl-font-mono)"
                  >
                    重启次数：{snap.restarts}
                  </text>
                  <text
                    x={16}
                    y={88}
                    fill="var(--pl-ink-secondary)"
                    fontSize={10}
                    fontFamily="var(--pl-font-mono)"
                  >
                    退避 / 宽限：{snap.backoffLabel}
                  </text>
                  <rect
                    x={16}
                    y={100}
                    width={302}
                    height={18}
                    rx={5}
                    fill={snap.preStopActive ? 'var(--pl-amber-soft)' : 'var(--pl-surface)'}
                    stroke={snap.preStopActive ? 'var(--pl-amber-border)' : 'var(--pl-border)'}
                  />
                  <text
                    x={167}
                    y={112.5}
                    textAnchor="middle"
                    fill={snap.preStopActive ? 'var(--pl-amber)' : 'var(--pl-ink-muted)'}
                    fontSize={9}
                    fontWeight={620}
                    fontFamily="var(--pl-font-mono)"
                  >
                    {snap.preStopActive
                      ? 'preStop 缓冲执行中（等待摘流完成）'
                      : 'preStop 钩子：待命'}
                  </text>
                </g>

                {/* 沙盒底层 5 步生命周期指示条 */}
                <g transform="translate(24, 278)">
                  <rect
                    width={334}
                    height={38}
                    rx={8}
                    fill="var(--pl-surface)"
                    stroke="var(--pl-border)"
                  />
                  {[
                    {
                      label: 'Init',
                      x: 34,
                      done: snap.initState === 'done',
                      active: snap.initState === 'running',
                    },
                    {
                      label: '启动探针',
                      x: 102,
                      done: snap.startup === 'ok',
                      active: snap.startup === 'checking',
                    },
                    {
                      label: '就绪接流',
                      x: 174,
                      done: snap.inService,
                      active: snap.readiness === 'checking',
                    },
                    {
                      label: '存活守护',
                      x: 244,
                      done: snap.liveness === 'ok',
                      active: snap.liveness === 'checking' || snap.liveness === 'fail',
                    },
                    {
                      label: '退出',
                      x: 304,
                      done: snap.appState === 'stopped',
                      active: snap.appState === 'draining',
                    },
                  ].map((st, idx, arr) => {
                    const color = st.done
                      ? 'var(--pl-sage)'
                      : st.active
                        ? snap.liveness === 'fail' || snap.podPhase === 'BackOff'
                          ? 'var(--pl-coral)'
                          : 'var(--pl-blue)'
                        : 'var(--pl-ink-faint)';
                    return (
                      <g key={st.label}>
                        {idx < arr.length - 1 ? (
                          <line
                            x1={st.x + 16}
                            y1={19}
                            x2={arr[idx + 1].x - 22}
                            y2={19}
                            stroke={st.done ? 'var(--pl-sage-border)' : 'var(--pl-border-strong)'}
                            strokeWidth={1.2}
                          />
                        ) : null}
                        <circle cx={st.x - 16} cy={19} r={3.5} fill={color} />
                        <text
                          x={st.x - 9}
                          y={22.2}
                          fill={st.done || st.active ? 'var(--pl-ink)' : 'var(--pl-ink-faint)'}
                          fontSize={8.2}
                          fontWeight={st.done || st.active ? 650 : 500}
                        >
                          {st.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </g>

              {/* 右侧 Service EndpointSlice */}
              <ArchNode
                x={722}
                y={128}
                width={206}
                height={186}
                badge="流量入口"
                title="Service / 端点"
                subtitle="10.96.42.10:80"
                accent={snap.inService ? 'data' : 'danger'}
                active={snap.activeNodes.includes('service')}
                statusColor={snap.inService ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                pulse={snap.inService}
              >
                <line x1={13} y1={68} x2={193} y2={68} stroke="var(--pl-border-subtle)" />
                <text x={13} y={90} fill="var(--pl-ink-muted)" fontSize={9.5}>
                  当前 Pod 流量状态：
                </text>
                <rect
                  x={13}
                  y={102}
                  width={180}
                  height={32}
                  rx={6}
                  fill={snap.inService ? 'var(--pl-sage-soft)' : 'var(--pl-coral-soft)'}
                />
                <text
                  x={103}
                  y={122}
                  textAnchor="middle"
                  fill={snap.inService ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                  fontSize={10.5}
                  fontWeight={680}
                >
                  {snap.inService ? '在名单内 · 接收流量' : '已摘除 · 无新流量'}
                </text>
                <text
                  x={13}
                  y={160}
                  fill="var(--pl-ink-faint)"
                  fontSize={9}
                  fontFamily="var(--pl-font-mono)"
                >
                  {snap.inService ? 'EndpointSlice: Ready' : 'EndpointSlice: NotReady'}
                </text>
              </ArchNode>

              <g key={`${scenario}-${step}-${replayNonce}`}>
                {frame.signals.map((sig) => (
                  <g
                    id={sig.id}
                    key={sig.id}
                    filter="url(#pl-pkt-shadow)"
                    style={{ opacity: 0, pointerEvents: 'none' }}
                  >
                    <rect
                      x={-30}
                      y={-11.5}
                      width={60}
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
              title="实时状态对比"
              badge={<span className="pl-yaml-badge">{snap.podPhase}</span>}
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel="实时状态对比"
              defaultWidth={344}
            >
              {snap.yamlDiff.map((line, i) => (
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
            { id: 'probes', label: '探针速查' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            step < frames.length - 1
              ? `继续第 ${step + 2} 步`
              : '前往第 05 节：ConfigMap、Secret 与配置热更新'
          }
          onPrimaryCta={() => {
            if (step < frames.length - 1) goToStep(step + 1);
            else window.location.href = withBase('/kubernetes/05-config-injection/');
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
                  <div className="pl-tel-label">阶段</div>
                  <div className="pl-tel-val">{snap.podPhase}</div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">重启次数</div>
                  <div className="pl-tel-val">{snap.restarts}</div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">接流量</div>
                  <div
                    className="pl-tel-val"
                    style={{ color: snap.inService ? 'var(--pl-sage)' : 'var(--pl-coral)' }}
                  >
                    {snap.inService ? '是' : '否'}
                  </div>
                </div>
              </div>
              <div className="pl-formula-card">{frame.formula}</div>
              <QuickQuiz
                quiz={{
                  id: 'pod-probe-quiz',
                  question: '下游数据库短暂抖动导致探针失败时，哪种探针只摘除流量而不重启容器？',
                  options: ['就绪探针 Readiness', '存活探针 Liveness'],
                  correctIndex: 0,
                  explanation:
                    'Readiness 决定 Pod 是否留在 EndpointSlice 接流量；Liveness 失败才会重启容器。',
                }}
              />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="pl-step-eyebrow">三大探针分工</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  探针职责速查
                </h2>
                <p className="pl-inspector-desc" style={{ fontSize: 13 }}>
                  三种探针各管一件事，分离设计可以避免慢启动被误杀、短暂抖动触发雪崩重启。
                </p>
              </div>
              {[
                {
                  name: '启动探针 Startup',
                  role: '慢启动保护：通过后才启用另外两个探针',
                  fail: '超过阈值仍未起来 → 重启容器',
                  scene: 'JVM 预热、大模型加载等慢启动服务',
                },
                {
                  name: '就绪探针 Readiness',
                  role: '管流量：决定 Pod IP 是否留在 Service 名单',
                  fail: '仅从 EndpointSlice 摘流，不重启容器',
                  scene: '下游依赖短暂抖动、启动完成前的预热',
                },
                {
                  name: '存活探针 Liveness',
                  role: '管生死：确认主进程是否死锁或卡死',
                  fail: '杀掉旧容器并重启（连续挂触发退避）',
                  scene: '线程死锁、事件循环卡住等无法自愈故障',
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
                  <div style={{ fontSize: 13, fontWeight: 640, color: 'var(--pl-ink)' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                    作用：{item.role}
                  </div>
                  <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--pl-amber)' }}>
                    失败后果：{item.fail}
                  </div>
                  <div style={{ fontSize: 11.5, lineHeight: 1.5, color: 'var(--pl-ink-muted)' }}>
                    适用：{item.scene}
                  </div>
                </div>
              ))}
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
