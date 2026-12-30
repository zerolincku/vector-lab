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

type FuncId = 'quad' | 'wavePos' | 'signed';
type MethodId = 'left' | 'right' | 'mid' | 'trap';

interface IntSpec {
  id: FuncId;
  label: string;
  fn: (x: number) => number;
  F: (x: number) => number;
  yDomain: [number, number];
  FDomain: [number, number];
}

const INT_FUNCS: Record<FuncId, IntSpec> = {
  quad: {
    id: 'quad',
    label: '0.12x² + 0.6',
    fn: (x) => 0.12 * x * x + 0.6,
    F: (x) => 0.04 * x * x * x + 0.6 * x,
    yDomain: [-0.6, 3.6],
    FDomain: [-0.6, 9.0],
  },
  wavePos: {
    id: 'wavePos',
    label: 'sin(x) + 1.25',
    fn: (x) => Math.sin(x) + 1.25,
    F: (x) => -Math.cos(x) + 1.25 * x + 1,
    yDomain: [-0.6, 2.8],
    FDomain: [-0.6, 7.2],
  },
  signed: {
    id: 'signed',
    label: 'sin(1.2x)',
    fn: (x) => Math.sin(1.2 * x),
    F: (x) => (1 - Math.cos(1.2 * x)) / 1.2,
    yDomain: [-1.35, 1.45],
    FDomain: [-0.5, 2.1],
  },
};

const METHOD_LABEL: Record<MethodId, string> = {
  left: '左端点',
  right: '右端点',
  mid: '中点',
  trap: '梯形',
};

