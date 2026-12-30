import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import { withBase } from '@/lib/url';

interface StudioTopBarProps {
  lessonLabel: string;
  backHref?: string;
  backLabel?: string;
  totalSteps?: number;
  currentStep?: number;
  onStepJump?: (idx: number) => void;
  rightSlot?: ReactNode;
  sticky?: boolean;
}

export function StudioTopBar({
  lessonLabel,
  backHref = withBase('/'),
  backLabel = '全部课程',
  totalSteps,
  currentStep = 0,
  onStepJump,
  rightSlot,
  sticky = false,
}: StudioTopBarProps) {
  return (
    <header className={sticky ? 'pl-topbar pl-topbar--sticky' : 'pl-topbar'}>
      <div className="pl-topbar-left">
        <a href={withBase('/')} className="pl-brand-mark" title="返回首页">
          <BrandMark size={24} />
          <span>VectorLab</span>
        </a>
        <span className="pl-topbar-sep" aria-hidden="true" />
        {/* 对齐 AeroKube 集群/命名空间药丸面包屑 */}
        <div className="pl-scope-pill">
          <a className="pl-scope-back" href={backHref}>
            <ArrowLeft size={12.5} />
            <span>{backLabel}</span>
          </a>
          <span className="pl-scope-slash" aria-hidden="true">
            /
          </span>
          <span className="pl-scope-cur">{lessonLabel}</span>
        </div>
      </div>

      <div className="pl-topbar-center">
        {totalSteps && totalSteps > 0 ? (
          <div className="pl-milestones" role="navigation" aria-label="步骤进度">
            {Array.from({ length: totalSteps }).map((_, idx) => {
              const state = idx < currentStep ? 'done' : idx === currentStep ? 'active' : 'todo';
              return (
                <button
                  key={idx}
                  type="button"
                  className="pl-ms-dot"
                  data-state={state}
                  aria-label={`跳至第 ${idx + 1} 步`}
                  onClick={() => onStepJump?.(idx)}
                />
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="pl-topbar-right">
        {rightSlot}
        <ThemeToggle />
      </div>
    </header>
  );
}
