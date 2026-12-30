import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '20 · API 请求三关：认证、RBAC 与准入控制',
  canvasAriaLabel: 'apiserver 请求认证鉴权准入三关画布',
  svgAriaLabel: 'kubectl 请求依次穿过 AuthN 认证 RBAC 鉴权与 Admission 准入控制才写入 etcd',
  lensTitle: '实时请求审核',
  nextLabel: '前往第 21 节：容器安全与多租户隔离',
  nextHref: '/kubernetes/19-security-isolation/',
  zones: [
    {
      id: 'api',
      x: 204,
      y: 24,
      w: 546,
      h: 392,
      label: 'kube-apiserver 安全审查流水线（全部通过才能落盘 etcd）',
    },
  ],
  nodes: [
    {
      id: 'client',
      x: 24,
      y: 148,
      w: 150,
      h: 144,
      badge: '请求方',
      title: 'kubectl / Pod',
      subtitle: '携带证书或 Token',
      accent: 'control',
      defaultItems: [{ kind: 'pill', text: 'POST /pods', tone: 'blue', mono: true }],
    },
    {
      id: 'authn',
      x: 226,
      y: 78,
      w: 154,
      h: 284,
      badge: '第 1 关',
      title: '认证 AuthN',
      subtitle: '你是谁？',
      accent: 'control',
      defaultItems: [
        { kind: 'note', text: '校验客户端证书 / ServiceAccount Token' },
        { kind: 'pill', text: '待检验身份', tone: 'blue' },
      ],
    },
    {
      id: 'authz',
      x: 400,
      y: 78,
      w: 154,
      h: 284,
      badge: '第 2 关',
      title: 'RBAC 鉴权',
      subtitle: '你能做吗？',
      accent: 'compute',
      defaultItems: [
        { kind: 'note', text: 'RoleBinding → Role 动词与资源匹配' },
        { kind: 'pill', text: '待核对权限', tone: 'violet' },
      ],
    },
    {
      id: 'adm',
      x: 574,
      y: 78,
      w: 154,
      h: 284,
      badge: '第 3 关',
      title: '准入控制',
      subtitle: '合规吗 / 要改吗？',
      accent: 'warn',
      defaultItems: [
        { kind: 'note', text: 'Mutating 修改默认 + Validating 校验' },
        { kind: 'pill', text: '待准入审查', tone: 'amber' },
      ],
    },
    {
      id: 'etcd',
      x: 780,
      y: 148,
      w: 156,
      h: 144,
      badge: '唯一事实源',
      title: 'etcd',
      subtitle: '落盘保存',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '等待放行写入', tone: 'blue' }],
    },
  ],
  paths: [
    { id: 'c1', d: 'M 174 220 L 226 220' },
    { id: 'g12', d: 'M 380 220 L 400 220' },
    { id: 'g23', d: 'M 554 220 L 574 220' },
    { id: 'g3e', d: 'M 728 220 L 780 220' },
  ],
  scenarios: [
    {
      id: 'pass',
      label: '合法请求通关',
      steps: [
        {
          id: 'am-1',
          shortLabel: '通过三关',
          tag: '完整安检',
          title: '先验身份证（401）、再查门禁卡（403）、最后过安检门',
          description:
            '打个比方：就像进机场登机。① AuthN 查身份证确认你是 dev-user；② RBAC 查机票确认你能在 dev 命名空间创建 Pod；③ Admission 准入 Webhook 自动帮你塞入 Sidecar 代理并校验是否符合规范（如禁止特权容器）。',
          formula: 'AuthN (你是谁) → RBAC (能做吗) → Admission (改/验) → etcd',
          totalDuration: 3.7,
          signals: [
            {
              id: 's1',
              pathId: 'c1',
              label: 'Token',
              tone: 'blue',
              startAt: 0.1,
              duration: 0.65,
              onArrivePhase: 1,
              note: 'AuthN 通过：识别为 user=dev-alice',
            },
            {
              id: 's2',
              pathId: 'g12',
              label: 'Pass',
              tone: 'violet',
              startAt: 0.9,
              duration: 0.55,
              onArrivePhase: 2,
              note: 'RBAC 通过：允许在 dev 命名空间 create pods',
            },
            {
              id: 's3',
              pathId: 'g23',
              label: 'Pass',
              tone: 'amber',
              startAt: 1.65,
              duration: 0.55,
              onArrivePhase: 3,
              note: 'Mutating Webhook 注入默认资源限额与 Sidecar',
            },
            {
              id: 's4',
              pathId: 'g3e',
              label: '写入',
              tone: 'sage',
              startAt: 2.4,
              duration: 0.8,
              onArrivePhase: 4,
              note: '三关全部通过，Pod 已安全落盘 etcd！',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge:
              p >= 4
                ? '已写入 etcd'
                : p === 3
                  ? '准入修改中'
                  : p === 2
                    ? 'RBAC 已放行'
                    : p === 1
                      ? '身份已确认'
                      : '安检进行中',
            statusTone: p >= 4 ? 'sage' : 'blue',
            lensBadge: p >= 4 ? '201 Created' : '审查中',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ AuthN: dev-alice (合法身份)' : '  AuthN: 等待校验...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ RBAC:  allow create pods (dev)' : '  RBAC:  等待鉴权...',
              },
              {
                cls: p >= 3 ? 'pl-yaml-line--add' : '',
                txt: p >= 3 ? '+ Webhook: 注入 Sidecar 并校验通过' : '  Admission: 等待准入...',
              },
            ],
            activePaths: p >= 3 ? ['g3e'] : p === 2 ? ['g23'] : p === 1 ? ['g12'] : ['c1'],
            pathTones: { c1: 'blue', g12: 'violet', g23: 'amber', g3e: 'sage' },
            nodes: {
              authn: {
                active: p >= 1,
                statusTone: p >= 1 ? 'sage' : 'blue',
                items: [
                  { kind: 'note', text: '校验证书/Token' },
                  {
                    kind: 'pill',
                    text: p >= 1 ? 'dev-alice ✓' : '校验中',
                    tone: p >= 1 ? 'sage' : 'blue',
                  },
                ],
              },
              authz: {
                active: p >= 2,
                statusTone: p >= 2 ? 'sage' : 'violet',
                items: [
                  { kind: 'note', text: 'RoleBinding 匹配' },
                  {
                    kind: 'pill',
                    text: p >= 2 ? '允许 create ✓' : '待核对',
                    tone: p >= 2 ? 'sage' : 'violet',
                  },
                ],
              },
              adm: {
                active: p >= 3,
                statusTone: p >= 3 ? 'sage' : 'amber',
                items: [
                  { kind: 'note', text: 'Mutating + Validating' },
                  {
                    kind: 'pill',
                    text: p >= 3 ? '已注入并放行 ✓' : '待审查',
                    tone: p >= 3 ? 'sage' : 'amber',
                  },
                ],
              },
              etcd: {
                active: p >= 4,
                statusTone: p >= 4 ? 'sage' : 'blue',
                pulse: p >= 4,
                items: [
                  {
                    kind: 'pill',
                    text: p >= 4 ? '已安全落盘 ✓' : '等待放行',
                    tone: p >= 4 ? 'sage' : 'blue',
                  },
                ],
              },
            },
            telemetry: [
              { label: 'AuthN', value: p >= 1 ? '通过' : '校验中', tone: p >= 1 ? 'sage' : 'blue' },
              { label: 'RBAC', value: p >= 2 ? '通过' : '待查', tone: p >= 2 ? 'sage' : 'violet' },
              {
                label: 'Admission',
                value: p >= 3 ? '通过' : '待审',
                tone: p >= 3 ? 'sage' : 'amber',
              },
            ],
          }),
        },
      ],
    },
    {
      id: 'deny',
      label: '越权请求拦截',
      steps: [
        {
          id: 'am-deny',
          shortLabel: 'RBAC 403',
          tag: '最小权限',
          title: '身份证是真的，但没有删 prod 资源的权限 → 403 拦截',
          description:
            '区分 401 与 403 非常关键：401 是“不认识你是谁（认证失败）”；403 是“认识你是 dev-alice，但 RoleBinding 没给你 delete 权限（鉴权拒绝）”。',
          formula: 'AuthN ✓ + RBAC ✗ → HTTP 403 Forbidden（碰不到 etcd）',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'c1',
              label: 'DELETE',
              tone: 'blue',
              startAt: 0.15,
              duration: 0.85,
              onArrivePhase: 1,
              note: 'AuthN 通过，继续进入 RBAC 鉴权',
            },
            {
              id: 's2',
              pathId: 'g12',
              label: '403 拒绝',
              tone: 'coral',
              startAt: 1.1,
              duration: 0.85,
              onArrivePhase: 2,
              note: 'RBAC 拒绝：dev-alice 无权在 prod 执行 delete',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '403 Forbidden' : '审查越权操作',
            statusTone: p >= 2 ? 'coral' : 'amber',
            lensBadge: p >= 2 ? '403' : '审查中',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ AuthN: dev-alice (身份合法)' : '  AuthN: 校验身份...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--del' : '',
                txt:
                  p >= 2
                    ? '! RBAC:  403 禁止 delete (prod 命名空间)'
                    : '  RBAC: 匹配 RoleBinding...',
              },
            ],
            activePaths: p >= 1 ? ['g12'] : ['c1'],
            pathTones: { c1: 'blue', g12: 'coral' },
            nodes: {
              authn: { active: p >= 1, statusTone: 'sage' },
              authz: {
                active: p >= 2,
                accent: 'danger',
                statusTone: 'coral',
                pulse: p >= 2,
                items: [
                  { kind: 'note', text: '无匹配权限策略' },
                  { kind: 'pill', text: '403 Forbidden', tone: 'coral' },
                ],
              },
              adm: { dimmed: true },
              etcd: { dimmed: true, items: [{ kind: 'pill', text: '未被修改 ✓', tone: 'sage' }] },
            },
            telemetry: [
              { label: 'HTTP 状态', value: p >= 2 ? '403' : '审查中', tone: 'coral' },
              { label: '拦截关卡', value: 'RBAC', tone: 'coral' },
              { label: 'etcd 变动', value: '无', tone: 'sage' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-adm-quiz',
    question: '像 Istio 自动给 Pod 注入 sidecar 代理容器，是在哪一关悄悄改写 YAML 的？',
    options: ['Mutating Admission Webhook', 'RBAC 鉴权'],
    correctIndex: 0,
    explanation:
      'RBAC 只决定“能不能放行”，不会修改对象内容；自动注入默认字段或边车容器由 Mutating（变更型）准入 Webhook 完成。',
  },
  companion: {
    id: 'rbac',
    label: 'RBAC 概念',
    eyebrow: '权限四要素',
    title: '谁 + 在哪 + 能对什么 + 做什么',
    desc: 'Role 只限单个命名空间；ClusterRole 作用于整个集群。',
    cards: [
      {
        title: 'ServiceAccount（谁）',
        badge: 'Pod 身份证',
        badgeTone: 'blue',
        lines: [{ label: '说明', text: '集群内部组件或业务 Pod 调用 apiserver 时使用的身份。' }],
      },
      {
        title: 'Role / ClusterRole（权限清单）',
        badge: '资源+动作',
        badgeTone: 'violet',
        lines: [{ label: '示例', text: '允许对 pods 执行 get / list / watch，但不给 delete。' }],
      },
      {
        title: 'RoleBinding（绑定关系）',
        badge: '胶水层',
        badgeTone: 'sage',
        lines: [{ label: '原则', text: '遵循最小权限，避免随手给业务绑 cluster-admin。' }],
      },
    ],
  },
};

export function ApiAdmissionLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
