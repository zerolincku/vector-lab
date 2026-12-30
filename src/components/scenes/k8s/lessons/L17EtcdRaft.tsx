import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '19 · 控制面高可用与 etcd Raft 共识',
  canvasAriaLabel: 'etcd Raft 多数派一致性与容灾画布',
  svgAriaLabel: '三节点 etcd 集群在挂 1 台仍可写入与挂 2 台丧失多数派进入只读的对比',
  lensTitle: '实时共识日志',
  nextLabel: '前往第 20 节：API 请求三关',
  nextHref: '/kubernetes/18-api-admission/',
  viewBox: '0 0 960 468',
  zones: [
    {
      id: 'cp',
      x: 24,
      y: 16,
      w: 912,
      h: 144,
      label: '高可用 API 入口（无状态多副本，任意一台故障可立即切换）',
    },
    {
      id: 'etcd',
      x: 24,
      y: 184,
      w: 912,
      h: 268,
      label: 'etcd 3 节点（多数派 = 2）',
    },
  ],
  nodes: [
    {
      id: 'lb',
      x: 52,
      y: 60,
      w: 250,
      h: 80,
      badge: '入口负载均衡',
      title: 'VIP / LB（:6443）',
      subtitle: '分发至多台 kube-apiserver',
      accent: 'control',
    },
    {
      id: 'api',
      x: 374,
      y: 60,
      w: 280,
      h: 80,
      badge: '无状态网关',
      title: 'kube-apiserver（×3）',
      subtitle: '无状态多活 · 写入转发至 etcd Leader',
      accent: 'control',
    },
    {
      id: 'e1',
      x: 50,
      y: 228,
      w: 260,
      h: 198,
      badge: 'Leader 主节点',
      title: 'etcd-1',
      subtitle: '接收写入并向 Follower 复制',
      accent: 'data',
      defaultItems: [
        { kind: 'kv', key: '任期 Term', val: 'term=5', tone: 'sage' },
        { kind: 'pill', text: '日志 index=102 ✓', tone: 'sage', mono: true },
      ],
    },
    {
      id: 'e2',
      x: 350,
      y: 228,
      w: 260,
      h: 198,
      badge: 'Follower 从节点',
      title: 'etcd-2',
      subtitle: '心跳正常 · 实时落盘确认',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: '角色', val: 'Follower', tone: 'blue' },
        { kind: 'pill', text: '日志 index=102 ✓', tone: 'sage', mono: true },
      ],
    },
    {
      id: 'e3',
      x: 650,
      y: 228,
      w: 260,
      h: 198,
      badge: 'Follower 从节点',
      title: 'etcd-3',
      subtitle: '心跳正常 · 实时落盘确认',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: '角色', val: 'Follower', tone: 'blue' },
        { kind: 'pill', text: '日志 index=102 ✓', tone: 'sage', mono: true },
      ],
    },
  ],
  paths: [
    { id: 'lbApi', d: 'M 302 100 L 374 100' },
    { id: 'apiE1', d: 'M 514 140 C 514 172, 272 172, 272 228' },
    { id: 'e1e2', d: 'M 310 326 L 350 326' },
    { id: 'e1e3', d: 'M 310 374 C 480 438, 620 438, 650 374', dashed: true },
  ],
  scenarios: [
    {
      id: 'tolerate-one',
      label: '挂 1 台（仍可写）',
      steps: [
        {
          id: 'rf-1',
          shortLabel: '多数派写入',
          tag: 'Quorum 容灾',
          title: 'etcd-3 宕机了，但 2 / 3 仍构成多数派，集群照常写入',
          description:
            '打个比方：3 人董事会表决，2 票通过就算数。虽然 etcd-3 掉线，Leader（etcd-1）自己落盘算 1 票、etcd-2 确认算第 2 票，凑够多数派（2 ≥ 2）就能安全提交！',
          formula: '存活 2 / 3 ≥ Quorum(2) → 写入正常提交',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'apiE1',
              label: 'PUT rv=103',
              tone: 'blue',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'Leader etcd-1 先落盘本地 WAL 日志',
            },
            {
              id: 's2',
              pathId: 'e1e2',
              label: '复制确认',
              tone: 'sage',
              startAt: 1.25,
              duration: 0.95,
              onArrivePhase: 2,
              note: '收到 etcd-2 ACK，已达多数派 2/3，提交成功',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '容灾正常 · 可读写' : '复制确认中',
            statusTone: 'sage',
            lensBadge: '2 / 3 在线',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- etcd-3: 失联 (宕机)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ ACK = etcd-1 + etcd-2 (2/3 ≥ Quorum)' : '  等待 Follower ACK...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ commit index=103  ✓' : '  pending index=103...',
              },
            ],
            activePaths: p >= 1 ? ['e1e2'] : ['apiE1'],
            pathTones: { apiE1: 'blue', e1e2: 'sage' },
            nodes: {
              e1: { active: true, statusTone: 'sage', pulse: p >= 2 },
              e2: { active: p >= 1, statusTone: 'sage' },
              e3: {
                dimmed: true,
                accent: 'danger',
                statusTone: 'coral',
                subtitle: '节点失联宕机',
                items: [{ kind: 'pill', text: '心跳超时 · 离线', tone: 'coral' }],
              },
            },
            telemetry: [
              { label: '存活节点', value: '2 / 3', tone: 'sage' },
              { label: '多数派门槛', value: '≥ 2', tone: 'blue' },
              { label: '集群可写?', value: '是', tone: 'sage' },
            ],
          }),
        },
      ],
    },
    {
      id: 'lose-quorum',
      label: '挂 2 台（防脑裂只读）',
      steps: [
        {
          id: 'rf-2',
          shortLabel: '丧失多数派',
          tag: '宁停勿乱',
          title: '挂掉 2 台只剩 1 台时，etcd 必须拒绝写入防止脑裂',
          description:
            '如果此时仅剩的 etcd-1 还偷偷接受写入，万一只是网络断线而不是真宕机，对面另外两台就会选出新 Leader，两边数据彻底分叉！因此 CP 系统宁可暂停写入。',
          formula: '存活 1 / 3 < Quorum(2) → 拒绝写入（保护一致性）',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'apiE1',
              label: '尝试写入',
              tone: 'coral',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '仅剩 1/3 未达多数派，返回 quorum unavailable',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '丧失多数派 · 拒写' : '检测投票数',
            statusTone: 'coral',
            lensBadge: '1 / 3 只读',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- etcd-2 / etcd-3: 失联' },
              { cls: 'pl-yaml-line--del', txt: '! ACK = 1/3 < Quorum(2) → 拒绝提交' },
              { cls: '', txt: '  注意：已有业务 Pod 仍可在节点继续跑' },
            ],
            activePaths: ['apiE1'],
            pathTones: { apiE1: 'coral' },
            nodes: {
              e1: {
                active: true,
                accent: 'warn',
                statusTone: 'amber',
                items: [{ kind: 'pill', text: '仅剩 1 票 · 暂停写入', tone: 'amber' }],
              },
              e2: {
                dimmed: true,
                accent: 'danger',
                statusTone: 'coral',
                subtitle: '节点失联',
                items: [{ kind: 'pill', text: '离线', tone: 'coral' }],
              },
              e3: {
                dimmed: true,
                accent: 'danger',
                statusTone: 'coral',
                subtitle: '节点失联',
                items: [{ kind: 'pill', text: '离线', tone: 'coral' }],
              },
            },
            telemetry: [
              { label: '存活节点', value: '1 / 3', tone: 'coral' },
              { label: '多数派门槛', value: '≥ 2', tone: 'blue' },
              { label: '控制面可写', value: '否（只读）', tone: 'coral' },
            ],
          }),
        },
      ],
    },
    {
      id: 'election',
      label: 'Leader 宕机重选',
      steps: [
        {
          id: 'rf-3',
          shortLabel: '选举新 Leader',
          tag: '自动切换',
          title: '原 Leader etcd-1 挂掉，幸存两台快速选出新主 etcd-2',
          description:
            'etcd-2 与 etcd-3 心跳超时后发起新一轮投票（term 5 → 6）。日志更新的 etcd-2 拿到 2 / 3 多数票当选新 Leader，所有 kube-apiserver 自动改向它提交写入。',
          formula: 'Heartbeat 超时 → term=6 投票 (2/3) → etcd-2 接任 Leader',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'e1e2',
              label: '心跳超时',
              tone: 'amber',
              startAt: 0.15,
              duration: 0.9,
              onArrivePhase: 1,
              note: 'etcd-2 发起 term=6 选举请求',
            },
            {
              id: 's2',
              pathId: 'e1e3',
              label: '新 Leader',
              tone: 'sage',
              startAt: 1.2,
              duration: 1.05,
              onArrivePhase: 2,
              note: 'etcd-2 获多数票当选新 Leader（term=6），恢复写入',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? 'etcd-2 已接任 Leader' : '正在选举新主',
            statusTone: p >= 2 ? 'sage' : 'amber',
            lensBadge: p >= 2 ? 'term=6' : '选举中',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- etcd-1 (term=5): 心跳超时失联' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt:
                  p >= 2
                    ? '+ etcd-2 (term=6): 当选 Leader (2/3)'
                    : '  发起 RequestVote (term=6)...',
              },
            ],
            activePaths: p >= 1 ? ['e1e3'] : ['e1e2'],
            pathTones: { e1e2: 'amber', e1e3: 'sage' },
            nodes: {
              e1: {
                dimmed: true,
                accent: 'danger',
                statusTone: 'coral',
                subtitle: '原 Leader 宕机',
                items: [{ kind: 'pill', text: '离线 (term=5)', tone: 'coral' }],
              },
              e2: {
                active: true,
                accent: 'data',
                statusTone: p >= 2 ? 'sage' : 'amber',
                pulse: p >= 2,
                badge: p >= 2 ? '新 Leader 主节点' : 'Candidate 候选者',
                items: [
                  {
                    kind: 'kv',
                    key: '任期 Term',
                    val: p >= 2 ? 'term=6 ✓' : '选举中',
                    tone: 'sage',
                  },
                  {
                    kind: 'pill',
                    text: p >= 2 ? '接管写入 (2/3)' : '拉票中...',
                    tone: p >= 2 ? 'sage' : 'amber',
                  },
                ],
              },
              e3: {
                active: p >= 2,
                statusTone: 'sage',
                items: [
                  { kind: 'kv', key: '投票给', val: 'etcd-2', tone: 'blue' },
                  { kind: 'pill', text: 'Follower · 正常', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: '新 Leader', value: p >= 2 ? 'etcd-2' : '选举中', tone: 'sage' },
              { label: '新任期', value: 'term=6', tone: 'blue' },
              { label: '恢复耗时', value: '秒级', tone: 'sage' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-raft-quiz',
    question: '为什么生产 etcd 集群通常选 3 台或 5 台（奇数），而不是 4 台（偶数）？',
    options: ['偶数无法容错', '4 台和 3 台容灾能力一样'],
    correctIndex: 1,
    explanation:
      '3 台多数派是 2（可挂 1 台）；4 台多数派是 3（仍只能挂 1 台），多买 1 台机器却没多出任何容错能力。',
  },
  companion: {
    id: 'ha',
    label: '容错对照',
    eyebrow: '节点数与容灾表',
    title: 'etcd 集群规模与可容忍故障数',
    desc: '记住公式：Quorum = ⌊N / 2⌋ + 1，最多允许挂掉 (N - 1) / 2 台。',
    cards: [
      {
        title: '3 节点',
        badge: '容错 1 台',
        badgeTone: 'sage',
        lines: [{ label: '适用', text: '最主流中小生产集群（多数派 2）。' }],
      },
      {
        title: '5 节点',
        badge: '容错 2 台',
        badgeTone: 'blue',
        lines: [{ label: '适用', text: '核心大型集群（多数派 3，允许滚动升级同时挂 1 台）。' }],
      },
      {
        title: '控制面挂了业务会停吗？',
        badge: '不会立刻停',
        badgeTone: 'amber',
        lines: [
          {
            label: '原理',
            text: '工作节点上已运行的 Pod 与 Service 转发照常工作，仅暂停新建/调度/扩缩容。',
          },
        ],
      },
      {
        title: '定期快照与 SSD',
        badge: '运维必备',
        badgeTone: 'violet',
        lines: [
          {
            label: '建议',
            text: 'etcd 对磁盘延迟极敏感，生产必须使用独立 SSD 并定时执行 etcdctl snapshot save 备份。',
          },
        ],
      },
    ],
  },
};

export function EtcdRaftLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
