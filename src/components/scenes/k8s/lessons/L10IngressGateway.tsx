import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '12 · Ingress 与 Gateway API 七层路由',
  canvasAriaLabel: 'Ingress 与 Gateway API 七层路由画布',
  svgAriaLabel: '外部 HTTPS 请求经过 TLS 终止和七层路径分流至不同 Service',
  lensTitle: '实时路由规则',
  nextLabel: '前往第 13 节：NetworkPolicy 与东西向流量隔离',
  nextHref: '/kubernetes/11-network-policy/',
  viewBox: '0 0 960 456',
  zones: [
    { id: 'ext', x: 24, y: 16, w: 196, h: 424, label: '外部用户流量' },
    {
      id: 'gw',
      x: 256,
      y: 16,
      w: 680,
      h: 424,
      label: '集群边界网关与后端 Service（七层 HTTP/HTTPS 分发）',
    },
  ],
  nodes: [
    {
      id: 'user',
      x: 44,
      y: 158,
      w: 156,
      h: 124,
      badge: 'HTTPS 客户端',
      title: '浏览器 / App',
      subtitle: 'shop.example.com',
      accent: 'control',
      defaultItems: [{ kind: 'pill', text: '加密 TLS 1.3', tone: 'blue' }],
    },
    {
      id: 'gw',
      x: 284,
      y: 124,
      w: 244,
      h: 192,
      badge: '统一入口网关',
      title: 'Ingress / Gateway',
      subtitle: 'TLS 终止 + 域名/路径匹配',
      accent: 'compute',
      defaultItems: [
        { kind: 'kv', key: '证书解密', val: 'Secret (TLS)', tone: 'violet' },
        { kind: 'kv', key: '/api/*', val: '→ api-svc', tone: 'sage' },
        { kind: 'kv', key: '/*', val: '→ web-svc', tone: 'blue' },
      ],
    },
    {
      id: 'apiSvc',
      x: 616,
      y: 66,
      w: 288,
      h: 144,
      badge: '后端服务',
      title: 'Service: api-svc',
      subtitle: 'ClusterIP 10.96.12.8:8080',
      accent: 'data',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'api-v1', tone: 'sage' },
            { label: 'api-v2', tone: 'violet' },
          ],
        },
      ],
    },
    {
      id: 'webSvc',
      x: 616,
      y: 254,
      w: 288,
      h: 144,
      badge: '后端服务',
      title: 'Service: web-svc',
      subtitle: 'ClusterIP 10.96.42.10:80',
      accent: 'control',
      defaultItems: [
        {
          kind: 'slots',
          items: [
            { label: 'web-1', tone: 'blue' },
            { label: 'web-2', tone: 'blue' },
          ],
        },
      ],
    },
  ],
  paths: [
    { id: 'uGw', d: 'M 200 220 L 284 220', label: 'HTTPS', labelX: 242, labelY: 206 },
    { id: 'gwApi', d: 'M 528 190 C 570 190, 570 138, 616 138' },
    { id: 'gwWeb', d: 'M 528 250 C 570 250, 570 326, 616 326' },
  ],
  scenarios: [
    {
      id: 'path',
      label: '路径分流 (/api 与 /)',
      steps: [
        {
          id: 'ig-1',
          shortLabel: 'TLS 终止',
          tag: '入口解密',
          title: '统一在大门口“安检拆封”（TLS 终止），不用每个 Service 配证书',
          description:
            'ClusterIP 只能集群内访问。Ingress / Gateway 充当整个大楼的统一前台：它用挂载的 TLS Secret 把外部 HTTPS 解密成明文 HTTP，再看域名和路径分发。',
          formula: 'HTTPS:443 → TLS 终止 → 读取 Host + Path',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'uGw',
              label: 'GET /api/orders',
              tone: 'blue',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '网关完成 TLS 解密，匹配路径 /api/*',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '已解密匹配规则' : 'HTTPS 接入中',
            statusTone: p >= 1 ? 'violet' : 'blue',
            lensBadge: 'TLS 终止',
            lensLines: [
              { cls: '', txt: 'host: shop.example.com' },
              {
                cls: 'pl-yaml-line--add',
                txt: p >= 1 ? '+ path: /api/orders → 匹配 api-svc' : '  tls: 解密中...',
              },
            ],
            activePaths: ['uGw'],
            pathTones: { uGw: 'blue' },
            nodes: {
              user: { active: true, statusTone: 'blue' },
              gw: { active: p >= 1, statusTone: p >= 1 ? 'violet' : 'blue', pulse: p >= 1 },
            },
            telemetry: [
              { label: '协议', value: p >= 1 ? 'HTTP (内网)' : 'HTTPS', tone: 'violet' },
              { label: '匹配路径', value: '/api/*', tone: 'sage' },
              { label: '目标服务', value: 'api-svc', tone: 'blue' },
            ],
          }),
        },
        {
          id: 'ig-2',
          shortLabel: '七层转发',
          tag: '精确路由',
          title: '把 /api 请求转给 api-svc，静态页面转给 web-svc',
          description:
            '相比四层 NodePort/LoadBalancer 只能看 IP+端口（每个服务要占一个公网口），七层网关让几十个微服务共用同一个公网 IP 和 443 端口。',
          formula: '单公网入口 :443 → /api → api-svc · / → web-svc',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'gwApi',
              label: '/api → api-svc',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.3,
              onArrivePhase: 1,
              note: '订单请求已准确送达 api-svc',
            },
            {
              id: 's2',
              pathId: 'gwWeb',
              label: '/ → web-svc',
              tone: 'blue',
              startAt: 0.45,
              duration: 1.3,
              onArrivePhase: 2,
              note: '页面请求已准确送达 web-svc',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '双路分流完成' : '转发至 Service',
            statusTone: 'sage',
            lensBadge: 'L7 路由',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ /api/* → api-svc:8080' : '  /api/*: 转发中...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ /*     → web-svc:80' : '  /*: 转发中...',
              },
            ],
            activePaths: ['gwApi', 'gwWeb'],
            pathTones: { gwApi: 'sage', gwWeb: 'blue' },
            nodes: {
              apiSvc: { active: p >= 1, statusTone: 'sage', pulse: p >= 1 },
              webSvc: { active: p >= 2, statusTone: 'blue', pulse: p >= 2 },
            },
            telemetry: [
              { label: '公网入口', value: '仅 1 个 IP', tone: 'sage' },
              { label: '七层规则', value: 'Host / Path', tone: 'blue' },
              { label: '证书管理', value: '集中维护', tone: 'violet' },
            ],
          }),
        },
      ],
    },
    {
      id: 'canary',
      label: 'Gateway API 权重灰度',
      steps: [
        {
          id: 'gw-1',
          shortLabel: 'HTTPRoute 切流',
          tag: '原生灰度',
          title: 'Gateway API 原生支持按权重把 10% 流量切给新版',
          description:
            '传统 Ingress 靠一堆非标准注解实现灰度；新一代 Gateway API 把“基础设施（Gateway）”和“应用路由（HTTPRoute）”拆开，直接用 weight 字段切流量。',
          formula: 'backendRefs: api-v1 (90%) · api-v2 (10%)',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'uGw',
              label: '100 QPS',
              tone: 'violet',
              startAt: 0.15,
              duration: 1.0,
              onArrivePhase: 1,
              note: 'Gateway 按 HTTPRoute 权重拆分流量',
            },
            {
              id: 's2',
              pathId: 'gwApi',
              label: '90% v1 / 10% v2',
              tone: 'sage',
              startAt: 1.2,
              duration: 1.0,
              onArrivePhase: 2,
              note: 'api-v2 已稳妥承接 10% 灰度请求',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '灰度 90 / 10 生效' : '应用权重规则',
            statusTone: 'sage',
            lensBadge: 'HTTPRoute',
            lensLines: [
              { cls: '', txt: 'kind: HTTPRoute (rules[0].backendRefs)' },
              { cls: '', txt: '  api-v1: weight 90' },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ api-v2: weight 10 (灰度生效)' : '  api-v2: 等待切流...',
              },
            ],
            activePaths: p >= 1 ? ['uGw', 'gwApi'] : ['uGw'],
            pathTones: { uGw: 'violet', gwApi: 'sage' },
            nodes: {
              gw: { active: true, statusTone: 'violet', pulse: true },
              apiSvc: {
                active: p >= 2,
                statusTone: 'sage',
                items: [
                  { kind: 'bar', label: 'api-v1 流量', pct: 90, tone: 'sage', valueText: '90%' },
                  { kind: 'bar', label: 'api-v2 灰度', pct: 10, tone: 'violet', valueText: '10%' },
                ],
              },
            },
            telemetry: [
              { label: 'v1 权重', value: '90%', tone: 'sage' },
              { label: 'v2 权重', value: '10%', tone: 'violet' },
              { label: '跨团队分工', value: '职责分离', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-ingress-quiz',
    question: '相比传统的 Service NodePort，为什么生产环境更常使用 Ingress / Gateway？',
    options: ['它能代替 Pod 运行业务代码', '共用单入口并支持域名/路径/TLS 分流'],
    correctIndex: 1,
    explanation:
      '七层网关允许几十个微服务共享同一个公网 IP 和 443 端口，集中处理 HTTPS 证书与按路径/权重路由。',
  },
  companion: {
    id: 'compare',
    label: 'Ingress 对比',
    eyebrow: '标准演进',
    title: 'Ingress 与 Gateway API 的区别',
    desc: '新项目和复杂灰度场景建议优先评估 Gateway API。',
    cards: [
      {
        title: 'Ingress（上一代）',
        badge: '简单够用',
        badgeTone: 'blue',
        lines: [
          { label: '局限', text: '灰度、限流、Header 重写高度依赖各厂商注解，难以跨实现迁移。' },
        ],
      },
      {
        title: 'Gateway API（新一代）',
        badge: '推荐趋势',
        badgeTone: 'sage',
        lines: [
          {
            label: '优势',
            text: '拆分运维（Gateway）与研发（HTTPRoute），原生支持权重灰度、跨命名空间路由。',
          },
        ],
      },
    ],
  },
};

export function IngressGatewayLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
