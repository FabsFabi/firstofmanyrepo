// Page-section header used at the top of each screen.
export function SectionTitle({ title, sub, className = "" }) {
  return (
    <div className={`mb-5 ${className}`}>
      <h2 className="text-[20px] font-semibold text-ink m-0 -tracking-[0.01em]">{title}</h2>
      {sub && (
        <p className="text-mute text-[13px] mt-1 mb-0 tracking-[0.02em]">{sub}</p>
      )}
    </div>
  );
}
