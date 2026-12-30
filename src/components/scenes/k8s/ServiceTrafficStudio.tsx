import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { RotateCcw, ShieldAlert, Zap } from 'lucide-react';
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

gsap.registerPlugin(MotionPathPlugin);

type ForwardingMode = 'iptables' | 'ipvs';
type TrafficMode = 'stream' | 'trace';

interface BackendPod {
  id: string;
  ip: string;
  node: string;
  ready: boolean;
}

const INITIAL_PODS: BackendPod[] = [
  { id: 'pod-a', ip: '10.244.1.11', node: 'Node-01', ready: true },
  { id: 'pod-b', ip: '10.244.1.12', node: 'Node-01', ready: true },
  { id: 'pod-c', ip: '10.244.2.15', node: 'Node-02', ready: true },
];

const FRAMES: Array<
  KeyframeItem & { tag: string; title: string; description: string; formula: string }
> = [
  {
    id: 'sv-1',
    shortLabel: '虚拟地址',
    tag: '核心问题',
    title: '为什么不能让客户端直连 Pod IP？',
    description:
      'Pod 就像随时会搬家的临时工，每次重启或发布都会换新 IP。Service 相当于公司前台固定不变的总机号（ClusterIP 10.96.42.10），屏蔽后端实例的变化。',
    formula: 'Client → my-api:80  (VIP: 10.96.42.10)',
  },
  {
    id: 'sv-2',
    shortLabel: '域名解析',
    tag: '域名查询',
    title: 'CoreDNS 将服务名解析成稳定 ClusterIP',
    description: '请求 my-api.default.svc 时，先走 UDP 53 查 CoreDNS，返回恒定不变的虚拟地址。',
    formula: 'UDP 53: my-api.default.svc → 10.96.42.10',
  },
  {
    id: 'sv-3',
    shortLabel: '健康名单',
    tag: '端点列表',
    title: 'EndpointSlice 只收录健康就绪的 Pod',
    description:
      '承接第 04 节：EndpointSlice 像一份实时更新的“值班花名册”，只保留 Readiness 探针通过的 Pod IP，没就绪或故障的实例立刻划掉。',
    formula: 'Endpoints = { pod ∈ Service | Ready == true }',
  },
  {
    id: 'sv-4',
    shortLabel: '地址改写',
    tag: '内核转发',
    title: 'kube-proxy 在内核态改写目标地址',
    description:
      '只有数据包抵达内核规则后，目标 IP 才从 10.96.42.10 被透明改写为健康 Pod 的真实地址；到达 Pod 瞬间 Hits 才会 +1。',
    formula: 'DST 10.96.42.10:80 → 10.244.x.y:8080',
  },
  {
    id: 'sv-5',
    shortLabel: '故障摘除',
    tag: '故障隔离',
    title: '点按任意 Pod：观察实时摘除与零中断切流',
    description:
      '直接点击画布右侧任意 Pod 卡片，或在顶部点击“摘除 pod-b”：名单划线、权重重算，后续请求立刻不再路由过去。',
    formula: 'Healthy 2/3 → Weight = 50% / 50% / 0%',
  },
];

const PATH_DEFS = {
  clientDns: 'M 156 196 C 182 196, 178 92, 206 92',
  clientSvc: 'M 156 222 L 206 222',
  svcProxy: 'M 380 222 L 434 222',
  proxyPodA: 'M 632 196 C 664 196, 662 100, 696 100',
  proxyPodB: 'M 632 222 L 696 222',
  proxyPodC: 'M 632 248 C 664 248, 662 344, 696 344',
};

