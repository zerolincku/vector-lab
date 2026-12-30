import type { CoverId } from '@/components/studio/CourseCovers';
import { withBase } from '@/lib/url';

export type LessonStatus = 'published' | 'coming-soon';

export interface LessonMeta {
  id: string;
  number: string;
  title: string;
  desc: string;
  status: LessonStatus;
  href?: string;
  coverId?: CoverId;
  tags: string[];
  prerequisite?: string;
  etaHint?: string;
}

export interface CourseStage {
  id: string;
  index: string;
  title: string;
  desc: string;
  lessons: LessonMeta[];
}

export interface CourseMeta {
  slug: string;
  eyebrow: string;
  title: string;
  desc: string;
  href: string;
  coverId: CoverId;
  accent: 'blue' | 'violet';
  stages: CourseStage[];
}

export const COURSES: CourseMeta[] = [
  {
    slug: 'kubernetes',
    eyebrow: '容器编排',
    title: 'Kubernetes',
    desc: '按“控制面与 Pod → 工作负载 → 网络网关 → 存储有状态 → 调度弹性 → 高可用安全 → 可观测排障”七阶段递进，用因果动画讲透底层原理。',
    href: withBase('/kubernetes/'),
    coverId: 'course-k8s',
    accent: 'blue',
    stages: [
      {
        id: 'k8s-stage-1',
        index: '阶段 1',
        title: '控制面、运行时与 Pod 核心',
        desc: '建立“目标态驱动”的控制面世界观，再看懂容器如何在节点内核跑起来以及 Pod 生命周期与配置注入。',
        lessons: [
          {
            id: 'k8s-01',
            number: '01',
            title: '声明式与调谐循环',
            desc: '为什么不用手动登机启容器？看懂 apiserver、etcd、控制器与调度器如何按信号到达顺序把现状追平目标。',
            status: 'published',
            href: withBase('/kubernetes/01-reconcile-loop/'),
            coverId: 'k8s-01',
            tags: ['apiserver', 'etcd', 'Watch', 'Reconcile'],
          },
          {
            id: 'k8s-02',
            number: '02',
            title: 'Pod 的本质：共享命名空间与边车模式',
            desc: '为什么最小调度单元不是容器而是 Pod？拆解 Pause 占位容器、共享 Network/IPC/PID 命名空间、共享卷与 Sidecar 协作模式。',
            status: 'published',
            href: withBase('/kubernetes/02-pod-anatomy/'),
            coverId: 'k8s-02-pod',
            tags: ['Pause', 'Namespace', 'Volume', 'Sidecar'],
            prerequisite: '第 01 节',
          },
          {
            id: 'k8s-03',
            number: '03',
            title: 'kubelet、CRI 与容器运行时',
            desc: '桥接控制面与 Linux 内核：看懂 kubelet 如何经 CRI 调用 containerd 拉镜像，再用 runc 设 Namespace/cgroup 启动进程。',
            status: 'published',
            href: withBase('/kubernetes/03-cri-runtime/'),
            coverId: 'k8s-03-cri',
            tags: ['kubelet', 'CRI', 'containerd', 'runc'],
            prerequisite: '第 01、02 节',
          },
          {
            id: 'k8s-04',
            number: '04',
            title: 'Pod 生命周期与三大探针',
            desc: '拆解容器启停全流程：Init 前置准备、启动/就绪/存活三大探针的分工差异、退避重启与优雅退出。',
            status: 'published',
            href: withBase('/kubernetes/03-pod-lifecycle/'),
            coverId: 'k8s-03',
            tags: ['InitContainer', 'Readiness', 'Liveness', 'SIGTERM'],
            prerequisite: '第 02、03 节',
          },
          {
            id: 'k8s-05',
            number: '05',
            title: 'ConfigMap、Secret 与配置热更新',
            desc: '配置不打进镜像：直观对比环境变量、subPath 单文件与目录挂载的同步差异，以及 Secret（base64 ≠ 加密）的安全边界。',
            status: 'published',
            href: withBase('/kubernetes/05-config-injection/'),
            coverId: 'k8s-05',
            tags: ['ConfigMap', 'Secret', 'env', 'Volume'],
            prerequisite: '第 02、04 节',
          },
        ],
      },
      {
        id: 'k8s-stage-2',
        index: '阶段 2',
        title: '工作负载、维护与打包交付',
        desc: '从单个 Pod 升级到管理无状态、守护型与批处理任务，覆盖发版、节点维护与多环境配置管理。',
        lessons: [
          {
            id: 'k8s-06',
            number: '06',
            title: 'Deployment、ReplicaSet 与回滚',
            desc: '调节“最多多开几个（maxSurge）”和“最多少几个（maxUnavailable）”，看懂滚动切换窗口、新版探针失败护盘与秒级回滚。',
            status: 'published',
            href: withBase('/kubernetes/04-deployment-rollout/'),
            coverId: 'k8s-04',
            tags: ['ReplicaSet', 'maxSurge', '滚动更新', '回滚'],
            prerequisite: '第 01、04 节',
          },
          {
            id: 'k8s-07',
            number: '07',
            title: 'DaemonSet、Job 与 CronJob',
            desc: '补齐非 Web 长驻服务的两类经典工作负载：每节点必跑守护进程（日志/监控）与一次性、定时批处理任务。',
            status: 'published',
            href: withBase('/kubernetes/06-daemonset-job/'),
            coverId: 'k8s-06',
            tags: ['DaemonSet', 'Job', 'CronJob', '批处理'],
            prerequisite: '第 06 节',
          },
          {
            id: 'k8s-08',
            number: '08',
            title: '多副本高可用与优雅维护（PDB / Drain）',
            desc: '节点升级维护（cordon / drain）时，如何配合 PodDisruptionBudget 与反亲和策略保住线上最小可用副本数。',
            status: 'published',
            href: withBase('/kubernetes/07-pdb-drain/'),
            coverId: 'k8s-07',
            tags: ['PDB', 'cordon', 'drain', '高可用'],
            prerequisite: '第 04、06 节',
          },
          {
            id: 'k8s-09',
            number: '09',
            title: 'Helm 与 Kustomize：多环境配置管理',
            desc: '告别复制粘贴多套 YAML：对比 Helm 参数化打包/Release 回滚与 Kustomize 原生无模板叠加两种主流交付方式。',
            status: 'published',
            href: withBase('/kubernetes/09-helm-kustomize/'),
            coverId: 'k8s-09-helm',
            tags: ['Helm', 'Kustomize', 'values', '多环境'],
            prerequisite: '第 05、06 节',
          },
        ],
      },
      {
        id: 'k8s-stage-3',
        index: '阶段 3',
        title: '网络、服务发现与入口网关',
        desc: '按数据包流向逐层打通：跨节点 Pod 互通、集群内固定入口、外部七层网关与东西向流量隔离。',
        lessons: [
          {
            id: 'k8s-10',
            number: '10',
            title: '容器与跨节点网络（CNI / Pod IP）',
            desc: '拆解 veth pair、网桥与 Overlay/VXLAN 封包路径，讲透“每个 Pod 为何拥有独立且跨节点互通的 IP”。',
            status: 'published',
            href: withBase('/kubernetes/08-cni-network/'),
            coverId: 'k8s-08',
            tags: ['CNI', 'veth', 'VXLAN', 'Pod IP'],
            prerequisite: '第 02、03 节',
          },
          {
            id: 'k8s-11',
            number: '11',
            title: 'Service、DNS 与请求数据面',
            desc: 'Pod IP 随时变且刚启好未就绪：Service 如何充当固定总机号，结合 Readiness 探针摘流并在内核态改写目标地址。',
            status: 'published',
            href: withBase('/kubernetes/02-service-traffic/'),
            coverId: 'k8s-02',
            tags: ['CoreDNS', 'EndpointSlice', 'iptables / IPVS', 'DNAT'],
            prerequisite: '第 04、10 节',
          },
          {
            id: 'k8s-12',
            number: '12',
            title: 'Ingress 与 Gateway API 七层路由',
            desc: '追踪外部 HTTPS 请求经过 TLS 终止、Host/Path 匹配与网关控制器分发到多个 Service 的完整路径。',
            status: 'published',
            href: withBase('/kubernetes/10-ingress-gateway/'),
            coverId: 'k8s-10',
            tags: ['Ingress', 'Gateway API', 'TLS', '七层路由'],
            prerequisite: '第 11 节',
          },
          {
            id: 'k8s-13',
            number: '13',
            title: 'NetworkPolicy 与东西向流量隔离',
            desc: '从默认全通切换到零信任白名单：选择器规则如何经由 CNI 插件下发并在节点侧拦截非授权流量。',
            status: 'published',
            href: withBase('/kubernetes/11-network-policy/'),
            coverId: 'k8s-11',
            tags: ['NetworkPolicy', '白名单', '零信任', '流量隔离'],
            prerequisite: '第 10、11 节',
          },
        ],
      },
      {
        id: 'k8s-stage-4',
        index: '阶段 4',
        title: '持久化存储与有状态应用',
        desc: '先讲清数据如何跨越 Pod 重建而留存，再拆解数据库/队列为何需要有序启停与稳定身份。',
        lessons: [
          {
            id: 'k8s-14',
            number: '14',
            title: 'PV、PVC 与 StorageClass 动态存储',
            desc: '拆解申领绑定（Bind）、挂载至节点（Attach）与挂载进容器（Mount）三步链路与 CSI 协作机制。',
            status: 'published',
            href: withBase('/kubernetes/12-pv-pvc-storage/'),
            coverId: 'k8s-12',
            tags: ['PV / PVC', 'StorageClass', 'CSI', '持久化'],
            prerequisite: '第 02、04 节',
          },
          {
            id: 'k8s-15',
            number: '15',
            title: 'StatefulSet 与无头服务',
            desc: '解释数据库/消息队列为何不能用 Deployment：有序启停、稳定 DNS 编号、Headless Service 与独立 PVC 绑定。',
            status: 'published',
            href: withBase('/kubernetes/13-statefulset/'),
            coverId: 'k8s-13',
            tags: ['StatefulSet', 'Headless', '稳定编号', '有序启停'],
            prerequisite: '第 11、14 节',
          },
        ],
      },
      {
        id: 'k8s-stage-5',
        index: '阶段 5',
        title: '调度、资源隔离与弹性伸缩',
        desc: '从“Pod 落到哪台节点”到“能用多少 CPU/内存”，再到流量洪峰时的三层自动扩容。',
        lessons: [
          {
            id: 'k8s-16',
            number: '16',
            title: '调度器内部机制：过滤、打分与亲和性',
            desc: '可视化 kube-scheduler 的过滤、打分与绑定流水线，以及亲和/反亲和、污点与容忍度如何筛选节点。',
            status: 'published',
            href: withBase('/kubernetes/14-scheduler/'),
            coverId: 'k8s-14',
            tags: ['Filter / Score', '亲和性', '污点与容忍'],
            prerequisite: '第 01、02 节',
          },
          {
            id: 'k8s-17',
            number: '17',
            title: '资源配额、QoS 与 OOMKilled',
            desc: '分清 Requests（调度预留）与 Limits（运行时上限），看懂 CPU CFS 限流、内存驱逐与三大 QoS 等级。',
            status: 'published',
            href: withBase('/kubernetes/15-resources-qos/'),
            coverId: 'k8s-15',
            tags: ['Requests / Limits', 'QoS', 'CFS', 'OOMKilled'],
            prerequisite: '第 04、16 节',
          },
          {
            id: 'k8s-18',
            number: '18',
            title: '三层弹性伸缩：HPA、VPA 与节点扩容',
            desc: '对比横向副本伸缩（HPA）、纵向规格调优（VPA）与节点级扩容（Cluster Autoscaler），以及冷却窗口设计。',
            status: 'published',
            href: withBase('/kubernetes/16-autoscaling/'),
            coverId: 'k8s-16',
            tags: ['HPA', 'VPA', 'Cluster Autoscaler', '冷却窗口'],
            prerequisite: '第 01、06、17 节',
          },
        ],
      },
      {
        id: 'k8s-stage-6',
        index: '阶段 6',
        title: '控制面高可用与安全边界',
        desc: '剖析集群底座的 Raft 多数派一致性、Leader 重选、API 请求三道防线与可扩展的自定义调谐循环。',
        lessons: [
          {
            id: 'k8s-19',
            number: '19',
            title: '控制面高可用与 etcd Raft 共识',
            desc: '剖析无状态多活 apiserver、etcd 多数派写盘、Leader 宕机重选与脑裂防护，附快照与 SSD 运维建议。',
            status: 'published',
            href: withBase('/kubernetes/17-etcd-raft/'),
            coverId: 'k8s-17',
            tags: ['etcd', 'Raft', 'Quorum', '高可用'],
            prerequisite: '第 01 节',
          },
          {
            id: 'k8s-20',
            number: '20',
            title: 'API 请求三关：认证、RBAC 与准入控制',
            desc: '追踪一条 kubectl 请求如何依次穿过认证、RBAC 鉴权与 Mutating / Validating 准入控制 Webhook。',
            status: 'published',
            href: withBase('/kubernetes/18-api-admission/'),
            coverId: 'k8s-18',
            tags: ['ServiceAccount', 'RBAC', 'Admission', 'Webhook'],
            prerequisite: '第 01 节',
          },
          {
            id: 'k8s-21',
            number: '21',
            title: '容器安全与多租户隔离',
            desc: '用 Namespace、ResourceQuota、LimitRange 与 SecurityContext（非 root、只读根文件系统）筑牢最小权限边界。',
            status: 'published',
            href: withBase('/kubernetes/19-security-isolation/'),
            coverId: 'k8s-19',
            tags: ['ResourceQuota', 'SecurityContext', '多租户', '最小权限'],
            prerequisite: '第 17、20 节',
          },
          {
            id: 'k8s-22',
            number: '22',
            title: 'CRD 与 Operator 扩展机制',
            desc: '把第 01 节的调谐循环开放给自定义资源：CRD 加自定义控制器如何把数据库备份等运维动作编排成代码。',
            status: 'published',
            href: withBase('/kubernetes/20-crd-operator/'),
            coverId: 'k8s-20',
            tags: ['CRD', 'Operator', '自定义控制器', 'Reconcile'],
            prerequisite: '第 01、20 节',
          },
        ],
      },
      {
        id: 'k8s-stage-7',
        index: '阶段 7',
        title: '可观测性与生产排障',
        desc: '拆解日志、指标与链路三大可观测支柱，最后通过全链路排障实战把 26 节彻底串联。',
        lessons: [
          {
            id: 'k8s-23',
            number: '23',
            title: '容器日志采集与事件流转',
            desc: '拆解 stdout/stderr → 节点日志文件 → DaemonSet 采集器 → 集中检索，分清业务日志与控制面 Events 的分工。',
            status: 'published',
            href: withBase('/kubernetes/21-logs-events/'),
            coverId: 'k8s-21',
            tags: ['stdout', 'Events', 'DaemonSet', '日志采集'],
            prerequisite: '第 07 节',
          },
          {
            id: 'k8s-24',
            number: '24',
            title: '指标链路：cAdvisor、Metrics Server 与 Prometheus',
            desc: '对比核心短周期指标（服务于调度 / HPA）与长周期时序监控（大盘 / 告警）两条并行的采集链路。',
            status: 'published',
            href: withBase('/kubernetes/22-metrics-pipeline/'),
            coverId: 'k8s-22',
            tags: ['cAdvisor', 'Metrics Server', 'Prometheus', '告警'],
            prerequisite: '第 17、18 节',
          },
          {
            id: 'k8s-25',
            number: '25',
            title: '分布式链路追踪与延迟拆解',
            desc: '沿着一次跨微服务请求追踪 TraceID / Span 传播，看懂如何在网关、Service 与容器间定位慢调用瓶颈。',
            status: 'published',
            href: withBase('/kubernetes/23-tracing/'),
            coverId: 'k8s-23',
            tags: ['TraceID', 'OpenTelemetry', 'Span', '延迟分析'],
            prerequisite: '第 11、12 节',
          },
          {
            id: 'k8s-26',
            number: '26',
            title: '全链路故障排查实战',
            desc: '串联全部 7 个阶段，演练 Pending、ImagePullBackOff、CrashLoopBackOff 与 Service 503 四大高频事故定位。',
            status: 'published',
            href: withBase('/kubernetes/24-troubleshooting/'),
            coverId: 'k8s-24',
            tags: ['Pending', 'ImagePull', 'CrashLoop', '503'],
            prerequisite: '第 01–25 节',
          },
        ],
      },
    ],
  },
  {
    slug: 'calculus',
    eyebrow: '数学直觉',
    title: '微积分',
    desc: '用可拖拽的双坐标系与 20 倍光学放大镜，把导数、积分与微积分基本定理变成直观的几何画面。',
    href: withBase('/calculus/'),
    coverId: 'course-calc',
    accent: 'violet',
    stages: [
      {
        id: 'calc-stage-1',
        index: '阶段 1',
        title: '微分与积分核心直觉',
        desc: '从局部线性化到无限细分累积，亲眼看到导数与定积分如何合二为一。',
        lessons: [
          {
            id: 'calc-01',
            number: '01',
            title: '导数的本质：割线到切线',
            desc: '拖动曲线上的切点与增量，配合 20 倍光学放大镜与联动导数图，一眼看懂瞬时变化率与极值点。',
            status: 'published',
            href: withBase('/calculus/01-derivative-intuition/'),
            coverId: 'calc-01',
            tags: ['割线斜率', '局部线性化', '导函数', '极值点'],
          },
          {
            id: 'calc-02',
            number: '02',
            title: '定积分与微积分基本定理',
            desc: '用动态矩形细分与正负面积抵消理解净累积量，拖动积分边界观察累积面积函数斜率的变化。',
            status: 'published',
            href: withBase('/calculus/02-riemann-integral/'),
            coverId: 'calc-02',
            tags: ['黎曼和', '正负面积', '累积函数', '基本定理'],
            prerequisite: '第 01 节',
          },
        ],
      },
    ],
  },
];

export function getCourseBySlug(slug: string): CourseMeta {
  return COURSES.find((c) => c.slug === slug) ?? COURSES[0];
}

export function getCourseLessons(course: CourseMeta): LessonMeta[] {
  return course.stages.flatMap((stage) => stage.lessons);
}

export function getCourseStats(course: CourseMeta) {
  const lessons = getCourseLessons(course);
  const published = lessons.filter((l) => l.status === 'published');
  const upcoming = lessons.length - published.length;
  const pct = lessons.length > 0 ? Math.round((published.length / lessons.length) * 100) : 0;
  return {
    total: lessons.length,
    publishedCount: published.length,
    upcomingCount: upcoming,
    stageCount: course.stages.length,
    pct,
    firstPublished: published[0],
  };
}
