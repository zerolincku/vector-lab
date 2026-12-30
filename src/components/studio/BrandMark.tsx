/**
 * 参考 AeroKube BrandMark：透明底蓝色单线六边形拓扑徽标
 */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--pl-blue)"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 2.5 20.2 7.25v9.5L12 21.5l-8.2-4.75v-9.5L12 2.5Z" />
      <circle cx="12" cy="12" r="2.1" />
      <path d="M13.82 10.95 20.2 7.25" />
      <path d="M10.18 10.95 3.8 7.25" />
      <path d="M12 14.1v7.4" />
    </svg>
  );
}
