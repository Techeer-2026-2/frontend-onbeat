import { ArrowLeft } from "lucide-react";

// 화면 맨 위 제목 줄. onBack 을 주면 뒤로가기 버튼이 생긴다
export default function PageHeader({ title, onBack, action }) {
  return (
    <header className="page-header">
      {onBack && (
        <button
          type="button"
          className="icon-button page-back"
          onClick={onBack}
          aria-label="뒤로가기"
        >
          <ArrowLeft size={24} />
        </button>
      )}
      <h1>{title}</h1>
      {action}
    </header>
  );
}
