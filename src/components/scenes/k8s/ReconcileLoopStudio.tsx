import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { Flame, RotateCcw } from 'lucide-react';
import { StudioTopBar } from '@/components/studio/StudioTopBar';
import {
  TimelineDock,
  type KeyframeItem,
  type PlaybackSpeed,
} from '@/components/studio/TimelineDock';
import { InspectorSheet, QuickQuiz } from '@/components/studio/InspectorSheet';
import { FloatingLens } from '@/components/studio/FloatingLens';
import { ArchNode } from '@/components/primitives/ArchNode';
import { withBase } from '@/lib/url';

gsap.registerPlugin(MotionPathPlugin);

type ScenarioId = 'scale' | 'heal' | 'rollout';
type PodStatus = 'running' | 'pending' | 'creating' | 'crash' | 'terminating' | 'absent';

interface PodState {
  id: string;
  node: 1 | 2;
  slot: 0 | 1;
  status: PodStatus;
  version: 'v1' | 'v2';
  bound?: string;
}

interface SignalLeg {
  id: string;
  pathId: PathId;
  label: string;
  color: string;
  startAt: number; // 秒（基于 1.0x）
  duration: number; // 秒（基于 1.0x）
  reverse?: boolean;
  onArrivePhase: number;
  arriveNote: string;
}

interface UnscheduledPod {
  id: string;
  version: 'v1' | 'v2';
  bound?: string; // 绑定后（但尚未同步到 Node 前）显示目标节点
}

interface VisualSnapshot {
  etcdSpecReplicas: number;
  etcdSpecVersion: 'v1' | 'v2';
  etcdReady: number;
  rv: string;
  diffText: string;
  reconcilePhase: string;
  schedScore: [number, number];
  unscheduledPods: UnscheduledPod[];
  pods: PodState[];
  activeNodes: string[];
  activePaths: string[];
  ctrlSpinning: boolean;
  yamlLines: Array<{ cls: '' | 'pl-yaml-line--del' | 'pl-yaml-line--add'; txt: string }>;
}

interface CausalStep {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  equation: string;
  eventLog: string;
  signals: SignalLeg[];
  /** subPhase 从 0 开始：第 0 态是“信号尚未到达前”的真实状态，每到一个信号到达才切换下一态！ */
  getSnapshot: (phase: number) => VisualSnapshot;
  totalDuration: number; // 1.0x 下该帧因果动画总时长（秒）
}

const PATHS = {
  kubectlApi: 'M 162 224 L 216 224',
  // 按终点 Y 坐标严格从上到下排序出口（190 < 204 < 224 < 242 < 258 < 268），确保全图零交叉！
  apiEtcd: 'M 368 190 C 390 190, 388 98, 420 98',
  apiNode1: 'M 368 204 C 398 204, 398 167, 422 167 L 598 167 C 632 167, 628 96, 664 96',
  apiCtrl: 'M 368 224 L 420 224',
  ctrlApi: 'M 420 242 L 368 242',
  apiNode2: 'M 368 258 C 398 258, 398 308, 422 308 L 598 308 C 632 308, 628 292, 664 292',
  apiSched: 'M 368 268 C 390 268, 388 372, 420 372',
};

type PathId = keyof typeof PATHS;

function pods4(
  p1: PodStatus,
  v1: 'v1' | 'v2',
  id1 = 'pod-a',
  b1?: string,
  p2: PodStatus = 'absent',
  v2: 'v1' | 'v2' = 'v1',
  id2 = 'pod-b',
  b2?: string,
  p3: PodStatus = 'running',
  v3: 'v1' | 'v2' = 'v1',
  id3 = 'pod-c',
  b3?: string,
  p4: PodStatus = 'absent',
  v4: 'v1' | 'v2' = 'v1',
  id4 = 'pod-d',
  b4?: string
): PodState[] {
  return [
    { id: id1, node: 1, slot: 0, status: p1, version: v1, bound: b1 },
    { id: id2, node: 1, slot: 1, status: p2, version: v2, bound: b2 },
    { id: id3, node: 2, slot: 0, status: p3, version: v3, bound: b3 },
    { id: id4, node: 2, slot: 1, status: p4, version: v4, bound: b4 },
  ];
}

