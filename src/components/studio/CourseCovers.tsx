export type CoverId =
  | 'course-k8s'
  | 'course-calc'
  | 'k8s-01'
  | 'k8s-02'
  | 'k8s-02-pod'
  | 'k8s-03'
  | 'k8s-03-cri'
  | 'k8s-04'
  | 'k8s-05'
  | 'k8s-06'
  | 'k8s-07'
  | 'k8s-08'
  | 'k8s-09-helm'
  | 'k8s-10'
  | 'k8s-11'
  | 'k8s-12'
  | 'k8s-13'
  | 'k8s-14'
  | 'k8s-15'
  | 'k8s-16'
  | 'k8s-17'
  | 'k8s-18'
  | 'k8s-19'
  | 'k8s-20'
  | 'k8s-21'
  | 'k8s-22'
  | 'k8s-23'
  | 'k8s-24'
  | 'calc-01'
  | 'calc-02';

const MINI_FLOWS: Partial<
  Record<CoverId, [string, string, string, 'blue' | 'sage' | 'violet' | 'amber' | 'coral']>
> = {
  'k8s-02-pod': ['Pause', 'app :8080', 'sidecar', 'violet'],
  'k8s-03-cri': ['kubelet', 'containerd', 'runc', 'blue'],
  'k8s-06': ['DaemonSet', 'Job', 'CronJob', 'blue'],
  'k8s-07': ['cordon', 'PDB ≥ 3', 'drain', 'amber'],
  'k8s-09-helm': ['Chart / base', 'values', 'apply', 'violet'],
  'k8s-08': ['Pod A', 'VXLAN', 'Pod B', 'violet'],
  'k8s-10': ['HTTPS', 'Gateway', '/api · /', 'blue'],
  'k8s-11': ['role=web', 'CNI 策略', 'role=db', 'sage'],
  'k8s-12': ['PVC', 'Bind/Attach', 'Mount', 'sage'],
  'k8s-13': ['db-0', 'db-1', 'db-2', 'violet'],
  'k8s-14': ['Filter', 'Score', 'Bind', 'blue'],
  'k8s-15': ['CPU 限流', 'QoS', 'OOM 137', 'coral'],
  'k8s-16': ['Metrics', 'HPA', 'Node +1', 'sage'],
  'k8s-17': ['etcd-1', 'etcd-2', 'Quorum', 'blue'],
  'k8s-18': ['AuthN', 'RBAC', 'Webhook', 'amber'],
  'k8s-19': ['Quota', '非 root', '只读根', 'sage'],
  'k8s-20': ['CRD', 'Operator', 'Reconcile', 'violet'],
  'k8s-21': ['stdout', 'Fluent Bit', 'Events', 'blue'],
  'k8s-22': ['cAdvisor', 'Metrics', 'Prometheus', 'amber'],
  'k8s-23': ['Gateway', 'order', 'DB 580ms', 'coral'],
  'k8s-24': ['Pending', 'CrashLoop', '503', 'coral'],
};

const TONE_VARS = {
  blue: { line: 'var(--pl-blue)', soft: 'var(--pl-blue-soft)', border: 'var(--pl-blue-border)' },
  sage: { line: 'var(--pl-sage)', soft: 'var(--pl-sage-soft)', border: 'var(--pl-sage-border)' },
  violet: {
    line: 'var(--pl-violet)',
    soft: 'var(--pl-violet-soft)',
    border: 'var(--pl-violet-border)',
  },
  amber: {
    line: 'var(--pl-amber)',
    soft: 'var(--pl-amber-soft)',
    border: 'var(--pl-amber-border)',
  },
  coral: {
    line: 'var(--pl-coral)',
    soft: 'var(--pl-coral-soft)',
    border: 'var(--pl-coral-border)',
  },
};

