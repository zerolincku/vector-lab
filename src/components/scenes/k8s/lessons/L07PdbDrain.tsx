import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '08 · 多副本高可用与优雅维护（PDB / Drain）',
  canvasAriaLabel: 'PDB 与节点 drain 优雅维护画布',
  svgAriaLabel: 'PodDisruptionBudget 保护节点维护驱逐流程示意图',
  lensTitle: '实时策略对比',
  nextLabel: '前往第 09 节：Helm 与 Kustomize：多环境配置管理',
  nextHref: '/kubernetes/09-helm-kustomize/',
  viewBox: '0 0 960 468',
  zones: [
    {
      id: 'cp',
      x: 24,
      y: 16,
      w: 912,
      h: 144,
      label: '维护指令与自愿中断预算控制（PDB: minAvailable = 3）',
    },
    {
      id: 'nodes',
      x: 24,
      y: 184,
      w: 912,
      h: 268,
      label: '工作节点（共 4 个在线副本，通过反亲和分散部署）',
    },
  ],
  nodes: [
    {
      id: 'ops',
      x: 50,
      y: 60,
      w: 230,
      h: 80,
      badge: '运维操作',
      title: 'kubectl drain Node-01',
      subtitle: '先 cordon 禁调度再驱逐',
      accent: 'warn',
    },
    {
      id: 'pdb',
      x: 365,
      y: 60,
      w: 260,
      h: 80,
      badge: '保底闸门',
      title: 'Eviction API + PDB',
      subtitle: 'minAvailable: 3 (最多同时少 1 个)',
      accent: 'control',
    },
    {
      id: 'n1',
      x: 50,
      y: 228,
      w: 260,
      h: 198,
      badge: '待维护节点',
      title: 'Node-01',
      subtitle: '计划升级内核',
      accent: 'warn',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'pod-1', tone: 'sage' },
            { label: 'pod-2', tone: 'sage' },
          ],
        },
        { kind: 'kv', key: '可调度', val: '是', tone: 'sage' },
      ],
    },
    {
      id: 'n2',
      x: 350,
      y: 228,
      w: 260,
      h: 198,
      badge: '健康节点',
      title: 'Node-02',
      subtitle: '正常运行中',
      accent: 'data',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'pod-3', tone: 'sage' },
            { label: 'pod-4', tone: 'sage' },
          ],
        },
        { kind: 'kv', key: '就绪副本', val: '2', tone: 'sage' },
      ],
    },
    {
      id: 'n3',
      x: 650,
      y: 228,
      w: 260,
      h: 198,
      badge: '接手节点',
      title: 'Node-03',
      subtitle: '空闲容量充足',
      accent: 'control',
      defaultItems: [
        { kind: 'slots', items: [{ label: '空槽位', dashed: true }] },
        { kind: 'kv', key: '就绪副本', val: '0', tone: 'blue' },
      ],
    },
  ],
  paths: [
    { id: 'opsPdb', d: 'M 280 100 L 365 100' },
    { id: 'pdbN1', d: 'M 495 140 C 495 180, 180 180, 180 228' },
    { id: 'mig13', d: 'M 310 368 C 480 434, 620 434, 650 368', dashed: true },
  ],
  scenarios: [
    {
      id: 'drain',
      label: 'PDB 保护排水',
      steps: [
        {
          id: 'pd-1',
          shortLabel: '禁调度',
          tag: 'cordon',
          title: '先贴上“暂停接新客”牌子（cordon）',
          description:
            '维护 Node-01 的第一步是标记 SchedulingDisabled（不可调度），确保不会有新 Pod 再落到这台即将重启的机器上；已有业务不受影响。',
          formula: 'cordon Node-01 → 拒绝新调度，保留现有 4/4 就绪',
          totalDuration: 2.1,
          signals: [
            {
              id: 's1',
              pathId: 'opsPdb',
              label: 'cordon',
              tone: 'amber',
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: 'Node-01 已设为不可调度，开始检查 PDB 预算',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? 'Node-01 已隔离' : '准备排水',
            statusTone: 'amber',
            lensBadge: 'allowed=1',
            lensLines: [
              { cls: '', txt: 'PDB minAvailable: 3 (当前就绪 4)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ Node-01: SchedulingDisabled' : '  等待标记 cordon...',
              },
              { cls: '', txt: '  当前可安全驱逐额度: 1 个' },
            ],
            activePaths: ['opsPdb'],
            pathTones: { opsPdb: 'amber' },
            nodes: {
              ops: { active: true, statusTone: 'amber' },
              n1: {
                active: p >= 1,
                statusTone: 'amber',
                items: [
                  {
                    kind: 'slots',
                    items: [
                      { label: 'pod-1', tone: 'sage' },
                      { label: 'pod-2', tone: 'sage' },
                    ],
                  },
                  {
                    kind: 'kv',
                    key: '可调度',
                    val: p >= 1 ? '否 (cordon)' : '是',
                    tone: p >= 1 ? 'amber' : 'sage',
                  },
                ],
              },
            },
            telemetry: [
              { label: '在线就绪', value: '4 / 4', tone: 'sage' },
              { label: '保底线', value: '≥ 3', tone: 'blue' },
              { label: '驱逐额度', value: '1', tone: 'amber' },
            ],
          }),
        },
        {
          id: 'pd-2',
          shortLabel: '拦截并发',
          tag: '驱逐闸门',
          title: '驱逐 pod-1 放行，同时驱逐 pod-2 被 429 拦截',
          description:
            'PDB 就像安全门禁：它允许先请走 pod-1（就绪数 4→3，仍守住保底线），但立刻拒绝同时请走 pod-2（返回 HTTP 429 Too Many Requests），避免两个副本一起断档。',
          formula: 'evict(pod-1): 200 OK · evict(pod-2): 429 拦截',
          totalDuration: 2.6,
          signals: [
            {
              id: 's1',
              pathId: 'pdbN1',
              label: '驱逐 pod-1',
              tone: 'amber',
              startAt: 0.15,
              duration: 1.2,
              onArrivePhase: 1,
              note: 'pod-1 放行退场，剩余可用额度降为 0',
            },
            {
              id: 's2',
              pathId: 'mig13',
              label: '重建 pod-1',
              tone: 'blue',
              startAt: 1.2,
              duration: 1.15,
              onArrivePhase: 2,
              note: 'pod-1 已在 Node-03 启动并等待就绪',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '拦截第 2 个驱逐' : '放行 pod-1',
            statusTone: p >= 1 ? 'coral' : 'amber',
            lensBadge: 'allowed=0',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ evict pod-1: 200 OK (剩余就绪 3)' },
              { cls: 'pl-yaml-line--del', txt: '! evict pod-2: 429 (违反 PDB 最小 3)' },
              {
                cls: '',
                txt: p >= 2 ? '  等待 Node-03 的 pod-1 就绪...' : '  正在调度替补 Pod...',
              },
            ],
            activePaths: p >= 2 ? ['mig13'] : ['pdbN1'],
            pathTones: { pdbN1: 'amber', mig13: 'blue' },
            nodes: {
              pdb: { active: true, statusTone: 'coral', pulse: true },
              n1: {
                active: true,
                statusTone: 'amber',
                items: [
                  {
                    kind: 'slots',
                    items: [
                      { label: 'pod-1 退', tone: 'amber', dashed: true },
                      { label: 'pod-2 留', tone: 'sage' },
                    ],
                  },
                  { kind: 'kv', key: 'pod-2 驱逐', val: '429 已拦截', tone: 'coral' },
                ],
              },
              n3: {
                active: p >= 2,
                statusTone: p >= 2 ? 'blue' : undefined,
                items: [
                  {
                    kind: 'slots',
                    items: [
                      {
                        label: p >= 2 ? 'pod-1n' : '空槽位',
                        tone: p >= 2 ? 'blue' : undefined,
                        dashed: p < 2,
                      },
                    ],
                  },
                  { kind: 'kv', key: '就绪副本', val: p >= 2 ? '启动中' : '0', tone: 'blue' },
                ],
              },
            },
            telemetry: [
              { label: '在线就绪', value: '3 / 4', tone: 'amber' },
              { label: '保底线', value: '≥ 3', tone: 'sage' },
              { label: '驱逐额度', value: '0', tone: 'coral' },
            ],
          }),
        },
        {
          id: 'pd-3',
          shortLabel: '排空完成',
          tag: '接力迁移',
          title: '等 pod-1 在 Node-03 就绪后，再放行 pod-2',
          description:
            '直到 Node-03 上的新 pod-1 通过 Readiness 探针，就绪数回到 4，PDB 才重新释放 1 个额度并放行 pod-2。整个升级过程线上始终 ≥ 3 个副本服务。',
          formula: 'pod-1n 就绪 (4/4) → 放行 pod-2 → Node-01 清空',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'mig13',
              label: '接力 pod-2',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.4,
              onArrivePhase: 1,
              note: 'Node-01 已全部排空，可安全重启升级',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '可安全维护' : '迁移最后 1 个',
            statusTone: 'sage',
            lensBadge: '4/4 在线',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ pod-1n / pod-2n: Node-03 就绪' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ Node-01: 0 业务 Pod，可重启升级' : '  等待 pod-2n 就绪...',
              },
            ],
            activePaths: ['mig13'],
            pathTones: { mig13: 'sage' },
            nodes: {
              pdb: { active: true, statusTone: 'sage' },
              n1: {
                dimmed: p >= 1,
                statusTone: 'sage',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 1 ? '已排空 · 可安全升级' : '正在排空 pod-2',
                    tone: p >= 1 ? 'sage' : 'amber',
                  },
                ],
              },
              n3: {
                active: true,
                accent: 'data',
                statusTone: 'sage',
                pulse: p >= 1,
                items: [
                  {
                    kind: 'slots',
                    items: [
                      { label: 'pod-1n', tone: 'sage' },
                      { label: p >= 1 ? 'pod-2n' : '创建中', tone: p >= 1 ? 'sage' : 'blue' },
                    ],
                  },
                  { kind: 'kv', key: '就绪副本', val: p >= 1 ? '2' : '1', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: '在线就绪', value: p >= 1 ? '4 / 4' : '3 / 4', tone: 'sage' },
              { label: '最低跌至', value: '3 (未断流)', tone: 'sage' },
              { label: 'Node-01', value: p >= 1 ? '已清空' : '排水中', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-pdb-quiz',
    question:
      '如果 Deployment 只有 1 个副本，且 PDB 设置了 minAvailable: 1，执行 drain 会发生什么？',
    options: ['忽略 PDB 直接删掉', '永久阻塞等待人工介入'],
    correctIndex: 1,
    explanation:
      '允许中断额度永远为 0，Eviction API 会一直返回 429 保护该副本，导致节点 drain 卡住。生产服务应至少保留 2 个副本。',
  },
  companion: {
    id: 'tips',
    label: '避坑指南',
    eyebrow: '高可用组合拳',
    title: 'PDB 必须搭配反亲和才能生效',
    desc: '只在配置里写 PDB 并不等于真正高可用，还需要防止所有副本挤在同一台机器。',
    cards: [
      {
        title: '仅管“自愿中断”',
        badge: '边界提示',
        badgeTone: 'amber',
        lines: [
          { label: '说明', text: 'PDB 能防 drain、自动缩容等自愿中断，不能阻止硬件宕机或断电。' },
        ],
      },
      {
        title: '反亲和打散',
        badge: '最佳实践',
        badgeTone: 'sage',
        lines: [
          {
            label: '做法',
            text: '结合 topologySpreadConstraints 把副本均匀打散到不同节点或可用区。',
          },
        ],
      },
    ],
  },
};

export function PdbDrainLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