const STEPS: Array<KeyframeItem & { tag: string; title: string; desc: string }> = [
  {
    id: 'i-1',
    shortLabel: '粗略矩形',
    tag: '矩形近似',
    title: '用 4 个粗矩形近似曲边面积',
    desc: '先把区间 [a, b] 切成 n = 4 份，矩形顶端明显留有锯齿空隙，误差较大。',
  },
  {
    id: 'i-2',
    shortLabel: '中点法',
    tag: '精度对比',
    title: '切换中点法：误差瞬间骤降',
    desc: '中点法与梯形法则能让多余和缺失的部分互相抵消，只用同样份数误差小一个数量级。',
  },
  {
    id: 'i-3',
    shortLabel: '正负面积',
    tag: '净累积量',
    title: '积分算的是带正负号的净累积',
    desc: '切换到 sin(1.2x)：x 轴上方为绿色正面积，下方为红色负面积，二者会相互抵消。',
  },
  {
    id: 'i-4',
    shortLabel: '无限细分',
    tag: '细分逼近',
    title: '无限细分，阶梯融化成平滑面积',
    desc: '随着 n 逼近无穷大，Δx 趋近 0，黎曼和极限收敛为精确的定积分 ∫ₐᵇ f(x)dx。',
  },
  {
    id: 'i-5',
    shortLabel: '基本定理',
    tag: '微积分桥梁',
    title: "微分与积分合一：F'(x) = f(x)",
    desc: '拖动 x 轴端点 b，观察下方紫色累积函数上的琥珀短切线：斜率永远等于 f(b)。',
  },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function RiemannMonograph() {
  const [funcId, setFuncId] = useState<FuncId>('quad');
  const [method, setMethod] = useState<MethodId>('left');
  const [n, setN] = useState<number>(4);
  const [a, setA] = useState<number>(0.4);
  const [b, setB] = useState<number>(4.2);
  const [step, setStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [inspectorTab, setInspectorTab] = useState('story');
  const rafRef = useRef<number | null>(null);

  const spec = INT_FUNCS[funcId];
  const cur = STEPS[step] ?? STEPS[0];
  const low = Math.min(a, b);
  const high = Math.max(a, b);
  const dx = Math.max(0.05, high - low) / n;

  const stopAnim = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };
  useEffect(() => stopAnim, []);

  const animateNTo = (target: number, baseMs = 2400) => {
    stopAnim();
    const duration = baseMs / toTimeScale(speed);
    const start = n;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 2.5);
      setN(Math.max(2, Math.round(start + (target - start) * eased)));
      if (p < 1) rafRef.current = window.requestAnimationFrame(tick);
      else rafRef.current = null;
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const goStep = (idx: number) => {
    setStep(idx);
    if (idx === 0) {
      setFuncId('quad');
      setMethod('left');
      animateNTo(4, 1400);
    }
    if (idx === 1) {
      setFuncId('quad');
      setMethod('mid');
      animateNTo(6, 1400);
    }
    if (idx === 2) {
      setFuncId('signed');
      setMethod('mid');
      animateNTo(14, 1600);
    }
    if (idx === 3) {
      setFuncId('quad');
      setMethod('trap');
      animateNTo(80, 2200);
    }
    if (idx === 4) {
      setFuncId('signed');
      setMethod('mid');
      animateNTo(36, 1800);
    }
  };

  const { shapes, approxArea, exactArea } = useMemo(() => {
    const rects: Array<{ pts: [number, number][]; positive: boolean }> = [];
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const xL = low + i * dx;
      const xR = xL + dx;
      if (method === 'trap') {
        const yL = spec.fn(xL);
        const yR = spec.fn(xR);
        sum += ((yL + yR) / 2) * dx;
        rects.push({
          pts: [
            [xL, 0],
            [xL, yL],
            [xR, yR],
            [xR, 0],
          ],
          positive: yL + yR >= 0,
        });
      } else {
        const sx = method === 'left' ? xL : method === 'right' ? xR : (xL + xR) / 2;
        const h = spec.fn(sx);
        sum += h * dx;
        rects.push({
          pts: [
            [xL, 0],
            [xL, h],
            [xR, h],
            [xR, 0],
          ],
          positive: h >= 0,
        });
      }
    }
    return { shapes: rects, approxArea: sum, exactArea: spec.F(high) - spec.F(low) };
  }, [n, low, high, dx, method, spec]);

  const absError = Math.abs(approxArea - exactArea);
  const errorPct = Math.min(100, (absError / Math.max(0.45, Math.abs(exactArea))) * 100);
  const fbHeight = spec.fn(high);

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="02 · 定积分与基本定理"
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
                stopAnim();
                setFuncId('quad');
                setMethod('left');
                setN(4);
                setA(0.4);
                setB(4.2);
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
        <section className="pl-canvas-card" aria-label="定积分黎曼和交互画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="pl-seg">
                {(Object.keys(INT_FUNCS) as FuncId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="pl-seg-btn"
                    data-active={funcId === id}
                    onClick={() => setFuncId(id)}
                    style={{ fontFamily: 'var(--pl-font-mono)', fontSize: 11.2 }}
                  >
                    {INT_FUNCS[id].label}
                  </button>
                ))}
              </div>
              <div className="pl-seg">
                {(Object.keys(METHOD_LABEL) as MethodId[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="pl-seg-btn"
                    data-active={method === m}
                    onClick={() => setMethod(m)}
                  >
                    {METHOD_LABEL[m]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="pl-btn pl-btn--blue"
              style={{ height: 32, padding: '0 12px', fontSize: 12 }}
              onClick={() => {
                setN(2);
                window.setTimeout(() => animateNTo(90, 3200), 40);
              }}
            >
              <Sparkles size={13} />
              自动细分 n → 90
            </button>
          </div>

          <div className="pl-math-studio-body">
            <div className="pl-math-studio-plot pl-math-studio-plot--main">
              <Mafs
                height={340}
                viewBox={{ x: [-0.5, 5.2], y: spec.yDomain }}
                preserveAspectRatio={false}
                pan={false}
                zoom={false}
              >
                <Coordinates.Cartesian
                  subdivisions={false}
                  xAxis={{ labels: (v) => (v % 1 === 0 ? String(v) : '') }}
                />
                {shapes.map((s, idx) => (
                  <Polygon
                    key={`${n}-${method}-${idx}`}
                    points={s.pts}
                    color={s.positive ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                    fillOpacity={n > 35 ? 0.28 : 0.18}
                    strokeOpacity={n > 45 ? 0.22 : 0.65}
                    weight={n > 45 ? 0.6 : 1.1}
                  />
                ))}
                <Plot.OfX y={spec.fn} color="var(--pl-curve-ink)" weight={2.35} />
                <Line.Segment
                  point1={[low, 0]}
                  point2={[low, spec.fn(low)]}
                  color="var(--pl-blue)"
                  style="dashed"
                  weight={1.4}
                />
                <Line.Segment
                  point1={[high, 0]}
                  point2={[high, fbHeight]}
                  color="var(--pl-violet)"
                  style="dashed"
                  weight={1.5}
                />
                <Text
                  x={low}
                  y={-0.3}
                  size={11.5}
                  color="var(--pl-blue)"
                >{`a=${low.toFixed(1)}`}</Text>
                <Text
                  x={high}
                  y={-0.3}
                  size={11.5}
                  color="var(--pl-violet)"
                >{`b=${high.toFixed(1)}`}</Text>
                <MovablePoint
                  point={[a, 0]}
                  color="var(--pl-blue)"
                  constrain={([nx]) => [clamp(nx, -0.2, 4.8), 0]}
                  onMove={([nx]) => setA(Number(nx.toFixed(2)))}
                />
                <MovablePoint
                  point={[b, 0]}
                  color="var(--pl-violet)"
                  constrain={([nx]) => [clamp(nx, -0.2, 4.8), 0]}
                  onMove={([nx]) => setB(Number(nx.toFixed(2)))}
                />
              </Mafs>
            </div>

            <div className="pl-math-studio-plot pl-math-studio-plot--sub">
              <div className="pl-substrip-head" style={{ borderTop: 'none' }}>
                <span>
                  累积面积函数：F(x) = ∫ₐˣ f(t) dt（斜率 F&apos;(b) = f(b) = {fbHeight.toFixed(2)}）
                </span>
                <span style={{ color: 'var(--pl-violet)', fontWeight: 620 }}>
                  F(b) = {exactArea.toFixed(3)}
                </span>
              </div>
              <div style={{ flex: 1, minHeight: 0 }}>
                <Mafs
                  height={152}
                  viewBox={{ x: [-0.5, 5.2], y: spec.FDomain }}
                  preserveAspectRatio={false}
                  pan={false}
                  zoom={false}
                >
                  <Coordinates.Cartesian
                    subdivisions={false}
                    xAxis={{ labels: (v) => (v % 1 === 0 ? String(v) : '') }}
                    yAxis={{ labels: (v) => (v % 2 === 0 ? String(v) : '') }}
                  />
                  <Plot.OfX
                    y={(x) => spec.F(x) - spec.F(low)}
                    domain={[low, high]}
                    color="var(--pl-violet)"
                    weight={2.4}
                  />
                  <Line.Segment
                    point1={[high - 0.35, exactArea - 0.35 * fbHeight]}
                    point2={[high + 0.35, exactArea + 0.35 * fbHeight]}
                    color="var(--pl-amber)"
                    weight={2.1}
                  />
                  <Line.Segment
                    point1={[high, 0]}
                    point2={[high, exactArea]}
                    color="var(--pl-violet)"
                    style="dashed"
                    weight={1.15}
                  />
                  <MovablePoint
                    point={[high, exactArea]}
                    color="var(--pl-violet)"
                    constrain={([nx]) => {
                      const c = clamp(nx, low + 0.1, 4.8);
                      return [c, spec.F(c) - spec.F(low)];
                    }}
                    onMove={([nx]) => {
                      if (b >= a) setB(Number(nx.toFixed(2)));
                      else setA(Number(nx.toFixed(2)));
                    }}
                  />
                  <Text
                    x={high > 3.7 ? high - 0.62 : high + 0.62}
                    y={exactArea + (fbHeight >= 0 ? -0.35 : 0.35)}
                    size={11}
                    color="var(--pl-amber)"
                  >{`斜率=${fbHeight.toFixed(2)}`}</Text>
                </Mafs>
              </div>
            </div>

            <div className="pl-math-bottom-strip">
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 180 }}
              >
                <span
                  style={{
                    fontFamily: 'var(--pl-font-mono)',
                    fontSize: 10.5,
                    color: 'var(--pl-ink-muted)',
                  }}
                >
                  误差收敛
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 999,
                    background: 'var(--pl-border-strong)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.max(0.8, errorPct)}%`,
                      borderRadius: 999,
                      background:
                        absError < 0.02
                          ? 'var(--pl-sage)'
                          : absError < 0.15
                            ? 'var(--pl-amber)'
                            : 'var(--pl-coral)',
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
                <span
                  style={{ fontFamily: 'var(--pl-font-mono)', fontSize: 11, minWidth: '3.2em' }}
                >
                  {absError.toFixed(3)}
                </span>
              </div>
              <label className="pl-slider-wrap">
                <span>分段 n</span>
                <input
                  type="range"
                  min={2}
                  max={100}
                  step={1}
                  value={n}
                  onChange={(e) => {
                    stopAnim();
                    setN(Number(e.target.value));
                  }}
                  className="pl-slider"
                  style={{ width: 120 }}
                />
                <span
                  style={{ fontFamily: 'var(--pl-font-mono)', fontWeight: 620, minWidth: '2.2em' }}
                >
                  {n}
                </span>
              </label>
            </div>
          </div>
        </section>

        <InspectorSheet
          tabs={[
            { id: 'story', label: '讲解' },
            { id: 'compare', label: '精度对比' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={step < STEPS.length - 1 ? `继续第 ${step + 2} 步` : '返回微积分目录'}
          onPrimaryCta={() => {
            if (step < STEPS.length - 1) goStep(step + 1);
            else window.location.href = withBase('/calculus/');
          }}
        >
          {inspectorTab === 'story' ? (
            <>
              <div>
                <div className="pl-step-eyebrow pl-step-eyebrow--sage">
                  第 {step + 1} / {STEPS.length} 步 · {cur.tag}
                </div>
                <h2 className="pl-inspector-title">{cur.title}</h2>
                <p className="pl-inspector-desc">{cur.desc}</p>
              </div>

              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">近似面积</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-sage)' }}>
                    {approxArea.toFixed(3)}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">精确面积</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-violet)' }}>
                    {exactArea.toFixed(3)}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">当前误差</div>
                  <div
                    className="pl-tel-val"
                    style={{ color: absError < 0.02 ? 'var(--pl-sage)' : 'var(--pl-coral)' }}
                  >
                    {absError.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="pl-eq-display" style={{ marginTop: 0 }}>
                <strong style={{ color: 'var(--pl-violet)' }}>F&apos;(x)</strong> = f(x) · ∫
                <sub>a</sub>
                <sup>b</sup> f(x)dx = F(b) − F(a)
              </div>

              <QuickQuiz
                quiz={{
                  id: 'riemann-quiz',
                  question: 'x 轴下方的函数区域对定积分贡献是？',
                  options: ['正值（算总面积）', '负值（算净累积）'],
                  correctIndex: 1,
                  explanation:
                    '定积分计算的是带正负号的净累积量，x 轴下方红色矩形会抵消上方绿色矩形。',
                }}
              />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="pl-step-eyebrow pl-step-eyebrow--sage">方法对比</div>
              <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                相同 n = {n} 切换体验
              </h2>
              {(['left', 'right', 'mid', 'trap'] as MethodId[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className="pl-btn"
                  data-active={method === m}
                  style={{
                    justifyContent: 'space-between',
                    borderColor: method === m ? 'var(--pl-blue)' : undefined,
                  }}
                  onClick={() => setMethod(m)}
                >
                  <span>{METHOD_LABEL[m]}法</span>
                  <span
                    style={{
                      fontFamily: 'var(--pl-font-mono)',
                      fontSize: 11,
                      color: method === m ? 'var(--pl-blue)' : 'var(--pl-ink-muted)',
                    }}
                  >
                    {method === m ? '当前使用' : '切换'}
                  </span>
                </button>
              ))}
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
