import type { LessonTone, NodeInnerItem } from './types';

export function toneColor(tone?: LessonTone): string {
  switch (tone) {
    case 'sage':
      return 'var(--pl-sage)';
    case 'amber':
      return 'var(--pl-amber)';
    case 'coral':
      return 'var(--pl-coral)';
    case 'violet':
      return 'var(--pl-violet)';
    case 'blue':
    default:
      return 'var(--pl-blue)';
  }
}

export function toneSoft(tone?: LessonTone): string {
  switch (tone) {
    case 'sage':
      return 'var(--pl-sage-soft)';
    case 'amber':
      return 'var(--pl-amber-soft)';
    case 'coral':
      return 'var(--pl-coral-soft)';
    case 'violet':
      return 'var(--pl-violet-soft)';
    case 'blue':
    default:
      return 'var(--pl-blue-soft)';
  }
}

export function toneBorder(tone?: LessonTone): string {
  switch (tone) {
    case 'sage':
      return 'var(--pl-sage-border)';
    case 'amber':
      return 'var(--pl-amber-border)';
    case 'coral':
      return 'var(--pl-coral-border)';
    case 'violet':
      return 'var(--pl-violet-border)';
    case 'blue':
    default:
      return 'var(--pl-blue-border)';
  }
}

function itemHeight(item: NodeInnerItem): number {
  if (item.kind === 'pill') return 27;
  if (item.kind === 'kv') return 18;
  if (item.kind === 'bar') return 28;
  if (item.kind === 'slots') {
    const cols = Math.min(3, Math.max(1, item.items.length));
    return Math.ceil(item.items.length / cols) * 26 + 2;
  }
  return 17;
}

export function NodeInner({
  items,
  width,
  startY,
}: {
  items: NodeInnerItem[];
  width: number;
  startY: number;
}) {
  const innerW = width - 26;
  const laidOut = items.reduce<Array<{ item: NodeInnerItem; curY: number }>>((acc, item) => {
    const prev = acc[acc.length - 1];
    const curY = prev ? prev.curY + itemHeight(prev.item) : startY;
    acc.push({ item, curY });
    return acc;
  }, []);

  return (
    <g>
      <line
        x1={13}
        y1={startY - 8}
        x2={width - 13}
        y2={startY - 8}
        stroke="var(--pl-border-subtle)"
      />
      {laidOut.map(({ item, curY }, idx) => {
        if (item.kind === 'pill') {
          const color = item.tone ? toneColor(item.tone) : 'var(--pl-ink-secondary)';
          const bg = item.tone ? toneSoft(item.tone) : 'var(--pl-surface-muted)';
          const border = item.tone ? toneBorder(item.tone) : 'var(--pl-border)';
          return (
            <g key={idx} transform={`translate(13, ${curY})`}>
              <rect width={innerW} height={21} rx={5} fill={bg} stroke={border} strokeWidth={0.9} />
              <text
                x={innerW / 2}
                y={14}
                textAnchor="middle"
                fill={color}
                fontSize={9}
                fontWeight={640}
                fontFamily={item.mono ? 'var(--pl-font-mono)' : 'var(--pl-font-sans)'}
              >
                {item.text}
              </text>
            </g>
          );
        }

        if (item.kind === 'kv') {
          return (
            <g key={idx} transform={`translate(13, ${curY})`}>
              <text
                x={0}
                y={12}
                fill="var(--pl-ink-muted)"
                fontSize={8.8}
                fontFamily="var(--pl-font-mono)"
              >
                {item.key}
              </text>
              <text
                x={innerW}
                y={12}
                textAnchor="end"
                fill={item.tone ? toneColor(item.tone) : 'var(--pl-ink)'}
                fontSize={9}
                fontWeight={650}
                fontFamily="var(--pl-font-mono)"
              >
                {item.val}
              </text>
            </g>
          );
        }

        if (item.kind === 'bar') {
          const pct = Math.max(0, Math.min(100, item.pct));
          const fillW = (innerW * pct) / 100;
          return (
            <g key={idx} transform={`translate(13, ${curY})`}>
              <text x={0} y={10} fill="var(--pl-ink-muted)" fontSize={8.6}>
                {item.label}
              </text>
              {item.valueText ? (
                <text
                  x={innerW}
                  y={10}
                  textAnchor="end"
                  fill={item.tone ? toneColor(item.tone) : 'var(--pl-ink-secondary)'}
                  fontSize={8.6}
                  fontWeight={640}
                  fontFamily="var(--pl-font-mono)"
                >
                  {item.valueText}
                </text>
              ) : null}
              <rect y={14} width={innerW} height={7} rx={3.5} fill="var(--pl-surface-muted)" />
              <rect
                y={14}
                width={fillW}
                height={7}
                rx={3.5}
                fill={toneColor(item.tone)}
                style={{ transition: 'width 260ms ease' }}
              />
            </g>
          );
        }

        if (item.kind === 'slots') {
          const cols = Math.min(3, Math.max(1, item.items.length));
          const gap = 6;
          const slotW = (innerW - gap * (cols - 1)) / cols;
          return (
            <g key={idx} transform={`translate(13, ${curY})`}>
              {item.items.map((slot, sIdx) => {
                const col = sIdx % cols;
                const row = Math.floor(sIdx / cols);
                const sx = col * (slotW + gap);
                const sy = row * 26;
                return (
                  <g key={sIdx} transform={`translate(${sx}, ${sy})`}>
                    <rect
                      width={slotW}
                      height={21}
                      rx={5}
                      fill={slot.tone ? toneSoft(slot.tone) : 'var(--pl-surface-soft)'}
                      stroke={slot.tone ? toneBorder(slot.tone) : 'var(--pl-border)'}
                      strokeDasharray={slot.dashed ? '3 2' : undefined}
                    />
                    <text
                      x={slotW / 2}
                      y={13.8}
                      textAnchor="middle"
                      fill={slot.tone ? toneColor(slot.tone) : 'var(--pl-ink-secondary)'}
                      fontSize={8.4}
                      fontWeight={640}
                      fontFamily="var(--pl-font-mono)"
                    >
                      {slot.label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }

        return (
          <text
            key={idx}
            x={13}
            y={curY + 11}
            fill={item.tone ? toneColor(item.tone) : 'var(--pl-ink-muted)'}
            fontSize={8.6}
            fontWeight={item.tone ? 620 : 500}
            fontFamily={item.mono ? 'var(--pl-font-mono)' : 'var(--pl-font-sans)'}
          >
            {item.text}
          </text>
        );
      })}
    </g>
  );
}