function buildScenario(scenario: ScenarioId): CausalStep[] {
  if (scenario === 'scale') {
    return [
      {
        id: 's-1',
        shortLabel: '提交请求',
        tag: '客户端 → 接口',
        title: '用户提交“期望状态”，而非执行步骤',
        description:
          'kubectl 只向 apiserver 发送声明式 PATCH 请求（replicas: 2 → 4）。在信号抵达前，apiserver 尚未受理，etcd 仍保持 2/2。',
        equation: 'PATCH /deployments/web  { spec.replicas: 4 }',
        eventLog: 'kubectl → apiserver : PATCH spec.replicas 2→4',
        totalDuration: 2.0,
        signals: [
          {
            id: 'sig-1',
            pathId: 'kubectlApi',
            label: 'PATCH',
            color: 'var(--pl-blue)',
            startAt: 0.15,
            duration: 1.35,
            onArrivePhase: 1,
            arriveNote: 'apiserver 已鉴权并受理 PATCH',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 2,
          etcdSpecVersion: 'v1',
          etcdReady: 2,
          rv: 'rv=1041',
          diffText: '0 (未变更)',
          reconcilePhase: p === 0 ? '发送中' : '已受理',
          schedScore: [72, 88],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'absent',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'absent',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['kubectl'] : ['kubectl', 'api'],
          activePaths: ['kubectlApi'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec:' },
            {
              cls: p === 0 ? '' : 'pl-yaml-line--del',
              txt: p === 0 ? '  replicas: 2' : '- replicas: 2 (etcd)',
            },
            {
              cls: p === 0 ? '' : 'pl-yaml-line--add',
              txt: p === 0 ? '  # 待提交 replicas: 4' : '+ replicas: 4 (pending)',
            },
            { cls: '', txt: 'status.ready: 2/2' },
          ],
        }),
      },
      {
        id: 's-2',
        shortLabel: '写入存储',
        tag: '接口 → 存储',
        title: '持久化到唯一事实源 etcd',
        description:
          '观察写入信号抵达 etcd 的瞬间：只有在信号落盘后，etcd 才从 spec:2 翻转为 spec:4，版本号递增至 rv=1042。',
        equation: 'etcd PUT /registry/deployments/web (rv=1042)',
        eventLog: 'apiserver → etcd : Committed spec.replicas=4',
        totalDuration: 2.1,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiEtcd',
            label: '写入',
            color: 'var(--pl-violet)',
            startAt: 0.15,
            duration: 1.45,
            onArrivePhase: 1,
            arriveNote: 'etcd 已落盘 spec.replicas=4',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: p >= 1 ? 4 : 2,
          etcdSpecVersion: 'v1',
          etcdReady: 2,
          rv: p >= 1 ? 'rv=1042' : 'rv=1041',
          diffText: p >= 1 ? '+2 待感知' : '0 (旧状态)',
          reconcilePhase: p === 0 ? '写入中' : '已落盘',
          schedScore: [72, 88],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'absent',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'absent',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['api'] : ['api', 'etcd'],
          activePaths: ['apiEtcd'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec:' },
            { cls: 'pl-yaml-line--del', txt: '- replicas: 2' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt: p >= 1 ? '+ replicas: 4  ✓' : '  (等待 PUT 抵达 etcd...)',
            },
            { cls: '', txt: 'status.ready: 2' },
          ],
        }),
      },
      {
        id: 's-3',
        shortLabel: '监听感知',
        tag: '监听与差值',
        title: 'Watch 抵达后算差值，新 Pod 先进入待调度队列',
        description:
          '严格因果顺序：① Watch 抵达控制器才算出差值 +2；② 创建×2 抵达 apiserver 后，pod-b / pod-d 以 Pending 写入控制平面的“待调度队列”（nodeName 为空），此时工作节点上仍是空闲槽位。',
        equation: 'Action = Desired(4) − Actual(2) = +2 Pods',
        eventLog: 'controller ← Watch : +2 Pods queued (unscheduled)',
        totalDuration: 3.8,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiCtrl',
            label: 'Watch',
            color: 'var(--pl-blue)',
            startAt: 0.15,
            duration: 1.35,
            onArrivePhase: 1,
            arriveNote: '控制器收到变更并算出差值 +2',
          },
          {
            id: 'sig-2',
            pathId: 'ctrlApi',
            label: '创建×2',
            color: 'var(--pl-amber)',
            startAt: 1.85,
            duration: 1.4,
            onArrivePhase: 2,
            arriveNote: '2 个 Pod 已写入待调度队列（尚未落到节点）',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 2,
          rv: p >= 2 ? 'rv=1043' : 'rv=1042',
          diffText: p === 0 ? '待 Watch 触发' : '+2 副本',
          reconcilePhase: p === 0 ? '推送事件' : p === 1 ? '差值 +2' : '待调度',
          schedScore: [72, 88],
          unscheduledPods:
            p >= 2
              ? [
                  { id: 'pod-b', version: 'v1' },
                  { id: 'pod-d', version: 'v1' },
                ]
              : [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'absent',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'absent',
            'v1',
            'pod-d'
          ),
          activeNodes:
            p === 0 ? ['api', 'etcd'] : p === 1 ? ['api', 'ctrl'] : ['api', 'ctrl', 'queue'],
          activePaths: p === 0 ? ['apiCtrl'] : ['apiCtrl', 'ctrlApi'],
          ctrlSpinning: p >= 1,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: 'pl-yaml-line--del', txt: '- pods.created: 2' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ pods.created: 4 (待调度 2)' : '  # 等待 创建×2 抵达 apiserver...',
            },
            { cls: '', txt: p >= 2 ? 'status.nodeName: <未绑定>' : 'status.ready: 2' },
          ],
        }),
      },
      {
        id: 's-4',
        shortLabel: '节点调度',
        tag: '打分与绑定',
        title: '调度器打分后写回绑定，Pod 仍等待节点拉取',
        description:
          '① 待调度事件抵达调度器后评分条才开始计算（N1:76 / N2:84）；② Bind 写回后，待调度队列中的 pod-b / pod-d 才标上目标节点，在同步信号抵达节点 kubelet 前，节点依然保持空闲槽位。',
        equation: 'Score(N1)=76, Score(N2)=84 → Bind(nodeName)',
        eventLog: 'scheduler → apiserver : Bind pod-b→N1, pod-d→N2',
        totalDuration: 3.9,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiSched',
            label: '待调度',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.4,
            onArrivePhase: 1,
            arriveNote: '调度器完成过滤与节点打分',
          },
          {
            id: 'sig-2',
            pathId: 'apiSched',
            label: '绑定',
            color: 'var(--pl-violet)',
            startAt: 1.95,
            duration: 1.4,
            reverse: true,
            onArrivePhase: 2,
            arriveNote: '已写入 nodeName，等待节点 kubelet 同步',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 2,
          rv: p >= 2 ? 'rv=1044' : 'rv=1043',
          diffText: '+2 待启动',
          reconcilePhase: p === 0 ? '寻找节点' : p === 1 ? '打分中' : '已绑定节点',
          schedScore: p === 0 ? [0, 0] : [76, 84],
          unscheduledPods: [
            { id: 'pod-b', version: 'v1', bound: p >= 2 ? '→ N1' : undefined },
            { id: 'pod-d', version: 'v1', bound: p >= 2 ? '→ N2' : undefined },
          ],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'absent',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'absent',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['api', 'queue'] : ['api', 'sched', 'queue'],
          activePaths: ['apiSched'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'pod-b / pod-d:' },
            { cls: 'pl-yaml-line--del', txt: '- spec.nodeName: <未绑定>' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt:
                p >= 2 ? '+ spec.nodeName: Node-01 / Node-02' : '  # 等待 绑定 写回 apiserver...',
            },
            { cls: '', txt: p >= 2 ? 'state: 等待 kubelet 同步' : 'state: 调度器计算中' },
          ],
        }),
      },
      {
        id: 's-5',
        shortLabel: '节点启动',
        tag: '下发与创建',
        title: '信号抵达哪个节点，Pod 才在哪个节点出现',
        description:
          '错峰发给两个节点的启动信号：Node-01 先收到 → pod-b 离开队列并在 Node-01 出现（Creating）；随后 Node-02 收到 → pod-d 才在 Node-02 出现并开始拉镜像。',
        equation: 'kubelet.syncPod() → Pull Image → Start',
        eventLog: 'kubelet@N1/N2 : ContainerCreating (app:v1)',
        totalDuration: 3.1,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiNode1',
            label: '同步 N1',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.75,
            onArrivePhase: 1,
            arriveNote: 'Node-01 收到绑定，pod-b 开始拉取镜像',
          },
          {
            id: 'sig-2',
            pathId: 'apiNode2',
            label: '同步 N2',
            color: 'var(--pl-amber)',
            startAt: 0.55,
            duration: 1.85,
            onArrivePhase: 2,
            arriveNote: 'Node-02 收到绑定，pod-d 开始拉取镜像',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 2,
          rv: p >= 2 ? 'rv=1046' : 'rv=1044',
          diffText: p === 0 ? '+2 待下发' : p === 1 ? '1 启动中 / 1 待达' : '2 启动中',
          reconcilePhase: p === 0 ? '下发中' : '创建容器',
          schedScore: [76, 84],
          unscheduledPods: [
            ...(p < 1 ? [{ id: 'pod-b', version: 'v1' as const, bound: '→ N1' }] : []),
            ...(p < 2 ? [{ id: 'pod-d', version: 'v1' as const, bound: '→ N2' }] : []),
          ],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            p >= 1 ? 'creating' : 'absent',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            p >= 2 ? 'creating' : 'absent',
            'v1',
            'pod-d',
            undefined
          ),
          activeNodes:
            p === 0
              ? ['api', 'queue']
              : p === 1
                ? ['api', 'node1', 'queue']
                : ['api', 'node1', 'node2'],
          activePaths: ['apiNode1', 'apiNode2'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'containerState:' },
            { cls: 'pl-yaml-line--del', txt: '- phase: Pending (待同步)' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt:
                p >= 2
                  ? '+ phase: Creating (2/2)'
                  : p === 1
                    ? '+ phase: Creating (pod-b)'
                    : '  # 等待 同步信号 抵达节点...',
            },
            {
              cls: '',
              txt:
                p >= 2
                  ? 'Node-01 / Node-02 已拉起'
                  : p === 1
                    ? 'Node-02 仍为空闲槽位'
                    : 'Node-01 / Node-02 均为空闲',
            },
          ],
        }),
      },
      {
        id: 's-6',
        shortLabel: '收敛完成',
        tag: '状态回传',
        title: 'Ready 回报抵达 etcd，调谐差值才归零',
        description:
          '完整闭环：① Pod 启动完先变 Running；② 就绪信号传回 apiserver；③ 落盘 etcd 后，ready 才从 2 变为 4，差值归零。',
        equation: 'Action = Desired(4) − Actual(4) = 0  ✓',
        eventLog: 'etcd status.readyReplicas: 2 → 4 (Converged)',
        totalDuration: 4.4,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiNode1',
            label: '就绪',
            color: 'var(--pl-sage)',
            startAt: 0.25,
            duration: 1.75,
            reverse: true,
            onArrivePhase: 1,
            arriveNote: 'Node-01 已上报 pod-b 就绪',
          },
          {
            id: 'sig-2',
            pathId: 'apiNode2',
            label: '就绪',
            color: 'var(--pl-sage)',
            startAt: 0.45,
            duration: 1.75,
            reverse: true,
            onArrivePhase: 1,
            arriveNote: 'Node-02 已上报 pod-d 就绪',
          },
          {
            id: 'sig-3',
            pathId: 'apiEtcd',
            label: '4/4 就绪',
            color: 'var(--pl-sage)',
            startAt: 2.35,
            duration: 1.35,
            onArrivePhase: 2,
            arriveNote: 'etcd 已更新 ready=4，调谐收敛！',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: p >= 2 ? 4 : 2,
          rv: p >= 2 ? 'rv=1049' : 'rv=1046',
          diffText: p >= 2 ? '0 (已收敛)' : '+2 待回报',
          reconcilePhase: p === 0 ? '上报中' : p === 1 ? '更新存储' : '已收敛',
          schedScore: [64, 66],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'running',
            'v1',
            'pod-d'
          ),
          activeNodes:
            p === 0
              ? ['node1', 'node2']
              : p === 1
                ? ['api', 'node1', 'node2']
                : ['api', 'etcd', 'ctrl', 'node1', 'node2'],
          activePaths: p < 2 ? ['apiNode1', 'apiNode2'] : ['apiEtcd'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: 'pl-yaml-line--del', txt: '- status.ready: 2' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ status.ready: 4  ✓' : '  # 等待 OK 4/4 抵达 etcd...',
            },
          ],
        }),
      },
    ];
  }

  if (scenario === 'heal') {
    return [
      {
        id: 'h-1',
        shortLabel: '节点崩溃',
        tag: '副本异常',
        title: 'pod-d 突然 OOM 宕机，kubelet 上报异常',
        description:
          'pod-d 在 Node-02 退出（exit 137）。注意此时告警信号还在路上，etcd 里依然记录着旧的 ready: 4。',
        equation: 'kubelet@N2 → apiserver : OOMKilled (137)',
        eventLog: 'kubelet@N2 : pod-d OOMKilled',
        totalDuration: 2.3,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiNode2',
            label: 'OOM',
            color: 'var(--pl-coral)',
            startAt: 0.15,
            duration: 1.7,
            reverse: true,
            onArrivePhase: 1,
            arriveNote: 'apiserver 收到 pod-d 崩溃事件',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 4,
          rv: 'rv=2010',
          diffText: p === 0 ? '0 (未感知)' : '待落盘 etcd',
          reconcilePhase: p === 0 ? '副本崩溃' : '已收告警',
          schedScore: [64, 52],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'crash',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['node2'] : ['node2', 'api'],
          activePaths: ['apiNode2'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: '', txt: 'status.ready: 4 (旧值)' },
            {
              cls: 'pl-yaml-line--del',
              txt: p === 0 ? '  # OOM 上报途中...' : '! pod-d: OOMKilled',
            },
          ],
        }),
      },
      {
        id: 'h-2',
        shortLabel: '更新状态',
        tag: '写入存储',
        title: 'ready:3 信号抵达 etcd 后状态才跌至 3',
        description:
          '信号未到前 etcd 仍显示 ready:4；信号抵达瞬间，ready 从 4 改为 3，期望副本依然维持 4 不变。',
        equation: 'etcd UPDATE status.ready: 4 → 3',
        eventLog: 'apiserver → etcd : Committed ready=3/4',
        totalDuration: 2.1,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiEtcd',
            label: 'ready:3',
            color: 'var(--pl-coral)',
            startAt: 0.15,
            duration: 1.45,
            onArrivePhase: 1,
            arriveNote: 'etcd 已更新 ready=3',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: p >= 1 ? 3 : 4,
          rv: p >= 1 ? 'rv=2011' : 'rv=2010',
          diffText: p >= 1 ? '+1 缺副本' : '0 (旧值)',
          reconcilePhase: p === 0 ? '写入存储' : '检测到漂移',
          schedScore: [64, 52],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'crash',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['api'] : ['api', 'etcd'],
          activePaths: ['apiEtcd'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: 'pl-yaml-line--del', txt: '- status.ready: 4' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt: p >= 1 ? '+ status.ready: 3  (缺 1)' : '  # 等待 ready:3 抵达...',
            },
          ],
        }),
      },
      {
        id: 'h-3',
        shortLabel: '计算差值',
        tag: '触发调谐',
        title: 'Watch 抵达控制器，替补 pod-e 先入待调度队列',
        description:
          '① Watch 抵达后控制器算出差值 +1；② 替换指令返回后，旧 pod-d 开始回收，替补 pod-e 以 Pending 进入控制平面的待调度队列。',
        equation: 'Action = Spec(4) − Status(3) = +1 Replace',
        eventLog: 'controller : Reconcile triggered (+1 pod-e queued)',
        totalDuration: 3.7,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiCtrl',
            label: 'Watch',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.35,
            onArrivePhase: 1,
            arriveNote: '控制器算出差值 +1',
          },
          {
            id: 'sig-2',
            pathId: 'ctrlApi',
            label: '补建',
            color: 'var(--pl-blue)',
            startAt: 1.85,
            duration: 1.35,
            onArrivePhase: 2,
            arriveNote: 'pod-e 已入待调度队列，旧 pod-d 回收中',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 3,
          rv: p >= 2 ? 'rv=2012' : 'rv=2011',
          diffText: p === 0 ? '待 Watch' : '+1 补建',
          reconcilePhase: p === 0 ? '推送事件' : p === 1 ? '差值 +1' : '待调度',
          schedScore: [64, 52],
          unscheduledPods: p >= 2 ? [{ id: 'pod-e', version: 'v1' }] : [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            p >= 2 ? 'terminating' : 'crash',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['api'] : p === 1 ? ['api', 'ctrl'] : ['api', 'ctrl', 'queue'],
          activePaths: p === 0 ? ['apiCtrl'] : ['apiCtrl', 'ctrlApi'],
          ctrlSpinning: p >= 1,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: 'pl-yaml-line--del', txt: '- pod-d: OOMCrash' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ pod-e: Pending (待调度队列)' : '  # 等待 补建 指令抵达...',
            },
          ],
        }),
      },
      {
        id: 'h-4',
        shortLabel: '重调度',
        tag: '重选节点',
        title: '调度器为 pod-e 打分绑定，Node-02 暂留空位',
        description:
          '调度器完成打分并将 nodeName 写回 apiserver 后，pod-e 仍在待调度队列等待同步；旧 pod-d 排空完成，Node-02 腾出空闲槽位。',
        equation: 'scheduler.Bind(pod-e → Node-02)',
        eventLog: 'scheduler : Bound pod-e → Node-02',
        totalDuration: 3.7,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiSched',
            label: 'pod-e',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.35,
            onArrivePhase: 1,
            arriveNote: '调度器完成重打分',
          },
          {
            id: 'sig-2',
            pathId: 'apiSched',
            label: '绑定 N2',
            color: 'var(--pl-violet)',
            startAt: 1.85,
            duration: 1.35,
            reverse: true,
            onArrivePhase: 2,
            arriveNote: 'pod-e 已绑定到 Node-02，等待 kubelet 同步',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 3,
          rv: p >= 2 ? 'rv=2014' : 'rv=2012',
          diffText: '+1 待启动',
          reconcilePhase: p === 0 ? '调度中' : p === 1 ? '打分中' : '已绑定 N2',
          schedScore: p === 0 ? [64, 52] : [64, 71],
          unscheduledPods: [{ id: 'pod-e', version: 'v1', bound: p >= 2 ? '→ N2' : undefined }],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            p >= 2 ? 'absent' : 'terminating',
            'v1',
            'pod-d'
          ),
          activeNodes: p === 0 ? ['api', 'queue'] : ['api', 'sched', 'queue'],
          activePaths: ['apiSched'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'replacement:' },
            { cls: 'pl-yaml-line--del', txt: '- pod-e.nodeName: <未绑定>' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ pod-e.nodeName: Node-02' : '  # 等待 绑定 写回...',
            },
          ],
        }),
      },
      {
        id: 'h-5',
        shortLabel: '启动替补',
        tag: '重建容器',
        title: '重建信号抵达 Node-02 后，pod-e 才出现在节点',
        description:
          '信号在途中时 Node-02 仍为空闲槽位，pod-e 停留在待调度队列；信号到达 kubelet 瞬间，pod-e 才落到 Node-02 并开始拉取容器。',
        equation: 'kubelet@N2 : Start pod-e container',
        eventLog: 'kubelet@N2 : Starting replacement pod-e',
        totalDuration: 2.4,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiNode2',
            label: '重建',
            color: 'var(--pl-amber)',
            startAt: 0.15,
            duration: 1.75,
            onArrivePhase: 1,
            arriveNote: 'Node-02 收到同步，pod-e 开始启动',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: 3,
          rv: p >= 1 ? 'rv=2016' : 'rv=2014',
          diffText: '+1 启动中',
          reconcilePhase: p === 0 ? '下发中' : '启动容器',
          schedScore: [64, 71],
          unscheduledPods: p < 1 ? [{ id: 'pod-e', version: 'v1', bound: '→ N2' }] : [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            p >= 1 ? 'creating' : 'absent',
            'v1',
            'pod-e'
          ),
          activeNodes: p === 0 ? ['api', 'queue'] : ['api', 'node2'],
          activePaths: ['apiNode2'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'pod-e.status:' },
            { cls: 'pl-yaml-line--del', txt: '- phase: Pending (待同步)' },
            {
              cls: p >= 1 ? 'pl-yaml-line--add' : '',
              txt: p >= 1 ? '+ phase: Creating (Node-02)' : '  # 等待 重建信号 抵达节点...',
            },
          ],
        }),
      },
      {
        id: 'h-6',
        shortLabel: '已自愈',
        tag: '自愈完成',
        title: '4/4 就绪抵达 etcd 后，集群自愈闭环完成',
        description:
          '只有当就绪信号从 Node-02 传回 apiserver、再写入 etcd 后，ready 才从 3 真正恢复为 4。',
        equation: 'Action = Spec(4) − Status(4) = 0  ✓',
        eventLog: 'etcd status.readyReplicas: 3 → 4 (Self-healed)',
        totalDuration: 4.1,
        signals: [
          {
            id: 'sig-1',
            pathId: 'apiNode2',
            label: '就绪',
            color: 'var(--pl-sage)',
            startAt: 0.2,
            duration: 1.75,
            reverse: true,
            onArrivePhase: 1,
            arriveNote: 'apiserver 收到 pod-e 就绪',
          },
          {
            id: 'sig-2',
            pathId: 'apiEtcd',
            label: '4/4 就绪',
            color: 'var(--pl-sage)',
            startAt: 2.15,
            duration: 1.4,
            onArrivePhase: 2,
            arriveNote: 'etcd 已更新 ready: 3 → 4，自愈完成！',
          },
        ],
        getSnapshot: (p) => ({
          etcdSpecReplicas: 4,
          etcdSpecVersion: 'v1',
          etcdReady: p >= 2 ? 4 : 3,
          rv: p >= 2 ? 'rv=2018' : 'rv=2016',
          diffText: p >= 2 ? '0 (已自愈)' : '+1 待回报',
          reconcilePhase: p === 0 ? '上报中' : p === 1 ? '更新存储' : '已自愈',
          schedScore: [64, 66],
          unscheduledPods: [],
          pods: pods4(
            'running',
            'v1',
            'pod-a',
            undefined,
            'running',
            'v1',
            'pod-b',
            undefined,
            'running',
            'v1',
            'pod-c',
            undefined,
            'running',
            'v1',
            'pod-e'
          ),
          activeNodes:
            p === 0 ? ['node2'] : p === 1 ? ['node2', 'api'] : ['api', 'etcd', 'ctrl', 'node2'],
          activePaths: p < 2 ? ['apiNode2'] : ['apiEtcd'],
          ctrlSpinning: false,
          yamlLines: [
            { cls: '', txt: 'spec.replicas: 4' },
            { cls: 'pl-yaml-line--del', txt: '- status.ready: 3' },
            {
              cls: p >= 2 ? 'pl-yaml-line--add' : '',
              txt: p >= 2 ? '+ status.ready: 4  ✓' : '  # 等待 OK 4/4 抵达 etcd...',
            },
          ],
        }),
      },
    ];
  }

  return [
    {
      id: 'r-1',
      shortLabel: '变更镜像',
      tag: '新目标版本',
      title: '将镜像从 v1 声明式变更为 v2',
      description:
        '发送 set image app:v2 请求。在 apiserver 收到并提交之前，线上全部 4 个 v1 副本不受任何影响。',
      equation: 'PATCH spec.template.image = app:v2',
      eventLog: 'kubectl → apiserver : image v1→v2',
      totalDuration: 2.0,
      signals: [
        {
          id: 'sig-1',
          pathId: 'kubectlApi',
          label: 'v2',
          color: 'var(--pl-violet)',
          startAt: 0.15,
          duration: 1.35,
          onArrivePhase: 1,
          arriveNote: 'apiserver 已收到 v2 变更',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: 'v1',
        etcdReady: 4,
        rv: 'rv=3001',
        diffText: '0/4 v2',
        reconcilePhase: p === 0 ? '发送中' : '已受理',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          'running',
          'v1',
          'pod-a',
          undefined,
          'running',
          'v1',
          'pod-b',
          undefined,
          'running',
          'v1',
          'pod-c',
          undefined,
          'running',
          'v1',
          'pod-d'
        ),
        activeNodes: p === 0 ? ['kubectl'] : ['kubectl', 'api'],
        activePaths: ['kubectlApi'],
        ctrlSpinning: false,
        yamlLines: [
          { cls: 'pl-yaml-line--del', txt: '- image: app:v1' },
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt: p >= 1 ? '+ image: app:v2 (pending)' : '  # 等待信号抵达...',
          },
        ],
      }),
    },
    {
      id: 'r-2',
      shortLabel: '写入版本',
      tag: '写入存储',
      title: '写入信号抵达后 etcd 才更新目标版本',
      description: '只有落盘 etcd 后，目标版本才变为 v2；老的 v1 Pod 依然正常提供服务。',
      equation: 'etcd PUT PodTemplateHash = v2',
      eventLog: 'apiserver → etcd : Committed app:v2',
      totalDuration: 2.1,
      signals: [
        {
          id: 'sig-1',
          pathId: 'apiEtcd',
          label: '写入 v2',
          color: 'var(--pl-violet)',
          startAt: 0.15,
          duration: 1.45,
          onArrivePhase: 1,
          arriveNote: 'etcd 已记录目标版本 v2',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: p >= 1 ? 'v2' : 'v1',
        etcdReady: 4,
        rv: p >= 1 ? 'rv=3002' : 'rv=3001',
        diffText: p >= 1 ? '0/4 v2' : 'v1',
        reconcilePhase: p === 0 ? '写入中' : '已落盘',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          'running',
          'v1',
          'pod-a',
          undefined,
          'running',
          'v1',
          'pod-b',
          undefined,
          'running',
          'v1',
          'pod-c',
          undefined,
          'running',
          'v1',
          'pod-d'
        ),
        activeNodes: p === 0 ? ['api'] : ['api', 'etcd'],
        activePaths: ['apiEtcd'],
        ctrlSpinning: false,
        yamlLines: [
          { cls: 'pl-yaml-line--del', txt: '- spec.image: app:v1' },
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt: p >= 1 ? '+ spec.image: app:v2  ✓' : '  # 等待 PUT v2 抵达...',
          },
        ],
      }),
    },
    {
      id: 'r-3',
      shortLabel: '替换首批',
      tag: '分批滚动',
      title: '控制器决定先替换首批 2 个副本为 v2',
      description:
        '为保证业务不掉线，控制器按批次滚动：① Watch 抵达后决定先替换 pod-a / pod-c（保留 pod-b / pod-d 继续服务）；② 启动指令抵达 Node-01 / Node-02 后，首批 v2 Pod 才开始拉取镜像。',
      equation: 'Batch 1: pod-a / pod-c → v2  |  pod-b / pod-d 保持 v1',
      eventLog: 'controller : Rolling out batch 1 (2×v2)',
      totalDuration: 4.8,
      signals: [
        {
          id: 'sig-1',
          pathId: 'apiCtrl',
          label: '滚动',
          color: 'var(--pl-blue)',
          startAt: 0.15,
          duration: 1.2,
          onArrivePhase: 1,
          arriveNote: '控制器制定分批滚动策略（先换 2 个）',
        },
        {
          id: 'sig-2',
          pathId: 'ctrlApi',
          label: '首批×2',
          color: 'var(--pl-violet)',
          startAt: 1.55,
          duration: 1.1,
          onArrivePhase: 2,
          arriveNote: 'apiserver 已接受首批 2 个 v2 替换任务',
        },
        {
          id: 'sig-3',
          pathId: 'apiNode1',
          label: '启动 v2',
          color: 'var(--pl-amber)',
          startAt: 2.85,
          duration: 1.3,
          onArrivePhase: 3,
          arriveNote: 'Node-01 开始创建 pod-a2 (v2)',
        },
        {
          id: 'sig-4',
          pathId: 'apiNode2',
          label: '启动 v2',
          color: 'var(--pl-amber)',
          startAt: 3.0,
          duration: 1.3,
          onArrivePhase: 4,
          arriveNote: 'Node-02 开始创建 pod-c2 (v2)',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: 'v2',
        etcdReady: 4,
        rv: p >= 2 ? 'rv=3004' : 'rv=3002',
        diffText: p >= 3 ? '首批 2/4 切换中' : '0/4 v2',
        reconcilePhase:
          p === 0 ? '推送事件' : p === 1 ? '制定计划' : p === 2 ? '下发首批' : '先启新版',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          p >= 3 ? 'creating' : 'running',
          p >= 3 ? 'v2' : 'v1',
          p >= 3 ? 'pod-a2' : 'pod-a',
          undefined,
          'running',
          'v1',
          'pod-b',
          undefined,
          p >= 4 ? 'creating' : 'running',
          p >= 4 ? 'v2' : 'v1',
          p >= 4 ? 'pod-c2' : 'pod-c',
          undefined,
          'running',
          'v1',
          'pod-d'
        ),
        activeNodes:
          p === 0
            ? ['api']
            : p <= 2
              ? ['api', 'ctrl']
              : p === 3
                ? ['api', 'node1']
                : ['api', 'node1', 'node2'],
        activePaths:
          p === 0 ? ['apiCtrl'] : p <= 2 ? ['apiCtrl', 'ctrlApi'] : ['apiNode1', 'apiNode2'],
        ctrlSpinning: p === 1 || p === 2,
        yamlLines: [
          { cls: 'pl-yaml-line--del', txt: '- v2.ready: 0/4' },
          {
            cls: p >= 3 ? 'pl-yaml-line--add' : '',
            txt:
              p >= 4
                ? '+ v2.creating: 2/4 (pod-a2, pod-c2)'
                : p === 3
                  ? '+ v2.creating: 1/4 (pod-a2)'
                  : '  # 等待 启动 v2 抵达节点...',
          },
        ],
      }),
    },
    {
      id: 'r-4',
      shortLabel: '验证新版',
      tag: '健康检查',
      title: 'v2 首批节点汇报就绪',
      description: '两台节点上的 v2 Pod 启动完成，就绪信号返回后才允许继续替换剩余的 v1。',
      equation: 'Ready: 2×v2 + 2×v1 (零停机)',
      eventLog: 'kubelet : v2 canary pods Ready',
      totalDuration: 2.7,
      signals: [
        {
          id: 'sig-1',
          pathId: 'apiNode1',
          label: 'v2 就绪',
          color: 'var(--pl-sage)',
          startAt: 0.15,
          duration: 1.75,
          reverse: true,
          onArrivePhase: 1,
          arriveNote: 'Node-01 v2 副本已就绪',
        },
        {
          id: 'sig-2',
          pathId: 'apiNode2',
          label: 'v2 就绪',
          color: 'var(--pl-sage)',
          startAt: 0.45,
          duration: 1.75,
          reverse: true,
          onArrivePhase: 2,
          arriveNote: 'Node-02 v2 副本已就绪',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: 'v2',
        etcdReady: 4,
        rv: 'rv=3006',
        diffText: p >= 2 ? '2/4 v2 就绪' : '验证中',
        reconcilePhase: '灰度验证',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          'running',
          'v2',
          'pod-a2',
          undefined,
          'running',
          'v1',
          'pod-b',
          undefined,
          'running',
          'v2',
          'pod-c2',
          undefined,
          'running',
          'v1',
          'pod-d'
        ),
        activeNodes: p === 0 ? ['node1', 'node2'] : ['api', 'node1', 'node2'],
        activePaths: ['apiNode1', 'apiNode2'],
        ctrlSpinning: false,
        yamlLines: [
          { cls: 'pl-yaml-line--del', txt: '- v2.ready: 0/4' },
          {
            cls: p >= 1 ? 'pl-yaml-line--add' : '',
            txt:
              p >= 2
                ? '+ v2.ready: 2/4  ✓'
                : p === 1
                  ? '+ v2.ready: 1/4'
                  : '  # 等待 Ready 回报...',
          },
        ],
      }),
    },
    {
      id: 'r-5',
      shortLabel: '替换余下',
      tag: '排空与重建',
      title: '对称排空剩余 v1，再下发新建 v2',
      description:
        '两台节点上的旧 v1 Pod（pod-b / pod-d）执行完全相同的两步生命周期：① 同时收到“排空 v1”信号优雅退出；② 排空后同时收到“启动 v2”信号，重建为 pod-b2 / pod-d2（Pod 不可变，并非原地升级）。',
      equation: 'Batch 2: 排空 pod-b / pod-d (v1) → 重建 pod-b2 / pod-d2 (v2)',
      eventLog: 'controller : Draining v1 batch, creating v2 replacements',
      totalDuration: 3.9,
      signals: [
        {
          id: 'sig-1',
          pathId: 'apiNode1',
          label: '排空 v1',
          color: 'var(--pl-coral)',
          startAt: 0.15,
          duration: 1.25,
          onArrivePhase: 1,
          arriveNote: 'Node-01 收到信号，pod-b 优雅排空',
        },
        {
          id: 'sig-2',
          pathId: 'apiNode2',
          label: '排空 v1',
          color: 'var(--pl-coral)',
          startAt: 0.3,
          duration: 1.25,
          onArrivePhase: 2,
          arriveNote: 'Node-02 收到信号，pod-d 优雅排空',
        },
        {
          id: 'sig-3',
          pathId: 'apiNode1',
          label: '启动 v2',
          color: 'var(--pl-amber)',
          startAt: 1.95,
          duration: 1.3,
          onArrivePhase: 3,
          arriveNote: 'Node-01 重建 pod-b2 (v2)',
        },
        {
          id: 'sig-4',
          pathId: 'apiNode2',
          label: '启动 v2',
          color: 'var(--pl-amber)',
          startAt: 2.1,
          duration: 1.3,
          onArrivePhase: 4,
          arriveNote: 'Node-02 重建 pod-d2 (v2)',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: 'v2',
        etcdReady: p >= 2 ? 2 : 4,
        rv: p >= 3 ? 'rv=3009' : 'rv=3008',
        diffText: p >= 3 ? '余下 2/4 重建中' : p >= 1 ? '旧 v1 排空中' : '2/4 v2 就绪',
        reconcilePhase: p <= 2 ? '排空旧版' : '启动新版',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          'running',
          'v2',
          'pod-a2',
          undefined,
          p >= 3 ? 'creating' : p >= 1 ? 'terminating' : 'running',
          p >= 3 ? 'v2' : 'v1',
          p >= 3 ? 'pod-b2' : 'pod-b',
          undefined,
          'running',
          'v2',
          'pod-c2',
          undefined,
          p >= 4 ? 'creating' : p >= 2 ? 'terminating' : 'running',
          p >= 4 ? 'v2' : 'v1',
          p >= 4 ? 'pod-d2' : 'pod-d'
        ),
        activeNodes: p === 0 ? ['api'] : ['api', 'node1', 'node2'],
        activePaths: ['apiNode1', 'apiNode2'],
        ctrlSpinning: false,
        yamlLines:
          p === 0
            ? [
                { cls: 'pl-yaml-line--del', txt: '- v1.active: 2 (pod-b, pod-d)' },
                { cls: '', txt: '  # 等待 排空 v1 抵达两台节点...' },
              ]
            : p === 1
              ? [
                  { cls: 'pl-yaml-line--del', txt: '- v1.active: 1 (pod-d)' },
                  { cls: 'pl-yaml-line--add', txt: '+ v1.draining: 1 (pod-b)' },
                ]
              : p === 2
                ? [
                    { cls: 'pl-yaml-line--del', txt: '- v1.active: 0' },
                    { cls: 'pl-yaml-line--add', txt: '+ v1.draining: 2 (pod-b, pod-d)' },
                  ]
                : p === 3
                  ? [
                      { cls: 'pl-yaml-line--del', txt: '- v1.draining: 1 (pod-d)' },
                      { cls: 'pl-yaml-line--add', txt: '+ v2.creating: 1 (pod-b2)' },
                    ]
                  : [
                      { cls: 'pl-yaml-line--del', txt: '- v1.draining: 0' },
                      { cls: 'pl-yaml-line--add', txt: '+ v2.creating: 2 (pod-b2, pod-d2)' },
                    ],
      }),
    },
    {
      id: 'r-6',
      shortLabel: '更新完成',
      tag: '全量切换',
      title: '全部 v2 回报抵达，滚动更新完成',
      description: '4/4 v2 就绪信号落盘 etcd 后，旧版本集合缩容至 0 并保留历史记录以便随时回滚。',
      equation: 'Ready: 4/4 app:v2  ✓',
      eventLog: 'deployment "web" rolled out (4/4 v2)',
      totalDuration: 3.9,
      signals: [
        {
          id: 'sig-1',
          pathId: 'apiNode1',
          label: 'v2 就绪',
          color: 'var(--pl-sage)',
          startAt: 0.2,
          duration: 1.65,
          reverse: true,
          onArrivePhase: 1,
          arriveNote: 'Node-01 全量 v2',
        },
        {
          id: 'sig-2',
          pathId: 'apiNode2',
          label: 'v2 就绪',
          color: 'var(--pl-sage)',
          startAt: 0.35,
          duration: 1.65,
          reverse: true,
          onArrivePhase: 1,
          arriveNote: 'Node-02 全量 v2',
        },
        {
          id: 'sig-3',
          pathId: 'apiEtcd',
          label: '4/4 v2',
          color: 'var(--pl-sage)',
          startAt: 2.15,
          duration: 1.3,
          onArrivePhase: 2,
          arriveNote: 'etcd 已记录 4/4 app:v2 完成！',
        },
      ],
      getSnapshot: (p) => ({
        etcdSpecReplicas: 4,
        etcdSpecVersion: 'v2',
        etcdReady: p >= 2 ? 4 : 2,
        rv: p >= 2 ? 'rv=3010' : 'rv=3009',
        diffText: p >= 2 ? '0 (v2 完成)' : '更新中',
        reconcilePhase: p >= 2 ? '已全量切换' : '更新存储',
        schedScore: [64, 66],
        unscheduledPods: [],
        pods: pods4(
          'running',
          'v2',
          'pod-a2',
          undefined,
          'running',
          'v2',
          'pod-b2',
          undefined,
          'running',
          'v2',
          'pod-c2',
          undefined,
          'running',
          'v2',
          'pod-d2'
        ),
        activeNodes: p < 2 ? ['api', 'node1', 'node2'] : ['api', 'etcd', 'ctrl', 'node1', 'node2'],
        activePaths: p < 2 ? ['apiNode1', 'apiNode2'] : ['apiEtcd'],
        ctrlSpinning: false,
        yamlLines: [
          { cls: '', txt: 'spec.replicas: 4 (app:v2)' },
          { cls: 'pl-yaml-line--del', txt: '- v2.ready: 2/4' },
          {
            cls: p >= 2 ? 'pl-yaml-line--add' : '',
            txt: p >= 2 ? '+ v2.ready: 4/4  ✓' : '  # 等待 4/4 v2 抵达 etcd...',
          },
        ],
      }),
    },
  ];
}

