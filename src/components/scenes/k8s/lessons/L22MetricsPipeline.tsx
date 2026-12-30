import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '24 · 指标链路：cAdvisor、Metrics Server 与 Prometheus',
  canvasAriaLabel: 'K8s 核心指标与监控时序指标双链路画布',
  svgAriaLabel:
    'kubelet cAdvisor 分别流向短周期 Metrics Server 驱动 HPA 和长周期 Prometheus 驱动告警大盘',
  lensTitle: '实时采集对比',
  nextLabel: '前往第 25 节：分布式链路追踪与延迟拆解',
  nextHref: '/kubernetes/23-tracing/',
  zones: [
    { id: 'src', x: 24, y: 24, w: 242, h: 392, label: '节点源头（所有指标起点）' },
    {
      id: 'core',
      x: 300,
      y: 24,
      w: 636,
      h: 184,
      label: '核心资源短周期链路（内存留存，只供调度 / top / HPA）',
    },
    {
      id: 'prom',
      x: 300,
      y: 232,
      w: 636,
      h: 188,
      label: '长周期监控告警链路（落盘时序库，服务大盘 / 业务指标 / 告警）',
    },
  ],
  nodes: [
    {
      id: 'cadvisor',
      x: 48,
      y: 132,
      w: 194,
      h: 176,
      badge: '内置采集器',
      title: 'kubelet / cAdvisor',
      subtitle: '读宿主机 cgroup 统计',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: 'CPU', val: '380m', tone: 'blue' },
        { kind: 'kv', key: 'Memory', val: '412Mi', tone: 'sage' },
      ],
    },
    {
      id: 'ms',
      x: 332,
      y: 66,
      w: 248,
      h: 112,
      badge: '短周期聚合',
      title: 'Metrics Server',
      subtitle: '内存缓存 · 不落盘保存历史',
      accent: 'compute',
      defaultItems: [{ kind: 'pill', text: 'kubectl top / HPA 读这里', tone: 'violet' }],
    },
    {
      id: 'hpa',
      x: 656,
      y: 66,
      w: 250,
      h: 112,
      badge: '自动化消费',
      title: 'HPA & kubectl top',
      subtitle: '只需要“此刻是多少”',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '实时驱动扩缩容', tone: 'sage' }],
    },
    {
      id: 'prom',
      x: 332,
      y: 274,
      w: 248,
      h: 112,
      badge: '时序数据库',
      title: 'Prometheus',
      subtitle: '定期 Pull 抓取 · 存数周/数月',
      accent: 'warn',
      defaultItems: [{ kind: 'pill', text: '含业务 QPS / P99 / 错误率', tone: 'amber' }],
    },
    {
      id: 'graf',
      x: 656,
      y: 274,
      w: 250,
      h: 112,
      badge: '可观测消费',
      title: 'Grafana & Alertmanager',
      subtitle: '历史趋势分析与值班告警',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '支持回溯 30 天曲线', tone: 'sage' }],
    },
  ],
  paths: [
    { id: 'cMs', d: 'M 242 184 L 332 122' },
    { id: 'msHpa', d: 'M 580 122 L 656 122' },
    { id: 'cProm', d: 'M 242 256 L 332 330' },
    { id: 'pGraf', d: 'M 580 330 L 656 330' },
  ],
  scenarios: [
    {
      id: 'metrics',
      label: '两条指标链并行',
      steps: [
        {
          id: 'mt-1',
          shortLabel: '核心指标链',
          tag: 'Metrics Server',
          title: 'Metrics Server 极轻极快，只回答“此刻用了多少 CPU/内存”',
          description:
            '它是 K8s 自动扩缩容（第 18 节）的专用数据源，只把最新几分钟的数据放在内存里。你查不到昨天下午 3 点的曲线，也存不了自定义业务 QPS。',
          formula: 'cAdvisor → Metrics Server (内存) → HPA / kubectl top',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'cMs',
              label: 'CPU/Mem',
              tone: 'violet',
              startAt: 0.15,
              duration: 0.95,
              onArrivePhase: 1,
              note: 'Metrics Server 刷新最新资源快照',
            },
            {
              id: 's2',
              pathId: 'msHpa',
              label: '触发查询',
              tone: 'sage',
              startAt: 1.25,
              duration: 0.95,
              onArrivePhase: 2,
              note: 'HPA 获取最新均值完成决策',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '短周期链路就绪' : '聚合核心指标',
            statusTone: 'violet',
            lensBadge: 'Core API',
            lensLines: [
              { cls: '', txt: 'metrics.k8s.io/v1beta1 (仅内存缓存)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt:
                  p >= 2
                    ? '+ 供 kubectl top / HPA 实时读取'
                    : '  从 kubelet /metrics/resource 抓取...',
              },
            ],
            activePaths: p >= 1 ? ['cMs', 'msHpa'] : ['cMs'],
            pathTones: { cMs: 'violet', msHpa: 'sage' },
            nodes: {
              cadvisor: { active: true, statusTone: 'blue' },
              ms: { active: p >= 1, statusTone: 'violet' },
              hpa: { active: p >= 2, statusTone: 'sage', pulse: p >= 2 },
            },
            telemetry: [
              { label: '存储方式', value: '纯内存', tone: 'violet' },
              { label: '历史趋势', value: '无', tone: 'amber' },
              { label: '核心用途', value: 'HPA / top', tone: 'sage' },
            ],
          }),
        },
        {
          id: 'mt-2',
          shortLabel: '时序监控链',
          tag: 'Prometheus',
          title: '要画历史大盘和发告警，必须走 Prometheus 时序库',
          description:
            'Prometheus 既能抓取 cAdvisor 底层资源，也能抓取你业务暴露的 /metrics（如订单延迟 P99、HTTP 5xx 比率），持久化到磁盘供 Grafana 绘图和 Alertmanager 告警。',
          formula: 'cAdvisor + App /metrics → Prometheus TSDB → Grafana / 告警',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'cProm',
              label: 'Scrape 15s',
              tone: 'amber',
              startAt: 0.15,
              duration: 0.95,
              onArrivePhase: 1,
              note: 'Prometheus 每 15s 拉取并写入时序数据库',
            },
            {
              id: 's2',
              pathId: 'pGraf',
              label: 'PromQL',
              tone: 'sage',
              startAt: 1.25,
              duration: 0.95,
              onArrivePhase: 2,
              note: 'Grafana 大盘与告警规则实时计算中',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '监控告警已闭环' : '拉取写入 TSDB',
            statusTone: 'sage',
            lensBadge: '时序库 TSDB',
            lensLines: [
              { cls: '', txt: 'scrape_interval: 15s (Pull 模式)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ alert: P99 > 500ms 持续 2m 触发告警' : '  写入 TSDB 块文件...',
              },
            ],
            activePaths: p >= 1 ? ['cProm', 'pGraf'] : ['cProm'],
            pathTones: { cProm: 'amber', pGraf: 'sage' },
            nodes: {
              cadvisor: { active: true, statusTone: 'blue' },
              prom: { active: p >= 1, statusTone: 'amber' },
              graf: { active: p >= 2, statusTone: 'sage', pulse: p >= 2 },
            },
            telemetry: [
              { label: '存储周期', value: '数周 ~ 数月', tone: 'sage' },
              { label: '业务指标', value: '支持', tone: 'sage' },
              { label: '采集模式', value: '定期 Pull', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-metrics-quiz',
    question: '为什么不能直接拿 Metrics Server 来画“过去 30 天的 CPU 趋势图”？',
    options: ['它仅在内存存最新快照，不存历史', '它只能统计内存不能统计 CPU'],
    correctIndex: 0,
    explanation:
      'Metrics Server 的设计目标就是轻量服务于 HPA 和 kubectl top，不落盘存储长周期时序历史。',
  },
  companion: {
    id: 'diff',
    label: '选型对比',
    eyebrow: '为什么装两套',
    title: 'Metrics Server 与 Prometheus 各司其职',
    desc: '二者不是替代关系，生产集群往往同时运行。',
    cards: [
      {
        title: 'Metrics Server',
        badge: '轻量内置',
        badgeTone: 'violet',
        lines: [{ label: '定位', text: '低延迟提供实时 CPU/内存，专供调度参考、top、HPA。' }],
      },
      {
        title: 'Prometheus',
        badge: '全功能监控',
        badgeTone: 'amber',
        lines: [{ label: '定位', text: '历史查询、PromQL、业务自定义指标、告警与复盘。' }],
      },
    ],
  },
};

export function MetricsPipelineLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
