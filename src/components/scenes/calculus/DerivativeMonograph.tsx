import { useEffect, useMemo, useRef, useState } from 'react';
import { Coordinates, Line, Mafs, MovablePoint, Plot, Polygon, Text } from 'mafs';
import { RotateCcw, Sparkles } from 'lucide-react';
import { StudioTopBar } from '@/components/studio/StudioTopBar';
import {
  TimelineDock,
  toTimeScale,
  type KeyframeItem,
  type PlaybackSpeed,
} from '@/components/studio/TimelineDock';
import { InspectorSheet, QuickQuiz } from '@/components/studio/InspectorSheet';
import { withBase } from '@/lib/url';

type FuncId = 'cubic' | 'quad' | 'wave';

interface FuncSpec {
  id: FuncId;
  label: string;
  formula: string;
  dFormula: string;
  fn: (x: number) => number;
  dfn: (x: number) => number;
  defaultX0: number;
  yDomain: [number, number];
  dyDomain: [number, number];
}

const FUNCTIONS: Record<FuncId, FuncSpec> = {
  cubic: {
    id: 'cubic',
    label: '0.25x³ − x',
    formula: 'f(x) = 0.25x³ − x',
    dFormula: "f'(x) = 0.75x² − 1",
    fn: (x) => 0.25 * x * x * x - x,
    dfn: (x) => 0.75 * x * x - 1,
    defaultX0: 1.0,
    yDomain: [-2.2, 2.8],
    dyDomain: [-1.8, 3.8],
  },
  quad: {
    id: 'quad',
    label: '0.5x² − 1',
    formula: 'f(x) = 0.5x² − 1',
    dFormula: "f'(x) = x",
    fn: (x) => 0.5 * x * x - 1,
    dfn: (x) => x,
    defaultX0: 1.0,
    yDomain: [-1.8, 3.4],
    dyDomain: [-3.0, 3.0],
  },
  wave: {
    id: 'wave',
    label: 'sin(x) + 0.35x',
    formula: 'f(x) = sin(x) + 0.35x',
    dFormula: "f'(x) = cos(x) + 0.35",
    fn: (x) => Math.sin(x) + 0.35 * x,
    dfn: (x) => Math.cos(x) + 0.35,
    defaultX0: 0.4,
    yDomain: [-2.2, 2.6],
    dyDomain: [-1.2, 2.0],
  },
};

const STEPS: Array<
  KeyframeItem & { tag: string; title: string; targetDx: number; targetX0?: number; desc: string }