export function CourseCover({ id }: { id: CoverId }) {
  const mini = MINI_FLOWS[id];
  if (mini) {
    const [a, b, c, tone] = mini;
    const t = TONE_VARS[tone];
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path
          d="M 114 74 L 142 74 M 238 74 L 266 74"
          fill="none"
          stroke={t.line}
          strokeWidth="1.8"
          strokeDasharray="4 3"
          className="vc-animated-dash"
        />
        {[
          { x: 22, label: a, active: false },
          { x: 142, label: b, active: true },
          { x: 266, label: c, active: false },
        ].map((n) => (
          <g key={n.label} transform={`translate(${n.x}, 46)`}>
            <rect
              width="92"
              height="56"
              rx="9"
              fill={n.active ? t.soft : 'var(--pl-surface)'}
              stroke={n.active ? t.line : t.border}
              strokeWidth={n.active ? 1.5 : 1.2}
            />
            <text
              x="46"
              y="32"
              textAnchor="middle"
              fill={n.active ? t.line : 'var(--pl-ink)'}
              fontSize="10.2"
              fontWeight="660"
              fontFamily="ui-sans-serif, sans-serif"
            >
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (id === 'course-k8s') {
    const row1 = [
      { x: 16, label: '阶段 1', title: '控制面与 Pod' },
      { x: 106, label: '阶段 2', title: '工作负载' },
      { x: 196, label: '阶段 3', title: '网络与网关' },
      { x: 286, label: '阶段 4', title: '存储有状态' },
    ];
    const row2 = [
      { x: 30, label: '阶段 5', title: '调度与弹性' },
      { x: 142, label: '阶段 6', title: '高可用与安全' },
      { x: 254, label: '阶段 7', title: '可观测与排障' },
    ];
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path
          d="M 94 41 L 106 41 M 184 41 L 196 41 M 274 41 L 286 41 M 325 68 L 325 74 L 78 74 L 78 80 M 126 107 L 142 107 M 238 107 L 254 107"
          fill="none"
          stroke="var(--pl-blue)"
          strokeWidth="1.45"
          strokeDasharray="4 3"
          className="vc-animated-dash"
        />
        {row1.map((s) => (
          <g key={s.label} transform={`translate(${s.x}, 14)`}>
            <rect
              width="78"
              height="54"
              rx="9"
              fill="var(--pl-surface)"
              stroke="var(--pl-blue-border)"
              strokeWidth="1.3"
            />
            <text
              x="39"
              y="22"
              textAnchor="middle"
              fill="var(--pl-blue)"
              fontSize="8.2"
              fontWeight="680"
            >
              {s.label}
            </text>
            <text
              x="39"
              y="40"
              textAnchor="middle"
              fill="var(--pl-ink)"
              fontSize="9.4"
              fontWeight="680"
            >
              {s.title}
            </text>
          </g>
        ))}
        {row2.map((s) => (
          <g key={s.label} transform={`translate(${s.x}, 80)`}>
            <rect
              width="96"
              height="54"
              rx="9"
              fill="var(--pl-surface)"
              stroke="var(--pl-blue-border)"
              strokeWidth="1.3"
            />
            <text
              x="48"
              y="22"
              textAnchor="middle"
              fill="var(--pl-blue)"
              fontSize="8.2"
              fontWeight="680"
            >
              {s.label}
            </text>
            <text
              x="48"
              y="40"
              textAnchor="middle"
              fill="var(--pl-ink)"
              fontSize="9.6"
              fontWeight="680"
            >
              {s.title}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (id === 'course-calc') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <rect
          x="20"
          y="22"
          width="156"
          height="104"
          rx="10"
          fill="var(--pl-surface)"
          stroke="var(--pl-violet-border)"
          strokeWidth="1.4"
        />
        <path
          d="M 38 100 C 66 44, 114 108, 158 46"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="2"
        />
        <line
          x1="54"
          y1="92"
          x2="148"
          y2="52"
          stroke="var(--pl-blue)"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
        <circle
          cx="96"
          cy="74"
          r="4.2"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="2"
        />
        <text
          x="98"
          y="116"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          导数 · f&apos;(x)
        </text>

        <text
          x="190"
          y="78"
          textAnchor="middle"
          fill="var(--pl-violet)"
          fontSize="14"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
        >
          ⇄
        </text>

        <rect
          x="204"
          y="22"
          width="156"
          height="104"
          rx="10"
          fill="var(--pl-surface)"
          stroke="var(--pl-violet-border)"
          strokeWidth="1.4"
        />
        <line x1="218" y1="78" x2="346" y2="78" stroke="var(--pl-border-strong)" strokeWidth="1" />
        <rect
          x="234"
          y="48"
          width="16"
          height="30"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage)"
          strokeWidth="0.9"
        />
        <rect
          x="250"
          y="38"
          width="16"
          height="40"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage)"
          strokeWidth="0.9"
        />
        <rect
          x="266"
          y="52"
          width="16"
          height="26"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage)"
          strokeWidth="0.9"
        />
        <rect
          x="282"
          y="78"
          width="16"
          height="20"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral)"
          strokeWidth="0.9"
        />
        <rect
          x="298"
          y="78"
          width="16"
          height="14"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral)"
          strokeWidth="0.9"
        />
        <path
          d="M 222 86 C 242 26, 270 30, 282 78 C 296 108, 322 104, 342 62"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="2"
        />
        <text
          x="282"
          y="116"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          积分 · ∫ f(x)dx
        </text>
      </svg>
    );
  }

  if (id === 'k8s-03') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <rect
          x="22"
          y="22"
          width="336"
          height="104"
          rx="10"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <rect
          x="36"
          y="46"
          width="66"
          height="56"
          rx="8"
          fill="var(--pl-blue-soft)"
          stroke="var(--pl-blue-border)"
        />
        <text
          x="69"
          y="72"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          Init
        </text>
        <text
          x="69"
          y="87"
          textAnchor="middle"
          fill="var(--pl-ink-muted)"
          fontSize="8"
          fontFamily="ui-sans-serif, sans-serif"
        >
          串行准备
        </text>
        <path
          d="M 102 74 L 128 74"
          stroke="var(--pl-blue)"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
        <rect
          x="128"
          y="38"
          width="110"
          height="72"
          rx="8"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage-border)"
          strokeWidth="1.4"
        />
        <text
          x="183"
          y="69"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="10.5"
          fontWeight="680"
          fontFamily="ui-sans-serif, sans-serif"
        >
          主容器运行
        </text>
        <text
          x="183"
          y="87"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="8.5"
          fontFamily="ui-monospace, monospace"
        >
          Startup / Ready / Live
        </text>
        <rect
          x="258"
          y="36"
          width="84"
          height="20"
          rx="5"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage-border)"
        />
        <text
          x="300"
          y="49"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          启动探针 ✓
        </text>
        <rect
          x="258"
          y="64"
          width="84"
          height="20"
          rx="5"
          fill="var(--pl-amber-soft)"
          stroke="var(--pl-amber-border)"
        />
        <text
          x="300"
          y="77"
          textAnchor="middle"
          fill="var(--pl-amber)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          就绪探针 摘流
        </text>
        <rect
          x="258"
          y="92"
          width="84"
          height="20"
          rx="5"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral-border)"
        />
        <text
          x="300"
          y="105"
          textAnchor="middle"
          fill="var(--pl-coral)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          存活探针 重启
        </text>
      </svg>
    );
  }

  if (id === 'k8s-04') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <rect
          x="24"
          y="24"
          width="148"
          height="98"
          rx="9"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="98"
          y="44"
          textAnchor="middle"
          fill="var(--pl-ink-muted)"
          fontSize="9"
          fontWeight="650"
          fontFamily="ui-monospace, monospace"
        >
          ReplicaSet v1
        </text>
        <rect
          x="38"
          y="56"
          width="54"
          height="24"
          rx="5"
          fill="var(--pl-surface-muted)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="65"
          y="71"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="8.5"
          fontFamily="ui-monospace, monospace"
        >
          v1
        </text>
        <rect
          x="102"
          y="56"
          width="54"
          height="24"
          rx="5"
          fill="var(--pl-surface-muted)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="129"
          y="71"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="8.5"
          fontFamily="ui-monospace, monospace"
        >
          v1
        </text>
        <rect
          x="38"
          y="88"
          width="54"
          height="22"
          rx="5"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral-border)"
          strokeDasharray="3 3"
        />
        <text
          x="65"
          y="102"
          textAnchor="middle"
          fill="var(--pl-coral)"
          fontSize="8"
          fontFamily="ui-sans-serif, sans-serif"
        >
          退场
        </text>
        <path
          d="M 176 72 L 204 72"
          stroke="var(--pl-blue)"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <rect
          x="208"
          y="24"
          width="148"
          height="98"
          rx="9"
          fill="var(--pl-surface)"
          stroke="var(--pl-violet-border)"
          strokeWidth="1.4"
        />
        <text
          x="282"
          y="44"
          textAnchor="middle"
          fill="var(--pl-violet)"
          fontSize="9"
          fontWeight="680"
          fontFamily="ui-monospace, monospace"
        >
          ReplicaSet v2
        </text>
        <rect
          x="222"
          y="56"
          width="54"
          height="24"
          rx="5"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage-border)"
        />
        <text
          x="249"
          y="71"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-monospace, monospace"
        >
          v2
        </text>
        <rect
          x="286"
          y="56"
          width="54"
          height="24"
          rx="5"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage-border)"
        />
        <text
          x="313"
          y="71"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-monospace, monospace"
        >
          v2
        </text>
        <rect
          x="222"
          y="88"
          width="54"
          height="22"
          rx="5"
          fill="var(--pl-blue-soft)"
          stroke="var(--pl-blue-border)"
        />
        <text
          x="249"
          y="102"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="8"
          fontFamily="ui-sans-serif, sans-serif"
        >
          扩容 +1
        </text>
      </svg>
    );
  }

  if (id === 'k8s-05') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <rect
          x="20"
          y="44"
          width="86"
          height="60"
          rx="9"
          fill="var(--pl-blue-soft)"
          stroke="var(--pl-blue-border)"
          strokeWidth="1.4"
        />
        <text
          x="63"
          y="70"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="9.5"
          fontWeight="680"
          fontFamily="ui-monospace, monospace"
        >
          ConfigMap
        </text>
        <text
          x="63"
          y="86"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="8.2"
          fontFamily="ui-monospace, monospace"
        >
          v1 → v2
        </text>
        <path
          d="M 106 60 C 138 60, 138 36, 174 36"
          fill="none"
          stroke="var(--pl-amber)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 106 74 L 174 74"
          fill="none"
          stroke="var(--pl-amber)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 106 88 C 138 88, 138 112, 174 112"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.8"
        />
        <rect
          x="174"
          y="20"
          width="184"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-amber-border)"
        />
        <text
          x="190"
          y="40"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          环境变量 env
        </text>
        <text
          x="344"
          y="40"
          textAnchor="end"
          fill="var(--pl-amber)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          需重启
        </text>
        <rect
          x="174"
          y="58"
          width="184"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-amber-border)"
        />
        <text
          x="190"
          y="78"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          卷挂载 subPath
        </text>
        <text
          x="344"
          y="78"
          textAnchor="end"
          fill="var(--pl-amber)"
          fontSize="8.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          不更新
        </text>
        <rect
          x="174"
          y="96"
          width="184"
          height="32"
          rx="7"
          fill="var(--pl-sage-soft)"
          stroke="var(--pl-sage-border)"
        />
        <text
          x="190"
          y="116"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          卷挂载目录 ..data
        </text>
        <text
          x="344"
          y="116"
          textAnchor="end"
          fill="var(--pl-sage)"
          fontSize="8.5"
          fontWeight="680"
          fontFamily="ui-sans-serif, sans-serif"
        >
          热更新 ✓
        </text>
      </svg>
    );
  }

  if (id === 'k8s-01') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path
          d="M 88 74 C 128 74, 128 38, 166 38"
          fill="none"
          stroke="var(--pl-svg-line-idle)"
          strokeWidth="1.4"
        />
        <path
          d="M 88 74 L 166 74"
          fill="none"
          stroke="var(--pl-blue)"
          strokeWidth="1.8"
          strokeDasharray="5 5"
          className="vc-animated-dash"
        />
        <path
          d="M 88 74 C 128 74, 128 112, 166 112"
          fill="none"
          stroke="var(--pl-svg-line-idle)"
          strokeWidth="1.4"
        />
        <path
          d="M 244 74 C 272 74, 274 52, 294 52"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.5"
          strokeOpacity="0.68"
        />
        <path
          d="M 244 74 C 272 74, 274 96, 294 96"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.5"
          strokeOpacity="0.68"
        />

        <rect
          x="20"
          y="52"
          width="68"
          height="44"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="1.4"
        />
        <text
          x="54"
          y="77"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="10.5"
          fontWeight="650"
          fontFamily="ui-monospace, monospace"
        >
          API
        </text>

        <rect
          x="166"
          y="20"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="205"
          y="42"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-monospace, monospace"
        >
          etcd
        </text>

        <rect
          x="166"
          y="56"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-amber-soft)"
          stroke="var(--pl-amber-border)"
          strokeWidth="1.3"
        />
        <text
          x="205"
          y="78"
          textAnchor="middle"
          fill="var(--pl-amber)"
          fontSize="10"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          控制器
        </text>

        <rect
          x="166"
          y="94"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="205"
          y="116"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          调度器
        </text>

        <rect
          x="294"
          y="34"
          width="66"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <circle cx="308" cy="52" r="3" fill="var(--pl-sage)" />
        <text
          x="331"
          y="55"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontFamily="ui-monospace, monospace"
        >
          pod-a
        </text>

        <rect
          x="294"
          y="78"
          width="66"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <circle cx="308" cy="96" r="3" fill="var(--pl-amber)" />
        <text
          x="331"
          y="99"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontFamily="ui-monospace, monospace"
        >
          pod-b
        </text>
      </svg>
    );
  }

  if (id === 'k8s-02') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path d="M 86 74 L 128 74" fill="none" stroke="var(--pl-blue)" strokeWidth="1.7" />
        <path d="M 196 74 L 236 74" fill="none" stroke="var(--pl-amber)" strokeWidth="1.7" />
        <path
          d="M 236 74 C 266 74, 266 36, 294 36"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.6"
        />
        <path
          d="M 236 74 L 294 74"
          fill="none"
          stroke="var(--pl-coral)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          strokeOpacity="0.65"
        />
        <path
          d="M 236 74 C 266 74, 266 112, 294 112"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.6"
        />

        <rect
          x="20"
          y="54"
          width="66"
          height="40"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="1.35"
        />
        <text
          x="53"
          y="77"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          请求方
        </text>

        <rect
          x="128"
          y="46"
          width="68"
          height="56"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="162"
          y="70"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          Service
        </text>
        <text
          x="162"
          y="86"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="8.5"
          fontFamily="ui-sans-serif, sans-serif"
        >
          虚拟地址
        </text>

        <rect
          x="294"
          y="20"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-sage-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="39"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          健康 50%
        </text>

        <rect
          x="294"
          y="58"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="77"
          textAnchor="middle"
          fill="var(--pl-coral)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          已摘除
        </text>

        <rect
          x="294"
          y="96"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-sage-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="115"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          健康 50%
        </text>
      </svg>
    );
  }

  if (id === 'calc-01') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <line
          x1="28"
          y1="112"
          x2="352"
          y2="112"
          stroke="var(--pl-border-strong)"
          strokeWidth="1.2"
        />
        <line x1="68" y1="18" x2="68" y2="128" stroke="var(--pl-border-strong)" strokeWidth="1.2" />
        <path
          d="M 38 118 C 96 34, 178 122, 246 82 C 284 60, 316 32, 344 22"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="2.3"
        />
        <line
          x1="94"
          y1="104"
          x2="318"
          y2="70"
          stroke="var(--pl-blue)"
          strokeWidth="1.7"
          strokeDasharray="5 4"
        />
        <line x1="158" y1="104" x2="316" y2="38" stroke="var(--pl-amber)" strokeWidth="1.7" />
        <polygon
          points="196,90 278,90 278,56"
          fill="var(--pl-amber-soft)"
          stroke="var(--pl-amber)"
          strokeWidth="1"
        />
        <circle
          cx="196"
          cy="90"
          r="5"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="2.3"
        />
        <circle
          cx="278"
          cy="56"
          r="4.8"
          fill="var(--pl-surface)"
          stroke="var(--pl-amber)"
          strokeWidth="2.2"
        />
        <rect
          x="282"
          y="18"
          width="58"
          height="44"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <line
          x1="292"
          y1="45"
          x2="330"
          y2="35"
          stroke="var(--pl-blue)"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <path
          d="M 292 43 Q 311 40, 330 34"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="1.8"
        />
        <text
          x="311"
          y="29"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="8"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
        >
          20×
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
      <line x1="28" y1="86" x2="352" y2="86" stroke="var(--pl-border-strong)" strokeWidth="1.2" />
      <rect
        x="74"
        y="52"
        width="28"
        height="34"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="102"
        y="34"
        width="28"
        height="52"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="130"
        y="38"
        width="28"
        height="48"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="158"
        y="60"
        width="28"
        height="26"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="186"
        y="86"
        width="28"
        height="24"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="214"
        y="86"
        width="28"
        height="38"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="242"
        y="86"
        width="28"
        height="32"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="270"
        y="86"
        width="28"
        height="14"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <path
        d="M 38 98 C 82 14, 152 14, 186 86 C 218 144, 286 140, 342 66"
        fill="none"
        stroke="var(--pl-curve-ink)"
        strokeWidth="2.2"
      />
      <circle
        cx="74"
        cy="86"
        r="5"
        fill="var(--pl-surface)"
        stroke="var(--pl-blue)"
        strokeWidth="2.2"
      />
      <circle
        cx="298"
        cy="86"
        r="5"
        fill="var(--pl-surface)"
        stroke="var(--pl-violet)"
        strokeWidth="2.2"
      />
    </svg>
  );
}
