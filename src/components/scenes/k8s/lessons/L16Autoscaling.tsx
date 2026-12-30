import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '18 · 三层弹性伸缩：HPA、VPA 与节点扩容',
  canvasAriaLabel: 'HPA VPA 与 Cluster Autoscaler 三层弹性伸缩画布',
  svgAriaLabel: '指标采集驱动 HPA 横向扩容再触发节点不足自动扩节点闭环图',
  lensTitle: '实时扩缩容计算',
  nextLabel: '前往第 19 节：控制面高可用与 etcd Raft 共识',
  nextHref: '/kubernetes/17-etcd-raft/',
  viewBox: '0 0 960 468',
  zones: [
    {
      id: 'obs',
      x: 24,
      y: 16,
      w: 912,
      h: 144,
      label: '指标采集与决策闭环（本质仍是第 01 节的调谐循环）',
    },
    {
      id: 'scale',
      x: 24,
      y: 184,
      w: 912,
      h: 268,
      label: '横向副本（HPA）· 纵向规格（VPA）· 节点池（Cluster Autoscaler）',
    },
  ],
  nodes: [
    {
      id: 'metrics',
      x: 52,
      y: 60,
      w: 256,
      h: 80,
      badge: '指标聚合',
      title: 'Metrics Server',
      subtitle: '实时汇总 CPU / 内存占用',
      accent: 'compute',
    },
    {
      id: 'hpa',
      x: 374,
      y: 60,
      w: 256,
      h: 80,
      badge: '横向决策',
      title: 'HPA 控制器',
      subtitle: '目标 CPU 50% · min 2 / max 6',
      accent: 'control',
    },
    {
      id: 'ca',
      x: 696,
      y: 60,
      w: 214,
      h: 80,
      badge: '算力兜底',
      title: 'Cluster Autoscaler',
      subtitle: '发现 Pending 就扩节点',
      accent: 'warn',
    },
    {
      id: 'deploy',
      x: 52,
      y: 228,
      w: 410,
      h: 198,
      badge: '第 1 层 · 横向多开',
      title: 'Deployment：shop-api',
      subtitle: '修改 spec.replicas 驱动调谐循环',
      accent: 'data',
      defaultItems: [
        {
          kind: 'bar',
          label: '平均 CPU 利用率（目标 50%）',
          pct: 45,
          tone: 'sage',
          valueText: '45%',
        },
        {
          kind: 'slots',
          items: [
            { label: 'pod-1', tone: 'sage' },
            { label: 'pod-2', tone: 'sage' },
          ],
        },
      ],
    },
    {
      id: 'cluster',
      x: 506,
      y: 228,
      w: 404,
      h: 198,
      badge: '第 3 层 · 机器扩容',
      title: '工作节点池',
      subtitle: '当现有节点塞不下新 Pod',
      accent: 'control',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'Node-01 满', tone: 'amber' },
            { label: 'Node-02 满', tone: 'amber' },
          ],
        },
        { kind: 'note', text: '若仍需扩容，自动向云厂商申请 Node-03', tone: 'blue' },
      ],
    },
  ],
  paths: [
    { id: 'mHpa', d: 'M 308 100 L 374 100' },
    { id: 'hpaDep', d: 'M 502 140 C 502 180, 256 180, 256 228' },
    { id: 'depCa', d: 'M 462 326 C 520 198, 740 198, 803 140', dashed: true },
    { id: 'caNode', d: 'M 803 140 L 803 228' },
  ],
  scenarios: [
    {
      id: 'spike',
      label: '大促洪峰扩容',
      steps: [
        {
          id: 'as-1',
          shortLabel: 'CPU 飙升',
          tag: '计算目标副本',
          title: '平均 CPU 飙到 100%，HPA 套公式算出需要 4 个副本',
          description:
            '公式非常直白：期望副本 = 向上取整（当前副本 × 当前利用率 ÷ 目标利用率）。现在 2 × 100% ÷ 50% = 4，HPA 直接去改 Deployment 的 spec.replicas！',
          formula: 'ceil(2 × 100% / 50%) = 4 副本',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'mHpa',
              label: 'CPU 100%',
              tone: 'amber',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'HPA 算出期望副本数：2 → 4',
            },
            {
              id: 's2',
              pathId: 'hpaDep',
              label: 'replicas=4',
              tone: 'blue',
              startAt: 1.25,
              duration: 1.0,
              onArrivePhase: 2,
              note: '已写回 Deployment，控制平面新建 2 个 Pod',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '扩容 2 → 4 中' : '检测到负载激增',
            statusTone: p >= 1 ? 'amber' : 'blue',
            lensBadge: 'HPA 触发',
            lensLines: [
              { cls: '', txt: 'targetCPU: 50% · current: 100%' },
              { cls: 'pl-yaml-line--del', txt: '- spec.replicas: 2' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ spec.replicas: 4 (公式 2×100/50)' : '  计算目标副本数...',
              },
            ],
            activePaths: p >= 1 ? ['mHpa', 'hpaDep'] : ['mHpa'],
            pathTones: { mHpa: 'amber', hpaDep: 'blue' },
            nodes: {
              metrics: { active: true, statusTone: 'amber' },
              hpa: { active: p >= 1, statusTone: 'blue', pulse: p >= 1 },
              deploy: {
                active: p >= 2,
                statusTone: 'amber',
                items: [
                  {
                    kind: 'bar',
                    label: '平均 CPU 利用率（目标 50%）',
                    pct: 100,
                    tone: 'coral',
                    valueText: '100%!',
                  },
                  {
                    kind: 'slots',
                    items: [
                      { label: 'pod-1', tone: 'sage' },
                      { label: 'pod-2', tone: 'sage' },
                      { label: 'pod-3 Pending', tone: 'amber', dashed: true },
                      { label: 'pod-4 Pending', tone: 'amber', dashed: true },
                    ],
                  },
                ],
              },
            },
            telemetry: [
              { label: '当前副本', value: '2', tone: 'blue' },
              { label: '目标副本', value: p >= 1 ? '4' : '2', tone: 'amber' },
              { label: 'CPU 均值', value: '100%', tone: 'coral' },
            ],
          }),
        },
        {
          id: 'as-2',
          shortLabel: '节点不够扩机',
          tag: 'Cluster Autoscaler',
          title: '老节点已塞满，Cluster Autoscaler 自动拉起 Node-03',
          description:
            'HPA 只管“加 Pod”，不管“机器够不够”。当 pod-3/4 因资源不足卡在 Pending，Cluster Autoscaler 接棒向云平台申请新节点 Node-03，随后新 Pod 顺利就绪、CPU 回落到 50%。',
          formula: 'Pod Pending → CA 扩 Node-03 → 4/4 就绪，CPU 降至 50%',
          totalDuration: 2.6,
          signals: [
            {
              id: 's1',
              pathId: 'depCa',
              label: 'Pending 告警',
              tone: 'amber',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'CA 检测到资源不足，申请新节点 Node-03',
            },
            {
              id: 's2',
              pathId: 'caNode',
              label: '上线 Node-03',
              tone: 'sage',
              startAt: 1.25,
              duration: 1.1,
              onArrivePhase: 2,
              note: 'Node-03 加入集群，新副本就绪，CPU 恢复 50%',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '扩容完成 · 50%' : '申请新节点中',
            statusTone: p >= 2 ? 'sage' : 'amber',
            lensBadge: p >= 2 ? '已稳态' : '扩机中',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ ClusterAutoscaler: NodeGroup 2 → 3' : '  监测 Pending Pod...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ Ready: 4/4 · avg CPU: 50%  ✓' : '  等待 Node-03 注册上线...',
              },
            ],
            activePaths: p >= 1 ? ['caNode'] : ['depCa'],
            pathTones: { depCa: 'amber', caNode: 'sage' },
            nodes: {
              ca: { active: true, statusTone: p >= 2 ? 'sage' : 'amber', pulse: true },
              deploy: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'bar',
                    label: '平均 CPU 利用率（目标 50%）',
                    pct: p >= 2 ? 50 : 80,
                    tone: p >= 2 ? 'sage' : 'amber',
                    valueText: p >= 2 ? '50% ✓' : '80%',
                  },
                  {
                    kind: 'slots',
                    items: [
                      { label: 'pod-1', tone: 'sage' },
                      { label: 'pod-2', tone: 'sage' },
                      { label: 'pod-3', tone: p >= 2 ? 'sage' : 'blue' },
                      { label: 'pod-4', tone: p >= 2 ? 'sage' : 'blue' },
                    ],
                  },
                ],
              },
              cluster: {
                active: true,
                statusTone: p >= 2 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'slots',
                    items: [
                      { label: 'Node-01', tone: 'sage' },
                      { label: 'Node-02', tone: 'sage' },
                      {
                        label: p >= 2 ? 'Node-03 ✓' : '扩容中...',
                        tone: p >= 2 ? 'sage' : 'amber',
                        dashed: p < 2,
                      },
                    ],
                  },
                  {
                    kind: 'note',
                    text: p >= 2 ? '低峰期会等待冷却窗口后再缓慢缩容' : '正在向云厂商申请新节点...',
                    tone: p >= 2 ? 'sage' : 'blue',
                  },
                ],
              },
            },
            telemetry: [
              { label: '节点数', value: p >= 2 ? '3' : '2', tone: 'sage' },
              { label: '就绪副本', value: p >= 2 ? '4 / 4' : '2 / 4', tone: 'sage' },
              {
                label: 'CPU 均值',
                value: p >= 2 ? '50%' : '100%',
                tone: p >= 2 ? 'sage' : 'amber',
              },
            ],
          }),
        },
      ],
    },
    {
      id: 'vpa',
      label: 'VPA 纵向调优',
      steps: [
        {
          id: 'as-vpa',
          shortLabel: '调整单机规格',
          tag: 'VPA 推荐',
          title: '单副本内存逼近上限，VPA 自动把规格调大到 1Gi',
          description:
            '有些有状态或单线程服务不适合横向多开。VPA 持续观察历史用量，算出更合理的 requests / limits，并在重建 Pod 时由准入 Webhook 注入新规格。',
          formula: '历史峰值 480Mi → VPA 建议 mem: 1Gi（重建生效）',
          totalDuration: 2.4,
          signals: [
            {
              id: 's1',
              pathId: 'mHpa',
              label: '历史采样',
              tone: 'violet',
              startAt: 0.15,
              duration: 0.95,
              onArrivePhase: 1,
              note: 'VPA Recommender 分析出内存 requests 偏小',
            },
            {
              id: 's2',
              pathId: 'hpaDep',
              label: 'mem: 1Gi',
              tone: 'sage',
              startAt: 1.25,
              duration: 0.95,
              onArrivePhase: 2,
              note: '重建 Pod 时已自动注入 1Gi 规格，远离 OOM',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '已纵向升配 1Gi' : 'VPA 评估用量',
            statusTone: p >= 2 ? 'sage' : 'violet',
            lensBadge: 'VPA',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- memory.requests: 512Mi (易 OOM)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt:
                  p >= 2 ? '+ memory.requests: 1Gi (重建后生效)' : '  Recommender 计算新推荐值...',
              },
            ],
            activePaths: p >= 1 ? ['hpaDep'] : ['mHpa'],
            pathTones: { mHpa: 'violet', hpaDep: 'sage' },
            nodes: {
              metrics: { active: true, statusTone: 'violet' },
              hpa: {
                active: p >= 1,
                title: 'VPA 推荐器',
                subtitle: '仅改规格，不改副本数',
                statusTone: 'violet',
                pulse: p >= 1,
              },
              deploy: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'bar',
                    label: '内存占用 / 配额',
                    pct: p >= 2 ? 48 : 94,
                    tone: p >= 2 ? 'sage' : 'coral',
                    valueText: p >= 2 ? '480Mi / 1Gi ✓' : '480Mi / 512Mi!',
                  },
                  {
                    kind: 'slots',
                    items: [
                      {
                        label: p >= 2 ? 'pod-1 (1Gi)' : 'pod-1 (512Mi)',
                        tone: p >= 2 ? 'sage' : 'amber',
                      },
                    ],
                  },
                ],
              },
            },
            telemetry: [
              { label: '调节维度', value: '纵向规格', tone: 'violet' },
              { label: '新内存', value: p >= 2 ? '1Gi' : '512Mi', tone: p >= 2 ? 'sage' : 'amber' },
              { label: '避坑提示', value: '勿同控 CPU', tone: 'coral' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-hpa-quiz',
    question: '为什么 HPA 扩容易快、缩容默认要等 5 分钟冷却窗口（stabilizationWindow）？',
    options: ['防止流量毛刺引发频繁抖动', '因为删除 Pod 比创建慢'],
    correctIndex: 0,
    explanation:
      '扩容要快速抗住洪峰，缩容则保守等待稳定窗口，避免指标刚回落就删 Pod、下一秒流量再来又反复重建。',
  },
  companion: {
    id: 'layers',
    label: '三层分工',
    eyebrow: '弹性全景图',
    title: 'HPA、VPA 与节点扩容怎么配合？',
    desc: '三层各管一个维度，避免同时改同一个指标互相打架。',
    cards: [
      {
        title: 'HPA（横向改副本数）',
        badge: '最常用',
        badgeTone: 'sage',
        lines: [{ label: '做法', text: '无状态服务按 CPU / 内存 / QPS 增减 Pod 数量。' }],
      },
      {
        title: 'VPA（纵向改单机规格）',
        badge: '有状态推荐',
        badgeTone: 'violet',
        lines: [{ label: '注意', text: '不要和 HPA 同时盯着 CPU，否则两边会互相抢调。' }],
      },
      {
        title: 'Cluster Autoscaler（加减节点）',
        badge: '基础设施层',
        badgeTone: 'blue',
        lines: [{ label: '做法', text: '看见 Pending 就向云平台要机器，节点长期空载再回收。' }],
      },
    ],
  },
};

export function AutoscalingLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
