import { K8sFlowStudio } from '../engine/K8sFlowStudio';
import type { K8sLessonSpec } from '../engine/types';

const SPEC: K8sLessonSpec = {
  lessonLabel: '09 · Helm 与 Kustomize：多环境配置管理',
  canvasAriaLabel: 'Helm 模板渲染与 Kustomize 叠加管理画布',
  svgAriaLabel:
    'Helm Chart 结合 values 渲染或 Kustomize base 加 overlay 输出多环境 YAML 并应用到集群',
  lensTitle: '实时输出对比',
  nextLabel: '前往第 10 节：容器与跨节点网络（CNI / Pod IP）',
  nextHref: '/kubernetes/08-cni-network/',
  viewBox: '0 0 960 468',
  zones: [
    {
      id: 'src',
      x: 24,
      y: 16,
      w: 580,
      h: 436,
      label: '告别复制粘贴 30 份 YAML：从共享骨架生成 dev / staging / prod 差异',
    },
    {
      id: 'out',
      x: 636,
      y: 16,
      w: 300,
      h: 436,
      label: '目标集群落地',
    },
  ],
  nodes: [
    {
      id: 'base',
      x: 48,
      y: 66,
      w: 242,
      h: 146,
      badge: '共享骨架',
      title: 'Chart 模板 / base',
      subtitle: 'Deployment + Service 骨架',
      accent: 'control',
      defaultItems: [{ kind: 'kv', key: '复用率', val: '一份定义多处用', tone: 'blue' }],
    },
    {
      id: 'override',
      x: 48,
      y: 266,
      w: 242,
      h: 146,
      badge: '环境差异',
      title: 'values-prod / overlay',
      subtitle: '只写不同点（副本/镜像/域名）',
      accent: 'compute',
      defaultItems: [
        { kind: 'kv', key: 'replicas', val: 'dev=1 · prod=6', tone: 'violet' },
        { kind: 'kv', key: 'imageTag', val: 'v2.4.0', tone: 'sage' },
      ],
    },
    {
      id: 'render',
      x: 344,
      y: 158,
      w: 236,
      h: 152,
      badge: '本地渲染 / 合成',
      title: 'helm template / -k',
      subtitle: '输出最终标准 K8s YAML',
      accent: 'warn',
      defaultItems: [{ kind: 'pill', text: '先 diff 再 apply', tone: 'amber' }],
    },
    {
      id: 'cluster',
      x: 664,
      y: 120,
      w: 244,
      h: 228,
      badge: '生产环境',
      title: 'prod 命名空间',
      subtitle: 'Deployment + Service + Ingress',
      accent: 'data',
      defaultItems: [
        { kind: 'kv', key: '副本数', val: '待发布', tone: 'blue' },
        { kind: 'pill', text: '支持版本记录与回滚', tone: 'sage' },
      ],
    },
  ],
  paths: [
    { id: 'bR', d: 'M 290 139 L 344 214' },
    { id: 'oR', d: 'M 290 339 L 344 254' },
    { id: 'rC', d: 'M 580 234 L 664 234' },
  ],
  scenarios: [
    {
      id: 'helm',
      label: 'Helm（打包与 Release）',
      steps: [
        {
          id: 'hm-1',
          shortLabel: '渲染 Chart',
          tag: '模板引擎',
          title: '一份 Helm Chart + 多套 values.yaml，像“软件安装包”',
          description:
            'Helm 把一组相关 YAML（Deployment / Service / ConfigMap）打包成 Chart，部署 prod 时只需传入 values-prod.yaml，模板引擎瞬间填好副本数、镜像版本与域名。',
          formula: 'helm upgrade --install app ./chart -f values-prod.yaml',
          totalDuration: 2.5,
          signals: [
            {
              id: 's1',
              pathId: 'bR',
              label: 'Chart 模板',
              tone: 'blue',
              startAt: 0.15,
              duration: 0.9,
              onArrivePhase: 1,
              note: '载入模板骨架与依赖 Chart',
            },
            {
              id: 's2',
              pathId: 'oR',
              label: 'values-prod',
              tone: 'violet',
              startAt: 0.4,
              duration: 0.9,
              onArrivePhase: 1,
              note: '注入 prod 差异参数（replicas=6）',
            },
            {
              id: 's3',
              pathId: 'rC',
              label: 'Release rev=4',
              tone: 'sage',
              startAt: 1.45,
              duration: 0.9,
              onArrivePhase: 2,
              note: '已发布 Release rev=4 并记录历史快照',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? 'Release rev=4 已上线' : '模板渲染中',
            statusTone: p >= 2 ? 'sage' : 'violet',
            lensBadge: 'Helm',
            lensLines: [
              { cls: '', txt: 'release: shop-api (revision 4)' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ replicas: 6 · image: api:v2.4.0' : '  注入 values-prod.yaml...',
              },
              {
                cls: p >= 2 ? 'pl-yaml-line--add' : '',
                txt: p >= 2 ? '+ helm rollback 可一键退回 rev=3' : '  等待 apiserver 应用...',
              },
            ],
            activePaths: p >= 1 ? ['rC'] : ['bR', 'oR'],
            pathTones: { bR: 'blue', oR: 'violet', rC: 'sage' },
            nodes: {
              base: { active: p === 0, statusTone: 'blue' },
              override: { active: p === 0, statusTone: 'violet' },
              render: { active: p >= 1, statusTone: 'amber' },
              cluster: {
                active: p >= 2,
                statusTone: 'sage',
                pulse: p >= 2,
                items: [
                  { kind: 'kv', key: '副本数', val: p >= 2 ? '6 (prod)' : '发布中', tone: 'sage' },
                  { kind: 'pill', text: 'Release rev=4 ✓', tone: 'sage' },
                ],
              },
            },
            telemetry: [
              { label: '分发形态', value: 'Chart 包', tone: 'violet' },
              { label: '当前版本', value: p >= 2 ? 'rev=4' : '渲染中', tone: 'sage' },
              { label: '一键回滚', value: '内置支持', tone: 'blue' },
            ],
          }),
        },
      ],
    },
    {
      id: 'kustomize',
      label: 'Kustomize（无模板叠加）',
      steps: [
        {
          id: 'kz-1',
          shortLabel: 'Patch 叠加',
          tag: '原生内置',
          title: '不想写满屏 Go 模板？用 Kustomize 给纯 YAML 打补丁',
          description:
            'Kustomize 直接内置在 kubectl apply -k 里：base/ 里的每一个文件本身就是合法可运行的原生 YAML，prod 目录下只写一小段 patch 覆盖副本数和标签，代码评审极清爽。',
          formula: 'base/ + overlays/prod/patch.yaml → kubectl apply -k',
          totalDuration: 2.3,
          signals: [
            {
              id: 's1',
              pathId: 'bR',
              label: 'base YAML',
              tone: 'blue',
              startAt: 0.15,
              duration: 0.85,
              onArrivePhase: 1,
              note: '读取合法的原生 base 清单',
            },
            {
              id: 's2',
              pathId: 'oR',
              label: 'prod patch',
              tone: 'sage',
              startAt: 0.35,
              duration: 0.85,
              onArrivePhase: 1,
              note: '按战略合并补丁覆盖差异字段',
            },
            {
              id: 's3',
              pathId: 'rC',
              label: 'apply -k',
              tone: 'sage',
              startAt: 1.3,
              duration: 0.85,
              onArrivePhase: 2,
              note: '已无模板直接应用至 prod 环境',
            },
          ],
          getSnapshot: (p) => ({
            statusBadge: p >= 2 ? 'Overlay 已合成生效' : '合成补丁中',
            statusTone: p >= 2 ? 'sage' : 'blue',
            lensBadge: 'kubectl -k',
            lensLines: [
              { cls: '', txt: 'resources: [../../base]' },
              {
                cls: p >= 1 ? 'pl-yaml-line--add' : '',
                txt: p >= 1 ? '+ patches: replicas 2 → 6 (纯 YAML)' : '  计算 Strategic Merge...',
              },
            ],
            activePaths: p >= 1 ? ['rC'] : ['bR', 'oR'],
            pathTones: { bR: 'blue', oR: 'sage', rC: 'sage' },
            nodes: {
              render: {
                active: p >= 1,
                title: 'kustomize build',
                subtitle: '零模板语法 · 纯声明叠加',
                statusTone: 'sage',
              },
              cluster: {
                active: p >= 2,
                statusTone: 'sage',
                pulse: p >= 2,
                items: [
                  {
                    kind: 'kv',
                    key: '副本数',
                    val: p >= 2 ? '6 (overlay)' : '应用中',
                    tone: 'sage',
                  },
                  { kind: 'pill', text: '无模板 · 原生内置', tone: 'blue' },
                ],
              },
            },
            telemetry: [
              { label: '模板语法', value: '无需学习', tone: 'sage' },
              { label: 'CLI 支持', value: 'kubectl -k', tone: 'blue' },
              { label: '适用场景', value: '自研多环境', tone: 'violet' },
            ],
          }),
        },
      ],
    },
  ],
  quiz: {
    id: 'k8s-helm-quiz',
    question: '团队要直接安装开源中间件（如 Prometheus、Ingress），更常用哪种方式？',
    options: ['Helm Chart 现成安装包', '自己手写全部 base YAML'],
    correctIndex: 0,
    explanation:
      'Helm 拥有庞大的开源 Chart 生态和内置 Release 版本回滚；而自家微服务的 dev/staging/prod 差异管理常搭配 Kustomize（甚至 Helm + Kustomize 混用）。',
  },
  companion: {
    id: 'choose',
    label: '选型对比',
    eyebrow: 'Helm vs Kustomize',
    title: '不是二选一，经常配合使用',
    desc: '按“分发第三方包”还是“管理自研环境差异”来挑最顺手的工具。',
    cards: [
      {
        title: 'Helm',
        badge: '第三方软件首选',
        badgeTone: 'violet',
        lines: [{ label: '强项', text: '打包分发、依赖管理、Release 历史与一键 helm rollback。' }],
      },
      {
        title: 'Kustomize',
        badge: '自研服务首选',
        badgeTone: 'sage',
        lines: [{ label: '强项', text: '零模板语法、kubectl 原生集成、Review diff 直观干净。' }],
      },
    ],
  },
};

export function HelmKustomizeLesson() {
  return <K8sFlowStudio spec={SPEC} />;
}
