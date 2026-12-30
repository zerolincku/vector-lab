import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '14 · PV、PVC 与 StorageClass 动态存储',
  canvasAriaLabel: 'PV PVC 与 StorageClass 存储生命周期画布',
  svgAriaLabel: 'PVC 申领通过 StorageClass 动态创建 PV 并经 Attach 与 Mount 挂载至 Pod',
  lensTitle: '实时绑定状态',
  nextLabel: '前往第 15 节：StatefulSet 与无头服务',
  nextHref: '/kubernetes/13-statefulset/',
  zones: [
    { id: 'cp', x: 24, y: 24, w: 536, h: 392, label: '声明与动态供给（控制面 + CSI 驱动）' },
    { id: 'node', x: 590, y: 24, w: 346, h: 392, label: '工作节点 Node-01（块设备挂载）' },
  ],
  nodes: [
    {
      id: 'pvc',
      x: 48,
      y: 74,
      w: 222,
      h: 120,
      badge: '用户申领单',
      title: 'PVC：data-claim',
      subtitle: '申请 20Gi · ReadWriteOnce',
      accent: 'control',
      defaultItems: [{ kind: 'kv', key: 'phase', val: 'Pending', tone: 'amber' }],
    },
    {
      id: 'sc',
      x: 314,
      y: 74,
      w: 222,
      h: 120,
      badge: '自动造盘模板',
      title: 'StorageClass',
      subtitle: 'gp3-ssd (CSI Provisioner)',
      accent: 'compute',
      defaultItems: [{ kind: 'pill', text: '按需动态创建云盘', tone: 'violet' }],
    },
    {
      id: 'pv',
      x: 180,
      y: 256,
      w: 230,
      h: 124,
      badge: '实际磁盘对象',
      title: 'PV：vol-9a2f',
      subtitle: '20Gi · 独立于 Pod 存在',
      accent: 'data',
      defaultItems: [{ kind: 'kv', key: '状态', val: '待创建', tone: 'blue' }],
    },
    {
      id: 'pod',
      x: 626,
      y: 132,
      w: 274,
      h: 188,
      badge: '使用方',
      title: 'Pod：db-0',
      subtitle: '挂载路径 /var/lib/data',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: '节点挂载 (Attach)', val: '未执行', tone: 'blue' },
        { kind: 'kv', key: '容器挂载 (Mount)', val: '未执行', tone: 'blue' },
        { kind: 'pill', text: '写入订单数据...', tone: 'blue' },
      ],
    },
  ],
  paths: [
    { id: 'pvcSc', d: 'M 270 134 L 314 134' },
    { id: 'scPv', d: 'M 425 194 L 320 256' },
    { id: 'pvPvc', d: 'M 240 256 L 160 194', dashed: true },
    { id: 'pvPod', d: 'M 410 318 C 510 318, 520 226, 626 226' },
  ],
  scenarios: [
    {
      id: 'bind',
      label: '动态供给三步链路',
      steps: [
        {
          id: 'st-1',
          shortLabel: '申领绑定',
          tag: 'Bind',
          title: '先提交 PVC 申领单，StorageClass 自动造盘并绑定',
          description:
            '打个比方：PVC 就像你向后勤填的“申请 20G 移动硬盘”工单；StorageClass 像自动化仓库，接到工单立刻切出一块真磁盘（PV）并一对一贴好标签（Bind）。',
          formula: 'PVC 申请 → StorageClass 造盘 → PV ↔ PVC Bound',
          totalDuration: 3.1,
          signals: [
            {
              id: 's1',
              pathId: 'pvcSc',
              label: '20Gi 请求',
              tone: 'violet',
              startAt: 0.15,
              duration: 0.85,
              onArrivePhase: 1,
              note: 'StorageClass 收到申领，调用 CSI 创建云盘',
            },
            {
              id: 's2',
              pathId: 'scPv',
              label: '创建 PV',
              tone: 'sage',
              startAt: 1.1,
              duration: 0.85,
              onArrivePhase: 2,
              note: '云盘 vol-9a2f 已创建为 PV 对象',
            },
            {
              id: 's3',
              pathId: 'pvPvc',
              label: 'Bound',
              tone: 'sage',
              startAt: 2.05,
              duration: 0.8,
              onArrivePhase: 3,
              note: 'PVC 与 PV 已完成一对一绑定',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 3 ? 'PV ↔ PVC 已绑定' : '动态造盘中',
            statusTone: p >= 3 ? 'sage' : 'violet',
            lensBadge: p >= 3 ? 'Bound' : 'Pending',
            lensLines: [
              { cls: '', txt: 'claim: data-claim (20Gi RWO)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ volume: PV/vol-9a2f 已创建' : '  provisioner: 正在向云厂商申请...',
              },
              {
                cls: p >= 3 ? 'pl-yaml-line--add' : '',
                txt: p >= 3 ? '+ phase: Bound  ✓' : '  phase: Pending',
              },
            ],
            activePaths: p >= 2 ? ['pvPvc'] : p >= 1 ? ['scPv'] : ['pvcSc'],
            pathTones: { pvcSc: 'violet', scPv: 'sage', pvPvc: 'sage' },
            nodes: {
              pvc: {
                active: true,
                statusTone: p >= 3 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'kv',
                    key: 'phase',
                    val: p >= 3 ? 'Bound ✓' : 'Pending',
                    tone: p >= 3 ? 'sage' : 'amber',
                  },
                ],
              },
              sc: { active: p === 1, statusTone: 'violet' },
              pv: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'blue',
                pulse: p >= 3,
                items: [
                  {
                    kind: 'kv',
                    key: '状态',
                    val: p >= 3 ? 'Bound (vol-9a2f)' : p >= 2 ? 'Available' : '创建中',
                    tone: 'sage',
                  },
                ],
              },
            },
            telemetry: [
              { label: '容量', value: '20Gi', tone: 'blue' },
              {
                label: '绑定状态',
                value: p >= 3 ? 'Bound' : 'Pending',
                tone: p >= 3 ? 'sage' : 'amber',
              },
              { label: '模式', value: 'RWO', tone: 'violet' },
            ],
          }),
        },
        {
          id: 'st-2',
          shortLabel: '挂载入容器',
          tag: 'Attach & Mount',
          title: '先插到宿主机（Attach），再挂载进容器目录（Mount）',
          description:
            '绑定只是“签合同”。真正把磁盘给 Pod 用还要两步：① Attach 把云盘插到 Pod 所在节点成为 /dev/nvme1；② Mount 格式化并挂载进容器的 /var/lib/data。',
          formula: 'Attach（挂至节点）→ Mount（挂至容器目录）',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'pvPod',
              label: 'Attach + Mount',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.45,
              onArrivePhase: 1,
              note: '云盘已挂载到 /var/lib/data，可正常读写',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已挂载可读写' : 'Attach 挂载中',
            statusTone: 'sage',
            lensBadge: 'Mounted',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ Attach: Node-01 /dev/nvme1n1' : '  Attach: 正在连接宿主机...',
              },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ Mount:  db-0:/var/lib/data  ✓' : '  Mount:  等待设备就绪...',
              },
            ],
            activePaths: ['pvPod'],
            pathTones: { pvPod: 'sage' },
            nodes: {
              pv: { active: true, statusTone: 'sage' },
              pod: {
                active: p >= 1,
                statusTone: p >= 1 ? 'sage' : 'blue',
                pulse: p >= 1,
                items: [
                  {
                    kind: 'kv',
                    key: '节点挂载 (Attach)',
                    val: p >= 1 ? '/dev/nvme1 ✓' : '进行中',
                    tone: p >= 1 ? 'sage' : 'amber',
                  },
                  {
                    kind: 'kv',
                    key: '容器挂载 (Mount)',
                    val: p >= 1 ? '/var/lib/data' : '等待中',
                    tone: p >= 1 ? 'sage' : 'blue',
                  },
                  {
                    kind: 'pill',
                    text: p >= 1 ? '数据持久化已就绪' : '挂载准备中...',
                    tone: p >= 1 ? 'sage' : 'blue',
                  },
                ],
              },
            },
            telemetry: [
              { label: 'Attach', value: p >= 1 ? '已完成' : '执行中', tone: 'sage' },
              { label: 'Mount', value: p >= 1 ? '已完成' : '等待', tone: 'sage' },
              { label: '挂载路径', value: '/var/lib/data', tone: 'blue' },
            ],
          }),
        },
        {
          id: 'st-3',
          shortLabel: '重建不丢数据',
          tag: '持久化真相',
          title: 'Pod 删掉重开到新节点，PV 跟着迁移数据一字节不丢',
          description:
            '容器本身是“用完即弃”的临时文件系统；但 PV 独立存在于外部存储里。新 Pod 重建后只要重新声明挂载同一个 PVC，历史订单数据原封不动还在！',
          formula: 'Pod 重建 → 重新 Attach/Mount 原 PV → 数据零丢失',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'pvPod',
              label: '重挂原盘',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '新 Pod db-0 已重挂原 vol-9a2f，数据完好',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '数据完整保留' : '新 Pod 重挂中',
            statusTone: 'sage',
            lensBadge: '持久留存',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- 旧 Pod db-0 已销毁 (IP 已变)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt:
                  p >= 1 ? '+ 新 Pod db-0 重挂 vol-9a2f (数据完好)' : '  正在重新 Attach 原云盘...',
              },
            ],
            activePaths: ['pvPod'],
            pathTones: { pvPod: 'sage' },
            nodes: {
              pv: { active: true, statusTone: 'sage', pulse: true },
              pod: {
                active: p >= 1,
                title: 'Pod：db-0（重建后）',
                statusTone: 'sage',
                items: [
                  { kind: 'kv', key: '原云盘', val: 'vol-9a2f', tone: 'sage' },
                  {
                    kind: 'kv',
                    key: '历史数据',
                    val: p >= 1 ? '100% 完好 ✓' : '校验中',
                    tone: 'sage',
                  },
                  { kind: 'pill', text: '寿命独立于 Pod', tone: 'violet' },
                ],
              },
            },
            telemetry: [
              { label: 'Pod 寿命', value: '临时易逝', tone: 'amber' },
              { label: 'PV 寿命', value: '独立持久', tone: 'sage' },
              { label: '回收策略', value: 'Retain / Delete', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-pv-quiz',
    question: '为什么很多云盘 PV（ReadWriteOnce）不能同时被两个不同节点上的 Pod 挂载？',
    options: ['RWO 仅允许单节点读写挂载', 'K8s 不允许挂载同一个文件'],
    correctIndex: 0,
    explanation:
      '块存储（如 EBS / 云盘）在 RWO 模式下一次只能 Attach 到一个节点，多节点共享需使用 RWX 文件存储（如 NFS / EFS）。',
  },
  companion: {
    id: 'modes',
    label: '访问模式',
    eyebrow: '选型必看',
    title: 'PV 三种访问模式与回收策略',
    desc: '选错访问模式是 StatefulSet / 多副本挂载报错的头号原因。',
    cards: [
      {
        title: 'ReadWriteOnce (RWO)',
        badge: '云盘默认',
        badgeTone: 'blue',
        lines: [{ label: '含义', text: '仅限单个节点读写挂载（适合数据库主从各挂各的盘）。' }],
      },
      {
        title: 'ReadWriteMany (RWX)',
        badge: '共享文件',
        badgeTone: 'sage',
        lines: [{ label: '含义', text: '允许多个节点同时读写（NFS / CephFS / 云文件存储）。' }],
      },
      {
        title: 'reclaimPolicy: Retain',
        badge: '生产推荐',
        badgeTone: 'amber',
        lines: [{ label: '含义', text: '误删 PVC 后仍保留底层云盘数据，防止灾难性丢库。' }],
      },
      {
        title: 'WaitForFirstConsumer',
        badge: '避坑必设',
        badgeTone: 'violet',
        lines: [
          {
            label: '原因',
            text: '延迟到 Pod 选定节点后再建盘，避免云盘和 Pod 落进不同可用区导致挂载失败。',
          },
        ],
      },
    ],
  },
};

export function PvPvcStorageLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
