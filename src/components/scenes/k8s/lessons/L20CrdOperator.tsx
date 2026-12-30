import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '22 · CRD 与 Operator 扩展机制',
  canvasAriaLabel: 'CRD 自定义资源与 Operator 调谐循环画布',
  svgAriaLabel: '用户创建自定义 Backup CR 触发 Operator 控制器执行备份任务回扣第 01 节',
  lensTitle: '实时 CR 状态',
  nextLabel: '前往第 23 节：容器日志采集与事件流转',
  nextHref: '/kubernetes/21-logs-events/',
  zones: [
    {
      id: 'cp',
      x: 24,
      y: 24,
      w: 912,
      h: 392,
      label: '把第 01 节的“调谐循环”开放给你自己：CRD（新名词）+ Operator（新管家）',
    },
  ],
  nodes: [
    {
      id: 'cr',
      x: 52,
      y: 132,
      w: 230,
      h: 176,
      badge: '自定义对象 CR',
      title: 'kind: PgBackup',
      subtitle: '由 CRD 向 API 注册的新类型',
      accent: 'compute',
      defaultItems: [
        { kind: 'kv', key: 'target', val: 'order-db', tone: 'violet' },
        { kind: 'kv', key: 'schedule', val: '每日 03:00', tone: 'blue' },
      ],
    },
    {
      id: 'api',
      x: 344,
      y: 66,
      w: 272,
      h: 108,
      badge: '统一接口',
      title: 'kube-apiserver + etcd',
      subtitle: '原生保存自定义资源与 Schema 校验',
      accent: 'control',
      defaultItems: [{ kind: 'pill', text: 'Watch PgBackup 变更', tone: 'blue' }],
    },
    {
      id: 'op',
      x: 344,
      y: 234,
      w: 272,
      h: 146,
      badge: '你的专属控制器',
      title: 'PgBackup Operator',
      subtitle: '把运维经验写成 Go 调谐循环',
      accent: 'warn',
      defaultItems: [
        { kind: 'note', text: '1. 对比目标备份 vs 已存快照' },
        { kind: 'note', text: '2. 缺失则自动创建备份 Job' },
      ],
    },
    {
      id: 'job',
      x: 680,
      y: 132,
      w: 228,
      h: 176,
      badge: '编排结果',
      title: '原生资源：Job / S3',
      subtitle: '执行 pg_dump 并上传对象存储',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '等待 Operator 派发', tone: 'blue' }],
    },
  ],
  paths: [
    { id: 'crApi', d: 'M 282 180 C 312 180, 312 120, 344 120' },
    { id: 'apiOp', d: 'M 480 174 L 480 234' },
    { id: 'opJob', d: 'M 616 300 C 648 300, 648 220, 680 220' },
    { id: 'jobApi', d: 'M 794 132 C 794 60, 650 60, 616 100', dashed: true },
  ],
  scenarios: [
    {
      id: 'reconcile',
      label: '自定义调谐循环',
      steps: [
        {
          id: 'op-1',
          shortLabel: '提交 CR',
          tag: '扩展 API',
          title: '先用 CRD 给 K8s 教一个新词（PgBackup），再像内置对象一样 apply',
          description:
            'K8s 内置只有 Pod / Deployment，不懂“数据库备份”。注册 CRD 后，apiserver 就学会了存储与校验 PgBackup 对象，你只需声明“我要每天备份 order-db”。',
          formula: 'kubectl apply -f pgbackup.yaml → etcd 保存',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'crApi',
              label: 'apply CR',
              tone: 'violet',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: 'apiserver 校验 Schema 后将 PgBackup 写入 etcd',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? 'CR 已注册入库' : '提交自定义对象',
            statusTone: 'violet',
            lensBadge: 'CRD v1',
            lensLines: [
              { cls: '', txt: 'apiVersion: db.example.com/v1' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ kind: PgBackup (order-db) 已落盘' : '  校验 OpenAPI Schema...',
              },
            ],
            activePaths: ['crApi'],
            pathTones: { crApi: 'violet' },
            nodes: {
              cr: { active: true, statusTone: 'violet' },
              api: { active: p >= 1, statusTone: p >= 1 ? 'sage' : 'blue' },
            },
            telemetry: [
              { label: '自定义类型', value: 'PgBackup', tone: 'violet' },
              { label: '存储位置', value: 'etcd', tone: 'blue' },
              { label: '复用原生能力', value: 'RBAC/Watch', tone: 'sage' },
            ],
          }),
        },
        {
          id: 'op-2',
          shortLabel: 'Operator 驱动',
          tag: '自动执行',
          title: 'Operator Watch 到变更，自动创建原生 Job 完成备份并写回状态',
          description:
            '首尾呼应第 01 节！Operator 其实就是你部署在集群里的一个 Pod：它不断 Watch 自定义资源，发现需要备份就调用 API 创建原生 Job，完成后把快照地址写回 status。',
          formula: 'Watch(PgBackup) → 创建 Job → 回写 status.lastBackup',
          totalDuration: 3.1,
          signals: [
            {
              id: 's1',
              pathId: 'apiOp',
              label: 'Watch 事件',
              tone: 'blue',
              startAt: 0.15,
              duration: 0.85,
              onArrivePhase: 1,
              note: 'Operator 收到 PgBackup 事件并计算差异',
            },
            {
              id: 's2',
              pathId: 'opJob',
              label: '创建 Job',
              tone: 'amber',
              startAt: 1.1,
              duration: 0.85,
              onArrivePhase: 2,
              note: '已创建备份 Job 并上传快照至对象存储',
            },
            {
              id: 's3',
              pathId: 'jobApi',
              label: '更新 Status',
              tone: 'sage',
              startAt: 2.05,
              duration: 0.85,
              onArrivePhase: 3,
              note: '已将最新快照时间写回 PgBackup.status',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 3 ? '调谐完成 ✓' : 'Operator 执行中',
            statusTone: p >= 3 ? 'sage' : 'amber',
            lensBadge: p >= 3 ? 'Synced' : 'Running',
            lensLines: [
              { cls: '', txt: 'kind: PgBackup (order-db)' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ job: pg-dump-20261230 (Completed)' : '  正在创建备份 Job...',
              },
              {
                cls: p >= 3 ? 'pl-yaml-line--add' : '',
                txt: p >= 3 ? '+ status.phase: Succeeded  ✓' : '  等待回报备份结果...',
              },
            ],
            activePaths: p >= 2 ? ['jobApi'] : p >= 1 ? ['opJob'] : ['apiOp'],
            pathTones: { apiOp: 'blue', opJob: 'amber', jobApi: 'sage' },
            nodes: {
              op: { active: p >= 1, statusTone: p >= 3 ? 'sage' : 'amber', pulse: p === 1 },
              job: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'blue',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 2 ? '快照已上传 S3 ✓' : '执行 pg_dump...',
                    tone: p >= 2 ? 'sage' : 'amber',
                  },
                ],
              },
              api: { active: p >= 3, statusTone: p >= 3 ? 'sage' : 'blue' },
            },
            telemetry: [
              { label: '核心模式', value: 'Reconcile', tone: 'sage' },
              { label: '执行载体', value: '原生 Job', tone: 'blue' },
              { label: '人工操作', value: '0', tone: 'sage' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-crd-quiz',
    question: '只注册一个 CRD（不部署对应的 Operator 控制器），创建 CR 对象后会发生什么？',
    options: ['自动生效并运行', '只是存进 etcd，什么也不会发生'],
    correctIndex: 1,
    explanation:
      'CRD 只定义了数据结构（图纸），必须有对应的 Operator 控制器持续 Watch 并调谐，才会有实际动作。',
  },
  companion: {
    id: 'eco',
    label: '常见 Operator',
    eyebrow: '为什么生态如此强大',
    title: '你早已用过基于 CRD 的项目',
    desc: 'Prometheus、Cert-Manager、Argo CD 全都是“CRD + Operator”范式的产物。',
    cards: [
      {
        title: 'cert-manager',
        badge: '自动续证书',
        badgeTone: 'sage',
        lines: [
          { label: 'CR', text: '声明 Certificate 对象，控制器自动完成 Let’s Encrypt 签发与续期。' },
        ],
      },
      {
        title: 'Prometheus Operator',
        badge: '监控即代码',
        badgeTone: 'blue',
        lines: [{ label: 'CR', text: '声明 ServiceMonitor，自动生成并热加载采集配置。' }],
      },
      {
        title: 'Argo CD',
        badge: 'GitOps',
        badgeTone: 'violet',
        lines: [{ label: 'CR', text: '声明 Application，持续把集群现状拉齐到 Git 仓库。' }],
      },
    ],
  },
};

export function CrdOperatorLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