> = [
  {
    id: 'd-1',
    shortLabel: '割线',
    tag: '平均变化率',
    title: '两点之间的割线斜率',
    targetDx: 1.6,
    targetX0: 1.0,
    desc: '先在切点 P 右侧隔出一段宽度 Δx 取点 Q。琥珀色割线代表这段区间里的平均快慢。',
  },
  {
    id: 'd-2',
    shortLabel: '缩小区间',
    tag: '拉近增量',
    title: '将 Δx 缩减一半',
    targetDx: 0.75,
    desc: "把 Q 沿着曲线向 P 拉近：留意下方联动图里的橙色菱形，它正在靠近蓝色导数曲线 f'(x)。",
  },
  {
    id: 'd-3',
    shortLabel: '局部变直',
    tag: '局部线性化',
    title: 'Δx = 0.22，微观开始变直',
    targetDx: 0.22,
    desc: '观察画布右上角的 20× 光学放大镜，曲率正在被抹平，割线与切线已经肉眼难分。',
  },
  {
    id: 'd-4',
    shortLabel: '极限重合',
    tag: 'Δx 趋近 0',
    title: '极限重合：割线即切线',
    targetDx: 0.015,
    desc: "误差已缩小到千分之一以下。虽然 Δx 与 Δy 同时趋近 0，但比值稳稳收敛至 f'(x₀)。",
  },
  {
    id: 'd-5',
    shortLabel: '极值点',
    tag: '极值与梯度',
    title: "波谷极值点：切线水平 (f'=0)",
    targetDx: 0.015,
    targetX0: 1.1547,
    desc: '切线变平的瞬间，下方导数曲线恰好穿过 0，这就是机器学习梯度下降寻找最优解的几何来源。',
  },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function OpticalLoupe({
  spec,
  x0,
  y0,
  secantSlope,
  exactSlope,
}: {
  spec: FuncSpec;
  x0: number;
  y0: number;
  secantSlope: number;
  exactSlope: number;
}) {
  const halfX = 0.22;
  const halfY = 0.175;
  const steps = 28;
  const curvePts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = -halfX + (2 * halfX * i) / steps;
    const x = x0 + t;
    const y = spec.fn(x) - y0;
    const sx = ((t + halfX) / (2 * halfX)) * 126;
    const sy = ((halfY - y) / (2 * halfY)) * 96;
    curvePts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
  }
  const mapPt = (tx: number, ty: number) => [
    ((tx + halfX) / (2 * halfX)) * 126,
    ((halfY - ty) / (2 * halfY)) * 96,
  ];
  const [t1x, t1y] = mapPt(-halfX, -halfX * exactSlope);
  const [t2x, t2y] = mapPt(halfX, halfX * exactSlope);
  const [s1x, s1y] = mapPt(-halfX, -halfX * secantSlope);
  const [s2x, s2y] = mapPt(halfX, halfX * secantSlope);

  return (
    <div className="pl-loupe" aria-label="P 点 20 倍光学放大镜">
      <div className="pl-loupe-head">
        <span>局部线性化</span>
        <span style={{ color: 'var(--pl-blue)' }}>20×</span>
      </div>
      <svg
        width={126}
        height={96}
        viewBox="0 0 126 96"
        style={{
          display: 'block',
          borderRadius: 7,
          background: 'var(--pl-surface-soft)',
          border: '1px solid var(--pl-border)',
        }}
      >
        <line x1={0} y1={48} x2={126} y2={48} stroke="var(--pl-border-strong)" strokeWidth={0.9} />
        <line x1={63} y1={0} x2={63} y2={96} stroke="var(--pl-border-strong)" strokeWidth={0.9} />
        <line
          x1={t1x}
          y1={t1y}
          x2={t2x}
          y2={t2y}
          stroke="var(--pl-blue)"
          strokeWidth={1.8}
          strokeDasharray="4 3"
        />
        <line
          x1={s1x}
          y1={s1y}
          x2={s2x}
          y2={s2y}
          stroke="var(--pl-amber)"
          strokeWidth={1.6}
          strokeOpacity={0.9}
        />
        <path d={curvePts.join(' ')} fill="none" stroke="var(--pl-curve-ink)" strokeWidth={2.2} />
        <circle
          cx={63}
          cy={48}
          r={4.2}
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth={2.2}
        />
      </svg>
    </div>
  );
}

