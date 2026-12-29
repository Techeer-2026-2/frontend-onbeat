// OnBeat 로고 (노선 모양 + 이름). 색은 부모의 글자색을 따라간다
export default function Brand() {
  return (
    <span className="brand">
      <svg
        aria-hidden="true"
        width="26"
        height="18"
        viewBox="0 0 26 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 14h6l8-10h8" />
      </svg>
      OnBeat
    </span>
  );
}