const POD_META: Record<PodStatus, { label: string; color: string; bg: string }> = {
  running: { label: 'Running', color: 'var(--pl-sage)', bg: 'var(--pl-sage-soft)' },
  pending: { label: 'Pending', color: 'var(--pl-amber)', bg: 'var(--pl-amber-soft)' },
  creating: { label: 'Creating', color: 'var(--pl-blue)', bg: 'var(--pl-blue-soft)' },
  crash: { label: 'OOMCrash', color: 'var(--pl-coral)', bg: 'var(--pl-coral-soft)' },
  terminating: { label: 'Draining', color: 'var(--pl-coral)', bg: 'var(--pl-coral-soft)' },
  absent: { label: 'Empty', color: 'var(--pl-ink-faint)', bg: 'transparent' },
};

function PodSlot({ pod, x, y }: { pod: PodState; x: number; y: number }) {
  const m = POD_META[pod.status];
  if (pod.status === 'absent') {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <rect
          width={106}
          height={92}
          rx={8}
          fill="var(--pl-surface-soft)"
          stroke="var(--pl-border-strong)"
          strokeDasharray="3 4"
        />
        <text
          x={53}
          y={49}
          textAnchor="middle"
          fill="var(--pl-ink-faint)"
          fontSize={9.2}
          fontFamily="var(--pl-font-mono)"
        >
          空闲槽位
        </text>
      </g>
    );
  }
  const highlight = pod.status !== 'running';
  return (
    <g transform={`translate(${x}, ${y})`} style={{ transition: 'opacity 280ms ease' }}>
      <rect
        width={106}
        height={92}
        rx={8}
        fill={highlight ? m.bg : 'var(--pl-surface)'}
        stroke={highlight ? m.color : 'var(--pl-border)'}
        strokeWidth={highlight ? 1.25 : 1}
        strokeOpacity={highlight ? 0.8 : 1}
      />
      <circle cx={15} cy={19} r={3.2} fill={m.color} />
      <text
        x={24}
        y={22.5}
        fill={m.color}
        fontSize={8.8}
        fontWeight={680}
        fontFamily="var(--pl-font-mono)"
      >
        {m.label}
      </text>
      <text
        x={11}
        y={49}
        fill="var(--pl-ink)"
        fontSize={11.5}
        fontWeight={680}
        fontFamily="var(--pl-font-mono)"
      >
        {pod.id}
      </text>
      <rect
        x={11}
        y={62}
        width={30}
        height={17}
        rx={4}
        fill={pod.version === 'v2' ? 'var(--pl-violet-soft)' : 'var(--pl-surface-muted)'}
      />
      <text
        x={26}
        y={73.5}
        textAnchor="middle"
        fill={pod.version === 'v2' ? 'var(--pl-violet)' : 'var(--pl-ink-secondary)'}
        fontSize={9}
        fontWeight={680}
        fontFamily="var(--pl-font-mono)"
      >
        {pod.version}
      </text>
      <text
        x={95}
        y={73.5}
        textAnchor="end"
        fill={pod.bound ? 'var(--pl-violet)' : 'var(--pl-ink-faint)'}
        fontSize={8.2}
        fontWeight={pod.bound ? 660 : 400}
        fontFamily="var(--pl-font-mono)"
      >
        {pod.bound ?? ':8080'}
      </text>
    </g>
  );
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function ReconcileLoopStudio() {
  const [scenario, setScenario] = useState<ScenarioId>('scale');
  const [step, setStep] = useState(2); // 默认停留在最直观的 Step 03 (WATCH & DIFF)
  const [subPhase, setSubPhase] = useState(0);
  const [phaseNote, setPhaseNote] = useState('信号发出前：etcd 与节点尚未变化');
  const [progress, setProgress] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(0.75);
  const [inspectorTab, setInspectorTab] = useState('story');
  const prefersReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const speedRef = useRef<PlaybackSpeed>(speed);

  const frames = useMemo(() => buildScenario(scenario), [scenario]);
  const frame = frames[step] ?? frames[0];
  const keyframes: KeyframeItem[] = useMemo(
    () => frames.map((f) => ({ id: f.id, shortLabel: f.shortLabel, title: f.title })),
    [frames]
  );

  const maxPhase = useMemo(
    () => Math.max(0, ...frame.signals.map((s) => s.onArrivePhase)),
    [frame]
  );
  const effectiveSubPhase = prefersReduced ? maxPhase : subPhase;
  const effectiveProgress = prefersReduced ? 1 : progress;
  const effectivePhaseNote = prefersReduced ? '已抵达并执行' : phaseNote;

  const snap = frame.getSnapshot(effectiveSubPhase);
  const runningCount = snap.pods.filter((p) => p.status === 'running').length;

  const resetFrameTelemetry = useCallback(() => {
    setSubPhase(0);
    setProgress(0);
    setPhaseNote('信号发射中（目标节点尚未发生变更）');
  }, []);

  const goToStep = useCallback(
    (nextStep: number, replay = false) => {
      resetFrameTelemetry();
      setStep(nextStep);
      if (replay) setReplayNonce((n) => n + 1);
    },
    [resetFrameTelemetry]
  );

  const selectScenario = useCallback(
    (next: ScenarioId, play = false, replay = false) => {
      resetFrameTelemetry();
      setScenario(next);
      setStep(0);
      setIsPlaying(play);
      if (replay) setReplayNonce((n) => n + 1);
    },
    [resetFrameTelemetry]
  );

  const advanceAfterStep = useCallback(() => {
    setStep((prev) => {
      if (prev < frames.length - 1) {
        resetFrameTelemetry();
        return prev + 1;
      }
      setIsPlaying(false);
      return prev;
    });
  }, [frames.length, resetFrameTelemetry]);

  // 真正的因果时间轴：每帧严格从 subPhase = 0 启动，信号到达目标节点那一刻才触发状态变更！
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    tlRef.current?.kill();

    if (prefersReduced) {
      return;
    }

    const proxy = { p: 0 };
    const tl = gsap.timeline({
      onUpdate: () => setProgress(proxy.p),
      onComplete: () => {
        if (isPlaying) {
          advanceAfterStep();
        }
      },
    });

    tl.timeScale(Math.max(0.25, speedRef.current));

    const dwellAfter = isPlaying ? 1.5 : 0.2;
    const total = frame.totalDuration + dwellAfter;

    // 进度条追踪整帧时长
    tl.to(proxy, { p: 1, duration: total, ease: 'none' }, 0);

    frame.signals.forEach((sig) => {
      const el = svg.querySelector<SVGGElement>(`#${sig.id}`);
      const path = svg.querySelector<SVGPathElement>(`#path-${sig.pathId}`);
      if (!el || !path) return;

      gsap.set(el, { opacity: 0 });
      tl.fromTo(
        el,
        { opacity: 0 },
        {
          motionPath: {
            path,
            align: path,
            alignOrigin: [0.5, 0.5],
            start: sig.reverse ? 1 : 0,
            end: sig.reverse ? 0 : 1,
          },
          duration: sig.duration,
          ease: 'power1.inOut',
        },
        sig.startAt
      )
        .to(el, { opacity: 1, duration: 0.16 }, sig.startAt)
        .to(el, { opacity: 0, duration: 0.18 }, sig.startAt + sig.duration - 0.18)
        .call(
          () => {
            setSubPhase((cur) => Math.max(cur, sig.onArrivePhase));
            setPhaseNote(sig.arriveNote);
          },
          [],
          sig.startAt + sig.duration
        );
    });

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [frame, replayNonce, isPlaying, advanceAfterStep, prefersReduced]);

  // 实时调节倍速时不重置当前帧因果进度！
  useEffect(() => {
    speedRef.current = speed;
    tlRef.current?.timeScale(Math.max(0.25, speed));
  }, [speed]);

  const isActive = (id: string) => snap.activeNodes.includes(id);
  const isPathActive = (id: string) => snap.activePaths.includes(id);

  const pillTone =
    scenario === 'heal' && step < 3 ? 'coral' : snap.diffText.startsWith('0') ? 'sage' : 'blue';

  return (
    <div className="pl-studio">
      <StudioTopBar
        lessonLabel="01 · 声明式调谐循环"
        backHref={withBase('/kubernetes/')}
        backLabel="Kubernetes"
        totalSteps={frames.length}
        currentStep={step}
        onStepJump={(idx) => goToStep(idx)}
        rightSlot={
          <>
            <span className="pl-chip">{speed}x</span>
            <button
              type="button"
              className="pl-btn"
              style={{ height: 30, padding: '0 10px', fontSize: 12 }}
              onClick={() => {
                setSpeed(0.75);
                selectScenario('scale', false, true);
              }}
            >
              <RotateCcw size={12} />
              重置
            </button>
          </>
        }
      />

      <div className="pl-studio-grid">
        <section className="pl-canvas-card" aria-label="Kubernetes 调谐循环画布">
          <div className="pl-canvas-hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pl-status-pill" data-tone={pillTone}>
                <span className="pl-status-dot" />
                {snap.reconcilePhase} · {snap.diffText}
              </span>
              <span
                style={{
                  fontFamily: 'var(--pl-font-mono)',
                  fontSize: 11,
                  color: 'var(--pl-ink-muted)',
                }}
              >
                {effectivePhaseNote}
              </span>
            </div>

            {/* 场景切换 + 模拟宕机统一收口在画布顶部 HUD（底部 Dock 纯粹做播放控制！） */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className="pl-seg" role="group" aria-label="选择演示场景">
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={scenario === 'scale'}
                  onClick={() => selectScenario('scale')}
                >
                  扩容 2→4
                </button>
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={scenario === 'heal'}
                  onClick={() => selectScenario('heal')}
                >
                  宕机自愈
                </button>
                <button
                  type="button"
                  className="pl-seg-btn"
                  data-active={scenario === 'rollout'}
                  onClick={() => selectScenario('rollout')}
                >
                  滚动更新
                </button>
              </div>
              <button
                type="button"
                className="pl-btn pl-btn--danger-ghost"
                style={{ height: 32, padding: '0 11px', fontSize: 12 }}
                onClick={() => selectScenario('heal', true, true)}
              >
                <Flame size={13} />
                模拟宕机
              </button>
            </div>
          </div>

          <div className="pl-canvas-body" style={{ alignItems: 'flex-start', paddingTop: 22 }}>
            <svg
              ref={svgRef}
              className="pl-canvas-svg"
              viewBox="0 0 960 456"
              preserveAspectRatio="xMidYMin meet"
              role="img"
              aria-label="Kubernetes 调谐循环交互矢量图"
            >
              <defs>
                <filter id="pl-card-shadow" x="-12%" y="-14%" width="124%" height="136%">
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation="4"
                    floodColor="#0f172a"
                    floodOpacity="0.06"
                  />
                </filter>
                <filter id="pl-pkt-shadow" x="-30%" y="-40%" width="160%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="3"
                    stdDeviation="4"
                    floodColor="#0f172a"
                    floodOpacity="0.16"
                  />
                </filter>
              </defs>

              <rect
                x={196}
                y={22}
                width={412}
                height={412}
                rx={12}
                fill="var(--pl-svg-zone-bg)"
                stroke="var(--pl-svg-zone-border)"
                strokeWidth={1}
              />
              <text
                x={214}
                y={40}
                fill="var(--pl-ink-muted)"
                fontSize={10.5}
                fontWeight={600}
                fontFamily="var(--pl-font-sans)"
              >
                控制平面
              </text>

              <rect
                x={644}
                y={22}
                width={294}
                height={412}
                rx={12}
                fill="var(--pl-svg-zone-bg)"
                stroke="var(--pl-svg-zone-border)"
                strokeWidth={1}
              />
              <text
                x={662}
                y={40}
                fill="var(--pl-ink-muted)"
                fontSize={10.5}
                fontWeight={600}
                fontFamily="var(--pl-font-sans)"
              >
                工作节点
              </text>

              {Object.entries(PATHS).map(([key, d]) => {
                const active = isPathActive(key);
                return (
                  <path
                    key={key}
                    id={`path-${key}`}
                    d={d}
                    fill="none"
                    stroke={active ? 'var(--pl-blue)' : 'var(--pl-svg-line-idle)'}
                    strokeWidth={active ? 1.85 : 1.05}
                    strokeDasharray={active ? '5 6' : undefined}
                    className={active ? 'vc-animated-dash' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}

              <ArchNode
                x={24}
                y={180}
                width={138}
                height={92}
                badge="命令行"
                title="kubectl"
                subtitle="声明式提交 YAML"
                accent="control"
                active={isActive('kubectl')}
                dimmed={!isActive('kubectl') && step !== 0}
              >
                <text
                  x={13}
                  y={76}
                  fill="var(--pl-ink-secondary)"
                  fontSize={9.1}
                  fontFamily="var(--pl-font-mono)"
                >
                  {scenario === 'rollout' ? 'set image v2' : 'replicas: 4'}
                </text>
              </ArchNode>

              <ArchNode
                x={216}
                y={176}
                width={152}
                height={102}
                badge="接口中枢"
                title="kube-apiserver"
                subtitle="统一入口 · Watch"
                accent="control"
                active={isActive('api')}
                statusColor="var(--pl-sage)"
                pulse={isActive('api')}
              >
                <rect
                  x={13}
                  y={68}
                  width={126}
                  height={21}
                  rx={6}
                  fill={isActive('api') ? 'var(--pl-blue-soft)' : 'var(--pl-surface-muted)'}
                />
                <text
                  x={76}
                  y={81.8}
                  textAnchor="middle"
                  fill={isActive('api') ? 'var(--pl-blue)' : 'var(--pl-ink-secondary)'}
                  fontSize={9}
                  fontWeight={640}
                  fontFamily="var(--pl-font-mono)"
                >
                  REST + List/Watch
                </text>
              </ArchNode>

              {/* 控制平面内的“待调度队列”：Pod 创建后先以 Pending 停在此处，直到 kubelet 收到绑定同步信号才出现在工作节点！ */}
              <g transform="translate(216, 306)">
                <rect
                  width={152}
                  height={112}
                  rx={10}
                  fill="var(--pl-surface)"
                  stroke={
                    isActive('queue')
                      ? snap.unscheduledPods.some((q) => q.bound)
                        ? 'var(--pl-violet)'
                        : 'var(--pl-amber)'
                      : 'var(--pl-border)'
                  }
                  strokeWidth={isActive('queue') ? 1.35 : 1}
                  strokeDasharray={snap.unscheduledPods.length === 0 ? '4 4' : undefined}
                />
                <text x={12} y={20} fill="var(--pl-ink)" fontSize={10.8} fontWeight={660}>
                  待调度队列
                </text>
                <text
                  x={140}
                  y={20}
                  textAnchor="end"
                  fill={snap.unscheduledPods.length > 0 ? 'var(--pl-amber)' : 'var(--pl-ink-faint)'}
                  fontSize={9}
                  fontWeight={640}
                  fontFamily="var(--pl-font-mono)"
                >
                  {snap.unscheduledPods.length} 个
                </text>
                <text
                  x={12}
                  y={33}
                  fill="var(--pl-ink-muted)"
                  fontSize={8.4}
                  fontFamily="var(--pl-font-mono)"
                >
                  {snap.unscheduledPods.some((q) => q.bound)
                    ? '已绑定，待节点同步'
                    : 'nodeName: <未绑定>'}
                </text>
                {snap.unscheduledPods.length === 0 ? (
                  <text
                    x={76}
                    y={73}
                    textAnchor="middle"
                    fill="var(--pl-ink-faint)"
                    fontSize={9.2}
                    fontFamily="var(--pl-font-mono)"
                  >
                    暂无待调度 Pod
                  </text>
                ) : (
                  snap.unscheduledPods.map((q, idx) => {
                    const hasBound = Boolean(q.bound);
                    const tone = hasBound ? 'var(--pl-violet)' : 'var(--pl-amber)';
                    const bg = hasBound ? 'var(--pl-violet-soft)' : 'var(--pl-amber-soft)';
                    const border = hasBound ? 'var(--pl-violet-border)' : 'var(--pl-amber-border)';
                    return (
                      <g key={q.id} transform={`translate(10, ${44 + idx * 31})`}>
                        <rect
                          width={132}
                          height={25}
                          rx={6}
                          fill={bg}
                          stroke={border}
                          strokeWidth={1}
                        />
                        <circle cx={11} cy={12.5} r={2.8} fill={tone} />
                        <text
                          x={19}
                          y={16}
                          fill="var(--pl-ink)"
                          fontSize={9.6}
                          fontWeight={660}
                          fontFamily="var(--pl-font-mono)"
                        >
                          {q.id}
                        </text>
                        <text
                          x={123}
                          y={15.8}
                          textAnchor="end"
                          fill={tone}
                          fontSize={8.4}
                          fontWeight={660}
                          fontFamily="var(--pl-font-mono)"
                        >
                          {q.bound ?? 'Pending'}
                        </text>
                      </g>
                    );
                  })
                )}
              </g>

              <ArchNode
                x={420}
                y={52}
                width={168}
                height={94}
                badge="状态存储"
                title="etcd"
                subtitle="唯一事实源 (KV)"
                accent="compute"
                active={isActive('etcd')}
                dimmed={!isActive('etcd') && step > 1}
              >
                <text
                  x={13}
                  y={76}
                  fill="var(--pl-ink-secondary)"
                  fontSize={9.1}
                  fontFamily="var(--pl-font-mono)"
                >
                  spec:{snap.etcdSpecReplicas}({snap.etcdSpecVersion}) · ready:{snap.etcdReady}
                </text>
              </ArchNode>

              {/* 修复后的 Controller 卡片：外层负责 translate，内层 circle 独立原地旋转，绝不飘位！ */}
              <ArchNode
                x={420}
                y={188}
                width={168}
                height={102}
                badge="调谐循环"
                title="控制器"
                subtitle="对比期望与现状"
                accent="warn"
                active={isActive('ctrl')}
                dimmed={!isActive('ctrl')}
              >
                <g transform="translate(144, 30)">
                  <circle
                    cx={0}
                    cy={0}
                    r={8.5}
                    fill="none"
                    stroke={snap.ctrlSpinning ? 'var(--pl-amber)' : 'var(--pl-svg-line-idle)'}
                    strokeWidth={1.7}
                    strokeDasharray="16 8"
                    strokeLinecap="round"
                    className={snap.ctrlSpinning ? 'vc-spin-slow' : undefined}
                  />
                </g>
                <rect
                  x={13}
                  y={68}
                  width={142}
                  height={21}
                  rx={6}
                  fill={isActive('ctrl') ? 'var(--pl-amber-soft)' : 'var(--pl-surface-muted)'}
                />
                <text
                  x={84}
                  y={81.8}
                  textAnchor="middle"
                  fill={isActive('ctrl') ? 'var(--pl-amber)' : 'var(--pl-ink-secondary)'}
                  fontSize={9.1}
                  fontWeight={650}
                  fontFamily="var(--pl-font-mono)"
                >
                  差值：{snap.diffText}
                </text>
              </ArchNode>

              <ArchNode
                x={420}
                y={326}
                width={168}
                height={92}
                badge="调度绑定"
                title="调度器"
                subtitle="过滤与节点打分"
                accent="compute"
                active={isActive('sched')}
                dimmed={!isActive('sched')}
              >
                <g transform="translate(13, 64)">
                  <text
                    x={0}
                    y={8}
                    fill="var(--pl-ink-muted)"
                    fontSize={8.5}
                    fontFamily="var(--pl-font-mono)"
                  >
                    N1
                  </text>
                  <rect
                    x={18}
                    y={1.5}
                    width={96}
                    height={5.5}
                    rx={3}
                    fill="var(--pl-surface-muted)"
                  />
                  <rect
                    x={18}
                    y={1.5}
                    width={(96 * snap.schedScore[0]) / 100}
                    height={5.5}
                    rx={3}
                    fill={isActive('sched') ? 'var(--pl-blue)' : 'var(--pl-ink-faint)'}
                    style={{ transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <text
                    x={121}
                    y={8}
                    fill="var(--pl-ink-secondary)"
                    fontSize={8.5}
                    fontFamily="var(--pl-font-mono)"
                  >
                    {snap.schedScore[0]}
                  </text>
                </g>
                <g transform="translate(13, 76)">
                  <text
                    x={0}
                    y={8}
                    fill="var(--pl-ink-muted)"
                    fontSize={8.5}
                    fontFamily="var(--pl-font-mono)"
                  >
                    N2
                  </text>
                  <rect
                    x={18}
                    y={1.5}
                    width={96}
                    height={5.5}
                    rx={3}
                    fill="var(--pl-surface-muted)"
                  />
                  <rect
                    x={18}
                    y={1.5}
                    width={(96 * snap.schedScore[1]) / 100}
                    height={5.5}
                    rx={3}
                    fill={isActive('sched') ? 'var(--pl-sage)' : 'var(--pl-ink-faint)'}
                    style={{ transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <text
                    x={121}
                    y={8}
                    fill="var(--pl-ink-secondary)"
                    fontSize={8.5}
                    fontFamily="var(--pl-font-mono)"
                  >
                    {snap.schedScore[1]}
                  </text>
                </g>
              </ArchNode>

              <g transform="translate(664, 52)">
                <rect
                  width={254}
                  height={174}
                  rx={10}
                  fill="var(--pl-surface)"
                  stroke={isActive('node1') ? 'var(--pl-sage)' : 'var(--pl-border-strong)'}
                  strokeWidth={isActive('node1') ? 1.4 : 1}
                  filter="url(#pl-card-shadow)"
                />
                <text x={16} y={26} fill="var(--pl-ink)" fontSize={12.5} fontWeight={660}>
                  Node-01
                </text>
                <circle cx={189} cy={22} r={2.8} fill="var(--pl-sage)" />
                <text
                  x={196}
                  y={25.5}
                  fill="var(--pl-ink-muted)"
                  fontSize={9.2}
                  fontFamily="var(--pl-font-mono)"
                >
                  kubelet
                </text>
                <PodSlot pod={snap.pods[0]} x={14} y={62} />
                <PodSlot pod={snap.pods[1]} x={134} y={62} />
              </g>

              <g transform="translate(664, 244)">
                <rect
                  width={254}
                  height={174}
                  rx={10}
                  fill="var(--pl-surface)"
                  stroke={isActive('node2') ? 'var(--pl-sage)' : 'var(--pl-border-strong)'}
                  strokeWidth={isActive('node2') ? 1.4 : 1}
                  filter="url(#pl-card-shadow)"
                />
                <text x={16} y={26} fill="var(--pl-ink)" fontSize={12.5} fontWeight={660}>
                  Node-02
                </text>
                <circle cx={189} cy={22} r={2.8} fill="var(--pl-sage)" />
                <text
                  x={196}
                  y={25.5}
                  fill="var(--pl-ink-muted)"
                  fontSize={9.2}
                  fontFamily="var(--pl-font-mono)"
                >
                  kubelet
                </text>
                <PodSlot pod={snap.pods[2]} x={14} y={62} />
                <PodSlot pod={snap.pods[3]} x={134} y={62} />
              </g>

              {/* 因果信号包 */}
              <g key={`${scenario}-${step}-${replayNonce}`}>
                {frame.signals.map((sig) => (
                  <g
                    id={sig.id}
                    key={sig.id}
                    filter="url(#pl-pkt-shadow)"
                    style={{ opacity: 0, pointerEvents: 'none' }}
                  >
                    <rect
                      x={-32}
                      y={-11.5}
                      width={64}
                      height={23}
                      rx={11.5}
                      fill="var(--pl-surface)"
                      stroke={sig.color}
                      strokeWidth={1.45}
                    />
                    <text
                      x={0}
                      y={3.4}
                      textAnchor="middle"
                      fill={sig.color}
                      fontSize={8.8}
                      fontWeight={700}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {sig.label}
                    </text>
                  </g>
                ))}
              </g>
            </svg>

            <FloatingLens
              title="实时配置对比"
              badge={<span className="pl-yaml-badge">{snap.rv}</span>}
              subtitle="拖动移动 · 右上角缩放 · 双击复位"
              ariaLabel="实时配置对比"
              defaultWidth={324}
            >
              {snap.yamlLines.map((l, i) => (
                <div key={i} className={`pl-yaml-line ${l.cls}`}>
                  {l.txt}
                </div>
              ))}
            </FloatingLens>
          </div>
        </section>

        <InspectorSheet
          tabs={[
            { id: 'story', label: '讲解' },
            { id: 'diff', label: '配置对比' },
            { id: 'events', label: '事件流' },
          ]}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          primaryCtaLabel={
            step < frames.length - 1 ? `继续第 ${step + 2} 步` : '前往第 02 课：Service 数据面'
          }
          onPrimaryCta={() => {
            if (step < frames.length - 1) goToStep(step + 1);
            else window.location.href = withBase('/kubernetes/02-service-traffic/');
          }}
        >
          {inspectorTab === 'story' && (
            <>
              <div>
                <div className="pl-step-eyebrow">
                  第 {step + 1} / {frames.length} 步 · {frame.tag}
                </div>
                <h2 className="pl-inspector-title">{frame.title}</h2>
                <p className="pl-inspector-desc">{frame.description}</p>
              </div>

              <div className="pl-telemetry-strip">
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">期望副本</div>
                  <div className="pl-tel-val" style={{ color: 'var(--pl-blue)' }}>
                    {snap.etcdSpecReplicas}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">已就绪</div>
                  <div
                    className="pl-tel-val"
                    style={{
                      color:
                        snap.etcdReady === snap.etcdSpecReplicas
                          ? 'var(--pl-sage)'
                          : 'var(--pl-amber)',
                    }}
                  >
                    {snap.etcdReady} / {snap.etcdSpecReplicas}
                  </div>
                </div>
                <div className="pl-tel-cell">
                  <div className="pl-tel-label">运行中</div>
                  <div className="pl-tel-val">{runningCount}</div>
                </div>
              </div>

              <div className="pl-formula-card">{frame.equation}</div>

              <QuickQuiz
                quiz={{
                  id: 'k8s-etcd-quiz',
                  question: 'Controller 会直接连 etcd 读取期望副本数吗？',
                  options: ['会，直接读 KV', '不会，经 apiserver'],
                  correctIndex: 1,
                  explanation:
                    '整个集群只有 kube-apiserver 直接读写 etcd，其余组件全部通过 Watch API 协作。',
                }}
              />
            </>
          )}

          {inspectorTab === 'diff' && (
            <>
              <div>
                <div className="pl-step-eyebrow">当前资源配置</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  Deployment / web
                </h2>
                <p className="pl-inspector-desc" style={{ fontSize: 13 }}>
                  每推进一帧，这里严格在信号抵达 <code>etcd</code> 后才反映最新的声明与状态差异：
                </p>
              </div>
              <div className="pl-yaml-block">
                <div className="pl-yaml-line">apiVersion: apps/v1</div>
                <div className="pl-yaml-line">kind: Deployment</div>
                <div className="pl-yaml-line">metadata:</div>
                <div className="pl-yaml-line"> name: web</div>
                <div className="pl-yaml-line">
                  {' '}
                  resourceVersion: &quot;{snap.rv.replace('rv=', '')}&quot;
                </div>
                {snap.yamlLines.map((l, i) => (
                  <div key={i} className={`pl-yaml-line ${l.cls}`}>
                    {l.txt}
                  </div>
                ))}
              </div>
            </>
          )}

          {inspectorTab === 'events' && (
            <>
              <div>
                <div className="pl-step-eyebrow">事件记录</div>
                <h2 className="pl-inspector-title" style={{ fontSize: 17 }}>
                  关键事件追踪
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {frames.map((f, idx) => (
                  <button
                    key={f.id}
                    type="button"
                    className="pl-event-item"
                    data-active={idx === step}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => goToStep(idx)}
                  >
                    <span
                      style={{
                        color: idx === step ? 'var(--pl-blue)' : 'var(--pl-ink-faint)',
                        fontWeight: 700,
                      }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      style={{ color: idx === step ? 'var(--pl-ink)' : 'var(--pl-ink-secondary)' }}
                    >
                      {f.eventLog}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </InspectorSheet>
      </div>

      {/* 纯净的底部关键帧控制坞（不含“模拟宕机”等业务按钮！） */}
      <TimelineDock
        keyframes={keyframes}
        currentStep={step}
        onStepChange={(idx) => goToStep(idx, true)}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        speed={speed}
        onSpeedChange={setSpeed}
        externalProgress={effectiveProgress}
        onReplayStep={() => {
          resetFrameTelemetry();
          setReplayNonce((n) => n + 1);
        }}
      />
    </div>
  );
}
