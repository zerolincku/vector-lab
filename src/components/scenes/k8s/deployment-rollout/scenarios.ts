export type RolloutMode = 'rollout' | 'rollback' | 'stuck';

export interface RsPodSlot {
  id: string;
  version: 'v1' | 'v2';
  state: 'ready' | 'creating' | 'draining' | 'failed';
}

export interface RolloutDiffLine {
  cls: '' | 'pl-yaml-line--del' | 'pl-yaml-line--add';
  txt: string;
}

export interface RolloutFrame {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  formula: string;
  oldReady: number;
  oldDraining: number;
  newReady: number;
  newCreating: number;
  newFailed: number;
  /** 活跃副本数（不含已在退场排空中的旧 Pod），严格满足 activeTotal <= maxTotal */
  activeTotal: number;
  oldSlots: RsPodSlot[];
  newSlots: RsPodSlot[];
  statusText: string;
  tone: 'blue' | 'sage' | 'amber' | 'coral';
  revision: number;
  note: string;
  yamlLines: RolloutDiffLine[];
}

export const TOTAL_REPLICAS = 4;

export const ROLLOUT_MODE_LABELS: Record<RolloutMode, string> = {
  rollout: '滚动更新 v1 → v2',
  rollback: '一键回滚 v2 → v1',
  stuck: '新版故障保护',
};

function makeSlots(
  prefix: string,
  version: 'v1' | 'v2',
  ready: number,
  creating = 0,
  draining = 0,
  failed = 0
): RsPodSlot[] {
  const slots: RsPodSlot[] = [];
  for (let i = 0; i < ready; i++) {
    slots.push({ id: `${prefix}-${i + 1}`, version, state: 'ready' });
  }
  for (let i = 0; i < creating; i++) {
    slots.push({ id: `${prefix}-n${i + 1}`, version, state: 'creating' });
  }
  for (let i = 0; i < draining; i++) {
    slots.push({ id: `${prefix}-d${i + 1}`, version, state: 'draining' });
  }
  for (let i = 0; i < failed; i++) {
    slots.push({ id: `${prefix}-f${i + 1}`, version, state: 'failed' });
  }
  return slots;
}

