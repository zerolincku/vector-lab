import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '15 · StatefulSet 与无头服务',
  canvasAriaLabel: 'StatefulSet 有序部署与 Headless Service 画布',
  svgAriaLabel: 'StatefulSet 有序启动 db-0 到 db-2 并绑定独立 PVC 与固定 DNS 域名',
  lensTitle: '实时状态对比',
  nextLabel: '前往第 16 节：调度器内部机制',
  nextHref: '/kubernetes/14-scheduler/',
  viewBox: '0 0 960 468',
  zones: [
    {
      id: 'cp',
      x: 24,
      y: 16,
      w: 912,
      h: 144,
      label: '有序控制与直连 DNS（无头服务 clusterIP: None）',
    },
    {
      id: 'sts',
      x: 24,
      y: 184,
      w: 912,
      h: 268,
      label: '有状态副本群（固定编号 · 专属 PVC · 顺序启停）',
    },
  ],
  nodes: [
    {
      id: 'stsCtrl',
      x: 92,
      y: 60,
      w: 300,
      h: 80,
      badge: '有序控制器',
      title: 'StatefulSet：db',
      subtitle: '必须等前一个 Ready 才启下一个',
      accent: 'compute',
    },
    {
      id: 'dns',
      x: 568,
      y: 60,
      w: 300,
      h: 80,
      badge: '直连解析',
      title: 'Headless Service：db-svc',
      subtitle: 'clusterIP: None → 直接返回 Pod IP',
      accent: 'control',
    },
    {
      id: 'p0',
      x: 50,
      y: 228,
      w: 260,
      h: 198,
      badge: '序号 0 · 主节点',
      title: 'db-0',
      subtitle: 'db-0.db-svc',
      accent: 'neutral',
      defaultItems: [
        { kind: 'pill', text: '专属 pvc-db-0', tone: 'blue' },
        { kind: 'kv', key: '状态', val: '待创建', tone: 'blue' },
      ],
    },
    {
      id: 'p1',
      x: 350,
      y: 228,
      w: 260,
      h: 198,
      badge: '序号 1 · 从节点',
      title: 'db-1',
      subtitle: 'db-1.db-svc',
      accent: 'neutral',
      defaultItems: [
        { kind: 'pill', text: '专属 pvc-db-1', tone: 'blue' },
        { kind: 'kv', key: '状态', val: '等待 db-0 就绪', tone: 'amber' },
      ],
    },
    {
      id: 'p2',
      x: 650,
      y: 228,
      w: 260,
      h: 198,
      badge: '序号 2 · 从节点',
      title: 'db-2',
      subtitle: 'db-2.db-svc',
      accent: 'neutral',
      defaultItems: [
        { kind: 'pill', text: '专属 pvc-db-2', tone: 'blue' },
        { kind: 'kv', key: '状态', val: '等待 db-1 就绪', tone: 'amber' },
      ],
    },
  ],
  paths: [
    { id: 'c0', d: 'M 242 140 L 180 228' },
    { id: 'c1', d: 'M 242 140 L 480 228' },
    { id: 'c2', d: 'M 242 140 L 780 228' },
    { id: 'd0', d: 'M 718 140 C 620 176, 300 176, 180 228', dashed: true },
  ],
  scenarios: [
    {
      id: 'ordered',
      label: '有序部署 0 → 1 → 2',
      steps: [
        {
          id: 'ss-1',
          shortLabel: '先启 db-0',
          tag: '顺序创建',
          title: '先启动 0 号主节点，并绑定专属盘 pvc-db-0',
          description:
            'Deployment 的 Pod 像可随时互换的“外卖骑手”；但数据库主从有先后顺序和各自数据盘。StatefulSet 严格按 0 → 1 → 2 顺序创建，db-0 不 Ready，db-1 绝不启动。',
          formula: 'Start: db-0 (bind pvc-db-0) → Wait Ready',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'c0',
              label: '启动 db-0',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.4,
              onArrivePhase: 1,
              note: 'db-0 已就绪并独占 pvc-db-0',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? 'db-0 就绪' : '创建 db-0 中',
            statusTone: p >= 1 ? 'sage' : 'blue',
            lensBadge: '1 / 3',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ db-0: Ready (pvc-db-0)' : '  db-0: 启动主库中...',
              },
              { cls: '', txt: '  db-1 / db-2: 严格排队等待' },
            ],
            activePaths: ['c0'],
            pathTones: { c0: 'sage' },
            nodes: {
              stsCtrl: { active: true, statusTone: 'violet' },
              p0: {
                active: true,
                accent: 'data',
                statusTone: p >= 1 ? 'sage' : 'blue',
                pulse: p >= 1,
                items: [
                  { kind: 'pill', text: '专属 pvc-db-0 ✓', tone: 'sage' },
                  {
                    kind: 'kv',
                    key: '状态',
                    val: p >= 1 ? 'Ready (主库)' : '启动中',
                    tone: p >= 1 ? 'sage' : 'blue',
                  },
                ],
              },
            },
            telemetry: [
              { label: '已就绪', value: p >= 1 ? '1 / 3' : '0 / 3', tone: 'sage' },
              { label: '当前动作', value: '启动 db-0', tone: 'blue' },
              { label: '独立卷', value: '1 Pod : 1 PVC', tone: 'violet' },
            ],
          }),
        },
        {
          id: 'ss-2',
          shortLabel: '依次拉起',
          tag: '链式扩容',
          title: 'db-0 就绪后再启 db-1，最后启 db-2',
          description:
            'db-1 和 db-2 各自通过固定域名找到 db-0 拉取主从同步数据，并各自挂上 pvc-db-1 与 pvc-db-2；缩容时则按 2 → 1 → 0 逆序安全关停。',
          formula: 'db-0 Ready → db-1 Ready → db-2 Ready（缩容逆序）',
          totalDuration: 3.0,
          signals: [
            {
              id: 's1',
              pathId: 'c1',
              label: '启动 db-1',
              tone: 'sage',
              startAt: 0.15,
              duration: 1.1,
              onArrivePhase: 1,
              note: 'db-1 已就绪并加入主从复制',
            },
            {
              id: 's2',
              pathId: 'c2',
              label: '启动 db-2',
              tone: 'sage',
              startAt: 1.4,
              duration: 1.1,
              onArrivePhase: 2,
              note: 'db-2 已就绪，3 节点有状态集群上线',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '3/3 有序就绪' : '拉起从节点中',
            statusTone: 'sage',
            lensBadge: p >= 2 ? '3 / 3' : '2 / 3',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ db-0: Ready (pvc-db-0)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ db-1: Ready (pvc-db-1)' : '  db-1: 启动中...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ db-2: Ready (pvc-db-2)' : '  db-2: 排队中...',
              },
            ],
            activePaths: p >= 1 ? ['c1', 'c2'] : ['c1'],
            pathTones: { c1: 'sage', c2: 'sage' },
            nodes: {
              p0: {
                accent: 'data',
                statusTone: 'sage',
                items: [
                  { kind: 'pill', text: '专属 pvc-db-0 ✓', tone: 'sage' },
                  { kind: 'kv', key: '状态', val: 'Ready (主库)', tone: 'sage' },
                ],
              },
              p1: {
                active: p >= 1,
                accent: p >= 1 ? 'data' : 'neutral',
                statusTone: p >= 1 ? 'sage' : 'blue',
                items: [
                  { kind: 'pill', text: '专属 pvc-db-1', tone: p >= 1 ? 'sage' : 'blue' },
                  {
                    kind: 'kv',
                    key: '状态',
                    val: p >= 1 ? 'Ready (从库)' : '启动中',
                    tone: p >= 1 ? 'sage' : 'blue',
                  },
                ],
              },
              p2: {
                active: p >= 2,
                accent: p >= 2 ? 'data' : 'neutral',
                statusTone: p >= 2 ? 'sage' : 'amber',
                pulse: p >= 2,
                items: [
                  { kind: 'pill', text: '专属 pvc-db-2', tone: p >= 2 ? 'sage' : 'blue' },
                  {
                    kind: 'kv',
                    key: '状态',
                    val: p >= 2 ? 'Ready (从库)' : '等待中',
                    tone: p >= 2 ? 'sage' : 'amber',
                  },
                ],
              },
            },
            telemetry: [
              {
                label: '已就绪',
                value: p >= 2 ? '3 / 3' : p >= 1 ? '2 / 3' : '1 / 3',
                tone: 'sage',
              },
              { label: '启动顺序', value: '0 → 1 → 2', tone: 'blue' },
              { label: '缩容顺序', value: '2 → 1 → 0', tone: 'amber' },
            ],
          }),
        },
        {
          id: 'ss-3',
          shortLabel: '固定域名',
          tag: '无头服务',
          title: 'Headless Service 不分配虚拟 IP，直接返回每个 Pod 身份',
          description:
            '主从库不能随机负载均衡到任意节点——写请求必须精准找到主库 db-0。设置 clusterIP: None 后，DNS 直接把 db-0.db-svc 解析到 db-0 本身。',
          formula: 'db-0.db-svc → 直接解析为 db-0 的实时 IP',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'd0',
              label: '直连 db-0',
              tone: 'blue',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '即使 db-0 重建换了 IP，db-0.db-svc 仍精确指向它',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '直连主库生效' : 'DNS 解析中',
            statusTone: 'blue',
            lensBadge: 'None',
            lensLines: [
              { cls: '', txt: 'Service: db-svc (clusterIP: None)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ db-0.db-svc → 10.244.1.21 (独占)' : '  解析 db-0.db-svc...',
              },
            ],
            activePaths: ['d0'],
            pathTones: { d0: 'blue' },
            nodes: {
              dns: { active: true, statusTone: 'blue', pulse: true },
              p0: {
                active: p >= 1,
                accent: 'data',
                statusTone: 'sage',
                pulse: p >= 1,
                items: [
                  { kind: 'pill', text: '专属 pvc-db-0 ✓', tone: 'sage' },
                  { kind: 'kv', key: 'DNS', val: 'db-0.db-svc', tone: 'blue' },
                ],
              },
              p1: {
                accent: 'data',
                statusTone: 'sage',
                items: [
                  { kind: 'pill', text: '专属 pvc-db-1 ✓', tone: 'sage' },
                  { kind: 'kv', key: '状态', val: 'Ready', tone: 'sage' },
                ],
              },
              p2: {
                accent: 'data',
                statusTone: 'sage',
                items: [
                  { kind: 'pill', text: '专属 pvc-db-2 ✓', tone: 'sage' },
                  { kind: 'kv', key: '状态', val: 'Ready', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: 'ClusterIP', value: 'None', tone: 'violet' },
              { label: '解析方式', value: '按名直连', tone: 'blue' },
              { label: '重建后卷', value: '原盘重挂', tone: 'sage' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-sts-quiz',
    question: '为什么 StatefulSet 重建 db-0 后，依然能挂回原来那份数据盘？',
    options: ['它按固定序号匹配 pvc-db-0', '它会把数据复制进镜像'],
    correctIndex: 0,
    explanation:
      'volumeClaimTemplates 生成的 PVC 命名与编号绑定（如 pvc-db-0），即使 db-0 漂移重启，也会重新挂载同名 PVC。',
  },
  companion: {
    id: 'diff',
    label: '核心对比',
    eyebrow: '有状态 vs 无状态',
    title: 'StatefulSet 与 Deployment 关键差异',
    desc: '不是所有多副本应用都适合“无差别替换”。',
    cards: [
      {
        title: 'Pod 名字与 DNS',
        badge: '固定身份',
        badgeTone: 'violet',
        lines: [
          { label: '差异', text: 'Deployment 随机哈希；StatefulSet 固定为 db-0、db-1、db-2。' },
        ],
      },
      {
        title: '存储卷绑定',
        badge: '独立持久化',
        badgeTone: 'sage',
        lines: [
          { label: '差异', text: 'Deployment 通常共享一份卷；StatefulSet 每副本自动配独立 PVC。' },
        ],
      },
      {
        title: '缩容保护',
        badge: '防丢数据',
        badgeTone: 'amber',
        lines: [
          { label: '差异', text: '缩容或删除 StatefulSet 默认不会自动删除对应 PVC，需人工确认。' },
        ],
      },
    ],
  },
};

export function StatefulSetLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
