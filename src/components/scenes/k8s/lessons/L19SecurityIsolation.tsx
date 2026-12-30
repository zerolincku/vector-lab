import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '21 · 容器安全与多租户隔离',
  canvasAriaLabel: 'Namespace ResourceQuota 与 SecurityContext 多租户安全画布',
  svgAriaLabel: '多租户命名空间配额隔离与非 root 只读根文件系统防护示意图',
  lensTitle: '实时安全基线',
  nextLabel: '前往第 22 节：CRD 与 Operator 扩展机制',
  nextHref: '/kubernetes/20-crd-operator/',
  zones: [
    {
      id: 'ta',
      x: 24,
      y: 24,
      w: 438,
      h: 392,
      label: '租户 A 命名空间：team-pay（配额 + 最小权限加固）',
    },
    { id: 'tb', x: 498, y: 24, w: 438, h: 392, label: '租户 B 命名空间：team-lab（互不影响）' },
  ],
  nodes: [
    {
      id: 'quota',
      x: 48,
      y: 66,
      w: 390,
      h: 120,
      badge: '租户总账本',
      title: 'ResourceQuota',
      subtitle: 'CPU 上限 8 核 · 内存上限 16Gi',
      accent: 'control',
      defaultItems: [
        { kind: 'bar', label: '已申请配额比例', pct: 62, tone: 'sage', valueText: '5 / 8 核' },
      ],
    },
    {
      id: 'sec',
      x: 48,
      y: 220,
      w: 390,
      h: 170,
      badge: '最小权限沙盒',
      title: 'SecurityContext 加固',
      subtitle: '即使应用有漏洞也难逃逸至宿主机',
      accent: 'data',
      defaultItems: [
        { kind: 'kv', key: 'runAsNonRoot', val: 'true (uid=1000)', tone: 'sage' },
        { kind: 'kv', key: 'readOnlyRootFilesystem', val: 'true', tone: 'sage' },
        { kind: 'kv', key: 'allowPrivilegeEscalation', val: 'false', tone: 'sage' },
      ],
    },
    {
      id: 'lab',
      x: 522,
      y: 128,
      w: 390,
      h: 184,
      badge: '独立故障域',
      title: 'team-lab（实验环境）',
      subtitle: '独立配额 · 禁止特权逃逸',
      accent: 'compute',
      defaultItems: [
        { kind: 'bar', label: '独立 CPU 配额', pct: 95, tone: 'amber', valueText: '3.8 / 4 核' },
        { kind: 'pill', text: '触顶仅拦截 team-lab，不影响生产 ✓', tone: 'sage' },
      ],
    },
  ],
  paths: [
    { id: 'qSec', d: 'M 243 186 L 243 220' },
    { id: 'iso', d: 'M 462 220 L 498 220', dashed: true },
  ],
  scenarios: [
    {
      id: 'guard',
      label: '多租户防爆破演示',
      steps: [
        {
          id: 'si-1',
          shortLabel: '配额封顶',
          tag: 'ResourceQuota',
          title: '租户 B 突然申请巨量算力，被本命名空间配额拦住',
          description:
            '多团队共用集群最怕“吵闹邻居”。ResourceQuota 给每个 Namespace 封顶总量，team-lab 写错副本数扩到 100 个也不会把 team-pay 的算力抢光。',
          formula: 'team-lab 申请超配额 → 仅拒绝 team-lab，team-pay 零影响',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'iso',
              label: '故障隔离',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.35,
              onArrivePhase: 1,
              note: '配额边界生效，team-pay 业务丝毫不受影响',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '租户隔离生效' : '拦截超额申请',
            statusTone: 'sage',
            lensBadge: 'Quota',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '! team-lab: exceeded quota (cpu 4核封顶)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ team-pay: 正常运行 (5 / 8 核)' : '  正在隔离异常租户...',
              },
            ],
            activePaths: ['iso'],
            pathTones: { iso: 'sage' },
            nodes: {
              lab: {
                active: true,
                accent: 'warn',
                statusTone: 'amber',
                items: [
                  {
                    kind: 'bar',
                    label: '独立 CPU 配额',
                    pct: 100,
                    tone: 'coral',
                    valueText: '4 / 4 核 (已封顶)',
                  },
                  { kind: 'pill', text: '超额请求被拒绝', tone: 'coral' },
                ],
              },
              quota: { active: p >= 1, statusTone: 'sage' },
            },
            telemetry: [
              { label: 'team-lab', value: '配额封顶', tone: 'amber' },
              { label: 'team-pay', value: '零受影响', tone: 'sage' },
              { label: '隔离粒度', value: 'Namespace', tone: 'blue' },
            ],
          }),
        },
        {
          id: 'si-2',
          shortLabel: '防容器逃逸',
          tag: 'SecurityContext',
          title: '去掉 root 与写盘权限，把攻击面压缩到最小',
          description:
            '默认以 root 运行且根目录可写非常危险。启用 runAsNonRoot、只读根文件系统并 drop ALL Capabilities 后，攻击者即便拿到代码执行权限也难以篡改系统文件或提权逃逸。',
          formula: '非 root + 只读根 + 禁用提权 → 纵深防御',
          totalDuration: 2.2,
          signals: [
            {
              id: 's1',
              pathId: 'qSec',
              label: '加固基线',
              tone: 'sage',
              startAt: 0.2,
              duration: 1.3,
              onArrivePhase: 1,
              note: 'Pod Security 基线校验通过，拒绝特权容器',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '受限基线已就绪' : '校验安全上下文',
            statusTone: 'sage',
            lensBadge: 'Restricted',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ runAsNonRoot: true' },
              { cls: 'pl-yaml-line--add', txt: '+ readOnlyRootFilesystem: true' },
              { cls: 'pl-yaml-line--add', txt: '+ capabilities.drop: ["ALL"]' },
            ],
            activePaths: ['qSec'],
            pathTones: { qSec: 'sage' },
            nodes: {
              sec: { active: true, statusTone: 'sage', pulse: p >= 1 },
            },
            telemetry: [
              { label: '运行用户', value: 'uid=1000', tone: 'sage' },
              { label: '根文件系统', value: '只读', tone: 'sage' },
              { label: '安全等级', value: 'Restricted', tone: 'blue' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-sec-quiz',
    question: '两个服务放在不同 Namespace 里，默认情况下它们的网络流量是完全隔离的吗？',
    options: ['是，默认互不相通', '不是，需配合 NetworkPolicy'],
    correctIndex: 1,
    explanation:
      'Namespace 提供的是资源命名与配额边界，并不自动隔离网络；跨命名空间网络隔离仍需配置 NetworkPolicy。',
  },
  companion: {
    id: 'levels',
    label: '安全三件套',
    eyebrow: '容易混淆的边界',
    title: 'Namespace、Quota 与 LimitRange',
    desc: '三者叠加才能既管总量、又防单个 Pod 漏写配额。',
    cards: [
      {
        title: 'Namespace',
        badge: '逻辑分组',
        badgeTone: 'blue',
        lines: [{ label: '注意', text: '仅隔离名字与 RBAC 作用范围，不自动隔离网络。' }],
      },
      {
        title: 'ResourceQuota',
        badge: '团队总额',
        badgeTone: 'amber',
        lines: [{ label: '作用', text: '限制整个命名空间加起来的 CPU、内存与对象总数。' }],
      },
      {
        title: 'LimitRange',
        badge: '单 Pod 默认',
        badgeTone: 'sage',
        lines: [
          { label: '作用', text: '给没写 requests/limits 的 Pod 自动填默认值与单容器上限。' },
        ],
      },
    ],
  },
};

export function SecurityIsolationLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
