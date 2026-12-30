export const CONFIG_PATHS = {
  cmKubelet: 'M 212 220 L 298 220',
  kubeletEnv: 'M 476 190 C 520 190, 520 104, 574 104',
  kubeletSub: 'M 476 220 L 574 220',
  kubeletDir: 'M 476 250 C 520 250, 520 336, 574 336',
};

export type ConfigPathId = keyof typeof CONFIG_PATHS;

export interface ConfigSignal {
  id: string;
  pathId: ConfigPathId;
  label: string;
  color: string;
  startAt: number;
  duration: number;
  onArrivePhase: number;
  note: string;
}

export interface ConfigSnapshot {
  cmLevel: 'info' | 'debug';
  cmRev: string;
  envLevel: 'info' | 'debug';
  subPathLevel: 'info' | 'debug';
  dirLevel: 'info' | 'debug';
  symlinkTarget: string;
  envStale: boolean;
  subStale: boolean;
  dirUpdated: boolean;
  activeNodes: string[];
  activePaths: ConfigPathId[];
  badge: string;
  tone: 'blue' | 'sage' | 'amber' | 'coral';
  diffLines: Array<{ cls: '' | 'pl-yaml-line--del' | 'pl-yaml-line--add'; txt: string }>;
}

export interface ConfigStep {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  formula: string;
  totalDuration: number;
  signals: ConfigSignal[];
  getSnapshot: (phase: number) => ConfigSnapshot;
}

