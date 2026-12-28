export function Silhouette({ size }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      className="bust"
      viewBox="0 0 80 74"
      aria-hidden="true"
    >
      <path
        fill="#c1d3ef"
        d="M8 74 11 57Q12 53 30 47L31 41 25 32 22 22 24 12Q39 -4 55 10L58 20 55 32 49 41 50 47Q68 53 69 57L72 74Z"
      />
      <path
        fill="#506991"
        d="M25 23 22 20 24 10 31 6 30 3 48 4 57 10 58 23 52 16 42 18 30 15ZM31 40 40 45 49 40 40 51Z"
      />
      <path
        fill="currentColor"
        d="M7 74 11 56 30 47 40 55 50 47 69 56 73 74Z"
      />
      <path fill="#12294d" d="m17 74 4-22 7-4 12 11 12-11 7 4 4 22Z" />
      <path fill="currentColor" d="M48 61h7v6l-3.5 3-3.5-3Z" />
    </svg>
  );
}
