import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GripHorizontal } from 'lucide-react';

interface FloatingLensProps {
  title: string;
  badge?: ReactNode;
  subtitle?: string;
  ariaLabel: string;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  children: ReactNode;
}

interface LensRect {
  left: number;
  bottom: number;
  width: number;
  height?: number;
}

type DragMode = 'move' | 'resize-tr' | 'resize-r' | 'resize-t';

const MARGIN = 12;

export function FloatingLens({
  title,
  badge,
  subtitle,
  ariaLabel,
  defaultWidth = 296,
  minWidth = 236,
  maxWidth = 640,
  minHeight = 96,
  maxHeight = 420,
  children,
}: FloatingLensProps) {
  const lensRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<LensRect>({
    left: 14,
    bottom: 14,
    width: defaultWidth,
  });
  const [dragging, setDragging] = useState(false);

  const clampRect = useCallback(
    (next: LensRect): LensRect => {
      const parent = lensRef.current?.parentElement;
      const pw = parent?.clientWidth ?? 960;
      const ph = parent?.clientHeight ?? 560;
      const curH = next.height ?? lensRef.current?.offsetHeight ?? 130;

      const width = Math.max(minWidth, Math.min(maxWidth, pw - MARGIN * 2, next.width));
      const height =
        next.height !== undefined
          ? Math.max(minHeight, Math.min(maxHeight, ph - MARGIN * 2, next.height))
          : undefined;

      const maxLeft = Math.max(MARGIN, pw - width - MARGIN);
      const maxBottom = Math.max(MARGIN, ph - (height ?? curH) - MARGIN);

      return {
        left: Math.max(MARGIN, Math.min(maxLeft, next.left)),
        bottom: Math.max(MARGIN, Math.min(maxBottom, next.bottom)),
        width,
        height,
      };
    },
    [minWidth, maxWidth, minHeight, maxHeight]
  );

  // 容器尺寸改变时自动夹紧，避免浮窗跑到画布外
  useEffect(() => {
    const parent = lensRef.current?.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setRect((prev) => clampRect(prev));
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [clampRect]);

  const startInteraction = (mode: DragMode, e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const measuredH = lensRef.current?.offsetHeight ?? 130;
    const startRect: Required<LensRect> = {
      left: rect.left,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height ?? measuredH,
    };

    const target = e.currentTarget;
    try {
      target.setPointerCapture?.(e.pointerId);
    } catch {
      // 某些合成指针事件不支持 capture，继续使用 window 监听即可
    }
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (mode === 'move') {
        setRect(
          clampRect({
            left: startRect.left + dx,
            bottom: startRect.bottom - dy,
            width: startRect.width,
            height: rect.height,
          })
        );
      } else if (mode === 'resize-tr') {
        setRect(
          clampRect({
            left: startRect.left,
            bottom: startRect.bottom,
            width: startRect.width + dx,
            height: startRect.height - dy,
          })
        );
      } else if (mode === 'resize-r') {
        setRect(
          clampRect({
            left: startRect.left,
            bottom: startRect.bottom,
            width: startRect.width + dx,
            height: rect.height,
          })
        );
      } else if (mode === 'resize-t') {
        setRect(
          clampRect({
            left: startRect.left,
            bottom: startRect.bottom,
            width: startRect.width,
            height: startRect.height - dy,
          })
        );
      }
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const resetPosition = () => {
    setRect({ left: 14, bottom: 14, width: defaultWidth, height: undefined });
  };

  // 字号随宽度平滑微调，放大浮窗时文字也更清晰易读！
  const fontSize = Math.min(14.5, Math.max(12, 11.4 + (rect.width - 260) * 0.01));

  return (
    <div
      ref={lensRef}
      className="pl-float-lens"
      data-dragging={dragging}
      aria-label={ariaLabel}
      style={{
        left: rect.left,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      }}
    >
      {/* 顶边 & 右边隐形缩放热区 + 右上角清晰可见缩放手柄（左下角停靠时向右上方自由展开！） */}
      <div
        className="pl-lens-edge-t"
        title="上下拖拽调整高度"
        onPointerDown={(e) => startInteraction('resize-t', e)}
      />
      <div
        className="pl-lens-edge-r"
        title="左右拖拽调整宽度"
        onPointerDown={(e) => startInteraction('resize-r', e)}
      />
      <button
        type="button"
        className="pl-lens-resize-tr"
        aria-label="拖拽调整浮窗大小"
        title="拖拽调整浮窗大小"
        onPointerDown={(e) => startInteraction('resize-tr', e)}
      >
        <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
          <path
            d="M1 1H8V8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M3.5 3.5L8 1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      </button>

      <div
        className="pl-float-lens-head"
        title="按住拖动位置 · 双击回到左下角"
        onPointerDown={(e) => startInteraction('move', e)}
        onDoubleClick={resetPosition}
      >
        <span className="pl-float-lens-heading">
          <GripHorizontal size={13} className="pl-lens-grip-icon" />
          <span>{title}</span>
        </span>
        <span className="pl-float-lens-meta">{badge}</span>
      </div>

      <div className="pl-float-lens-body" style={{ fontSize }}>
        {children}
      </div>

      {subtitle ? <div className="pl-float-lens-foot">{subtitle}</div> : null}
    </div>
  );
}
