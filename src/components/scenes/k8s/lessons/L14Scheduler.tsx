import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '16 · 调度器内部机制：过滤、打分与亲和性',
  canvasAriaLabel: 'kube-scheduler 过滤打分与节点选择画布',
  svgAriaLabel: 'Pending Pod 经过 Filter 过滤和 Score 打分最终绑定至最高分节点',
  lensTitle: '实时调度日志',
  nextLabel: '前往第 17 节：资源配额、QoS 与 OOMKilled',
  nextHref: '/kubernetes/15-resources-qos/',
  viewBox: '0 0 960 468',
  zones: [
    { id: 'sched', x: 24, y: 16, w: 300, h: 436, label: 'kube-scheduler 调度流水线' },
    { id: 'pool', x: 356, y: 16, w: 580, h: 436, label: '候选工作节点池' },
  ],
  nodes: [
    {
      id: 'pod',
      x: 48,
      y: 68,
      w: 252,
      h: 124,
      badge: '待调度任务',
      title: 'Pod：ai-worker',
      subtitle: '需求：GPU × 1 · 内存 4Gi',
      accent: 'warn',
      defaultItems: [{ kind: 'pill', text: 'nodeName: <未绑定>', tone: 'amber', mono: true }],
    },
    {
      id: 'pipe',
      x: 48,
      y: 244,
      w: 252,
      h: 164,
      badge: '三阶段决策',
      title: 'Filter → Score → Bind',
      subtitle: '先淘汰不合格，再挑最优解',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: '1. Filter', val: '硬性门槛', tone: 'blue' },
        { kind: 'kv', key: '2. Score', val: '软性打分 0~100', tone: 'violet' },
        { kind: 'kv', key: '3. Bind', val: '写回 nodeName', tone: 'sage' },
      ],
    },
    {
      id: 'n1',
      x: 384,
      y: 66,
      w: 524,
      h: 110,
      badge: '候选节点',
      title: 'Node-01（通用 CPU 机）',
      subtitle: '无 GPU · 剩余内存 16Gi',
      accent: 'neutral',
      defaultItems: [{ kind: 'pill', text: '等待评估...', tone: 'blue' }],
    },
    {
      id: 'n2',
      x: 384,
      y: 196,
      w: 524,
      h: 110,
      badge: '候选节点',
      title: 'Node-02（GPU 专用机）',
      subtitle: '污点：gpu=reserved:NoSchedule',
      accent: 'neutral',
      defaultItems: [{ kind: 'pill', text: '等待评估...', tone: 'blue' }],
    },
    {
      id: 'n3',
      x: 384,
      y: 326,
      w: 524,
      h: 110,
      badge: '候选节点',
      title: 'Node-03（GPU 共享机）',
      subtitle: '有 GPU · 空闲内存 24Gi · 已预拉镜像',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '等待评估...', tone: 'blue' }],
    },
  ],
  paths: [
    { id: 'pPipe', d: 'M 174 192 L 174 244' },
    { id: 'sN1', d: 'M 300 294 C 340 294, 340 121, 384 121' },
    { id: 'sN2', d: 'M 300 318 C 340 318, 340 251, 384 251' },
    { id: 'sN3', d: 'M 300 342 C 340 342, 340 381, 384 381' },
  ],
  scenarios: [
    {
      id: 'schedule',
      label: '调度过滤与打分',
      steps: [
        {
          id: 'sc-1',
          shortLabel: 'Filter 过滤',
          tag: '硬性筛选',
          title: '先做“一票否决”：没 GPU 或带未容忍污点的全淘汰',
          description:
            'kube-scheduler 先按硬性条件筛一遍：Node-01 没有 GPU（亲和性/资源不符）；Node-02 贴了污点牌子且 Pod 没带容忍钥匙（Toleration），双双淘汰。',
          formula: 'Filter(3 节点) → 仅剩 Node-03 通过',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'sN1',
              label: '无 GPU',
              tone: 'coral',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'Node-01 被过滤淘汰：缺少 GPU 资源',
            },
            {
              id: 's2',
              pathId: 'sN2',
              label: '污点拦截',
              tone: 'coral',
              startAt: 0.4,
              duration: 1.0,
              onArrivePhase: 2,
              note: 'Node-02 被过滤淘汰：存在未容忍污点',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '淘汰 2 台 · 余 1 台' : '正在过滤节点',
            statusTone: p >= 2 ? 'amber' : 'blue',
            lensBadge: 'Filter',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--del' : '',
                txt: p >= 1 ? '- Node-01: 淘汰 (Insufficient GPU)' : '  检查 Node-01...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--del' : '',
                txt: p >= 2 ? '- Node-02: 淘汰 (Untolerated Taint)' : '  检查 Node-02...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ Node-03: 通过全部硬性过滤' : '  检查 Node-03...',
              },
            ],
            activePaths: ['sN1', 'sN2'],
            pathTones: { sN1: 'coral', sN2: 'coral' },
            nodes: {
              pipe: { active: true, statusTone: 'blue' },
              n1: {
                dimmed: p >= 1,
                accent: 'danger',
                statusTone: 'coral',
                items: [
                  { kind: 'pill', text: p >= 1 ? '淘汰：缺少 GPU' : '评估中...', tone: 'coral' },
                ],
              },
              n2: {
                dimmed: p >= 2,
                accent: 'danger',
                statusTone: 'coral',
                items: [
                  { kind: 'pill', text: p >= 2 ? '淘汰：污点未容忍' : '评估中...', tone: 'coral' },
                ],
              },
              n3: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'blue',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 2 ? '通过 Filter ✓' : '评估中...',
                    tone: p >= 2 ? 'sage' : 'blue',
                  },
                ],
              },
            },
            telemetry: [
              { label: '候选节点', value: '3', tone: 'blue' },
              { label: '通过过滤', value: p >= 2 ? '1' : '计算中', tone: 'sage' },
              { label: '淘汰原因', value: '资源/污点', tone: 'coral' },
            ],
          }),
        },
        {
          id: 'sc-2',
          shortLabel: 'Score & Bind',
          tag: '最优落位',
          title: '给幸存节点综合打分，写回 nodeName 完成绑定',
          description:
            '对通过 Filter 的节点按空闲资源均衡、镜像本地缓存、反亲和打散等维度打分（0~100），选出最高分 Node-03 并写回 apiserver，随后交由 kubelet 启动容器。',
          formula: 'Score(Node-03) = 86 → Bind(nodeName = Node-03)',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'sN3',
              label: 'Bind Node-03',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.4,
              onArrivePhase: 1,
              note: '已将 ai-worker 绑定到 Node-03（得分 86）',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已绑定 Node-03' : '打分优选',
            statusTone: 'sage',
            lensBadge: 'Bound',
            lensLines: [
              { cls: '', txt: 'score: Node-03 = 86 (内存充裕+有镜像)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ spec.nodeName: Node-03  ✓' : '  写入 Binding 对象中...',
              },
            ],
            activePaths: ['sN3'],
            pathTones: { sN3: 'sage' },
            nodes: {
              pod: {
                active: p >= 1,
                statusTone: p >= 1 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 1 ? 'nodeName: Node-03 ✓' : '等待 Bind...',
                    tone: p >= 1 ? 'sage' : 'amber',
                    mono: true,
                  },
                ],
              },
              n1: {
                dimmed: true,
                items: [{ kind: 'pill', text: '已淘汰（无 GPU）', tone: 'coral' }],
              },
              n2: {
                dimmed: true,
                items: [{ kind: 'pill', text: '已淘汰（污点拦截）', tone: 'coral' }],
              },
              n3: {
                active: true,
                accent: 'data',
                statusTone: 'sage',
                pulse: p >= 1,
                items: [
                  {
                    kind: 'bar',
                    label: '综合调度得分',
                    pct: 86,
                    tone: 'sage',
                    valueText: '86 / 100',
                  },
                ],
              },
            },
            telemetry: [
              { label: '当选节点', value: 'Node-03', tone: 'sage' },
              { label: '综合得分', value: '86', tone: 'sage' },
              { label: 'Pod 状态', value: p >= 1 ? 'Scheduled' : 'Pending', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-sched-quiz',
    question:
      '某节点打了污点 gpu=true:NoSchedule，Pod 配置了对应容忍度，它就一定会被调度到该节点吗？',
    options: ['一定会', '不一定，容忍只是“允许”'],
    correctIndex: 1,
    explanation:
      'Toleration 只是拿到“进门资格”，不会强制吸引 Pod；若想优先/必须落在 GPU 节点，还需搭配 nodeAffinity。',
  },
  companion: {
    id: 'rules',
    label: '规则速查',
    eyebrow: '调度四件套',
    title: '污点/容忍 vs 亲和/反亲和',
    desc: '记住一句口诀：污点管“排斥谁”，亲和管“吸引谁”。',
    cards: [
      {
        title: 'Taint & Toleration（污点/容忍）',
        badge: '节点排斥',
        badgeTone: 'coral',
        lines: [{ label: '场景', text: '保护专用 GPU / 独占节点，阻止无关业务 Pod 混部进来。' }],
      },
      {
        title: 'nodeAffinity（节点亲和）',
        badge: '主动吸引',
        badgeTone: 'blue',
        lines: [{ label: '场景', text: '让计算任务优先或必须落到特定机型、地域或 SSD 节点。' }],
      },
      {
        title: 'podAntiAffinity（反亲和）',
        badge: '高可用打散',
        badgeTone: 'sage',
        lines: [{ label: '场景', text: '阻止同一服务的多个副本挤在同台机器，避免单机故障全挂。' }],
      },
    ],
  },
};

export function SchedulerLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
