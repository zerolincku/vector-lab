import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

export interface InspectorTab {
  id: string;
  label: string;
}

export interface QuizSpec {
  id: string;
  question: string;
  options: [string, string];
  correctIndex: 0 | 1;
  explanation: string;
}

export function QuickQuiz({ quiz }: { quiz: QuizSpec }) {
  const [picked, setPicked] = useState<number | null>(null);
  const isCorrect = picked === quiz.correctIndex;

  return (
    <div className="pl-quiz-card">
      <div className="pl-quiz-label">随堂小测</div>
      <p className="pl-quiz-q">{quiz.question}</p>
      <div className="pl-quiz-opts">
        {quiz.options.map((opt, idx) => {
          const state =
            picked === null
              ? 'idle'
              : idx === picked
                ? idx === quiz.correctIndex
                  ? 'correct'
                  : 'wrong'
                : idx === quiz.correctIndex
                  ? 'correct'
                  : 'idle';
          return (
            <button
              key={opt}
              type="button"
              className="pl-quiz-btn"
              data-state={state}
              onClick={() => setPicked(idx)}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="pl-quiz-feedback">
          <strong style={{ color: isCorrect ? 'var(--pl-sage)' : 'var(--pl-coral)' }}>
            {isCorrect ? '✓ 答对了：' : '× 再想想：'}
          </strong>
          {quiz.explanation}
        </div>
      )}
    </div>
  );
}

interface InspectorSheetProps {
  tabs: InspectorTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: ReactNode;
  primaryCtaLabel: string;
  onPrimaryCta: () => void;
  secondaryLink?: { href: string; label: string };
}

export function InspectorSheet({
  tabs,
  activeTab,
  onTabChange,
  children,
  primaryCtaLabel,
  onPrimaryCta,
  secondaryLink,
}: InspectorSheetProps) {
  return (
    <aside className="pl-inspector" aria-label="步骤讲解与状态检查器">
      <div className="pl-inspector-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className="pl-inspector-tab"
            data-active={activeTab === t.id}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="pl-inspector-scroll">{children}</div>

      <div className="pl-inspector-footer">
        <button
          type="button"
          className="pl-btn pl-btn--primary"
          style={{ width: '100%', height: 38 }}
          onClick={onPrimaryCta}
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight size={14} />
        </button>
        {secondaryLink ? (
          <a
            href={secondaryLink.href}
            style={{
              textAlign: 'center',
              fontSize: 12,
              color: 'var(--pl-ink-muted)',
              fontFamily: 'var(--pl-font-mono)',
            }}
          >
            {secondaryLink.label}
          </a>
        ) : (
          <div
            style={{
              textAlign: 'center',
              fontSize: 11,
              color: 'var(--pl-ink-faint)',
              fontFamily: 'var(--pl-font-mono)',
            }}
          >
            Space 播放/暂停 · ← / → 切换关键帧
          </div>
        )}
      </div>
    </aside>
  );
}
