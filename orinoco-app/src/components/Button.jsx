// Two button variants from the prototype.
// Primary = gold gradient with glow. Secondary = ghost outline.
export function PrimaryButton({ className = "", children, ...rest }) {
  return (
    <button
      {...rest}
      className={
        "bg-gradient-to-br from-gold to-gold-dim text-night " +
        "rounded-[10px] px-7 py-3 text-sm font-bold cursor-pointer " +
        "shadow-gold-glow transition-transform active:scale-[0.98] " +
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none " +
        className
      }
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ className = "", children, ...rest }) {
  return (
    <button
      {...rest}
      className={
        "bg-transparent border border-line text-mute " +
        "rounded-[10px] px-[22px] py-2.5 text-[13px] cursor-pointer " +
        "transition-colors hover:text-body hover:border-line-hi " +
        className
      }
    >
      {children}
    </button>
  );
}

// Compact back-link used on detail screens (coin fiche, jurisdiction picker, etc).
export function BackLink({ className = "", children, ...rest }) {
  return (
    <button
      {...rest}
      className={
        "bg-transparent border-0 text-mute text-[13px] cursor-pointer p-0 mb-4 " +
        "hover:text-body transition-colors " +
        className
      }
    >
      {children}
    </button>
  );
}
