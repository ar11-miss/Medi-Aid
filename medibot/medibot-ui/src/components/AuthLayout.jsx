export function AuthLayout({
  children,
  description,
  activeDot,
  subtitle,
  title,
}) {
  return (
    <div className="page">
      <div className="auth-left">
        <div className="brand-logo">Medi-Aid</div>
        <div className="brand-tagline">Your Medical Assistant</div>
        <div className="brand-desc">{description}</div>
        <div className="auth-dots">
          {[0, 1, 2].map((dot) => (
            <div
              key={dot}
              className={`auth-dot ${dot === activeDot ? "active" : ""}`}
            />
          ))}
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-form">
          <div className="auth-title">{title}</div>
          <div className="auth-subtitle">{subtitle}</div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function FormField({ label, ...inputProps }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <input className="form-input" {...inputProps} />
    </div>
  );
}
