import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '17 · 资源配额、QoS 与 OOMKilled',
  canvasAriaLabel: 'Requests Limits 与 CPU 限流及内存 OOM 画布',
  svgAriaLabel: 'CPU 超过 Limits 被限流降速但存活与内存超过 Limits 被内核 OOMKilled 对比',
  lensTitle: '实时内核状态',
  nextLabel: '前往第 18 节：三层弹性伸缩',
  nextHref: '/kubernetes/16-autoscaling/',
  zones: [
    {
      id: 'node',
      x: 24,
      y: 24,
      w: 912,
      h: 392,
      label: '宿主机 cgroup v2 资源执法（可压缩资源 CPU vs 不可压缩资源 内存）',
    },
  ],
  nodes: [
    {
      id: 'spec',
      x: 52,
      y: 112,
      w: 224,
      h: 216,
      badge: '容器资源声明',
      title: 'Pod：api-server',
      subtitle: 'QoS：Burstable',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: 'cpu.requests', val: '500m', tone: 'blue' },
        { kind: 'kv', key: 'cpu.limits', val: '1000m', tone: 'amber' },
        { kind: 'kv', key: 'mem.requests', val: '256Mi', tone: 'blue' },
        { kind: 'kv', key: 'mem.limits', val: '512Mi', tone: 'coral' },
      ],
    },
    {
      id: 'cpu',
      x: 368,
      y: 66,
      w: 256,
      h: 136,
      badge: '可压缩资源',
      title: 'CPU 限制（CFS）',
      subtitle: '超限只排队降速，不杀进程',
      accent: 'warn',
      defaultItems: [
        {
          kind: 'bar',
          label: '当前占用 / Limit',
          pct: 45,
          tone: 'sage',
          valueText: '450m / 1000m',
        },
      ],
    },
    {
      id: 'mem',
      x: 368,
      y: 236,
      w: 256,
      h: 136,
      badge: '不可压缩资源',
      title: '内存限制（OOM）',
      subtitle: '一旦触顶只能杀进程腾空间',
      accent: 'danger',
      defaultItems: [
        {
          kind: 'bar',
          label: '当前占用 / Limit',
          pct: 50,
          tone: 'sage',
          valueText: '256Mi / 512Mi',
        },
      ],
    },
    {
      id: 'outcome',
      x: 700,
      y: 122,
      w: 210,
      h: 196,
      badge: '运行结果',
      title: '进程状态',
      subtitle: '等待负载压力...',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: 'Running · 健康', tone: 'sage' }],
    },
  ],
  paths: [
    { id: 'sCpu', d: 'M 276 178 L 368 134' },
    { id: 'sMem', d: 'M 276 262 L 368 304' },
    { id: 'cpuOut', d: 'M 624 134 L 700 184' },
    { id: 'memOut', d: 'M 624 304 L 700 256' },
  ],
  scenarios: [
    {
      id: 'cpu',
      label: 'CPU 飙高（限流不死）',
      steps: [
        {
          id: 'rs-cpu',
          shortLabel: 'CPU 限流',
          tag: 'CFS 节流',
          title: 'CPU 打满 1000m 上限：接口变慢，但容器不会被杀死',
          description:
            'CPU 是“可压缩资源”——就像高速公路限速，车多了只是排队通行（CFS quota 耗尽后等下一个 100ms 周期），延迟变高但服务还活着。',
          formula: 'CPU 需求 > Limits(1000m) → Throttled (延迟↑，不重启)',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'sCpu',
              label: '请求 1400m',
              tone: 'amber',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: '触达 CPU Limits 1000m，CFS 开始限流',
            },
            {
              id: 's2',
              pathId: 'cpuOut',
              label: '延迟飙升',
              tone: 'amber',
              startAt: 1.25,
              duration: 1.0,
              onArrivePhase: 2,
              note: '容器依然 Running，仅响应变慢',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '限流降速 · 未重启' : 'CPU 冲顶中',
            statusTone: 'amber',
            lensBadge: 'Throttled',
            lensLines: [
              { cls: '', txt: 'cpu.requests: 500m · limits: 1000m' },
              {
                cls: p >= 1 ? 'pl-yaml-line--del' : '',
                txt: p >= 1 ? '! CFS quota 耗尽: 被节流等待下周期' : '  CPU 负载持续攀升...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ restarts: 0 (存活，仅变慢)' : '  等待观测结果...',
              },
            ],
            activePaths: p >= 1 ? ['sCpu', 'cpuOut'] : ['sCpu'],
            pathTones: { sCpu: 'amber', cpuOut: 'amber' },
            nodes: {
              cpu: {
                active: true,
                statusTone: 'amber',
                pulse: true,
                items: [
                  {
                    kind: 'bar',
                    label: '当前占用 / Limit',
                    pct: 100,
                    tone: 'amber',
                    valueText: '1000m (限流)',
                  },
                ],
              },
              outcome: {
                active: p >= 2,
                accent: 'warn',
                statusTone: 'amber',
                subtitle: '延迟变高但存活',
                items: [
                  { kind: 'pill', text: 'Running · 限流中', tone: 'amber' },
                  { kind: 'kv', key: '重启次数', val: '0', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: 'CPU 状态', value: '100% 限流', tone: 'amber' },
              { label: '退出码', value: '未退出', tone: 'sage' },
              { label: '表现', value: 'RT 变慢', tone: 'amber' },
            ],
          }),
        },
      ],
    },
    {
      id: 'oom',
      label: '内存超限（OOMKilled）',
      steps: [
        {
          id: 'rs-mem',
          shortLabel: '内存触顶',
          tag: 'OOMKilled',
          title: '内存涨破 512Mi 上限，Linux 内核当场杀掉进程（137）',
          description:
            '内存是“不可压缩资源”——就像杯子装满水，没法让它“慢一点装”。一旦突破 Limits，Linux OOM Killer 会立刻发 SIGKILL 终结进程，留下经典的 Exit Code 137。',
          formula: 'Memory > Limits(512Mi) → SIGKILL → OOMKilled (137)',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'sMem',
              label: '涨到 520Mi',
              tone: 'coral',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: '突破 512Mi 上限，触发内核 OOM Killer',
            },
            {
              id: 's2',
              pathId: 'memOut',
              label: 'SIGKILL',
              tone: 'coral',
              startAt: 1.25,
              duration: 1.0,
              onArrivePhase: 2,
              note: '容器被强杀退出（reason: OOMKilled, code: 137）',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? 'OOMKilled (137)' : '内存逼近上限',
            statusTone: 'coral',
            lensBadge: 'exit 137',
            lensLines: [
              { cls: '', txt: 'memory.limits: 512Mi' },
              {
                cls: p >= 1 ? 'pl-yaml-line--del' : '',
                txt: p >= 1 ? '! reason: OOMKilled (SIGKILL)' : '  memory usage: 480Mi → 520Mi...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--del' : '',
                txt: p >= 2 ? '! exitCode: 137 (128 + 9)' : '  等待 kubelet 回收...',
              },
            ],
            activePaths: p >= 1 ? ['sMem', 'memOut'] : ['sMem'],
            pathTones: { sMem: 'coral', memOut: 'coral' },
            nodes: {
              mem: {
                active: true,
                statusTone: 'coral',
                pulse: true,
                items: [
                  {
                    kind: 'bar',
                    label: '当前占用 / Limit',
                    pct: 100,
                    tone: 'coral',
                    valueText: '520Mi / 512Mi!',
                  },
                ],
              },
              outcome: {
                active: p >= 2,
                accent: 'danger',
                statusTone: 'coral',
                subtitle: '已被内核强制杀掉',
                items: [
                  { kind: 'pill', text: 'OOMKilled (137)', tone: 'coral' },
                  { kind: 'kv', key: '重启次数', val: p >= 2 ? '+1' : '0', tone: 'coral' },
                ],
              },
            },
            telemetry: [
              { label: '内存状态', value: '超限爆仓', tone: 'coral' },
              { label: '退出码', value: '137', tone: 'coral' },
              { label: '原因', value: 'OOMKilled', tone: 'coral' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-qos-quiz',
    question: 'kube-scheduler 决定“一台节点还放得下这个 Pod 吗”时，看的是 Requests 还是 Limits？',
    options: ['Requests（预留值）', 'Limits（上限值）'],
    correctIndex: 0,
    explanation: '调度器只根据 Requests 计算节点可分配余量；Limits 是运行时 cgroup 的执法上限。',
  },
  companion: {
    id: 'qos',
    label: 'QoS 等级',
    eyebrow: '节点内存吃紧时谁先被赶走',
    title: '三大 QoS 驱逐优先级',
    desc: '宿主机内存告急时，kubelet 按“最没保障的先走”顺序清理 Pod。',
    cards: [
      {
        title: 'BestEffort（最先驱逐）',
        badge: '最脆弱',
        badgeTone: 'coral',
        lines: [{ label: '条件', text: '完全没写 requests 与 limits。' }],
      },
      {
        title: 'Burstable（其次驱逐）',
        badge: '弹性常见',
        badgeTone: 'amber',
        lines: [{ label: '条件', text: '写了 requests 但不等于 limits（适合大多数 Web 服务）。' }],
      },
      {
        title: 'Guaranteed（最后保护）',
        badge: '核心必选',
        badgeTone: 'sage',
        lines: [{ label: '条件', text: 'CPU 和内存的 requests 均严格等于 limits。' }],
      },
    ],
  },
};

export function ResourcesQosLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
