// 제목 + 오른쪽 버튼(선택) + 내용으로 된 화면 구역
export default function Section({ title, action, children, className = "" }) {
  return (
    <section className={`section ${className}`}>
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
