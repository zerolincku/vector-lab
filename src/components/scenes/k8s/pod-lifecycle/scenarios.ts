export type PodScenarioId = 'boot' | 'readiness' | 'liveness' | 'terminate';

export const POD_PATHS = {
  kubeletInit: 'M 194 132 L 298 132',
  kubeletApp: 'M 194 232 L 298 232',
  kubeletProbe: 'M 194 322 C 246 322, 246 276, 298 276',
  appService: 'M 632 232 L 722 232',
  kubeletService: 'M 194 86 C 296 14, 620 14, 722 140',
};

export type PodPathId = keyof typeof POD_PATHS;

export interface PodSignal {
  id: string;
  pathId: PodPathId;
  label: string;
  color: string;
  startAt: number;
  duration: number;
  reverse?: boolean;
  onArrivePhase: number;
  note: string;
}

export interface PodSnapshot {
  podPhase: 'Pending' | 'Init' | 'Starting' | 'Running' | 'BackOff' | 'Terminating';
  initState: 'idle' | 'running' | 'done';
  appState: 'idle' | 'starting' | 'running' | 'deadlock' | 'restarting' | 'draining' | 'stopped';
  startup: 'off' | 'checking' | 'ok' | 'fail';
  readiness: 'off' | 'checking' | 'ok' | 'fail';
  liveness: 'off' | 'checking' | 'ok' | 'fail';
  inService: boolean;
  restarts: number;
  backoffLabel: string;
  preStopActive: boolean;
  activeNodes: string[];
  activePaths: PodPathId[];
  statusBadge: string;
  badgeTone: 'blue' | 'sage' | 'amber' | 'coral';
  yamlDiff: Array<{ cls: '' | 'pl-yaml-line--del' | 'pl-yaml-line--add'; txt: string }>;
}

export interface PodStep {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  formula: string;
  totalDuration: number;
  signals: PodSignal[];
  getSnapshot: (phase: number) => PodSnapshot;
}

export const POD_SCENARIO_LABELS: Record<PodScenarioId, string> = {
  boot: '正常启动',
  readiness: '就绪摘流',
  liveness: '存活重启',
  terminate: '优雅终止',
};

