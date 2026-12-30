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
import { NodeInner, toneColor } from './NodeInner';
import type { K8sLessonSpec } from './types';

gsap.registerPlugin(MotionPathPlugin);

export function K8sFlowStudio({ spec }: { spec: K8sLessonSpec }) {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [subPhase, setSubPhase] = useState(0);
  const [phaseNote, setPhaseNote] = useState('准备发射因果信号');
  const [progress, setProgress] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');
  const prefersReduced = useReducedMotion();

  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);

  const scenario = spec.scenarios[scenarioIdx] ?? spec.scenarios[0];
  const frames = scenario.steps;
  const safeStep = Math.min(step, frames.length - 1);
  const frame = frames[safeStep] ?? frames[0];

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
  const effectiveNote = prefersReduced ? '已抵达并更新状态' : phaseNote;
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

  const selectScenario = useCallback(
    (idx: number) => {
      resetTelemetry();
      setScenarioIdx(idx);
      setStep(0);
      setIsPlaying(true);
      setReplayNonce((n) => n + 1);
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

  const activePaths = snap.activePaths ?? [];
  const pathTones = snap.pathTones ?? {};
  const nodeOverrides = snap.nodes ?? {};
  const pillTone = snap.statusTone === 'violet' ? 'blue' : snap.statusTone;

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel={spec.lessonLabel}
        backHref={withBase('/kubernetes/')}
        backLabel="Kubernetes"
        totalSteps={frames.length}
        currentStep={safeStep}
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
                setScenarioIdx(0);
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
        <section className="pl-canvas-card" aria-label={spec.canvasAriaLabel}>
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

            {spec.scenarios.length > 1 ? (
              <span className="pl-chip">共 {spec.scenarios.length} 个场景</span>
            ) : (
              <span className="pl-chip">{scenario.label}</span>
            )}
          </div>

          <ScenarioSwitcher
            options={spec.scenarios.map((sc) => ({ id: sc.id, label: sc.label }))}
            activeId={scenario.id}
            onSelect={(id) => {
              const nextIdx = spec.scenarios.findIndex((s) => s.id === id);
              if (nextIdx >= 0) selectScenario(nextIdx);
            }}
          />

          <div className="pl-canvas-body pl-canvas-body--lens">
            <svg
              ref={svgRef}
              className="pl-canvas-svg"
              viewBox={spec.viewBox ?? '0 0 960 440'}
              role="img"
              aria-label={spec.svgAriaLabel}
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

              {spec.zones?.map((z) => (
                <g key={z.id}>
                  <rect
                    x={z.x}
                    y={z.y}
                    width={z.w}
                    height={z.h}
                    rx={12}
                    fill="var(--pl-svg-zone-bg)"
                    stroke={z.dashed ? 'var(--pl-border-strong)' : 'var(--pl-svg-zone-border)'}
                    strokeWidth={1}
                    strokeDasharray={z.dashed ? '5 4' : undefined}
                  />
                  <text
                    x={z.x + 14}
                    y={z.y + 20}
                    fill="var(--pl-ink-muted)"
                    fontSize={10.2}
                    fontWeight={640}
                  >
                    {z.label}
                  </text>
                </g>
              ))}

              {spec.paths.map((p) => {
                const active = activePaths.includes(p.id);
                const stroke = active
                  ? toneColor(pathTones[p.id] ?? 'blue')
                  : 'var(--pl-svg-line-idle)';
                return (
                  <g key={p.id}>
                    <path
                      id={`path-${p.id}`}
                      d={p.d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={active ? 1.9 : 1.15}
                      strokeDasharray={active || p.dashed ? '5 5' : undefined}
                      className={active ? 'vc-animated-dash' : undefined}
                      strokeLinecap="round"
                    />
                    {p.label && p.labelX !== undefined && p.labelY !== undefined ? (
                      <text
                        x={p.labelX}
                        y={p.labelY}
                        textAnchor="middle"
                        fill={active ? stroke : 'var(--pl-ink-faint)'}
                        fontSize={8.8}
                        fontWeight={620}
                        fontFamily="var(--pl-font-mono)"
                      >
                        {p.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {spec.nodes.map((node) => {
                const ov = nodeOverrides[node.id];
                const items = ov?.items ?? node.defaultItems ?? [];
                const badge = ov?.badge ?? node.badge;
                const subtitle = ov?.subtitle ?? node.subtitle;
                const startY = (badge ? 56 : 44) + (subtitle ? 16 : 0);
                return (
                  <ArchNode
                    key={node.id}
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    title={ov?.title ?? node.title}
                    subtitle={subtitle}
                    badge={badge}
                    accent={ov?.accent ?? node.accent}
                    active={ov?.active}
                    dimmed={ov?.dimmed}
                    statusColor={ov?.statusTone ? toneColor(ov.statusTone) : undefined}
                    pulse={ov?.pulse}
                  >
                    {items.length > 0 ? (
                      <NodeInner items={items} width={node.w} startY={startY} />
                    ) : null}
                  </ArchNode>
                );
              })}

              <g key={`${scenario.id}-${safeStep}-${replayNonce}`}>
                {frame.signals.map((sig) => {
                  const color = toneColor(sig.tone);
                  const textW = [...sig.label].reduce(
                    (sum, ch) => sum + (ch.charCodeAt(0) > 127 ? 9.6 : 5.8),
                    0
                  );
                  const w = Math.max(58, Math.ceil(textW + 20));
                  return (
                    <g
                      id={sig.id}
                      key={sig.id}
                      filter="url(#pl-pkt-shadow)"
                      style={{ opacity: 0, pointerEvents: 'none' }}
                    >
                      <rect
                        x={-w / 2}
                        y={-11.5}
                        width={w}
                        height={23}
                        rx={11.5}
                        fill="var(--pl-surface)"
                        stroke={color}
                        strokeWidth={1.4}
                      />
                      <text
                        x={0}
                        y={3.4}
                        textAnchor="middle"
                        fill={color}
                        fontSize={8.8}
                        fontWeight={700}
                      >
                        {sig.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>

            <FloatingLens
              title={spec.lensTitle}
              badge={
                <span
                  className={
                    snap.lensTone === 'blue' ? 'pl-yaml-badge pl-yaml-badge--blue' : 'pl-yaml-badge'
                  }
                >
                  {snap.lensBadge}
                </span>
              }
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel={spec.lensTitle}
              defaultWidth={344}
            >
              {snap.lensLines.map((line, i) => (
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
            { id: spec.companion.id, label: spec.companion.label },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            safeStep < frames.length - 1
              ? `继续第 ${safeStep + 2} 步`
              : scenarioIdx < spec.scenarios.length - 1
                ? `查看下一场景：${spec.scenarios[scenarioIdx + 1].label}`
                : spec.nextLabel
          }
          onPrimaryCta={() => {
            if (safeStep < frames.length - 1) goToStep(safeStep + 1);
            else if (scenarioIdx < spec.scenarios.length - 1) selectScenario(scenarioIdx + 1);
            else window.location.href = withBase(spec.nextHref);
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
                {snap.telemetry.map((cell) => (
                  <div key={cell.label} className="pl-tel-cell">
                    <div className="pl-tel-label">{cell.label}</div>
                    <div
                      className="pl-tel-val"
                      style={{ color: cell.tone ? toneColor(cell.tone) : 'var(--pl-ink)' }}
                    >
                      {cell.value}
                    </div>
                  </div>
                ))}
              </div>
              <div className="pl-formula-card">{frame.formula}</div>
              <QuickQuiz quiz={spec.quiz} />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="pl-step-eyebrow">{spec.companion.eyebrow}</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  {spec.companion.title}
                </h2>
                <p className="pl-inspector-desc" style={{ fontSize: 13 }}>
                  {spec.companion.desc}
                </p>
              </div>
              {spec.companion.cards.map((card) => (
                <div
                  key={card.title}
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
                      {card.title}
                    </span>
                    {card.badge ? (
                      <span
                        style={{
                          fontSize: 11.2,
                          fontWeight: 640,
                          color: card.badgeTone ? toneColor(card.badgeTone) : 'var(--pl-blue)',
                        }}
                      >
                        {card.badge}
                      </span>
                    ) : null}
                  </div>
                  {card.lines.map((line) => (
                    <div
                      key={line.label}
                      style={{
                        fontSize: 12,
                        lineHeight: 1.55,
                        color: line.tone ? toneColor(line.tone) : 'var(--pl-ink-secondary)',
                      }}
                    >
                      {line.label}：{line.text}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </InspectorSheet>
      </div>

      <TimelineDock
        keyframes={keyframes}
        currentStep={safeStep}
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
