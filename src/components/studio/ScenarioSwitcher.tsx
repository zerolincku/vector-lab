import { Layers } from 'lucide-react';

export interface ScenarioOption {
  id: string;
  label: string;
}

interface ScenarioSwitcherProps {
  options: ScenarioOption[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

export function ScenarioSwitcher({
  options,
  activeId,
  onSelect,
  ariaLabel = '切换演示场景',
}: ScenarioSwitcherProps) {
  if (options.length < 2) return null;
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.id === activeId)
  );

  return (
    <div className="pl-scenario-bar" role="group" aria-label={ariaLabel}>
      <span className="pl-scenario-lead">
        <Layers size={13} aria-hidden="true" />
        <span>
          切换场景（{activeIdx + 1}/{options.length}）
        </span>
      </span>

      <div className="pl-scenario-list">
        {options.map((opt, idx) => {
          const active = opt.id === activeId;
          return (
            <button
              key={opt.id}
              type="button"
              className="pl-scenario-pill"
              data-active={active}
              aria-pressed={active}
              onClick={() => onSelect(opt.id)}
            >
              <span className="pl-scenario-num" aria-hidden="true">
                {idx + 1}
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