export function buildRolloutFrames(
  mode: RolloutMode,
  maxSurge: number,
  maxUnavailable: number
): RolloutFrame[] {
  const minAvailable = Math.max(0, TOTAL_REPLICAS - maxUnavailable);
  const maxTotal = TOTAL_REPLICAS + maxSurge;

  if (mode === 'stuck') {
    const canDrop = Math.min(TOTAL_REPLICAS, maxUnavailable);
    const keepOld = TOTAL_REPLICAS - canDrop;
    const newSpawn = Math.min(TOTAL_REPLICAS, Math.max(1, maxSurge + canDrop));
    const activeTotal = keepOld + newSpawn;

    return [
      {
        id: 'st-1',
        shortLabel: '触发更新',
        tag: '新建版本集',
        title: '发布存在启动缺陷的 v2 镜像',
        description: `目标 ${TOTAL_REPLICAS} 个副本：最少保留 ${minAvailable} 个可用（maxUnavailable=${maxUnavailable}），最多活跃 ${maxTotal} 个（maxSurge=${maxSurge}）。控制器先新建 ReplicaSet v2。`,
        formula: `约束：就绪 ≥ ${minAvailable} · 活跃 ≤ ${maxTotal}`,
        oldReady: TOTAL_REPLICAS,
        oldDraining: 0,
        newReady: 0,
        newCreating: 0,
        newFailed: 0,
        activeTotal: TOTAL_REPLICAS,
        oldSlots: makeSlots('v1', 'v1', TOTAL_REPLICAS),
        newSlots: [],
        statusText: '准备灰度 v2',
        tone: 'blue',
        revision: 2,
        note: 'Deployment 保持 v1 全量接流，创建 ReplicaSet v2',
        yamlLines: [
          { cls: '', txt: `strategy: maxSurge=${maxSurge}, maxUnavailable=${maxUnavailable}` },
          { cls: '', txt: `  ReplicaSet(v1): ready=${TOTAL_REPLICAS}` },
          { cls: 'pl-yaml-line--add', txt: '+ ReplicaSet(v2): ready=0 (新建待灰度)' },
        ],
      },
      {
        id: 'st-2',
        shortLabel: '新版失败',
        tag: '护盘暂停',
        title: 'v2 就绪探针一直失败，更新立刻停住',
        description: `新起的 ${newSpawn} 个 v2 Pod 没通过第 04 节的 Readiness 探针（就绪数 = 0）。控制器不敢继续关掉旧版 v1，因为再关就会跌破保底线 ${minAvailable}，线上服务得以保住。`,
        formula: `就绪(v1)=${keepOld} ≥ 下限 ${minAvailable} · 活跃=${activeTotal} ≤ 上限 ${maxTotal}`,
        oldReady: keepOld,
        oldDraining: canDrop,
        newReady: 0,
        newCreating: 0,
        newFailed: newSpawn,
        activeTotal,
        oldSlots: makeSlots('v1', 'v1', keepOld, 0, canDrop),
        newSlots: makeSlots('v2', 'v2', 0, 0, 0, newSpawn),
        statusText: '新版未就绪 · 已护盘',
        tone: 'coral',
        revision: 2,
        note: `v2 未通过探针，停止缩容 v1（在线仍保底 ${keepOld} 个）`,
        yamlLines: [
          { cls: '', txt: `strategy: maxSurge=${maxSurge}, maxUnavailable=${maxUnavailable}` },
          { cls: 'pl-yaml-line--del', txt: `! ReplicaSet(v2): 0/${newSpawn} 就绪 (探针失败)` },
          { cls: 'pl-yaml-line--add', txt: `+ ReplicaSet(v1): 保底 ${keepOld} 个在线` },
        ],
      },
      {
        id: 'st-3',
        shortLabel: '秒级回滚',
        tag: '恢复稳态',
        title: '执行 rollout undo，立刻切回历史 v1',
        description:
          '因为旧版 ReplicaSet v1 模板从未删掉，只需把指针指回 revision 1，故障 v2 缩容到 0，v1 恢复满编 4/4。',
        formula: 'kubectl rollout undo → 复用历史 ReplicaSet v1',
        oldReady: TOTAL_REPLICAS,
        oldDraining: 0,
        newReady: 0,
        newCreating: 0,
        newFailed: 0,
        activeTotal: TOTAL_REPLICAS,
        oldSlots: makeSlots('v1', 'v1', TOTAL_REPLICAS),
        newSlots: [],
        statusText: '已回滚至 v1',
        tone: 'sage',
        revision: 3,
        note: '故障 ReplicaSet v2 已清零，业务全量稳定在 v1',
        yamlLines: [
          { cls: 'pl-yaml-line--del', txt: '- ReplicaSet(v2): 缩容至 0 (已回滚)' },
          {
            cls: 'pl-yaml-line--add',
            txt: `+ ReplicaSet(v1): ready=${TOTAL_REPLICAS}/${TOTAL_REPLICAS}`,
          },
        ],
      },
    ];
  }

  const fromV: 'v1' | 'v2' = mode === 'rollback' ? 'v2' : 'v1';
  const toV: 'v1' | 'v2' = mode === 'rollback' ? 'v1' : 'v2';

  const frames: RolloutFrame[] = [
    {
      id: `${mode}-0`,
      shortLabel: '基线稳态',
      tag: '初始版本',
      title:
        mode === 'rollback'
          ? '全量运行 v2，旧版 v1 模板仍保留（0 副本）'
          : `全量运行 ${fromV}，准备滚动切换到 ${toV}`,
      description: `记住两个大白话参数：maxSurge=${maxSurge}（换版本时最多多开 ${maxSurge} 个，总数封顶 ${maxTotal}）；maxUnavailable=${maxUnavailable}（最多先停 ${maxUnavailable} 个，至少保底 ${minAvailable} 个能接待请求）。`,
      formula: `保底可用 = ${TOTAL_REPLICAS} − ${maxUnavailable} = ${minAvailable} · 活跃上限 = ${TOTAL_REPLICAS} + ${maxSurge} = ${maxTotal}`,
      oldReady: TOTAL_REPLICAS,
      oldDraining: 0,
      newReady: 0,
      newCreating: 0,
      newFailed: 0,
      activeTotal: TOTAL_REPLICAS,
      oldSlots: makeSlots(fromV, fromV, TOTAL_REPLICAS),
      newSlots: [],
      statusText: `稳态 4/4 ${fromV}`,
      tone: 'blue',
      revision: mode === 'rollback' ? 2 : 1,
      note: `旧 ReplicaSet(${fromV}) 持有 4 个就绪副本`,
      yamlLines: [
        { cls: '', txt: `strategy: maxSurge=${maxSurge}, maxUnavailable=${maxUnavailable}` },
        { cls: '', txt: `  ReplicaSet(${fromV}): ready=${TOTAL_REPLICAS}` },
        {
          cls: '',
          txt: `  ReplicaSet(${toV}): ready=0 (${mode === 'rollback' ? '历史保留' : '待创建'})`,
        },
      ],
    },
  ];

  // 严格遵循 Kubernetes Deployment 控制器两步因果节奏：先在窗口内缩旧扩新 → 等新版通过探针变就绪
  let oldReady = TOTAL_REPLICAS;
  let newReady = 0;
  let wave = 1;

  while (newReady < TOTAL_REPLICAS && wave <= 8) {
    const canDropOld = Math.min(oldReady, Math.max(0, oldReady + newReady - minAvailable));
    const oldAfterDrop = oldReady - canDropOld;
    const canAddNew = Math.min(
      TOTAL_REPLICAS - newReady,
      Math.max(0, maxTotal - (oldAfterDrop + newReady))
    );

    if (canAddNew === 0 && canDropOld === 0) break;

    const activeTotal = oldAfterDrop + newReady + canAddNew;
    const totalReadyNow = oldAfterDrop + newReady;

    frames.push({
      id: `${mode}-w${wave}-start`,
      shortLabel: `第${wave}批切换`,
      tag: `窗口 ${wave} · 发起`,
      title: `第 ${wave} 批：${canDropOld > 0 ? `先退场 ${canDropOld} 个 ${fromV}，` : ''}拉起 ${canAddNew} 个 ${toV}`,
      description: `此时活跃副本（不含正在优雅退场的旧 Pod）= ${oldAfterDrop} + ${newReady} + ${canAddNew} = ${activeTotal}（≤ 上限 ${maxTotal}），线上就绪副本 = ${totalReadyNow}（≥ 下限 ${minAvailable}）。`,
      formula: `活跃 = ${activeTotal} ≤ ${maxTotal} · 就绪 = ${totalReadyNow} ≥ ${minAvailable}`,
      oldReady: oldAfterDrop,
      oldDraining: canDropOld,
      newReady,
      newCreating: canAddNew,
      newFailed: 0,
      activeTotal,
      oldSlots: makeSlots(fromV, fromV, oldAfterDrop, 0, canDropOld),
      newSlots: makeSlots(toV, toV, newReady, canAddNew),
      statusText: `第 ${wave} 批切换中`,
      tone: 'amber',
      revision: mode === 'rollback' ? 3 : 2,
      note: `${toV} 正在启动并通过就绪探针`,
      yamlLines: [
        {
          cls: canDropOld > 0 ? 'pl-yaml-line--del' : '',
          txt: `${canDropOld > 0 ? '-' : ' '} ReplicaSet(${fromV}): ${oldAfterDrop} 就绪${canDropOld > 0 ? ` / ${canDropOld} 退场` : ''}`,
        },
        {
          cls: 'pl-yaml-line--add',
          txt: `+ ReplicaSet(${toV}): ${newReady} 就绪 / ${canAddNew} 启动中`,
        },
        {
          cls: '',
          txt: `  活跃 ${activeTotal} ≤ ${maxTotal} · 就绪 ${totalReadyNow} ≥ ${minAvailable}`,
        },
      ],
    });

    oldReady = oldAfterDrop;
    newReady = Math.min(TOTAL_REPLICAS, newReady + canAddNew);

    if (newReady < TOTAL_REPLICAS) {
      frames.push({
        id: `${mode}-w${wave}-ready`,
        shortLabel: `第${wave}批就绪`,
        tag: `窗口 ${wave} · 生效`,
        title: `第 ${wave} 批 ${toV} 就绪，腾出下一批安全额度`,
        description: `刚启动的 ${canAddNew} 个 ${toV} 已通过 Readiness 探针开始接流量（现在新版 ${newReady} 个、旧版 ${oldReady} 个就绪），控制器可以继续推进下一批。`,
        formula: `就绪 = ${oldReady + newReady}（${fromV}:${oldReady} + ${toV}:${newReady}）`,
        oldReady,
        oldDraining: 0,
        newReady,
        newCreating: 0,
        newFailed: 0,
        activeTotal: oldReady + newReady,
        oldSlots: makeSlots(fromV, fromV, oldReady),
        newSlots: makeSlots(toV, toV, newReady),
        statusText: `已就绪 ${newReady}/4 ${toV}`,
        tone: 'blue',
        revision: mode === 'rollback' ? 3 : 2,
        note: `新版本 ${toV} 已达 ${newReady}/4 就绪`,
        yamlLines: [
          { cls: '', txt: `  ReplicaSet(${fromV}): ${oldReady} 就绪` },
          { cls: 'pl-yaml-line--add', txt: `+ ReplicaSet(${toV}): ${newReady} 就绪 (已接流)` },
          { cls: '', txt: `  活跃 ${oldReady + newReady} / ${maxTotal}` },
        ],
      });
    }

    wave += 1;
  }

  frames.push({
    id: `${mode}-done`,
    shortLabel: '切换完成',
    tag: '历史保留',
    title: `全部切换至 ${toV}，旧 ReplicaSet 归零保留`,
    description: `所有 ${TOTAL_REPLICAS} 个 ${toV} 副本全部就绪接流，最后多余的 ${fromV} 副本优雅退场。旧版 ReplicaSet(${fromV}) 仍保留在历史记录里，随时可以一键回滚。`,
    formula: `Ready(${toV}) = 4/4 · 历史 ReplicaSet(${fromV}) = 0`,
    oldReady: 0,
    oldDraining: 0,
    newReady: TOTAL_REPLICAS,
    newCreating: 0,
    newFailed: 0,
    activeTotal: TOTAL_REPLICAS,
    oldSlots: [],
    newSlots: makeSlots(toV, toV, TOTAL_REPLICAS),
    statusText: `已完成 4/4 ${toV}`,
    tone: 'sage',
    revision: mode === 'rollback' ? 3 : 2,
    note: `旧 ReplicaSet(${fromV}) 已缩容至 0 并保留 revision 记录`,
    yamlLines: [
      { cls: 'pl-yaml-line--del', txt: `- ReplicaSet(${fromV}): 0 (模板保留可回滚)` },
      {
        cls: 'pl-yaml-line--add',
        txt: `+ ReplicaSet(${toV}): ready=${TOTAL_REPLICAS}/${TOTAL_REPLICAS}`,
      },
    ],
  });

  return frames;
}
