import Brand from "../common/Brand";

// 로그인·회원가입 공용 틀 (하단 메뉴·플레이어 없음)
export default function AuthLayout({ title, lead, children }) {
  return (
    <div className="app-shell">
      <main className="page-content auth-page">
        <Brand />
        <div className="auth-intro">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

// 라벨 + 입력칸
export function AuthField({ label, icon: Icon, error, ...inputProps }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <div className={`input-box ${error ? "has-error" : ""}`}>
        {Icon && <Icon size={19} aria-hidden="true" />}
        <input {...inputProps} aria-invalid={Boolean(error)} />
      </div>
      {error && <small className="form-error">{error}</small>}
    </label>
  );
}