export function buildPodScenario(scenario: PodScenarioId): PodStep[] {
  if (scenario === 'boot') {
    return [
      {
        id: 'b-1',
        shortLabel: '沙盒与Init',
        tag: '初始化阶段',
        title: '先占门牌号（Pause），再让装修队（Init）先干活',
        description:
          '打个比方：Pod 就像一间合租房。先由极小的 Pause 容器占住门牌号（固定 IP 与端口），再让 InitContainer 按顺序做完前置准备（比如检查数据库、建表）；它们全部成功退出后，主业务容器才会开业。',
        formula: 'Pause(网络占位) → InitContainer(退出码 0) → App',
        totalDuration: 2.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletInit',
            label: '启动 Init',
            color: 'var(--pl-blue)',
            startAt: 0.15,
            duration: 1.5,
            onArrivePhase: 1,
            note: 'InitContainer 完成前置校验并退出（0）',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Init',
          initState: p >= 1 ? 'done' : 'running',
          appState: 'idle',
          startup: 'off',
          readiness: 'off',
          liveness: 'off',
          inService: false,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: ['kubelet', 'init'],
          activePaths: ['kubeletInit'],
          statusBadge: p >= 1 ? 'Init 已完成' : 'Init 执行中',
          badgeTone: p >= 1 ? 'sage' : 'blue',
          yamlDiff: [
            { cls: '', txt: 'initContainers[0]: db-migrate' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt: p >= 1 ? '+ state: Terminated (exit 0)' : '  state: Running (等待完成...)',
            },
          ],
        }),
      },
      {
        id: 'b-2',
        shortLabel: '启动探针',
        tag: '慢启动保护',
        title: '开机预热期（Startup），别急着误杀慢启动程序',
        description:
          '有些程序开机慢（比如加载大模型或 JVM 预热）。Startup 探针像“开机进度灯”：在它亮绿灯之前，Readiness 与 Liveness 都不介入，避免程序还在加载就被误判死机重启。',
        formula: 'Startup == 成功 → 解锁 Readiness & Liveness',
        totalDuration: 2.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletApp',
            label: '启动主容器',
            color: 'var(--pl-blue)',
            startAt: 0.15,
            duration: 1.5,
            onArrivePhase: 1,
            note: 'Startup 探针返回 200，慢启动阶段通过',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: p >= 1 ? 'Running' : 'Starting',
          initState: 'done',
          appState: p >= 1 ? 'running' : 'starting',
          startup: p >= 1 ? 'ok' : 'checking',
          readiness: 'off',
          liveness: 'off',
          inService: false,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: ['kubelet', 'app'],
          activePaths: ['kubeletApp'],
          statusBadge: p >= 1 ? '启动探针通过' : '启动预热中',
          badgeTone: p >= 1 ? 'sage' : 'amber',
          yamlDiff: [
            { cls: '', txt: 'startupProbe: GET /startupz' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt:
                p >= 1 ? '+ result: 200 OK (已解锁其余探针)' : '  result: 检测中（屏蔽 Liveness）',
            },
          ],
        }),
      },
      {
        id: 'b-3',
        shortLabel: '就绪接流',
        tag: '接入流量',
        title: '就绪探针（Readiness）通过，才挂牌开门接客',
        description:
          '后面的第 11 节 Service 流量转发只会把请求派给“已经 Ready 的 Pod”。kubelet 测到 Readiness 返回 200 后，才会把这个 Pod 的 IP 放进 EndpointSlice 名单开始接流量。',
        formula: 'Readiness == 200 → Ready:True → 接入 Service',
        totalDuration: 3.6,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '就绪探针',
            color: 'var(--pl-sage)',
            startAt: 0.15,
            duration: 1.25,
            onArrivePhase: 1,
            note: 'Readiness 返回 200，标记 Ready=True',
          },
          {
            id: 'sig-2',
            pathId: 'kubeletService',
            label: '加入名单',
            color: 'var(--pl-sage)',
            startAt: 1.65,
            duration: 1.4,
            onArrivePhase: 2,
            note: 'EndpointSlice 已收录该 Pod，流量开始进入',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'running',
          startup: 'ok',
          readiness: p >= 1 ? 'ok' : 'checking',
          liveness: 'off',
          inService: p >= 2,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: p >= 2 ? ['kubelet', 'app', 'service'] : ['kubelet', 'app'],
          activePaths: p >= 2 ? ['kubeletService', 'appService'] : ['kubeletProbe'],
          statusBadge: p >= 2 ? '已接入流量' : '等待就绪',
          badgeTone: p >= 2 ? 'sage' : 'blue',
          yamlDiff: [
            { cls: '', txt: 'readinessProbe: GET /readyz' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ EndpointSlice: Ready (接收流量)' : '+ condition.Ready: True',
            },
          ],
        }),
      },
      {
        id: 'b-4',
        shortLabel: '存活守护',
        tag: '稳态运行',
        title: 'Liveness 持续守护，三大探针各司其职',
        description:
          '稳态下 Startup 已退休，Readiness 管“能不能接流量”，Liveness 管“要不要重启容器”。二者分离设计，可以避免短暂依赖抖动引发雪崩式重启。',
        formula: 'Readiness 管流量 · Liveness 管重启',
        totalDuration: 2.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '存活探针',
            color: 'var(--pl-sage)',
            startAt: 0.15,
            duration: 1.35,
            onArrivePhase: 1,
            note: 'Liveness 正常（200 OK），稳态运行中',
          },
          {
            id: 'sig-2',
            pathId: 'appService',
            label: '业务流量',
            color: 'var(--pl-blue)',
            startAt: 0.4,
            duration: 1.35,
            reverse: true,
            onArrivePhase: 1,
            note: '业务请求持续正常响应',
          },
        ],
        getSnapshot: () => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'running',
          startup: 'ok',
          readiness: 'ok',
          liveness: 'ok',
          inService: true,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: ['kubelet', 'app', 'service'],
          activePaths: ['kubeletProbe', 'appService'],
          statusBadge: '健康稳态',
          badgeTone: 'sage',
          yamlDiff: [
            { cls: 'pl-yaml-line--add', txt: '+ startup: 已完成  readiness: 200' },
            { cls: 'pl-yaml-line--add', txt: '+ liveness: 200    流量: 正常接入' },
          ],
        }),
      },
    ];
  }

  if (scenario === 'readiness') {
    return [
      {
        id: 'rd-1',
        shortLabel: '健康运行',
        tag: '基线状态',
        title: '外部依赖正常，Pod 正在接收线上请求',
        description:
          '此刻三大探针均为绿灯，Pod 处于 Ready=True，EndpointSlice 正常向该实例转发请求。',
        formula: 'Ready == True → 正常承接 Service 流量',
        totalDuration: 2.0,
        signals: [
          {
            id: 'sig-1',
            pathId: 'appService',
            label: '正常请求',
            color: 'var(--pl-sage)',
            startAt: 0.2,
            duration: 1.3,
            reverse: true,
            onArrivePhase: 1,
            note: '业务请求正常处理',
          },
        ],
        getSnapshot: () => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'running',
          startup: 'ok',
          readiness: 'ok',
          liveness: 'ok',
          inService: true,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: ['app', 'service'],
          activePaths: ['appService'],
          statusBadge: '正常接流',
          badgeTone: 'sage',
          yamlDiff: [
            { cls: '', txt: 'condition.Ready: True' },
            { cls: '', txt: 'restarts: 0' },
          ],
        }),
      },
      {
        id: 'rd-2',
        shortLabel: '探针失败',
        tag: '依赖抖动',
        title: '下游数据库慢响应，Readiness 返回 503',
        description:
          '注意 Liveness 依然保持通过（进程本身没死锁）。kubelet 收到 Readiness 失败信号后，先将 Pod 标为 NotReady，但绝不会杀死容器。',
        formula: 'Readiness == 503 · Liveness == 200',
        totalDuration: 3.4,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '503 失败',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.25,
            onArrivePhase: 1,
            note: 'Readiness 失败，但 Liveness 正常，不重启容器',
          },
          {
            id: 'sig-2',
            pathId: 'kubeletService',
            label: '摘除 IP',
            color: 'var(--pl-coral)',
            startAt: 1.65,
            duration: 1.35,
            onArrivePhase: 2,
            note: 'EndpointSlice 立即摘除该 Pod，新流量不再进入',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'running',
          startup: 'ok',
          readiness: p >= 1 ? 'fail' : 'checking',
          liveness: 'ok',
          inService: p < 2,
          restarts: 0,
          backoffLabel: '无（未重启）',
          preStopActive: false,
          activeNodes: p >= 2 ? ['kubelet', 'service'] : ['kubelet', 'app'],
          activePaths: p >= 2 ? ['kubeletService'] : ['kubeletProbe'],
          statusBadge: p >= 2 ? '已摘流 · 0 重启' : '就绪异常',
          badgeTone: p >= 2 ? 'amber' : 'coral',
          yamlDiff: [
            { cls: 'pl-yaml-line--del', txt: '- readiness: 200 → 503 (摘除流量)' },
            {
              cls: '',
              txt:
                p >= 2 ? '  EndpointSlice: 已移出 (restarts=0)' : '  liveness: 仍通过，不触发重启',
            },
          ],
        }),
      },
      {
        id: 'rd-3',
        shortLabel: '恢复接流',
        tag: '无损自愈',
        title: '依赖恢复后自动重新接入，全程零重启',
        description:
          '下游数据库恢复后，下一次 Readiness 探针返回 200，EndpointSlice 重新把 Pod IP 加回名单，避免了一次不必要的容器重启和缓存丢失。',
        formula: 'Readiness 恢复 200 → 重新加入 EndpointSlice',
        totalDuration: 3.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '200 恢复',
            color: 'var(--pl-sage)',
            startAt: 0.15,
            duration: 1.2,
            onArrivePhase: 1,
            note: 'Readiness 重新通过',
          },
          {
            id: 'sig-2',
            pathId: 'kubeletService',
            label: '重新接流',
            color: 'var(--pl-sage)',
            startAt: 1.6,
            duration: 1.35,
            onArrivePhase: 2,
            note: '已重新接回 Service 流量',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'running',
          startup: 'ok',
          readiness: p >= 1 ? 'ok' : 'fail',
          liveness: 'ok',
          inService: p >= 2,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: p >= 2 ? ['kubelet', 'app', 'service'] : ['kubelet', 'app'],
          activePaths: p >= 2 ? ['kubeletService', 'appService'] : ['kubeletProbe'],
          statusBadge: p >= 2 ? '恢复接流' : '探测恢复中',
          badgeTone: p >= 2 ? 'sage' : 'blue',
          yamlDiff: [
            { cls: 'pl-yaml-line--add', txt: '+ readiness: 200 OK' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ EndpointSlice: 已恢复 (restarts=0)' : '  等待写入 EndpointSlice...',
            },
          ],
        }),
      },
    ];
  }

  if (scenario === 'liveness') {
    return [
      {
        id: 'lv-1',
        shortLabel: '进程死锁',
        tag: '存活超时',
        title: '进程还在但已死锁，Liveness 连续超时',
        description:
          '主容器发生线程死锁，虽然进程 PID 没有退出，但 HTTP 接口已无响应。kubelet 连续探测失败到达 failureThreshold 后准备强制重启。',
        formula: 'Liveness 失败 × failureThreshold → 触发重启',
        totalDuration: 2.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '超时 ×3',
            color: 'var(--pl-coral)',
            startAt: 0.15,
            duration: 1.5,
            onArrivePhase: 1,
            note: '达到 failureThreshold=3，决定杀死容器',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Running',
          initState: 'done',
          appState: 'deadlock',
          startup: 'ok',
          readiness: 'fail',
          liveness: p >= 1 ? 'fail' : 'checking',
          inService: false,
          restarts: 0,
          backoffLabel: '无',
          preStopActive: false,
          activeNodes: ['kubelet', 'app'],
          activePaths: ['kubeletProbe'],
          statusBadge: p >= 1 ? '准备重启' : '探测超时',
          badgeTone: 'coral',
          yamlDiff: [
            { cls: 'pl-yaml-line--del', txt: '- livenessProbe: timeout (3/3)' },
            { cls: '', txt: '  action: kubelet kill container' },
          ],
        }),
      },
      {
        id: 'lv-2',
        shortLabel: '强制重建',
        tag: '容器重启',
        title: 'kubelet 杀掉旧容器并拉起新容器（restart +1）',
        description:
          '注意重启的是 Pod 内的**容器**，而不是整个 Pod：Pod IP 与 Pause 沙盒保持不变，但容器内的内存状态与临时文件全部清空。',
        formula: 'Pod IP 不变 · 仅重启容器 (restartCount +1)',
        totalDuration: 2.4,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletApp',
            label: '重启容器',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.55,
            onArrivePhase: 1,
            note: '新容器已重建，restartCount 增至 1',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: 'Running',
          initState: 'done',
          appState: p >= 1 ? 'starting' : 'restarting',
          startup: 'checking',
          readiness: 'off',
          liveness: 'off',
          inService: false,
          restarts: p >= 1 ? 1 : 0,
          backoffLabel: '首次立即重启',
          preStopActive: false,
          activeNodes: ['kubelet', 'app'],
          activePaths: ['kubeletApp'],
          statusBadge: p >= 1 ? '重启计数 1' : '销毁旧容器',
          badgeTone: 'amber',
          yamlDiff: [
            { cls: 'pl-yaml-line--del', txt: '- restartCount: 0' },
            { cls: p >= 1 ? 'pl-yaml-line--add' : '', txt: '+ restartCount: 1 (Pod IP 不变)' },
          ],
        }),
      },
      {
        id: 'lv-3',
        shortLabel: '退避等待',
        tag: '指数退避',
        title: '若反复崩溃，进入指数退避（10s → 20s → 40s）',
        description:
          '如果每次重启后依然秒挂，kubelet 不会死循环狂刷重启拖垮宿主机 CPU，而是越等越久：首次重启后若继续失败，按 10s → 20s → 40s → 80s 翻倍等待（最长 5 分钟）。',
        formula: '首次立即重启 → 10s → 20s → 40s ...（封顶 300s）',
        totalDuration: 2.2,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubeletProbe',
            label: '再次失败',
            color: 'var(--pl-coral)',
            startAt: 0.15,
            duration: 1.4,
            onArrivePhase: 1,
            note: '进入 CrashLoopBackOff，先等待 10s 再重试（后续翻倍至 20s/40s）',
          },
        ],
        getSnapshot: (p) => ({
          podPhase: p >= 1 ? 'BackOff' : 'Running',
          initState: 'done',
          appState: 'deadlock',
          startup: 'ok',
          readiness: 'fail',
          liveness: 'fail',
          inService: false,
          restarts: p >= 1 ? 2 : 1,
          backoffLabel: p >= 1 ? '10s → 20s → 40s' : '准备重试',
          preStopActive: false,
          activeNodes: ['kubelet', 'app'],
          activePaths: ['kubeletProbe'],
          statusBadge: '退避重试中',
          badgeTone: 'coral',
          yamlDiff: [
            { cls: 'pl-yaml-line--del', txt: '! reason: CrashLoopBackOff' },
            { cls: '', txt: '  backoff: 10s → 20s → 40s → ... (≤ 5m)' },
          ],
        }),
      },
    ];
  }

  return [
    {
      id: 'tm-1',
      shortLabel: '并行摘流',
      tag: '停止新请求',
      title: '餐厅打烊第一步：摘流与 preStop 缓冲并行',
      description:
        '就像餐厅打烊先在门口挂“停止营业”（EndpointSlice 摘除），再留几秒缓冲（preStop sleep）等门外排队的规则更新生效，避免刚进来的客人吃闭门羹（502）。',
      formula: '并行：EndpointSlice 摘除 ∥ preStop 钩子',
      totalDuration: 3.2,
      signals: [
        {
          id: 'sig-1',
          pathId: 'kubeletService',
          label: '摘除 IP',
          color: 'var(--pl-coral)',
          startAt: 0.15,
          duration: 1.35,
          onArrivePhase: 1,
          note: 'EndpointSlice 已停止向本 Pod 派发新请求',
        },
        {
          id: 'sig-2',
          pathId: 'kubeletApp',
          label: 'preStop',
          color: 'var(--pl-amber)',
          startAt: 0.35,
          duration: 1.35,
          onArrivePhase: 2,
          note: '正在执行 preStop 缓冲等待（排空在途请求）',
        },
      ],
      getSnapshot: (p) => ({
        podPhase: 'Terminating',
        initState: 'done',
        appState: 'draining',
        startup: 'ok',
        readiness: 'fail',
        liveness: 'off',
        inService: p < 1,
        restarts: 0,
        backoffLabel: '宽限期 30s',
        preStopActive: p >= 2,
        activeNodes: p >= 1 ? ['kubelet', 'app', 'service'] : ['kubelet', 'app'],
        activePaths: ['kubeletService', 'kubeletApp'],
        statusBadge: '排空新流量',
        badgeTone: 'amber',
        yamlDiff: [
          { cls: 'pl-yaml-line--del', txt: '- metadata.deletionTimestamp: now' },
          {
            cls: p >= 2 ? 'pl-yaml-line--add' : '',
            txt: p >= 2 ? '+ preStop: sleep 5 (等待摘流生效)' : '  EndpointSlice: 正在摘除...',
          },
        ],
      }),
    },
    {
      id: 'tm-2',
      shortLabel: '优雅信号',
      tag: '在途排空',
      title: '发送 SIGTERM，等待业务处理完手头请求',
      description:
        'preStop 结束后，kubelet 向主进程（PID 1）发送 SIGTERM。应用程序应当监听该信号、关闭监听端口并完成在途事务后再自行退出。',
      formula: 'SIGTERM → 排空完成 → 退出码 0（宽限期内）',
      totalDuration: 2.3,
      signals: [
        {
          id: 'sig-1',
          pathId: 'kubeletApp',
          label: 'SIGTERM',
          color: 'var(--pl-amber)',
          startAt: 0.15,
          duration: 1.45,
          onArrivePhase: 1,
          note: '主容器收到 SIGTERM，已完成收尾并优雅退出',
        },
      ],
      getSnapshot: (p) => ({
        podPhase: 'Terminating',
        initState: 'done',
        appState: p >= 1 ? 'stopped' : 'draining',
        startup: 'off',
        readiness: 'off',
        liveness: 'off',
        inService: false,
        restarts: 0,
        backoffLabel: p >= 1 ? '已提前退出' : '宽限期倒计时',
        preStopActive: false,
        activeNodes: ['kubelet', 'app'],
        activePaths: ['kubeletApp'],
        statusBadge: p >= 1 ? '已优雅退出' : '发送 SIGTERM',
        badgeTone: p >= 1 ? 'sage' : 'amber',
        yamlDiff: [
          { cls: '', txt: 'terminationGracePeriodSeconds: 30' },
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt: p >= 1 ? '+ exitCode: 0 (无损退出)' : '  等待进程响应 SIGTERM...',
          },
        ],
      }),
    },
  ];
}
