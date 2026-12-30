import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '07 · DaemonSet、Job 与 CronJob',
  canvasAriaLabel: 'DaemonSet 与 Job 及 CronJob 工作负载画布',
  svgAriaLabel: '节点守护进程 DaemonSet 与一次性批处理 Job 和定时 CronJob 示意图',
  lensTitle: '实时配置对比',
  nextLabel: '前往第 08 节：多副本高可用与优雅维护',
  nextHref: '/kubernetes/07-pdb-drain/',
  viewBox: '0 0 960 472',
  zones: [
    {
      id: 'cp',
      x: 24,
      y: 16,
      w: 912,
      h: 168,
      label: '控制平面控制器（按各自规则决定 Pod 放哪里、何时停止）',
    },
    { id: 'dp', x: 24, y: 208, w: 912, h: 248, label: '工作节点集群' },
  ],
  nodes: [
    {
      id: 'dsCtrl',
      x: 112,
      y: 60,
      w: 280,
      h: 104,
      badge: '每节点一份',
      title: 'DaemonSet 控制器',
      subtitle: '随节点增减自动补齐或回收',
      accent: 'control',
      defaultItems: [{ kind: 'kv', key: '目标策略', val: '1 Pod / Node', tone: 'blue' }],
    },
    {
      id: 'jobCtrl',
      x: 568,
      y: 60,
      w: 280,
      h: 104,
      badge: '完成即停',
      title: 'Job / CronJob 控制器',
      subtitle: '按计划或次数运行批处理任务',
      accent: 'compute',
      defaultItems: [{ kind: 'kv', key: '重启策略', val: 'OnFailure / Never', tone: 'violet' }],
    },
    {
      id: 'n1',
      x: 50,
      y: 252,
      w: 260,
      h: 184,
      badge: '工作节点',
      title: 'Node-01',
      subtitle: '存量节点',
      accent: 'data',
      defaultItems: [
        { kind: 'pill', text: 'log-agent (DaemonSet)', tone: 'sage' },
        { kind: 'kv', key: '状态', val: '持续运行中', tone: 'sage' },
      ],
    },
    {
      id: 'n2',
      x: 350,
      y: 252,
      w: 260,
      h: 184,
      badge: '工作节点',
      title: 'Node-02',
      subtitle: '存量节点',
      accent: 'data',
      defaultItems: [
        { kind: 'pill', text: 'log-agent (DaemonSet)', tone: 'sage' },
        { kind: 'kv', key: '状态', val: '持续运行中', tone: 'sage' },
      ],
    },
    {
      id: 'n3',
      x: 650,
      y: 252,
      w: 260,
      h: 184,
      badge: '节点槽位',
      title: 'Node-03',
      subtitle: '等待接入',
      accent: 'neutral',
      defaultItems: [{ kind: 'pill', text: '尚未加入集群', tone: 'blue' }],
    },
  ],
  paths: [
    { id: 'dsN3', d: 'M 252 164 C 252 204, 780 186, 780 252' },
    { id: 'jobN2', d: 'M 708 164 C 708 202, 480 188, 480 252' },
    { id: 'jobN1', d: 'M 708 164 C 708 200, 180 186, 180 252', dashed: true },
  ],
  scenarios: [
    {
      id: 'ds',
      label: 'DaemonSet 守护',
      steps: [
        {
          id: 'ds-1',
          shortLabel: '新节点加入',
          tag: '集群扩容',
          title: '新增 Node-03，不需要手动改副本数',
          description:
            '打个比方：DaemonSet 就像“每栋楼必须配一名物业保安”。不管集群有 2 台还是 100 台机器，只要新机器上线，控制器就会立刻发现缺人并派一个日志/监控采集 Pod 上去。',
          formula: '期望数量 = 符合条件的健康节点数 (2 → 3)',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'dsN3',
              label: '自动补齐',
              tone: 'blue',
              startAt: 0.25,
              duration: 1.45,
              onArrivePhase: 1,
              note: 'DaemonSet 控制器已在 Node-03 拉起 log-agent',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '3/3 节点已覆盖' : '检测到新节点',
            statusTone: p >= 1 ? 'sage' : 'blue',
            lensBadge: 'DaemonSet',
            lensLines: [
              { cls: '', txt: 'kind: DaemonSet (log-agent)' },
              { cls: 'pl-yaml-line--del', txt: '- desiredNumberScheduled: 2' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ desired: 3 · ready: 3  ✓' : '  正在向 Node-03 下发 Pod...',
              },
            ],
            activePaths: ['dsN3'],
            pathTones: { dsN3: p >= 1 ? 'sage' : 'blue' },
            nodes: {
              dsCtrl: { active: true, statusTone: 'blue', pulse: true },
              n3: {
                active: true,
                accent: p >= 1 ? 'data' : 'warn',
                subtitle: '新扩容节点',
                statusTone: p >= 1 ? 'sage' : 'amber',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 1 ? 'log-agent (DaemonSet)' : '等待调度 log-agent...',
                    tone: p >= 1 ? 'sage' : 'amber',
                  },
                  {
                    kind: 'kv',
                    key: '状态',
                    val: p >= 1 ? '持续运行中' : '创建中',
                    tone: p >= 1 ? 'sage' : 'amber',
                  },
                ],
              },
            },
            telemetry: [
              { label: '节点总数', value: '3', tone: 'blue' },
              {
                label: '已部署',
                value: p >= 1 ? '3 / 3' : '2 / 3',
                tone: p >= 1 ? 'sage' : 'amber',
              },
              { label: '手改副本?', value: '不需要', tone: 'sage' },
            ],
          }),
        },
        {
          id: 'ds-2',
          shortLabel: '节点下线',
          tag: '自动回收',
          title: 'Node-03 下线后，期望数量自动回归 2',
          description:
            '反过来，节点缩容下线时，DaemonSet 不会像 Deployment 那样把缺少的 Pod 补塞到其他机器上——因为每台机器只需要一份采集代理。',
          formula: 'Node 下线 → 该节点 DaemonSet Pod 随节点回收',
          totalDuration: 2.1,
          signals: [
            {
              id: 's1',
              pathId: 'dsN3',
              label: '回收记录',
              tone: 'amber',
              reverse: true,
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: '已同步期望副本为 2，不挤占其他节点',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '2/2 正常覆盖' : '节点摘除中',
            statusTone: p >= 1 ? 'sage' : 'amber',
            lensBadge: 'DaemonSet',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- Node-03: 已下线' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ desired: 2 · ready: 2 (不迁移)' : '  回收对应 Pod 记录中...',
              },
            ],
            activePaths: ['dsN3'],
            pathTones: { dsN3: 'amber' },
            nodes: {
              dsCtrl: { active: true, statusTone: 'sage' },
              n3: {
                dimmed: true,
                subtitle: '已缩容下线',
                items: [{ kind: 'pill', text: '节点已离开集群', tone: 'amber' }],
              },
            },
            telemetry: [
              { label: '剩余节点', value: '2', tone: 'blue' },
              { label: '覆盖率', value: '100%', tone: 'sage' },
              { label: '迁移重排?', value: '不会', tone: 'blue' },
            ],
          }),
        },
      ],
    },
    {
      id: 'job',
      label: 'Job / CronJob 批处理',
      steps: [
        {
          id: 'jb-1',
          shortLabel: '定时触发',
          tag: 'CronJob 调度',
          title: '凌晨 02:00 闹钟响起，CronJob 创建一个 Job',
          description:
            'Deployment 希望 Pod “永远活着”；但像数据库备份、报表结算这类任务，跑完就应该退场省钱。CronJob 按 cron 表达式准点创建一次性 Job。',
          formula: 'schedule: "0 2 * * *" → 创建 Job → 拉起任务 Pod',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'jobN2',
              label: '启动备份',
              tone: 'violet',
              startAt: 0.2,
              duration: 1.4,
              onArrivePhase: 1,
              note: 'Node-02 启动 backup-job Pod 开始执行',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '任务执行中' : '闹钟触发',
            statusTone: 'blue',
            lensBadge: 'Job',
            lensLines: [
              { cls: '', txt: 'kind: CronJob (schedule: 0 2 * * *)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ Job: backup-20261230 (Running)' : '  创建一次性 Job 对象...',
              },
              { cls: '', txt: '  restartPolicy: OnFailure' },
            ],
            activePaths: ['jobN2'],
            pathTones: { jobN2: 'violet' },
            nodes: {
              jobCtrl: { active: true, statusTone: 'violet', pulse: true },
              n2: {
                active: p >= 1,
                accent: 'compute',
                statusTone: p >= 1 ? 'blue' : 'sage',
                items: [
                  { kind: 'pill', text: 'log-agent (DaemonSet)', tone: 'sage' },
                  {
                    kind: 'pill',
                    text: p >= 1 ? 'backup-job (Running)' : '待接收 Job Pod',
                    tone: 'violet',
                  },
                ],
              },
            },
            telemetry: [
              { label: '触发来源', value: 'CronJob', tone: 'violet' },
              { label: '完成目标', value: '1 次', tone: 'blue' },
              { label: '状态', value: p >= 1 ? 'Running' : 'Pending', tone: 'amber' },
            ],
          }),
        },
        {
          id: 'jb-2',
          shortLabel: '成功退出',
          tag: '释放算力',
          title: 'exitCode 0 表示任务圆满完工，绝不会无限重启',
          description:
            '任务跑完退出后，Job 把它标记为 Completed 并停止调度，CPU 和内存立刻释放给线上业务（若用 Deployment 跑脚本，退出会被当成崩溃一直重启！）。',
          formula: 'exitCode == 0 → Completed (不重启，释放资源)',
          totalDuration: 2.1,
          signals: [
            {
              id: 's1',
              pathId: 'jobN2',
              label: 'exit 0',
              tone: 'sage',
              reverse: true,
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: 'Job 已记录 completions: 1/1，任务结束',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已完成 (1/1)' : '等待结果回报',
            statusTone: 'sage',
            lensBadge: 'Completed',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '- status.active: 1' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ status.succeeded: 1 (exit 0)' : '  等待 kubelet 上报完成...',
              },
            ],
            activePaths: ['jobN2'],
            pathTones: { jobN2: 'sage' },
            nodes: {
              jobCtrl: { active: true, statusTone: 'sage' },
              n2: {
                active: true,
                statusTone: 'sage',
                items: [
                  { kind: 'pill', text: 'log-agent (DaemonSet)', tone: 'sage' },
                  { kind: 'pill', text: 'backup-job (Completed)', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: '成功次数', value: p >= 1 ? '1 / 1' : '0 / 1', tone: 'sage' },
              { label: '重启容器?', value: '否', tone: 'sage' },
              { label: '算力占用', value: '已释放', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-ds-job-quiz',
    question: '如果要跑“每晚 3 点汇总昨日订单并退出”的脚本，该用哪种工作负载？',
    options: ['Deployment', 'CronJob'],
    correctIndex: 1,
    explanation:
      'Deployment 会把正常退出当成故障反复重启；CronJob 会按时创建一次性 Job，返回 exit 0 后即标记完成并释放资源。',
  },
  companion: {
    id: 'compare',
    label: '选型速查',
    eyebrow: '工作负载对比',
    title: '什么时候用哪种控制器？',
    desc: '按“需要跑多久、要不要每台机器一份、有没有固定身份”一眼选型。',
    cards: [
      {
        title: 'Deployment',
        badge: '无状态常驻',
        badgeTone: 'blue',
        lines: [{ label: '场景', text: 'Web API、微服务、前端网关（挂了马上补）' }],
      },
      {
        title: 'DaemonSet',
        badge: '每节点一份',
        badgeTone: 'sage',
        lines: [{ label: '场景', text: 'Fluent Bit 日志采集、Node Exporter、kube-proxy、CNI' }],
      },
      {
        title: 'Job / CronJob',
        badge: '跑完即退',
        badgeTone: 'violet',
        lines: [{ label: '场景', text: '数据库迁移、定时报表、离线数据清洗、备份脚本' }],
      },
    ],
  },
};

export function DaemonJobLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
