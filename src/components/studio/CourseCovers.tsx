export type CoverId = 'course-k8s' | 'course-calc' | 'k8s-01' | 'k8s-02' | 'calc-01' | 'calc-02';

export function CourseCover({ id }: { id: CoverId }) {
  if (id === 'course-k8s' || id === 'k8s-01') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path
          d="M 88 74 C 128 74, 128 38, 166 38"
          fill="none"
          stroke="var(--pl-svg-line-idle)"
          strokeWidth="1.4"
        />
        <path
          d="M 88 74 L 166 74"
          fill="none"
          stroke="var(--pl-blue)"
          strokeWidth="1.8"
          strokeDasharray="5 5"
          className="vc-animated-dash"
        />
        <path
          d="M 88 74 C 128 74, 128 112, 166 112"
          fill="none"
          stroke="var(--pl-svg-line-idle)"
          strokeWidth="1.4"
        />
        <path
          d="M 244 74 C 272 74, 274 52, 294 52"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.5"
          strokeOpacity="0.68"
        />
        <path
          d="M 244 74 C 272 74, 274 96, 294 96"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.5"
          strokeOpacity="0.68"
        />

        <rect
          x="20"
          y="52"
          width="68"
          height="44"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="1.4"
        />
        <text
          x="54"
          y="77"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="10.5"
          fontWeight="650"
          fontFamily="ui-monospace, monospace"
        >
          API
        </text>

        <rect
          x="166"
          y="20"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="205"
          y="42"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-monospace, monospace"
        >
          etcd
        </text>

        <rect
          x="166"
          y="56"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-amber-soft)"
          stroke="var(--pl-amber-border)"
          strokeWidth="1.3"
        />
        <text
          x="205"
          y="78"
          textAnchor="middle"
          fill="var(--pl-amber)"
          fontSize="10"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          控制器
        </text>

        <rect
          x="166"
          y="94"
          width="78"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="205"
          y="116"
          textAnchor="middle"
          fill="var(--pl-ink-secondary)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          调度器
        </text>

        <rect
          x="294"
          y="34"
          width="66"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <circle cx="308" cy="52" r="3" fill="var(--pl-sage)" />
        <text
          x="331"
          y="55"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontFamily="ui-monospace, monospace"
        >
          pod-a
        </text>

        <rect
          x="294"
          y="78"
          width="66"
          height="36"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <circle cx="308" cy="96" r="3" fill="var(--pl-amber)" />
        <text
          x="331"
          y="99"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontFamily="ui-monospace, monospace"
        >
          pod-b
        </text>
      </svg>
    );
  }

  if (id === 'k8s-02') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <path d="M 86 74 L 128 74" fill="none" stroke="var(--pl-blue)" strokeWidth="1.7" />
        <path d="M 196 74 L 236 74" fill="none" stroke="var(--pl-amber)" strokeWidth="1.7" />
        <path
          d="M 236 74 C 266 74, 266 36, 294 36"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.6"
        />
        <path
          d="M 236 74 L 294 74"
          fill="none"
          stroke="var(--pl-coral)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          strokeOpacity="0.65"
        />
        <path
          d="M 236 74 C 266 74, 266 112, 294 112"
          fill="none"
          stroke="var(--pl-sage)"
          strokeWidth="1.6"
        />

        <rect
          x="20"
          y="54"
          width="66"
          height="40"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="1.35"
        />
        <text
          x="53"
          y="77"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-sans-serif, sans-serif"
        >
          请求方
        </text>

        <rect
          x="128"
          y="46"
          width="68"
          height="56"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <text
          x="162"
          y="70"
          textAnchor="middle"
          fill="var(--pl-ink)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          Service
        </text>
        <text
          x="162"
          y="86"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="8.5"
          fontFamily="ui-sans-serif, sans-serif"
        >
          虚拟地址
        </text>

        <rect
          x="294"
          y="20"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-sage-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="39"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          健康 50%
        </text>

        <rect
          x="294"
          y="58"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-coral-soft)"
          stroke="var(--pl-coral-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="77"
          textAnchor="middle"
          fill="var(--pl-coral)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          已摘除
        </text>

        <rect
          x="294"
          y="96"
          width="66"
          height="32"
          rx="7"
          fill="var(--pl-surface)"
          stroke="var(--pl-sage-border)"
          strokeWidth="1.3"
        />
        <text
          x="327"
          y="115"
          textAnchor="middle"
          fill="var(--pl-sage)"
          fontSize="9.5"
          fontWeight="650"
          fontFamily="ui-sans-serif, sans-serif"
        >
          健康 50%
        </text>
      </svg>
    );
  }

  if (id === 'course-calc' || id === 'calc-01') {
    return (
      <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
        <line
          x1="28"
          y1="112"
          x2="352"
          y2="112"
          stroke="var(--pl-border-strong)"
          strokeWidth="1.2"
        />
        <line x1="68" y1="18" x2="68" y2="128" stroke="var(--pl-border-strong)" strokeWidth="1.2" />
        <path
          d="M 38 118 C 96 34, 178 122, 246 82 C 284 60, 316 32, 344 22"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="2.3"
        />
        <line
          x1="94"
          y1="104"
          x2="318"
          y2="70"
          stroke="var(--pl-blue)"
          strokeWidth="1.7"
          strokeDasharray="5 4"
        />
        <line x1="158" y1="104" x2="316" y2="38" stroke="var(--pl-amber)" strokeWidth="1.7" />
        <polygon
          points="196,90 278,90 278,56"
          fill="var(--pl-amber-soft)"
          stroke="var(--pl-amber)"
          strokeWidth="1"
        />
        <circle
          cx="196"
          cy="90"
          r="5"
          fill="var(--pl-surface)"
          stroke="var(--pl-blue)"
          strokeWidth="2.3"
        />
        <circle
          cx="278"
          cy="56"
          r="4.8"
          fill="var(--pl-surface)"
          stroke="var(--pl-amber)"
          strokeWidth="2.2"
        />
        <rect
          x="282"
          y="18"
          width="58"
          height="44"
          rx="8"
          fill="var(--pl-surface)"
          stroke="var(--pl-border-strong)"
        />
        <line
          x1="292"
          y1="45"
          x2="330"
          y2="35"
          stroke="var(--pl-blue)"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
        <path
          d="M 292 43 Q 311 40, 330 34"
          fill="none"
          stroke="var(--pl-curve-ink)"
          strokeWidth="1.8"
        />
        <text
          x="311"
          y="29"
          textAnchor="middle"
          fill="var(--pl-blue)"
          fontSize="8"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
        >
          20×
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 380 148" width="100%" height="100%" aria-hidden="true">
      <line x1="28" y1="86" x2="352" y2="86" stroke="var(--pl-border-strong)" strokeWidth="1.2" />
      <rect
        x="74"
        y="52"
        width="28"
        height="34"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="102"
        y="34"
        width="28"
        height="52"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="130"
        y="38"
        width="28"
        height="48"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="158"
        y="60"
        width="28"
        height="26"
        fill="var(--pl-sage-soft)"
        stroke="var(--pl-sage)"
        strokeWidth="1"
      />
      <rect
        x="186"
        y="86"
        width="28"
        height="24"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="214"
        y="86"
        width="28"
        height="38"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="242"
        y="86"
        width="28"
        height="32"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <rect
        x="270"
        y="86"
        width="28"
        height="14"
        fill="var(--pl-coral-soft)"
        stroke="var(--pl-coral)"
        strokeWidth="1"
      />
      <path
        d="M 38 98 C 82 14, 152 14, 186 86 C 218 144, 286 140, 342 66"
        fill="none"
        stroke="var(--pl-curve-ink)"
        strokeWidth="2.2"
      />
      <circle
        cx="74"
        cy="86"
        r="5"
        fill="var(--pl-surface)"
        stroke="var(--pl-blue)"
        strokeWidth="2.2"
      />
      <circle
        cx="298"
        cy="86"
        r="5"
        fill="var(--pl-surface)"
        stroke="var(--pl-violet)"
        strokeWidth="2.2"
      />
    </svg>
  );
}
