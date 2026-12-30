import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useReducedMotion } from '@/lib/useReducedMotion';

export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

export const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 1.5, 2];

/** 界面默认 1x 对应原 0.75x 的舒缓演示速度 */
export const BASE_TIME_SCALE = 0.75;

export function toTimeScale(speed: PlaybackSpeed): number {
  return Math.max(0.25, speed * BASE_TIME_SCALE);
}

export interface KeyframeItem {
  id: string;
  shortLabel: string;
  title: string;
}

interface TimelineDockProps {
  keyframes: KeyframeItem[];
  currentStep: number;
  onStepChange: (index: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: PlaybackSpeed;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  /** 可选：由父级因果动画直接上报进度 0..1 */
  externalProgress?: number;
  /** 若未托管因果进度，则按 intervalMs 自动步进 */
  intervalMs?: number;
  /** 重播当前关键帧动画 */
  onReplayStep?: () => void;
}

/**
 * 纯净的电影级关键帧控制坞（严格只放播放/时间轴/倍速控件，不混入业务操作按钮）
 */
export function TimelineDock({
  keyframes,
  currentStep,
  onStepChange,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  externalProgress,
  intervalMs = 6800,
  onReplayStep,
}: TimelineDockProps) {
  const prefersReduced = useReducedMotion();
  const isFirst = currentStep <= 0;
  const isLast = currentStep >= keyframes.length - 1;
  const firstKeyframeId = keyframes[0]?.id;
  const effectiveMs = Math.round(intervalMs / toTimeScale(speed));

  useEffect(() => {
    if (!isPlaying || prefersReduced || externalProgress !== undefined) return;
    const t = window.setTimeout(() => {
      if (currentStep < keyframes.length - 1) {
        onStepChange(currentStep + 1);
      } else {
        onTogglePlay();
      }
    }, effectiveMs);
    return () => window.clearTimeout(t);
  }, [
    isPlaying,
    prefersReduced,
    externalProgress,
    currentStep,
    keyframes.length,
    firstKeyframeId,
    effectiveMs,
    onStepChange,
    onTogglePlay,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && currentStep < keyframes.length - 1) {
        onStepChange(currentStep + 1);
      } else if (e.key === 'ArrowLeft' && currentStep > 0) {
        onStepChange(currentStep - 1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!isPlaying && currentStep >= keyframes.length - 1) {
          onStepChange(0);
        }
        onTogglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentStep, keyframes.length, isPlaying, onStepChange, onTogglePlay]);

  return (
    <div className="pl-dock-wrap">
      <div className="pl-dock" role="region" aria-label="关键帧时间轴控制坞">
        <div className="pl-dock-transport">
          <button
            type="button"
            className="pl-btn pl-btn--icon"
            onClick={() => onStepChange(Math.max(0, currentStep - 1))}
            disabled={isFirst}
            aria-label="上一关键帧"
            title="上一帧 (←)"
          >
            <ChevronLeft size={15} />
          </button>

          <button
            type="button"
            className="pl-play-circle"
            onClick={() => {
              if (!isPlaying && isLast) onStepChange(0);
              onTogglePlay();
            }}
            aria-label={isPlaying ? '暂停' : '播放'}
            title="播放/暂停 (Space)"
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 1 }} />}
          </button>

          <button
            type="button"
            className="pl-btn pl-btn--icon"
            onClick={() => onStepChange(Math.min(keyframes.length - 1, currentStep + 1))}
            disabled={isLast}
            aria-label="下一关键帧"
            title="下一帧 (→)"
          >
            <ChevronRight size={15} />
          </button>

          {onReplayStep ? (
            <button
              type="button"
              className="pl-btn pl-btn--icon"
              onClick={onReplayStep}
              aria-label="重播当前帧动画"
              title="重播本帧信号"
            >
              <RotateCcw size={13} />
            </button>
          ) : null}
        </div>

        <div className="pl-timeline-track">
          <div className="pl-timeline-line" role="tablist" aria-label="关键帧节点">
            {keyframes.map((kf, idx) => {
              const state = idx < currentStep ? 'done' : idx === currentStep ? 'active' : 'todo';
              return (
                <button
                  key={kf.id}
                  type="button"
                  role="tab"
                  aria-selected={state === 'active'}
                  className="pl-kf-btn"
                  data-state={state}
                  title={kf.title}
                  onClick={() => onStepChange(idx)}
                >
                  <span className="pl-kf-diamond" />
                  <span className="pl-kf-label">
                    {String(idx + 1).padStart(2, '0')} {kf.shortLabel}
                  </span>
                  {state === 'active' && (
                    <span className="pl-kf-progress">
                      {externalProgress !== undefined ? (
                        <span
                          className="pl-kf-progress-fill"
                          style={{
                            transform: `scaleX(${Math.max(0, Math.min(1, externalProgress))})`,
                            transition: 'transform 80ms linear',
                          }}
                        />
                      ) : (
                        <span
                          key={`${kf.id}-${isPlaying}-${speed}`}
                          className="pl-kf-progress-fill"
                          style={{
                            animation: isPlaying
                              ? `pl-step-fill ${effectiveMs}ms linear forwards`
                              : 'none',
                            transform: isPlaying ? undefined : 'scaleX(0.35)',
                          }}
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pl-dock-actions">
          <div className="pl-speed-pills" role="group" aria-label="播放倍速">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className="pl-speed-pill"
                data-active={speed === opt}
                onClick={() => onSpeedChange(opt)}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
