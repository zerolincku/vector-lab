import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '13 · NetworkPolicy 与东西向流量隔离',
  canvasAriaLabel: 'NetworkPolicy 流量白名单隔离画布',
  svgAriaLabel: 'CNI 防火墙按标签选择器放行 web Pod 并拦截未知 Pod 访问数据库',
  lensTitle: '实时策略预览',
  nextLabel: '前往第 14 节：PV、PVC 与 StorageClass 动态存储',
  nextHref: '/kubernetes/12-pv-pvc-storage/',
  zones: [
    {
      id: 'ns',
      x: 24,
      y: 24,
      w: 912,
      h: 392,
      label: '命名空间 prod（默认所有 Pod 东西向互通，需显式配置白名单收紧）',
    },
  ],
  nodes: [
    {
      id: 'web',
      x: 56,
      y: 76,
      w: 236,
      h: 112,
      badge: '合法调用方',
      title: 'frontend Pod',
      subtitle: '标签 role: web',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '发起 TCP :5432', tone: 'sage' }],
    },
    {
      id: 'rogue',
      x: 56,
      y: 254,
      w: 236,
      h: 112,
      badge: '未授权 Pod',
      title: 'debug Pod',
      subtitle: '标签 role: temp',
      accent: 'warn',
      defaultItems: [{ kind: 'pill', text: '尝试直连数据库 :5432', tone: 'amber' }],
    },
    {
      id: 'cni',
      x: 374,
      y: 126,
      w: 214,
      h: 192,
      badge: '节点内核执行',
      title: 'CNI 策略防火墙',
      subtitle: 'eBPF / iptables',
      accent: 'control',
      defaultItems: [
        { kind: 'kv', key: '目标匹配', val: 'role=db', tone: 'blue' },
        { kind: 'kv', key: '放行规则', val: 'role=web', tone: 'sage' },
      ],
    },
    {
      id: 'db',
      x: 668,
      y: 146,
      w: 236,
      h: 152,
      badge: '受保护服务',
      title: 'postgres Pod',
      subtitle: '标签 role: db (:5432)',
      accent: 'compute',
      defaultItems: [{ kind: 'kv', key: '入站保护', val: '等待检测', tone: 'blue' }],
    },
  ],
  paths: [
    { id: 'webFw', d: 'M 292 132 L 374 196' },
    { id: 'rogueFw', d: 'M 292 310 L 374 252' },
    { id: 'fwDb', d: 'M 588 222 L 668 222' },
  ],
  scenarios: [
    {
      id: 'allow',
      label: '白名单已启用（零信任）',
      steps: [
        {
          id: 'np-1',
          shortLabel: '放行前端',
          tag: '命中白名单',
          title: '带有 role=web 标签的合法流量被放行进数据库',
          description:
            'NetworkPolicy 就像“核心机房门禁白名单”。一旦给 role=db 绑定了 Ingress 策略，默认拒绝一切未列出的入站请求，只放行标签匹配 role=web 且端口为 5432 的包。',
          formula: 'Ingress 匹配 role=web && TCP:5432 → ALLOW',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'webFw',
              label: 'role=web',
              tone: 'sage',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'CNI 校验命中白名单，准备放行',
            },
            {
              id: 's2',
              pathId: 'fwDb',
              label: '放行 :5432',
              tone: 'sage',
              startAt: 1.2,
              duration: 0.9,
              onArrivePhase: 2,
              note: 'postgres 正常接收来自前端的查询',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '合法流量已放行' : '规则校验中',
            statusTone: 'sage',
            lensBadge: '已放行',
            lensLines: [
              { cls: '', txt: 'podSelector: { role: db }' },
              { cls: 'pl-yaml-line--add', txt: '+ allow from: role=web (TCP 5432)' },
              { cls: '', txt: '  default: 未命中规则全部丢弃' },
            ],
            activePaths: p >= 1 ? ['webFw', 'fwDb'] : ['webFw'],
            pathTones: { webFw: 'sage', fwDb: 'sage' },
            nodes: {
              web: { active: true, statusTone: 'sage' },
              cni: { active: p >= 1, statusTone: 'sage' },
              db: {
                active: p >= 2,
                statusTone: 'sage',
                pulse: p >= 2,
                items: [
                  {
                    kind: 'kv',
                    key: '入站状态',
                    val: p >= 2 ? 'web 已放行 ✓' : '受策略保护',
                    tone: 'sage',
                  },
                ],
              },
            },
            telemetry: [
              { label: '来源标签', value: 'role=web', tone: 'sage' },
              { label: '目标端口', value: 'TCP 5432', tone: 'blue' },
              { label: '裁决结果', value: '放行', tone: 'sage' },
            ],
          }),
        },
        {
          id: 'np-2',
          shortLabel: '拦截未知',
          tag: '默认拒绝',
          title: '临时 debug Pod 尝试偷连数据库，直接在内核态丢包',
          description:
            '即使同一个命名空间里的任意 Pod 被攻破，只要没有匹配白名单标签，数据包甚至碰不到数据库进程，在节点内核态就被 CNI 规则静默丢弃（连接超时）。',
          formula: 'role=temp ∉ {role=web} → DROP（静默丢弃）',
          totalDuration: 2.1,
          signals: [
            {
              id: 's1',
              pathId: 'rogueFw',
              label: 'role=temp',
              tone: 'coral',
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: '未命中白名单，已被 CNI 直接丢弃',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已丢弃非法包' : '检测入站来源',
            statusTone: 'coral',
            lensBadge: '已拦截',
            lensLines: [
              { cls: '', txt: 'from: debug Pod (role: temp)' },
              { cls: 'pl-yaml-line--del', txt: '! 未命中白名单 → DROP (连接超时)' },
            ],
            activePaths: ['rogueFw'],
            pathTones: { rogueFw: 'coral' },
            nodes: {
              rogue: { active: true, accent: 'danger', statusTone: 'coral' },
              cni: { active: p >= 1, accent: 'danger', statusTone: 'coral', pulse: p >= 1 },
              db: {
                dimmed: false,
                statusTone: 'sage',
                items: [{ kind: 'kv', key: '入站状态', val: '未受扰动 ✓', tone: 'sage' }],
              },
            },
            telemetry: [
              { label: '来源标签', value: 'role=temp', tone: 'coral' },
              { label: '防火墙裁决', value: 'DROP', tone: 'coral' },
              { label: '横向渗透', value: '已阻断', tone: 'sage' },
            ],
          }),
        },
      ],
    },
    {
      id: 'default-open',
      label: '无策略（默认全通）',
      steps: [
        {
          id: 'np-open',
          shortLabel: '无隔离风险',
          tag: '默认行为',
          title: '没配 NetworkPolicy 时，集群里任何 Pod 都能互连',
          description:
            'K8s 出于兼容考虑默认“所有 Pod 互相敞开”。一旦前端或调试容器存在漏洞，攻击者就可以直接扫描数据库内网端口，横向移动毫无阻碍。',
          formula: '无 NetworkPolicy → 默认放通一切东西向流量',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'rogueFw',
              label: '无拦截',
              tone: 'amber',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: '没有策略匹配，直接穿过节点网络',
            },
            {
              id: 's2',
              pathId: 'fwDb',
              label: '直连数据库',
              tone: 'coral',
              startAt: 1.2,
              duration: 0.9,
              onArrivePhase: 2,
              note: '风险：未授权 Pod 已直达 postgres :5432',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '暴露风险：已直连' : '默认放通模式',
            statusTone: 'amber',
            lensBadge: '无策略',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '! NetworkPolicy: 0 条' },
              { cls: '', txt: '  任意 Pod (含 role=temp) 均可直连 :5432' },
            ],
            activePaths: p >= 1 ? ['rogueFw', 'fwDb'] : ['rogueFw'],
            pathTones: { rogueFw: 'amber', fwDb: 'coral' },
            nodes: {
              rogue: { active: true, statusTone: 'amber' },
              cni: { dimmed: true, subtitle: '无规则 · 直接透传' },
              db: {
                active: p >= 2,
                accent: p >= 2 ? 'danger' : 'compute',
                statusTone: p >= 2 ? 'coral' : 'amber',
                items: [
                  {
                    kind: 'kv',
                    key: '暴露状态',
                    val: p >= 2 ? '已遭直连！' : '未设门禁',
                    tone: 'coral',
                  },
                ],
              },
            },
            telemetry: [
              { label: '策略数量', value: '0', tone: 'amber' },
              { label: '东西向访问', value: '全部放行', tone: 'coral' },
              { label: '建议', value: '默认拒绝起手', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-np-quiz',
    question:
      '如果集群安装的是只管连通、不支持策略的简化 CNI（例如默认 Flannel），写了 NetworkPolicy 会生效吗？',
    options: ['会，apiserver 会拦截', '不会，规则会被忽略'],
    correctIndex: 1,
    explanation:
      'NetworkPolicy 只负责声明规则，实际拦包必须依赖支持策略执行的 CNI 插件（如 Calico、Cilium）。',
  },
  companion: {
    id: 'rules',
    label: '策略要点',
    eyebrow: '生产落地原则',
    title: '写好 NetworkPolicy 必记的 3 件事',
    desc: '避免“配了规则把自己 DNS 断掉”的常见事故。',
    cards: [
      {
        title: '放行 CoreDNS (53)',
        badge: '高频坑',
        badgeTone: 'coral',
        lines: [
          {
            label: '说明',
            text: '开启 Egress 出站白名单时，千万记得放行 UDP/TCP 53 端口，否则域名全解析失败。',
          },
        ],
      },
      {
        title: '规则是“叠加取并集”',
        badge: '声明原则',
        badgeTone: 'blue',
        lines: [{ label: '说明', text: '没有 Deny 规则，只要任意一条策略允许就会放行。' }],
      },
      {
        title: '依赖 CNI 能力',
        badge: '前提条件',
        badgeTone: 'sage',
        lines: [{ label: '说明', text: '需使用 Calico / Cilium / Antrea 等支持策略的 CNI。' }],
      },
    ],
  },
};

export function NetworkPolicyLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