export function ServiceTrafficStudio() {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [forwarding, setForwarding] = useState<ForwardingMode>('iptables');
  const [trafficMode, setTrafficMode] = useState<TrafficMode>('stream');
  const [qps, setQps] = useState(3);
  const [pods, setPods] = useState<BackendPod[]>(INITIAL_PODS);
  const [counts, setCounts] = useState<Record<string, number>>({
    'pod-a': 18,
    'pod-b': 17,
    'pod-c': 18,
  });
  const [lastHitPod, setLastHitPod] = useState<string | null>(null);
  const [packetStage, setPacketStage] = useState<'client' | 'dnat' | 'pod'>('client');
  const [inspectorTab, setInspectorTab] = useState('guide');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const frame = FRAMES[step] ?? FRAMES[0];
  const healthyPods = useMemo(() => pods.filter((p) => p.ready), [pods]);
  const weightPct = healthyPods.length > 0 ? Math.round(100 / healthyPods.length) : 0;
  const activeTarget = healthyPods.find((p) => p.id === lastHitPod) ?? healthyPods[0] ?? null;

  const togglePod = (id: string) => {
    setPods((prev) => prev.map((p) => (p.id === id ? { ...p, ready: !p.ready } : p)));
  };

  // 严格因果：数据包真正飞抵某个 Pod 的那一毫秒，才触发该 Pod 的 Hits +1 和发光脉冲！
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const durBase = trafficMode === 'trace' ? 4.2 : Math.max(1.8, 3.4 - qps * 0.2);

      if (step === 1) {
        const el = svg.querySelector<SVGGElement>('#dns-pkt');
        const p = svg.querySelector<SVGPathElement>('#clientDns');
        if (el && p) {
          gsap
            .timeline({ repeat: -1, repeatDelay: 0.7 })
            .fromTo(
              el,
              { opacity: 0 },
              {
                motionPath: { path: p, align: p, alignOrigin: [0.5, 0.5] },
                duration: 2.1,
                ease: 'power1.inOut',
              },
              0
            )
            .to(el, { opacity: 1, duration: 0.16 }, 0)
            .to(el, { opacity: 0, duration: 0.18 }, 1.92);
        }
      }

      if (step !== 2) {
        const elIn = svg.querySelector<SVGGElement>('#req-in');
        const pIn = svg.querySelector<SVGPathElement>('#clientSvc');
        const elD = svg.querySelector<SVGGElement>('#req-dnat');
        const pD = svg.querySelector<SVGPathElement>('#svcProxy');

        const loop = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
        if (elIn && pIn) {
          loop
            .call(() => setPacketStage('client'), [], 0)
            .fromTo(
              elIn,
              { opacity: 0 },
              {
                motionPath: { path: pIn, align: pIn, alignOrigin: [0.5, 0.5] },
                duration: durBase * 0.4,
                ease: 'power1.inOut',
              },
              0
            )
            .to(elIn, { opacity: 1, duration: 0.12 }, 0)
            .to(elIn, { opacity: 0, duration: 0.12 }, durBase * 0.34);
        }
        if (elD && pD) {
          loop
            .call(() => setPacketStage('dnat'), [], durBase * 0.38)
            .fromTo(
              elD,
              { opacity: 0 },
              {
                motionPath: { path: pD, align: pD, alignOrigin: [0.5, 0.5] },
                duration: durBase * 0.4,
                ease: 'power1.inOut',
              },
              durBase * 0.38
            )
            .to(elD, { opacity: 1, duration: 0.12 }, durBase * 0.38)
            .to(elD, { opacity: 0, duration: 0.12 }, durBase * 0.72);
        }
        loop.timeScale(toTimeScale(speed));
      }

      const pathMap: Record<string, string> = {
        'pod-a': 'proxyPodA',
        'pod-b': 'proxyPodB',
        'pod-c': 'proxyPodC',
      };
      healthyPods.forEach((pod, idx) => {
        const el = svg.querySelector<SVGGElement>(`#req-${pod.id}`);
        const p = svg.querySelector<SVGPathElement>(`#${pathMap[pod.id]}`);
        if (!el || !p) return;

        const tl = gsap.timeline({
          delay: (idx * durBase) / Math.max(1, healthyPods.length) + 0.15,
          repeat: -1,
          repeatDelay: 0.75,
        });
        tl.fromTo(
          el,
          { opacity: 0 },
          {
            motionPath: { path: p, align: p, alignOrigin: [0.5, 0.5] },
            duration: durBase * 0.72,
            ease: 'power1.inOut',
          },
          0
        )
          .to(el, { opacity: 1, duration: 0.12 }, 0)
          .to(el, { opacity: 0, duration: 0.12 }, durBase * 0.65)
          .call(
            () => {
              // 仅在信号真正抵达目标 Pod 时才更新计数器与闪烁反馈！
              setPacketStage('pod');
              setLastHitPod(pod.id);
              setCounts((prev) => ({ ...prev, [pod.id]: (prev[pod.id] ?? 0) + 1 }));
            },
            [],
            durBase * 0.72
          );
        tl.timeScale(toTimeScale(speed));
      });
    }, svg);

    return () => ctx.revert();
  }, [step, trafficMode, qps, speed, pods, healthyPods]);

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="11 · Service、DNS 与请求数据面"
        backHref={withBase('/kubernetes/')}
        backLabel="Kubernetes"
        totalSteps={FRAMES.length}
        currentStep={step}
        onStepJump={setStep}
        rightSlot={
          <>
            <span className="pl-chip">{speed}x</span>
            <button
              type="button"
              className="pl-btn"
              style={{ height: 30, padding: '0 10px', fontSize: 12 }}
              onClick={() => {
                setStep(0);
                setIsPlaying(false);
                setSpeed(1);
                setPods(INITIAL_PODS);
                setForwarding('iptables');
                setTrafficMode('stream');
                setQps(3);
              }}
            >
              <RotateCcw size={12} />
              重置
            </button>
          </>
        }
      />

      <div className="pl-studio-grid">
        <section className="pl-canvas-card" aria-label="Service 数据面交互画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className="pl-status-pill"
                data-tone={
                  healthyPods.length === pods.length
                    ? 'sage'
                    : healthyPods.length === 0
                      ? 'coral'
                      : 'amber'
                }
              >
                <span className="pl-status-dot" />
                健康节点 {healthyPods.length} / {pods.length}
              </span>
              <div className="pl-seg">
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={forwarding === 'iptables'}
                  onClick={() => setForwarding('iptables')}
                >
                  iptables 概率链
                </button>
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={forwarding === 'ipvs'}
                  onClick={() => setForwarding('ipvs')}
                >
                  IPVS 哈希表
                </button>
              </div>
            </div>

            {/* 流量控制 + 故障摘除统一放在画布顶部 HUD */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="pl-seg">
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={trafficMode === 'stream'}
                  onClick={() => setTrafficMode('stream')}
                >
                  并发流
                </button>
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={trafficMode === 'trace'}
                  onClick={() => setTrafficMode('trace')}
                >
                  追踪单包
                </button>
              </div>
              <label className="pl-slider-wrap">
                <Zap size={12} />
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={qps}
                  onChange={(e) => setQps(Number(e.target.value))}
                  className="pl-slider"
                  style={{ width: 82 }}
                />
              </label>
              <button
                type="button"
                className="pl-btn pl-btn--danger-ghost"
                style={{ height: 32, padding: '0 11px', fontSize: 12 }}
                onClick={() => togglePod('pod-b')}
              >
                <ShieldAlert size={13} />
                {pods[1].ready ? '摘除 pod-b' : '恢复 pod-b'}
              </button>
            </div>
          </div>

          <div className="pl-canvas-body pl-canvas-body--lens">
            <svg
              ref={svgRef}
              className="pl-canvas-svg"
              viewBox="0 0 960 432"
              role="img"
              aria-label="Service DNAT 与故障摘除矢量图"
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
                <filter id="pl-svc-shadow" x="-30%" y="-40%" width="160%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="3"
                    stdDeviation="4"
                    floodColor="#0f172a"
                    floodOpacity="0.16"
                  />
                </filter>
              </defs>

              <path
                id="clientDns"
                d={PATH_DEFS.clientDns}
                fill="none"
                stroke={step === 1 ? 'var(--pl-violet)' : 'var(--pl-svg-line-idle)'}
                strokeWidth={step === 1 ? 1.8 : 1}
                strokeDasharray="4 5"
                className={step === 1 ? 'vc-animated-dash' : undefined}
              />
              <path
                id="clientSvc"
                d={PATH_DEFS.clientSvc}
                fill="none"
                stroke="var(--pl-blue)"
                strokeWidth={1.7}
                strokeOpacity={0.72}
              />
              <path
                id="svcProxy"
                d={PATH_DEFS.svcProxy}
                fill="none"
                stroke="var(--pl-amber)"
                strokeWidth={1.7}
                strokeOpacity={0.72}
              />
              {pods.map((pod) => {
                const k =
                  pod.id === 'pod-a' ? 'proxyPodA' : pod.id === 'pod-b' ? 'proxyPodB' : 'proxyPodC';
                return (
                  <path
                    key={pod.id}
                    id={k}
                    d={PATH_DEFS[k]}
                    fill="none"
                    stroke={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                    strokeWidth={pod.ready ? 1.8 : 1.2}
                    strokeDasharray={pod.ready ? undefined : '4 6'}
                    strokeOpacity={pod.ready ? 0.72 : 0.45}
                  />
                );
              })}

              <ArchNode
                x={26}
                y={170}
                width={130}
                height={104}
                badge="请求方"
                title="客户端 Pod"
                subtitle="GET /predict"
                accent="control"
                active={step === 0 || step === 1 || packetStage === 'client'}
              >
                <rect x={13} y={68} width={104} height={21} rx={5} fill="var(--pl-surface-muted)" />
                <text
                  x={65}
                  y={81.8}
                  textAnchor="middle"
                  fill="var(--pl-ink-secondary)"
                  fontSize={8.7}
                  fontFamily="var(--pl-font-mono)"
                >
                  Host: my-api:80
                </text>
              </ArchNode>

              <ArchNode
                x={206}
                y={44}
                width={174}
                height={86}
                badge="域名解析"
                title="CoreDNS"
                subtitle="my-api.default.svc"
                accent="compute"
                active={step === 1}
                dimmed={step > 1}
              >
                <text
                  x={13}
                  y={73}
                  fill={step === 1 ? 'var(--pl-violet)' : 'var(--pl-ink-secondary)'}
                  fontSize={9.2}
                  fontWeight={640}
                  fontFamily="var(--pl-font-mono)"
                >
                  → 10.96.42.10
                </text>
              </ArchNode>

              <ArchNode
                x={206}
                y={152}
                width={174}
                height={176}
                badge="虚拟入口"
                title="Service: my-api"
                subtitle="10.96.42.10:80"
                accent="control"
                active={step === 2 || step === 0}
                statusColor={healthyPods.length > 0 ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                pulse={healthyPods.length > 0}
              >
                <line x1={13} y1={68} x2={161} y2={68} stroke="var(--pl-border-subtle)" />
                <text
                  x={13}
                  y={85}
                  fill="var(--pl-ink-muted)"
                  fontSize={9}
                  fontWeight={600}
                  fontFamily="var(--pl-font-sans)"
                >
                  健康端点列表
                </text>
                {pods.map((pod, idx) => (
                  <g key={pod.id} transform={`translate(13, ${96 + idx * 24})`}>
                    <rect
                      width={148}
                      height={19}
                      rx={5}
                      fill={pod.ready ? 'var(--pl-sage-soft)' : 'var(--pl-coral-soft)'}
                    />
                    <text
                      x={8}
                      y={12.8}
                      fill={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                      fontSize={9}
                      fontWeight={600}
                      fontFamily="var(--pl-font-mono)"
                      style={{ textDecoration: pod.ready ? 'none' : 'line-through' }}
                    >
                      {pod.ip}
                    </text>
                    <text
                      x={140}
                      y={12.8}
                      textAnchor="end"
                      fill={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                      fontSize={8.5}
                      fontWeight={650}
                      fontFamily="var(--pl-font-sans)"
                    >
                      {pod.ready ? '就绪' : '摘除'}
                    </text>
                  </g>
                ))}
              </ArchNode>

              <ArchNode
                x={434}
                y={134}
                width={198}
                height={186}
                badge={forwarding === 'iptables' ? 'iptables' : 'IPVS'}
                title="kube-proxy 转发"
                subtitle={forwarding === 'iptables' ? '随机概率链分发' : '内核哈希表均衡'}
                accent="warn"
                active={step === 3 || step === 4 || packetStage === 'dnat'}
              >
                <line x1={13} y1={66} x2={185} y2={66} stroke="var(--pl-border-subtle)" />
                <text
                  x={13}
                  y={82}
                  fill="var(--pl-ink-muted)"
                  fontSize={8.5}
                  fontFamily="var(--pl-font-mono)"
                >
                  目标地址改写：
                </text>
                <rect x={13} y={89} width={172} height={23} rx={5} fill="var(--pl-amber-soft)" />
                <text
                  x={99}
                  y={104}
                  textAnchor="middle"
                  fill="var(--pl-amber)"
                  fontSize={8.5}
                  fontWeight={680}
                  fontFamily="var(--pl-font-mono)"
                >
                  10.96.42.10 → {activeTarget ? activeTarget.ip : '无可用'}
                </text>
                {pods.map((pod, idx) => {
                  const pct =
                    pod.ready && healthyPods.length > 0 ? Math.round(100 / healthyPods.length) : 0;
                  return (
                    <g key={pod.id} transform={`translate(13, ${124 + idx * 18})`}>
                      <text
                        x={0}
                        y={8.5}
                        fill="var(--pl-ink-secondary)"
                        fontSize={8.6}
                        fontFamily="var(--pl-font-mono)"
                      >
                        {pod.id}
                      </text>
                      <rect
                        x={42}
                        y={2}
                        width={102}
                        height={5.5}
                        rx={3}
                        fill="var(--pl-surface-muted)"
                      />
                      <rect
                        x={42}
                        y={2}
                        width={(102 * pct) / 100}
                        height={5.5}
                        rx={3}
                        fill={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                        style={{ transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                      />
                      <text
                        x={172}
                        y={8.5}
                        textAnchor="end"
                        fill={pod.ready ? 'var(--pl-ink)' : 'var(--pl-coral)'}
                        fontSize={8.5}
                        fontWeight={640}
                        fontFamily="var(--pl-font-mono)"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}
              </ArchNode>

              {pods.map((pod, idx) => {
                const y = 54 + idx * 122;
                const cnt = counts[pod.id] ?? 0;
                const justHit = pod.ready && lastHitPod === pod.id;
                return (
                  <g
                    key={pod.id}
                    transform={`translate(696, ${y})`}
                    onClick={() => togglePod(pod.id)}
                    style={{ cursor: 'pointer' }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pod.id}（${pod.ready ? '健康，点击摘除' : '已摘除，点击恢复'}）`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        togglePod(pod.id);
                      }
                    }}
                  >
                    <rect
                      width={236}
                      height={94}
                      rx={10}
                      fill={pod.ready ? 'var(--pl-surface)' : 'var(--pl-pod-crash-bg)'}
                      stroke={
                        !pod.ready
                          ? 'var(--pl-coral)'
                          : justHit
                            ? 'var(--pl-sage)'
                            : 'var(--pl-border-strong)'
                      }
                      strokeWidth={!pod.ready || justHit ? 1.5 : 1}
                      filter="url(#pl-card-shadow)"
                      style={{ transition: 'stroke 180ms ease' }}
                    />
                    <g transform="translate(216, 21)">
                      {pod.ready && (
                        <circle
                          className="vc-pulse-ring"
                          r={5}
                          fill="none"
                          stroke="var(--pl-sage)"
                          strokeWidth={1.3}
                        />
                      )}
                      <circle r={3.6} fill={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'} />
                    </g>
                    <text
                      x={14}
                      y={24.5}
                      fill="var(--pl-ink)"
                      fontSize={12.4}
                      fontWeight={680}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {pod.id}
                    </text>
                    <text
                      x={70}
                      y={24}
                      fill="var(--pl-ink-muted)"
                      fontSize={9.4}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {pod.node} · {pod.ip}
                    </text>
                    <rect
                      x={14}
                      y={37}
                      width={96}
                      height={20}
                      rx={5}
                      fill={pod.ready ? 'var(--pl-sage-soft)' : 'var(--pl-coral-soft)'}
                    />
                    <text
                      x={62}
                      y={50.3}
                      textAnchor="middle"
                      fill={pod.ready ? 'var(--pl-sage)' : 'var(--pl-coral)'}
                      fontSize={8.8}
                      fontWeight={680}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {pod.ready ? 'Ready ✓' : 'Failed ✕'}
                    </text>
                    <text
                      x={222}
                      y={50.5}
                      textAnchor="end"
                      fill={justHit ? 'var(--pl-sage)' : 'var(--pl-ink-muted)'}
                      fontSize={9.2}
                      fontFamily="var(--pl-font-mono)"
                    >
                      Hits{' '}
                      <tspan fill={justHit ? 'var(--pl-sage)' : 'var(--pl-ink)'} fontWeight={680}>
                        {cnt}
                      </tspan>
                    </text>
                    <text x={14} y={78} fill="var(--pl-ink-faint)" fontSize={8.6}>
                      {pod.ready ? '点击模拟探针失败并摘除' : '点击恢复探针重新接收流量'}
                    </text>
                  </g>
                );
              })}

              <g>
                {step === 1 && (
                  <g
                    id="dns-pkt"
                    filter="url(#pl-svc-shadow)"
                    style={{ opacity: 0, pointerEvents: 'none' }}
                  >
                    <rect
                      x={-22}
                      y={-9.5}
                      width={44}
                      height={19}
                      rx={9.5}
                      fill="var(--pl-surface)"
                      stroke="var(--pl-violet)"
                      strokeWidth={1.3}
                    />
                    <text
                      x={0}
                      y={3.1}
                      textAnchor="middle"
                      fill="var(--pl-violet)"
                      fontSize={8.4}
                      fontWeight={700}
                      fontFamily="var(--pl-font-mono)"
                    >
                      DNS
                    </text>
                  </g>
                )}
                <g id="req-in" style={{ opacity: 0, pointerEvents: 'none' }}>
                  <circle r={trafficMode === 'trace' ? 5.8 : 4.2} fill="var(--pl-blue)" />
                  {trafficMode === 'trace' && (
                    <g transform="translate(0, -18)" filter="url(#pl-svc-shadow)">
                      <rect
                        x={-46}
                        y={-9.5}
                        width={92}
                        height={19}
                        rx={5}
                        fill="var(--pl-surface)"
                        stroke="var(--pl-blue)"
                        strokeWidth={1.1}
                      />
                      <text
                        x={0}
                        y={3.1}
                        textAnchor="middle"
                        fill="var(--pl-blue)"
                        fontSize={8.1}
                        fontWeight={660}
                        fontFamily="var(--pl-font-mono)"
                      >
                        DST:10.96.42.10
                      </text>
                    </g>
                  )}
                </g>
                <g id="req-dnat" style={{ opacity: 0, pointerEvents: 'none' }}>
                  <circle r={trafficMode === 'trace' ? 5.8 : 4.2} fill="var(--pl-amber)" />
                </g>
                {pods.map((pod) =>
                  pod.ready ? (
                    <g
                      id={`req-${pod.id}`}
                      key={`pkt-${pod.id}`}
                      style={{ opacity: 0, pointerEvents: 'none' }}
                    >
                      <circle r={trafficMode === 'trace' ? 5.8 : 4.3} fill="var(--pl-sage)" />
                      {trafficMode === 'trace' && (
                        <g transform="translate(0, -18)" filter="url(#pl-svc-shadow)">
                          <rect
                            x={-42}
                            y={-9.5}
                            width={84}
                            height={19}
                            rx={5}
                            fill="var(--pl-surface)"
                            stroke="var(--pl-sage)"
                            strokeWidth={1.1}
                          />
                          <text
                            x={0}
                            y={3.1}
                            textAnchor="middle"
                            fill="var(--pl-sage)"
                            fontSize={8.1}
                            fontWeight={660}
                            fontFamily="var(--pl-font-mono)"
                          >
                            →{pod.ip}
                          </text>
                        </g>
                      )}
                    </g>
                  ) : null
                )}
              </g>
            </svg>

            <FloatingLens
              title="地址改写预览"
              badge={
                <span className="pl-yaml-badge pl-yaml-badge--blue">
                  {forwarding === 'iptables' ? 'iptables' : 'IPVS'}
                </span>
              }
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel="地址改写预览"
              defaultWidth={344}
            >
              <div className="pl-yaml-line pl-yaml-line--del">
                - 目标地址: 10.96.42.10:80 (虚拟地址)
              </div>
              <div className="pl-yaml-line pl-yaml-line--add">
                + 目标地址: {activeTarget ? `${activeTarget.ip}:8080` : '无可用后端 (503)'}
              </div>
              <div className="pl-yaml-line" style={{ color: 'var(--pl-ink-muted)' }}>
                {'  '}包抵达 Pod 计数 +1 · 每健康节点{' '}
                {healthyPods.length > 0 ? `${weightPct}%` : '0%'}
              </div>
            </FloatingLens>
          </div>
        </section>

        <InspectorSheet
          tabs={[
            { id: 'guide', label: '讲解' },
            { id: 'trace', label: '包路径' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            step < FRAMES.length - 1
              ? `继续第 ${step + 2} 步`
              : '前往第 12 节：Ingress 与 Gateway API 七层路由'
          }
          onPrimaryCta={() => {
            if (step < FRAMES.length - 1) setStep(step + 1);
            else window.location.href = withBase('/kubernetes/10-ingress-gateway/');
          }}
        >
          {inspectorTab === 'guide' ? (
            <>
              <div>
                <div className="pl-step-eyebrow pl-step-eyebrow--sage">
                  第 {step + 1} / {FRAMES.length} 步 · {frame.tag}
                </div>
                <h2 className="pl-inspector-title">{frame.title}</h2>
                <p className="pl-inspector-desc">{frame.description}</p>
              </div>

              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">虚拟地址</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-blue)', fontSize: 11.8 }}>
                    10.96.42.10
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">健康节点</div>
                  <div
                    className="pl-tel-val"
                    style={{
                      color:
                        healthyPods.length === pods.length ? 'var(--pl-sage)' : 'var(--pl-amber)',
                    }}
                  >
                    {healthyPods.length} / {pods.length}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">单节点占比</div>
                  <div className="pl-tel-val">
                    {healthyPods.length > 0 ? `${weightPct}%` : '0%'}
                  </div>
                </div>
              </div>

              <div className="pl-formula-card">{frame.formula}</div>

              <QuickQuiz
                quiz={{
                  id: 'svc-dnat-quiz',
                  question: '有一个叫 Service 的容器在转发所有流量吗？',
                  options: ['有，独立代理 Pod', '没有，内核规则 DNAT'],
                  correctIndex: 1,
                  explanation:
                    'ClusterIP 只是虚拟 IP，实际转发由节点内核里的 iptables / IPVS 规则直接改写包头完成。',
                }}
              />
            </>
          ) : (
            <>
              <div>
                <div className="pl-step-eyebrow pl-step-eyebrow--sage">请求经过路径</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  单请求完整轨迹
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div className="pl-event-item" data-active={packetStage === 'client'}>
                  <span>01</span>
                  <span>Client 发起 GET my-api:80/predict</span>
                </div>
                <div className="pl-event-item" data-active={step === 1}>
                  <span>02</span>
                  <span>CoreDNS 返回 A 记录 10.96.42.10</span>
                </div>
                <div className="pl-event-item" data-active={step === 2}>
                  <span>03</span>
                  <span>EndpointSlice 过滤出 {healthyPods.length} 个健康后端</span>
                </div>
                <div className="pl-event-item" data-active={packetStage === 'dnat'}>
                  <span>04</span>
                  <span>
                    {forwarding} DNAT 改写 → {activeTarget ? activeTarget.ip : '丢弃'}
                  </span>
                </div>
                <div className="pl-event-item" data-active={packetStage === 'pod'}>
                  <span>05</span>
                  <span>抵达 {lastHitPod ?? 'Pod'} :8080 计数 +1</span>
                </div>
              </div>

              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  marginTop: 6,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--pl-surface-soft)',
                  border: '1px solid var(--pl-border)',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 640, color: 'var(--pl-ink)' }}>
                  常见 Service 类型速查
                </div>
                <div style={{ fontSize: 11.8, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                  • <strong>ClusterIP</strong>（默认）：仅集群内访问的稳定虚拟 IP。
                </div>
                <div style={{ fontSize: 11.8, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                  • <strong>NodePort</strong>：每台节点开高端口（30000–32767）供外部直连。
                </div>
                <div style={{ fontSize: 11.8, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                  • <strong>LoadBalancer</strong>：向云平台申请外部四层负载均衡 IP。
                </div>
                <div style={{ fontSize: 11.8, lineHeight: 1.55, color: 'var(--pl-ink-secondary)' }}>
                  • <strong>Headless</strong>（clusterIP: None）：DNS 直返后端 Pod IP（StatefulSet
                  常用）。
                </div>
              </div>
            </>
          )}
        </InspectorSheet>
      </div>

      {/* 纯净控制坞 */}
      <TimelineDock
        keyframes={FRAMES}
        currentStep={step}
        onStepChange={setStep}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        speed={speed}
        onSpeedChange={setSpeed}
        intervalMs={6800}
      />
    </div>
  );
}
