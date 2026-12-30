import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '02 · Pod 的本质：共享命名空间与边车模式',
  canvasAriaLabel: 'Pod 共享命名空间与边车模式画布',
  svgAriaLabel: 'Pause 容器占位与业务容器及边车共享网络和卷示意图',
  lensTitle: '实时状态对比',
  nextLabel: '前往第 03 节：kubelet、CRI 与容器运行时',
  nextHref: '/kubernetes/03-cri-runtime/',
  viewBox: '0 0 960 460',
  zones: [
    {
      id: 'node',
      x: 24,
      y: 16,
      w: 912,
      h: 428,
      label: 'Node-01（宿主机内核：隔离边界由 Namespace 与 cgroup 提供）',
    },
    {
      id: 'pod',
      x: 256,
      y: 60,
      w: 652,
      h: 364,
      label: 'Pod 沙盒：web-pod（IP 10.244.1.15）',
      dashed: true,
    },
  ],
  nodes: [
    {
      id: 'client',
      x: 44,
      y: 168,
      w: 170,
      h: 132,
      badge: '外部调用方',
      title: '其他 Pod',
      subtitle: '访问 10.244.1.15',
      accent: 'control',
      defaultItems: [{ kind: 'pill', text: '仅看到统一 Pod IP', tone: 'blue' }],
    },
    {
      id: 'pause',
      x: 280,
      y: 104,
      w: 604,
      h: 110,
      badge: '基础设施容器',
      title: 'Pause 占位容器（极小镜像）',
      subtitle: '先创建 Network / IPC 命名空间与 eth0 网卡',
      accent: 'compute',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'Network: 10.244.1.15', tone: 'violet' },
            { label: '共享卷: /var/log', tone: 'sage' },
            { label: 'IPC 共享内存', tone: 'blue' },
          ],
        },
      ],
    },
    {
      id: 'app',
      x: 280,
      y: 252,
      w: 274,
      h: 152,
      badge: '主业务容器',
      title: 'app（:8080）',
      subtitle: '加入 Pause 的命名空间',
      accent: 'data',
      defaultItems: [
        { kind: 'kv', key: '监听地址', val: '127.0.0.1:8080', tone: 'sage' },
        { kind: 'kv', key: '写入日志', val: '/var/log/app.log', tone: 'blue' },
      ],
    },
    {
      id: 'sidecar',
      x: 610,
      y: 252,
      w: 274,
      h: 152,
      badge: '边车容器',
      title: 'sidecar（代理 / 采集）',
      subtitle: '同宿同网，像合租室友',
      accent: 'warn',
      defaultItems: [
        { kind: 'kv', key: '本地转发', val: 'localhost:8080', tone: 'amber' },
        { kind: 'kv', key: '读取日志', val: '/var/log/app.log', tone: 'blue' },
      ],
    },
  ],
  paths: [
    { id: 'extSidecar', d: 'M 214 234 C 248 234, 248 320, 280 320' },
    { id: 'pauseApp', d: 'M 417 214 L 417 252', dashed: true },
    { id: 'pauseSide', d: 'M 747 214 L 747 252', dashed: true },
    { id: 'localLoop', d: 'M 610 328 L 554 328', label: 'localhost', labelX: 582, labelY: 316 },
  ],
  scenarios: [
    {
      id: 'share',
      label: '共享网络与卷',
      steps: [
        {
          id: 'pa-1',
          shortLabel: 'Pause 占位',
          tag: '创建沙盒',
          title: '先启动极小的 Pause 容器，占住“门牌号”',
          description:
            '打个比方：容器就像单独的房间，而 Pod 是一套合租公寓。K8s 先建一个只占几百 KB 内存的 Pause 容器把公寓的门牌号（IP 10.244.1.15）和共用客厅（共享卷）先准备好。',
          formula: 'Pause → 创建 netns / ipcns / 绑定 Pod IP',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'pauseApp',
              label: '挂载 netns',
              tone: 'violet',
              startAt: 0.15,
              duration: 1.2,
              onArrivePhase: 1,
              note: 'app 加入 Pause 的网络命名空间',
            },
            {
              id: 's2',
              pathId: 'pauseSide',
              label: '挂载 netns',
              tone: 'violet',
              startAt: 0.4,
              duration: 1.2,
              onArrivePhase: 2,
              note: 'sidecar 加入同一网络与存储卷',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '命名空间已共享' : '创建沙盒中',
            statusTone: p >= 2 ? 'sage' : 'violet',
            lensBadge: 'Pod 沙盒',
            lensLines: [
              { cls: '', txt: 'pause: 持有 eth0 (10.244.1.15)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ app: 共享 netns / emptyDir' : '  app: 等待加入沙盒...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ sidecar: 共享 netns / emptyDir' : '  sidecar: 等待加入沙盒...',
              },
            ],
            activePaths: ['pauseApp', 'pauseSide'],
            pathTones: { pauseApp: 'violet', pauseSide: 'violet' },
            nodes: {
              pause: { active: true, statusTone: 'sage', pulse: true },
              app: { active: p >= 1, statusTone: p >= 1 ? 'sage' : 'blue' },
              sidecar: { active: p >= 2, statusTone: p >= 2 ? 'sage' : 'amber' },
            },
            telemetry: [
              { label: 'Pod IP', value: '10.244.1.15', tone: 'violet' },
              { label: '共享容器', value: `${p >= 2 ? 2 : p >= 1 ? 1 : 0} / 2`, tone: 'sage' },
              { label: '通信延迟', value: 'localhost', tone: 'blue' },
            ],
          }),
        },
        {
          id: 'pa-2',
          shortLabel: '本地回环',
          tag: '边车协作',
          title: '主容器与边车直接用 localhost 互相通话',
          description:
            '因为两个容器共用同一个网络栈（同一张虚拟网卡），sidecar 只需请求 127.0.0.1:8080 就能转发给主容器，无需暴露额外端口或绕行宿主机网络。',
          formula: 'sidecar → 127.0.0.1:8080 → app（零跨机开销）',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'localLoop',
              label: '127.0.0.1',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '本地回环直连成功，无需跨网络',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '本地回环连通' : '转发请求中',
            statusTone: 'sage',
            lensBadge: 'netns 共享',
            lensLines: [
              { cls: '', txt: 'sidecar → http://127.0.0.1:8080' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ app: 同网卡直接收包 (lo)' : '  等待数据包抵达 lo 网卡...',
              },
            ],
            activePaths: ['localLoop'],
            pathTones: { localLoop: 'sage' },
            nodes: {
              sidecar: { active: true, statusTone: 'amber' },
              app: { active: p >= 1, statusTone: 'sage', pulse: p >= 1 },
            },
            telemetry: [
              { label: '调用方式', value: '127.0.0.1', tone: 'sage' },
              { label: '端口冲突', value: '需错开端口', tone: 'amber' },
              { label: '共享磁盘', value: '/var/log', tone: 'blue' },
            ],
          }),
        },
        {
          id: 'pa-3',
          shortLabel: '共享卷',
          tag: '文件协作',
          title: '一个写文件、一个实时读，像共用一张书桌',
          description:
            'Pod 里的 emptyDir 卷挂载到两个容器里。主业务只负责把日志写进本地文件，sidecar 专门监听并上报到日志系统，职责解耦且不需要重新打包业务镜像。',
          formula: 'app 写 /var/log/app.log ⇄ sidecar 实时采集',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'pauseApp',
              label: '写入日志',
              tone: 'blue',
              reverse: true,
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'app 将日志写入共享卷 emptyDir',
            },
            {
              id: 's2',
              pathId: 'pauseSide',
              label: '读取上报',
              tone: 'sage',
              startAt: 1.0,
              duration: 1.0,
              onArrivePhase: 2,
              note: 'sidecar 立即读取新增日志并上报',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '边车同步生效' : '共享卷读写中',
            statusTone: 'sage',
            lensBadge: 'emptyDir',
            lensLines: [
              { cls: '', txt: 'volume: app-logs (emptyDir)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ app: append /var/log/app.log' : '  app: 写入中...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ sidecar: tail 并上报远端' : '  sidecar: 监听文件变化...',
              },
            ],
            activePaths: ['pauseApp', 'pauseSide'],
            pathTones: { pauseApp: 'blue', pauseSide: 'sage' },
            nodes: {
              pause: { active: true, statusTone: 'sage' },
              app: { active: true, statusTone: 'blue' },
              sidecar: { active: p >= 2, statusTone: 'sage', pulse: p >= 2 },
            },
            telemetry: [
              { label: '卷类型', value: 'emptyDir', tone: 'blue' },
              { label: '生命周期', value: '随 Pod 存在', tone: 'amber' },
              { label: '解耦方式', value: 'Sidecar', tone: 'sage' },
            ],
          }),
        },
      ],
    },
    {
      id: 'crash',
      label: '容器重启不丢 IP',
      steps: [
        {
          id: 'pc-1',
          shortLabel: '主容器崩溃',
          tag: '故障隔离',
          title: '主容器挂掉重启，但 Pause 一直稳稳站着',
          description:
            '很多新手误以为“容器挂了 IP 就变了”。其实只要 Pod 没被删除，Pause 容器就一直活着，所以门牌号（10.244.1.15）和共享卷里的数据全都在。',
          formula: 'app 崩溃重启 ≠ Pod 销毁（Pause 生命周期 = Pod）',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'extSidecar',
              label: '流量持续',
              tone: 'blue',
              startAt: 0.2,
              duration: 1.4,
              onArrivePhase: 1,
              note: '外部依然按原 IP 访问 Pod，无需重分配网卡',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? 'IP 保持不变' : 'app 异常退出',
            statusTone: 'amber',
            lensBadge: 'restart=1',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- app: 退出重启 (内存已清空)' },
              { cls: 'pl-yaml-line--add', txt: '+ Pause: 持续运行 (IP 10.244.1.15)' },
              { cls: '', txt: '  emptyDir 日志文件完整保留' },
            ],
            activePaths: ['extSidecar'],
            pathTones: { extSidecar: 'blue' },
            nodes: {
              pause: { active: true, statusTone: 'sage', pulse: true },
              app: {
                active: true,
                accent: 'danger',
                statusTone: 'coral',
                items: [
                  { kind: 'pill', text: '正在重启 (内存清空)', tone: 'coral' },
                  { kind: 'kv', key: 'Pod IP', val: '仍为 10.244.1.15', tone: 'sage' },
                ],
              },
              sidecar: { active: false, statusTone: 'sage' },
            },
            telemetry: [
              { label: 'Pod IP', value: '不变', tone: 'sage' },
              { label: 'emptyDir', value: '数据保留', tone: 'sage' },
              { label: '容器内存', value: '已清空', tone: 'coral' },
            ],
          }),
        },
        {
          id: 'pc-2',
          shortLabel: '无缝回归',
          tag: '状态恢复',
          title: '新 app 容器重新加入同一个沙盒，立刻恢复协作',
          description:
            '新拉起的 app 容器再次挂载进 Pause 的命名空间和共享卷，无缝接续之前的 IP 和日志目录。只有整个 Pod 被删除重建时，IP 和 emptyDir 才会换新。',
          formula: '新 app → 重新接入 Pause → IP 与边车连接原封不动',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'pauseApp',
              label: '重连沙盒',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.3,
              onArrivePhase: 1,
              note: '新 app 已加入原沙盒，恢复服务',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已恢复稳态' : '重新加入中',
            statusTone: 'sage',
            lensBadge: 'Pod 存活',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ app: 新容器已重新接入 netns' },
              { cls: '', txt: '  Pod IP: 10.244.1.15 (未改变)' },
            ],
            activePaths: ['pauseApp'],
            pathTones: { pauseApp: 'sage' },
            nodes: {
              pause: { active: true, statusTone: 'sage' },
              app: { active: p >= 1, statusTone: 'sage', pulse: p >= 1 },
              sidecar: { active: p >= 1, statusTone: 'sage' },
            },
            telemetry: [
              { label: 'Pause', value: '始终运行', tone: 'sage' },
              { label: 'Pod IP', value: '10.244.1.15', tone: 'violet' },
              { label: '恢复耗时', value: '秒级', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-pause-quiz',
    question: 'Pod 里的主容器发生崩溃重启时，Pod 的 IP 会立刻改变吗？',
    options: ['会，马上换新 IP', '不会，Pause 持有 IP'],
    correctIndex: 1,
    explanation:
      'Pod IP 绑定在 Pause 容器持有的网络命名空间上。只要 Pod 对象未被销毁重建，重启内部容器不会改变 IP。',
  },
  companion: {
    id: 'modes',
    label: '常见协作',
    eyebrow: '多容器设计模式',
    title: '为什么把它们放进同一个 Pod？',
    desc: '只有需要同生共死、共享本地文件或 localhost 极速通信的容器，才放进同一个 Pod。',
    cards: [
      {
        title: 'Sidecar 边车模式',
        badge: '最常见',
        badgeTone: 'sage',
        lines: [
          { label: '作用', text: '日志采集、服务网格代理（Envoy）、配置拉取' },
          { label: '优势', text: '业务容器零改动，复用独立工具镜像' },
        ],
      },
      {
        title: 'Adapter 适配器模式',
        badge: '格式统一',
        badgeTone: 'blue',
        lines: [{ label: '作用', text: '把异构监控指标/日志统一转换为标准格式对外暴露' }],
      },
      {
        title: '反例提醒',
        badge: '不要乱合',
        badgeTone: 'amber',
        lines: [
          { label: '原则', text: 'Web 服务与数据库不要塞进同一个 Pod，否则无法独立扩缩容与发布' },
        ],
      },
    ],
  },
};

export function PodAnatomyLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
