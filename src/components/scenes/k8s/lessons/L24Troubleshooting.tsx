import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '26 · 全链路故障排查实战',
  canvasAriaLabel: 'Kubernetes 全链路故障定位实战画布',
  svgAriaLabel: '串联调度器 kubelet Pod 探针与 Service EndpointSlice 定位三大高频故障',
  lensTitle: '实时诊断结论',
  nextLabel: '返回 Kubernetes 课程大纲',
  nextHref: '/kubernetes/',
  zones: [
    {
      id: 'diag',
      x: 24,
      y: 24,
      w: 912,
      h: 392,
      label: '按请求与生命周期顺序逐层排查',
    },
  ],
  nodes: [
    {
      id: 'sched',
      x: 46,
      y: 124,
      w: 170,
      h: 192,
      badge: '第 1 站 · 调度层',
      title: 'kube-scheduler',
      subtitle: '看 nodeName / Events',
      accent: 'control',
      defaultItems: [{ kind: 'pill', text: '症状：Pending', tone: 'blue' }],
    },
    {
      id: 'kubelet',
      x: 278,
      y: 124,
      w: 170,
      h: 192,
      badge: '第 2 站 · 运行层',
      title: 'kubelet / 镜像',
      subtitle: '看拉取 / 挂卷 / 退出码',
      accent: 'compute',
      defaultItems: [{ kind: 'pill', text: 'ImagePull / OOM', tone: 'violet' }],
    },
    {
      id: 'probe',
      x: 510,
      y: 124,
      w: 170,
      h: 192,
      badge: '第 3 站 · 探针层',
      title: 'Pod / 探针',
      subtitle: '看 Ready / logs -p',
      accent: 'warn',
      defaultItems: [{ kind: 'pill', text: 'CrashLoop', tone: 'amber' }],
    },
    {
      id: 'svc',
      x: 742,
      y: 124,
      w: 170,
      h: 192,
      badge: '第 4 站 · 流量层',
      title: 'Service / 端点',
      subtitle: '看 EndpointSlice',
      accent: 'data',
      defaultItems: [{ kind: 'pill', text: '503 空端点', tone: 'sage' }],
    },
  ],
  paths: [
    { id: 's12', d: 'M 216 220 L 278 220' },
    { id: 's23', d: 'M 448 220 L 510 220' },
    { id: 's34', d: 'M 680 220 L 742 220' },
  ],
  scenarios: [
    {
      id: 'pending',
      label: '症状 1：Pending',
      steps: [
        {
          id: 'tr-p',
          shortLabel: '定位调度卡死',
          tag: 'Pending 排障',
          title: '卡在 Pending 别去翻业务日志——容器压根还没启动！',
          description:
            '直接跑 kubectl describe pod 看 Events：最常见的根因就 4 个——① 节点 CPU/内存 Requests 不足；② 污点未容忍；③ 亲和性找不到匹配节点；④ PVC 还没 Bound。',
          formula: 'describe pod → Events: FailedScheduling (检查资源/污点/PVC)',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 's12',
              label: '卡在调度',
              tone: 'coral',
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: '根因已锁定在调度层：0/3 nodes available',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '锁定：调度层故障' : '排查第 1 站',
            statusTone: 'coral',
            lensBadge: 'Pending',
            lensLines: [
              { cls: 'pl-yaml-line--del', txt: '! FailedScheduling: 内存不足' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt:
                  p >= 1
                    ? '+ 修复: 扩容节点 / 调小 requests / 检查污点'
                    : '  检查 kubectl describe pod...',
              },
            ],
            activePaths: ['s12'],
            pathTones: { s12: 'coral' },
            nodes: {
              sched: {
                active: true,
                accent: 'danger',
                statusTone: 'coral',
                pulse: true,
                items: [{ kind: 'pill', text: '根因站：资源不足!', tone: 'coral' }],
              },
              kubelet: { dimmed: true },
              probe: { dimmed: true },
              svc: { dimmed: true },
            },
            telemetry: [
              { label: '排查命令', value: 'describe', tone: 'blue' },
              { label: '根因位置', value: '调度层', tone: 'coral' },
              { label: '回扣章节', value: '16 / 17', tone: 'violet' },
            ],
          }),
        },
      ],
    },
    {
      id: 'crash',
      label: '症状 2：CrashLoop',
      steps: [
        {
          id: 'tr-c',
          shortLabel: '定位反复重启',
          tag: 'CrashLoop 排障',
          title: '先看退出码（137 vs 1），再用 logs -p 读临终日志',
          description:
            '看到 CrashLoopBackOff 说明 Pod 已经调度并拉起过，但反复挂掉退避。退出码 137 优先怀疑 OOMKilled（第 17 节）；退出码 1 则看 logs -p 找配置缺失/连不上库或 Liveness 误杀。',
          formula: 'lastState.exitCode (137=OOM / 1=应用报错) + logs -p',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 's12',
              label: '调度正常',
              tone: 'sage',
              startAt: 0.15,
              duration: 0.7,
              onArrivePhase: 1,
              note: '已调度到节点，排除第 1 站',
            },
            {
              id: 's2',
              pathId: 's23',
              label: 'exit 137',
              tone: 'coral',
              startAt: 1.0,
              duration: 0.9,
              onArrivePhase: 2,
              note: '锁定运行/探针层：上一次崩溃因 OOMKilled (137)',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? '锁定：运行 / 探针层' : '逐站排除中',
            statusTone: 'coral',
            lensBadge: 'exit 137',
            lensLines: [
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ 调度层: 正常 (已分配节点)' : '  检查调度层...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--del' : '',
                txt: p >= 2 ? '! lastState: OOMKilled (exitCode 137)' : '  检查退出码与 logs -p...',
              },
            ],
            activePaths: p >= 1 ? ['s23'] : ['s12'],
            pathTones: { s12: 'sage', s23: 'coral' },
            nodes: {
              sched: {
                active: false,
                statusTone: 'sage',
                items: [{ kind: 'pill', text: '调度正常 ✓', tone: 'sage' }],
              },
              kubelet: {
                active: p >= 2,
                accent: 'danger',
                statusTone: 'coral',
                pulse: p >= 2,
                items: [
                  { kind: 'pill', text: p >= 2 ? 'OOMKilled (137)' : '检查中', tone: 'coral' },
                ],
              },
              probe: {
                active: p >= 2,
                statusTone: 'amber',
                items: [{ kind: 'pill', text: '退避 10s→20s→40s', tone: 'amber' }],
              },
              svc: { dimmed: true },
            },
            telemetry: [
              { label: '排查命令', value: 'logs -p', tone: 'blue' },
              { label: '常见退出码', value: '137 / 1', tone: 'coral' },
              { label: '回扣章节', value: '04 / 17', tone: 'violet' },
            ],
          }),
        },
      ],
    },
    {
      id: '503',
      label: '症状 3：Service 503',
      steps: [
        {
          id: 'tr-503',
          shortLabel: '定位空端点',
          tag: '503 排障',
          title: 'Pod 明明是 Running，请求却 503？立刻查 EndpointSlice',
          description:
            'Pod Running 只说明进程没挂，不代表能接流量！运行 kubectl get endpointslice：若为空，通常是 ① Readiness 探针没过（第 04 节）；② Service selector 标签拼错；③ targetPort 端口对不上。',
          formula: 'Pod Running + 503 → 查 EndpointSlice / selector / targetPort',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 's12',
              label: '正常',
              tone: 'sage',
              startAt: 0.1,
              duration: 0.55,
              onArrivePhase: 1,
              note: '调度正常',
            },
            {
              id: 's2',
              pathId: 's23',
              label: '正常',
              tone: 'sage',
              startAt: 0.75,
              duration: 0.55,
              onArrivePhase: 2,
              note: '容器进程 Running',
            },
            {
              id: 's3',
              pathId: 's34',
              label: '0 后端',
              tone: 'coral',
              startAt: 1.4,
              duration: 0.85,
              onArrivePhase: 3,
              note: 'EndpointSlice 为空：Readiness 未过或标签写错',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 3 ? '锁定：EndpointSlice 为空' : '逐站排查中',
            statusTone: p >= 3 ? 'coral' : 'blue',
            lensBadge: '503',
            lensLines: [
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ Pod: Running (进程存活)' : '  检查 Pod 状态...',
              },
              {
                cls: p >= 3 ? 'pl-yaml-line--del' : '',
                txt: p >= 3 ? '! EndpointSlice: 空 (查标签/Ready)' : '  检查 Service 后端列表...',
              },
            ],
            activePaths: p >= 2 ? ['s34'] : p >= 1 ? ['s23'] : ['s12'],
            pathTones: { s12: 'sage', s23: 'sage', s34: 'coral' },
            nodes: {
              sched: {
                statusTone: 'sage',
                items: [{ kind: 'pill', text: '调度正常 ✓', tone: 'sage' }],
              },
              kubelet: {
                statusTone: 'sage',
                items: [{ kind: 'pill', text: '进程 Running ✓', tone: 'sage' }],
              },
              probe: {
                active: p >= 3,
                statusTone: 'amber',
                items: [
                  {
                    kind: 'pill',
                    text: p >= 3 ? '核查 Ready / 标签' : 'Ready 检查',
                    tone: 'amber',
                  },
                ],
              },
              svc: {
                active: p >= 3,
                accent: 'danger',
                statusTone: 'coral',
                pulse: p >= 3,
                items: [{ kind: 'pill', text: 'Endpoints: 空!', tone: 'coral' }],
              },
            },
            telemetry: [
              { label: '排查命令', value: 'endpoints', tone: 'blue' },
              { label: '根因位置', value: '流量/探针', tone: 'coral' },
              { label: '回扣章节', value: '04 / 11', tone: 'violet' },
            ],
          }),
        },
      ],
    },
    {
      id: 'imagepull',
      label: '症状 4：ImagePull',
      steps: [
        {
          id: 'tr-img',
          shortLabel: '定位镜像拉取',
          tag: 'ImagePull 排障',
          title: '卡在 ImagePullBackOff？先查镜像名、Tag、网络和仓库密钥',
          description:
            '能看到这个状态说明 Pod 已经顺利调度到节点，但 containerd 拉不到镜像。90% 的原因是 ① 镜像名或 tag 拼错；② 私有仓库漏配 imagePullSecrets；③ 节点出口防火墙拦截了镜像仓库。',
          formula: 'describe pod → Failed to pull image (检查 Tag / Secret / 网络)',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 's12',
              label: '拉取失败',
              tone: 'coral',
              startAt: 0.2,
              duration: 1.25,
              onArrivePhase: 1,
              note: '根因锁定在运行层：image pull 401/404 或超时',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 1 ? '锁定：镜像拉取层' : '排查第 2 站',
            statusTone: 'coral',
            lensBadge: 'PullErr',
            lensLines: [
              { cls: 'pl-yaml-line--add', txt: '+ 调度层: 正常 (已落到 Node)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--del' : '',
                txt: p >= 1 ? '! ErrImagePull: 401 未授权或 404 不存在' : '  检查 describe 事件...',
              },
            ],
            activePaths: ['s12'],
            pathTones: { s12: 'coral' },
            nodes: {
              sched: {
                statusTone: 'sage',
                items: [{ kind: 'pill', text: '调度正常 ✓', tone: 'sage' }],
              },
              kubelet: {
                active: true,
                accent: 'danger',
                statusTone: 'coral',
                pulse: true,
                items: [{ kind: 'pill', text: '拉取镜像失败!', tone: 'coral' }],
              },
              probe: { dimmed: true },
              svc: { dimmed: true },
            },
            telemetry: [
              { label: '排查命令', value: 'describe', tone: 'blue' },
              { label: '根因位置', value: '运行时层', tone: 'coral' },
              { label: '常见原因', value: 'Tag / 密钥', tone: 'amber' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-diag-quiz',
    question: 'Pod 显示 Running，但访问 Service 返回 503 / Connection Refused，第一步先查什么？',
    options: ['Service 的 EndpointSlice 是否为空', '立刻重启 kube-apiserver'],
    correctIndex: 0,
    explanation:
      '先核对 EndpointSlice 是否有健康 IP，再对照 selector 标签、targetPort 与 Readiness 探针状态，能最快定位 90% 的 503 问题。',
  },
  companion: {
    id: 'checklist',
    label: '黄金口诀',
    eyebrow: '四步通用排障法',
    title: '从外到内，绝不跳步瞎猜',
    desc: '恭喜完成全部 26 节 Kubernetes 原理路线！把这四站装进脑海里：',
    cards: [
      {
        title: '1. Pending',
        badge: '看调度',
        badgeTone: 'blue',
        lines: [{ label: '命令', text: 'describe pod → 查资源、污点、亲和、PVC Bound。' }],
      },
      {
        title: '2. ImagePull / CreateError',
        badge: '看运行',
        badgeTone: 'violet',
        lines: [{ label: '命令', text: 'describe pod → 查镜像名、拉取密钥、ConfigMap 挂载。' }],
      },
      {
        title: '3. CrashLoop / OOM',
        badge: '看进程',
        badgeTone: 'amber',
        lines: [{ label: '命令', text: '查 exitCode（137=OOM）+ logs -p 看临终日志。' }],
      },
      {
        title: '4. 503 / 超时',
        badge: '看流量',
        badgeTone: 'coral',
        lines: [{ label: '命令', text: '查 EndpointSlice、selector、targetPort、NetworkPolicy。' }],
      },
    ],
  },
};

export function TroubleshootingLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