export function buildConfigSteps(): ConfigStep[] {
  return [
    {
      id: 'cm-1',
      shortLabel: '启动快照',
      tag: '初始注入',
      title: 'Pod 启动时，三种方式都拿到 LOG_LEVEL=info',
      description:
        'ConfigMap 与镜像解耦后，常用 env、subPath 单文件挂载和目录挂载三种注入方式。容器刚启动时，三者读取到的配置完全一致。',
      formula: '启动时刻：env = subPath = dirVolume = info',
      totalDuration: 2.0,
      signals: [
        {
          id: 'sig-1',
          pathId: 'cmKubelet',
          label: '初始拉取',
          color: 'var(--pl-blue)',
          startAt: 0.15,
          duration: 1.3,
          onArrivePhase: 1,
          note: 'kubelet 启动时已完成全部 3 种方式的配置注入',
        },
      ],
      getSnapshot: () => ({
        cmLevel: 'info',
        cmRev: 'v1',
        envLevel: 'info',
        subPathLevel: 'info',
        dirLevel: 'info',
        symlinkTarget: '..2026_v1',
        envStale: false,
        subStale: false,
        dirUpdated: false,
        activeNodes: ['cm', 'kubelet', 'env', 'sub', 'dir'],
        activePaths: ['cmKubelet'],
        badge: '初始一致 (v1)',
        tone: 'blue',
        diffLines: [
          { cls: '', txt: 'data:' },
          { cls: '', txt: '  LOG_LEVEL: info' },
          { cls: '', txt: 'env / subPath / volume 均为 info' },
        ],
      }),
    },
    {
      id: 'cm-2',
      shortLabel: '修改配置',
      tag: '线上变更',
      title: '在线修改 ConfigMap：info → debug',
      description:
        '你通过 kubectl apply 把 ConfigMap 改成了 debug 并写入 etcd。注意真实集群里这不是瞬间生效的——kubelet 同步周期和本地缓存通常会有几秒到 1～2 分钟延迟，此刻容器内三个值仍全是旧的 info。',
      formula: 'ConfigMap(etcd) = debug · 容器内尚未同步',
      totalDuration: 2.2,
      signals: [
        {
          id: 'sig-1',
          pathId: 'cmKubelet',
          label: 'Watch v2',
          color: 'var(--pl-violet)',
          startAt: 0.15,
          duration: 1.45,
          onArrivePhase: 1,
          note: 'kubelet 收到 ConfigMap v2 变更，准备执行同步',
        },
      ],
      getSnapshot: (p) => ({
        cmLevel: 'debug',
        cmRev: 'v2',
        envLevel: 'info',
        subPathLevel: 'info',
        dirLevel: 'info',
        symlinkTarget: '..2026_v1',
        envStale: true,
        subStale: true,
        dirUpdated: false,
        activeNodes: p >= 1 ? ['cm', 'kubelet'] : ['cm'],
        activePaths: ['cmKubelet'],
        badge: p >= 1 ? 'kubelet 已感知 v2' : '待同步 (v2)',
        tone: 'amber',
        diffLines: [
          { cls: 'pl-yaml-line--del', txt: '- LOG_LEVEL: info' },
          { cls: 'pl-yaml-line--add', txt: '+ LOG_LEVEL: debug (ConfigMap v2)' },
          { cls: '', txt: '  等待 kubelet 周期同步...' },
        ],
      }),
    },
    {
      id: 'cm-3',
      shortLabel: '原子同步',
      tag: '路径分化',
      title: '只有目录挂载自动热更新，env 和 subPath 保持旧值',
      description:
        'kubelet 写入新版本目录并原子切换 ..data 软链接，因此目录挂载里的文件变成 debug（但记住：文件变了 ≠ 进程里的变量自动变了，应用程序仍需主动重新读取或监听文件）；而 env 是进程启动快照、subPath 挂载被 kubelet 跳过，二者始终停在 info！',
      formula: 'dirVolume (..data 软链原子切换) → debug · env / subPath 锁定 info',
      totalDuration: 3.1,
      signals: [
        {
          id: 'sig-1',
          pathId: 'kubeletDir',
          label: '切换软链',
          color: 'var(--pl-sage)',
          startAt: 0.2,
          duration: 1.5,
          onArrivePhase: 1,
          note: '目录挂载 ..data 已原子切换至 ..2026_v2（LOG_LEVEL=debug）',
        },
      ],
      getSnapshot: (p) => ({
        cmLevel: 'debug',
        cmRev: 'v2',
        envLevel: 'info',
        subPathLevel: 'info',
        dirLevel: p >= 1 ? 'debug' : 'info',
        symlinkTarget: p >= 1 ? '..2026_v2' : '..2026_v1',
        envStale: true,
        subStale: true,
        dirUpdated: p >= 1,
        activeNodes: p >= 1 ? ['kubelet', 'dir'] : ['kubelet'],
        activePaths: ['kubeletDir'],
        badge: p >= 1 ? '仅目录挂载已热更新' : '原子切换软链中',
        tone: p >= 1 ? 'sage' : 'amber',
        diffLines: [
          { cls: 'pl-yaml-line--del', txt: '! env: 仍为 info（启动快照）' },
          { cls: 'pl-yaml-line--del', txt: '! subPath: 仍为 info（跳过同步）' },
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt: p >= 1 ? '+ volume 目录: debug (..data → v2)' : '  volume 目录: 同步中...',
          },
        ],
      }),
    },
    {
      id: 'cm-4',
      shortLabel: '重建对齐',
      tag: '全量生效',
      title: '滚动重建 Pod 后，三条路径全部拿到 debug',
      description:
        '生产实践中，若使用 env 或 subPath 注入，修改 ConfigMap/Secret 后必须触发滚动重启（更新 PodTemplate 注解触发第 06 节的滚动更新），新容器启动才会读取到最新配置。',
      formula: 'rollout restart → 新 Pod 启动 → 三条路径全部为 debug',
      totalDuration: 2.8,
      signals: [
        {
          id: 'sig-1',
          pathId: 'kubeletEnv',
          label: '新 env',
          color: 'var(--pl-sage)',
          startAt: 0.15,
          duration: 1.25,
          onArrivePhase: 1,
          note: '重建 Pod 后 env 读取最新 debug',
        },
        {
          id: 'sig-2',
          pathId: 'kubeletSub',
          label: '新挂载',
          color: 'var(--pl-sage)',
          startAt: 0.35,
          duration: 1.25,
          onArrivePhase: 2,
          note: 'subPath 也已重新挂载为 debug，三条路径全部对齐',
        },
      ],
      getSnapshot: (p) => ({
        cmLevel: 'debug',
        cmRev: 'v2',
        envLevel: p >= 1 ? 'debug' : 'info',
        subPathLevel: p >= 2 ? 'debug' : 'info',
        dirLevel: 'debug',
        symlinkTarget: '..2026_v2',
        envStale: p < 1,
        subStale: p < 2,
        dirUpdated: true,
        activeNodes: ['cm', 'kubelet', 'env', 'sub', 'dir'],
        activePaths: ['kubeletEnv', 'kubeletSub', 'kubeletDir'],
        badge: p >= 2 ? '全量已对齐 (v2)' : '重建注入中',
        tone: p >= 2 ? 'sage' : 'blue',
        diffLines: [
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt: p >= 1 ? '+ env: debug (新 Pod 已生效)' : '  env: 等待新 Pod 启动',
          },
          {
            cls: p >= 2 ? 'pl-yaml-line--add' : '',
            txt: p >= 2 ? '+ subPath: debug (新 Pod 已生效)' : '  subPath: 等待新挂载',
          },
          { cls: 'pl-yaml-line--add', txt: '+ volume 目录: debug' },
        ],
      }),
    },
  ];
}