export function DerivativeMonograph() {
  const [funcId, setFuncId] = useState<FuncId>('cubic');
  const [x0, setX0] = useState<number>(1.0);
  const [dx, setDx] = useState<number>(1.6);
  const [step, setStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');
  const rafRef = useRef<number | null>(null);

  const spec = FUNCTIONS[funcId];
  const cur = STEPS[step] ?? STEPS[0];
  const y0 = spec.fn(x0);
  const x1 = clamp(x0 + dx, -3.4, 3.4);
  const effDx = Math.abs(x1 - x0) < 0.004 ? (x0 > 2.5 ? -0.004 : 0.004) : x1 - x0;
  const y1 = spec.fn(x0 + effDx);
  const dy = y1 - y0;
  const secantSlope = dy / effDx;
  const exactSlope = spec.dfn(x0);
  const error = Math.abs(secantSlope - exactSlope);

  const stopShrink = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };
  useEffect(() => stopShrink, []);

  const animateDxTo = (target: number, baseMs = 2000) => {
    stopShrink();
    const duration = baseMs / toTimeScale(speed);
    const start = dx;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDx(Number((start + (target - start) * eased).toFixed(4)));
      if (p < 1) rafRef.current = window.requestAnimationFrame(tick);
      else rafRef.current = null;
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const goStep = (idx: number) => {
    setStep(idx);
    const t = STEPS[idx];
    if (!t) return;
    if (t.targetX0 !== undefined) {
      setFuncId('cubic');
      setX0(t.targetX0);
    }
    animateDxTo(t.targetDx, 1800);
  };

  const triPoints = useMemo<[number, number][]>(
    () => [
      [x0, y0],
      [x0 + effDx, y0],
      [x0 + effDx, y1],
    ],
    [x0, y0, effDx, y1]
  );

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="01 · 导数的本质"
        backHref={withBase('/calculus/')}
        backLabel="微积分"
        totalSteps={STEPS.length}
        currentStep={step}
        onStepJump={goStep}
        rightSlot={
          <>
            <span className="pl-chip">{speed}x</span>
            <button
              type="button"
              className="pl-btn"
              style={{ height: 30, padding: '0 10px', fontSize: 12 }}
              onClick={() => {
                stopShrink();
                setFuncId('cubic');
                setX0(1.0);
                setDx(1.6);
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
        <section className="pl-canvas-card" aria-label="导数双坐标系交互画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pl-status-pill" data-tone={error < 0.05 ? 'sage' : 'blue'}>
                <span className="pl-status-dot" />
                {error < 0.05 ? '已收敛至切线' : '拖动 P 或 Q 探索'}
              </span>
              <div className="pl-seg">
                {(Object.keys(FUNCTIONS) as FuncId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="pl-seg-btn"
                    data-active={funcId === id}
                    onClick={() => {
                      stopShrink();
                      setFuncId(id);
                      setX0(FUNCTIONS[id].defaultX0);
                    }}
                    style={{ fontFamily: 'var(--pl-font-mono)', fontSize: 11.5 }}
                  >
                    {FUNCTIONS[id].label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="pl-btn pl-btn--blue"
              style={{ height: 32, padding: '0 12px', fontSize: 12 }}
              onClick={() => {
                setDx(1.8);
                window.setTimeout(() => animateDxTo(0.01, 2800), 40);
              }}
            >
              <Sparkles size={13} />
              逼近 Δx → 0
            </button>
          </div>

          <div className="pl-math-studio-body">
            <div className="pl-math-studio-plot pl-math-studio-plot--main">
              <Mafs
                height={340}
                viewBox={{ x: [-3.4, 3.4], y: spec.yDomain }}
                preserveAspectRatio={false}
                pan={false}
                zoom={false}
              >
                <Coordinates.Cartesian
                  subdivisions={false}
                  xAxis={{ labels: (n) => (n % 1 === 0 ? String(n) : '') }}
                />
                <Plot.OfX y={spec.fn} color="var(--pl-curve-ink)" weight={2.35} />
                <Plot.OfX
                  y={(x) => y0 + exactSlope * (x - x0)}
                  color="var(--pl-blue)"
                  weight={2.1}
                  style="dashed"
                  opacity={0.9}
                />
                <Plot.OfX
                  y={(x) => y0 + secantSlope * (x - x0)}
                  color="var(--pl-amber)"
                  weight={2.15}
                  opacity={0.92}
                />
                <Polygon
                  points={triPoints}
                  color="var(--pl-amber)"
                  fillOpacity={0.12}
                  strokeOpacity={0.35}
                  weight={1}
                />
                <Line.Segment
                  point1={[x0, y0]}
                  point2={[x0 + effDx, y0]}
                  color="var(--pl-amber)"
                  weight={1.9}
                />
                <Line.Segment
                  point1={[x0 + effDx, y0]}
                  point2={[x0 + effDx, y1]}
                  color="var(--pl-sage)"
                  weight={1.9}
                />
                {Math.abs(effDx) > 0.35 && (
                  <>
                    <Text
                      x={x0 + effDx / 2}
                      y={y0 + (dy >= 0 ? -0.3 : 0.3)}
                      size={11.5}
                      color="var(--pl-amber)"
                    >{`Δx=${effDx.toFixed(2)}`}</Text>
                    <Text
                      x={x0 + effDx + (effDx >= 0 ? 0.56 : -0.56)}
                      y={(y0 + y1) / 2}
                      size={11.5}
                      color="var(--pl-sage)"
                    >{`Δy=${dy.toFixed(2)}`}</Text>
                  </>
                )}
                <Text x={x0 - 0.16} y={y0 + 0.35} size={12.5} color="var(--pl-blue)">
                  P
                </Text>
                <MovablePoint
                  point={[x0 + effDx, y1]}
                  color="var(--pl-amber)"
                  constrain={([nx]) => {
                    const c = clamp(nx, -3.2, 3.2);
                    return [c, spec.fn(c)];
                  }}
                  onMove={([nx]) => {
                    stopShrink();
                    setDx(clamp(Number((nx - x0).toFixed(3)), -2.4, 2.4));
                  }}
                />
                <MovablePoint
                  point={[x0, y0]}
                  color="var(--pl-blue)"
                  constrain={([nx]) => {
                    const c = clamp(nx, -2.6, 2.6);
                    return [c, spec.fn(c)];
                  }}
                  onMove={([nx]) => setX0(Number(nx.toFixed(2)))}
                />
              </Mafs>
              <OpticalLoupe
                spec={spec}
                x0={x0}
                y0={y0}
                secantSlope={secantSlope}
                exactSlope={exactSlope}
              />
            </div>

            <div className="pl-math-studio-plot pl-math-studio-plot--sub">
              <div className="pl-substrip-head" style={{ borderTop: 'none' }}>
                <span>联动导函数：{spec.dFormula}</span>
                <span style={{ color: 'var(--pl-blue)', fontWeight: 620 }}>
                  f&apos;({x0.toFixed(2)}) = {exactSlope.toFixed(3)}
                </span>
              </div>
              <div style={{ flex: 1, minHeight: 0 }}>
                <Mafs
                  height={152}
                  viewBox={{ x: [-3.4, 3.4], y: spec.dyDomain }}
                  preserveAspectRatio={false}
                  pan={false}
                  zoom={false}
                >
                  <Coordinates.Cartesian
                    subdivisions={false}
                    xAxis={{ labels: (n) => (n % 1 === 0 ? String(n) : '') }}
                    yAxis={{ labels: (n) => (n % 2 === 0 ? String(n) : '') }}
                  />
                  <Plot.OfX y={spec.dfn} color="var(--pl-blue)" weight={2.3} />
                  <Line.Segment
                    point1={[x0, spec.dyDomain[0]]}
                    point2={[x0, spec.dyDomain[1]]}
                    color="var(--pl-border-strong)"
                    style="dashed"
                    weight={1.1}
                  />
                  <Line.Segment
                    point1={[x0, exactSlope]}
                    point2={[x0, secantSlope]}
                    color="var(--pl-coral)"
                    weight={1.8}
                    opacity={0.68}
                  />
                  <Polygon
                    points={[
                      [x0 - 0.08, secantSlope],
                      [x0, secantSlope + 0.14],
                      [x0 + 0.08, secantSlope],
                      [x0, secantSlope - 0.14],
                    ]}
                    color="var(--pl-amber)"
                    fillOpacity={0.95}
                    strokeOpacity={1}
                    weight={1}
                  />
                  <MovablePoint
                    point={[x0, exactSlope]}
                    color="var(--pl-blue)"
                    onMove={([nx]) => setX0(clamp(Number(nx.toFixed(2)), -2.6, 2.6))}
                  />
                  <Text
                    x={x0 > 1.6 ? x0 - 0.85 : x0 + 0.85}
                    y={exactSlope + (secantSlope >= exactSlope ? -0.68 : 0.68)}
                    size={11}
                    color="var(--pl-blue)"
                  >{`f'=${exactSlope.toFixed(2)}`}</Text>
                </Mafs>
              </div>
            </div>

            <div className="pl-math-bottom-strip">
              <div className="pl-readout-bar">
                <span className="pl-readout-item">
                  Δy/Δx{' '}
                  <strong style={{ color: 'var(--pl-amber)' }}>{secantSlope.toFixed(3)}</strong>
                </span>
                <span className="pl-readout-item">
                  f&apos;(x₀){' '}
                  <strong style={{ color: 'var(--pl-blue)' }}>{exactSlope.toFixed(3)}</strong>
                </span>
                <span className="pl-readout-item">
                  |error|{' '}
                  <strong style={{ color: error < 0.05 ? 'var(--pl-sage)' : 'var(--pl-coral)' }}>
                    {error.toFixed(3)}
                  </strong>
                </span>
              </div>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <label className="pl-slider-wrap">
                  <span>x₀</span>
                  <input
                    type="range"
                    min={-2.6}
                    max={2.6}
                    step={0.05}
                    value={x0}
                    onChange={(e) => setX0(Number(e.target.value))}
                    className="pl-slider"
                    style={{ width: 96 }}
                  />
                </label>
                <label className="pl-slider-wrap">
                  <span>Δx</span>
                  <input
                    type="range"
                    min={-2}
                    max={2}
                    step={0.01}
                    value={dx}
                    onChange={(e) => {
                      stopShrink();
                      setDx(Number(e.target.value));
                    }}
                    className="pl-slider"
                    style={{ width: 108 }}
                  />
                  <span style={{ fontFamily: 'var(--pl-font-mono)', minWidth: '2.6em' }}>
                    {effDx.toFixed(2)}
                  </span>
                </label>
              </div>
            </div>
          </div>
        </section>

        <InspectorSheet
          tabs={[
            { id: 'story', label: '讲解' },
            { id: 'presets', label: '经典点位' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            step < STEPS.length - 1 ? `继续第 ${step + 2} 步` : '进入第 02 节：定积分'
          }
          onPrimaryCta={() => {
            if (step < STEPS.length - 1) goStep(step + 1);
            else window.location.href = withBase('/calculus/02-riemann-integral/');
          }}
        >
          {inspectorTab === 'story' ? (
            <>
              <div>
                <div className="pl-step-eyebrow">
                  第 {step + 1} / {STEPS.length} 步 · {cur.tag}
                </div>
                <h2 className="pl-inspector-title">{cur.title}</h2>
                <p className="pl-inspector-desc">{cur.desc}</p>
                <p className="pl-inspector-desc" style={{ marginTop: 10, fontSize: 13 }}>
                  同色对照：<span className="pl-tok pl-tok--amber">Δx</span>
                  <span className="pl-tok pl-tok--blue">f&apos;(x₀)</span>
                  <span className="pl-tok pl-tok--coral">误差</span>
                  与左侧画布颜色一一对应。
                </p>
              </div>

              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">割线斜率</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-amber)' }}>
                    {secantSlope.toFixed(3)}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">切线斜率</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-blue)' }}>
                    {exactSlope.toFixed(3)}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">逼近误差</div>
                  <div
                    className="pl-tel-val"
                    style={{ color: error < 0.05 ? 'var(--pl-sage)' : 'var(--pl-coral)' }}
                  >
                    {error.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="pl-eq-display" style={{ marginTop: 0 }}>
                lim<sub style={{ color: 'var(--pl-amber)' }}>Δx→0</sub> [ f(x₀+
                <span style={{ color: 'var(--pl-amber)' }}>Δx</span>) − f(x₀) ] /{' '}
                <span style={{ color: 'var(--pl-amber)' }}>Δx</span> ={' '}
                <strong style={{ color: 'var(--pl-blue)' }}>f&apos;(x₀)</strong>
              </div>

              <QuickQuiz
                quiz={{
                  id: 'deriv-quiz',
                  question: '当 Δx 趋近 0 时，曲线上的局部极值点满足什么？',
                  options: ["f'(x₀) = 0", "f'(x₀) → ∞"],
                  correctIndex: 0,
                  explanation: "极值点（波峰/波谷）处的切线完全水平，因此斜率 f'(x₀) 等于 0。",
                }}
              />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="pl-step-eyebrow">快速定位</div>
              <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                一键跳转典型位置
              </h2>
              <button
                type="button"
                className="pl-btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  setFuncId('cubic');
                  setX0(-1.1547);
                  animateDxTo(0.01, 1600);
                }}
              >
                <span>波峰极大值点</span>
                <span style={{ fontFamily: 'var(--pl-font-mono)', color: 'var(--pl-blue)' }}>
                  f&apos; = 0
                </span>
              </button>
              <button
                type="button"
                className="pl-btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  setFuncId('cubic');
                  setX0(0);
                  animateDxTo(0.01, 1600);
                }}
              >
                <span>拐点（最陡下降）</span>
                <span style={{ fontFamily: 'var(--pl-font-mono)', color: 'var(--pl-amber)' }}>
                  f&apos; = -1
                </span>
              </button>
              <button
                type="button"
                className="pl-btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  setFuncId('cubic');
                  setX0(1.1547);
                  animateDxTo(0.01, 1600);
                }}
              >
                <span>波谷极小值点</span>
                <span style={{ fontFamily: 'var(--pl-font-mono)', color: 'var(--pl-sage)' }}>
                  f&apos; = 0
                </span>
              </button>
            </div>
          )}
        </InspectorSheet>
      </div>

      <TimelineDock
        keyframes={STEPS}
        currentStep={step}
        onStepChange={goStep}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        speed={speed}
        onSpeedChange={setSpeed}
        intervalMs={6400}
      />
    </div>
  );
}
