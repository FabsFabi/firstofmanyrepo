// Reusable card wrapper. The prototype repeated the same border/radius/padding
// across every screen — extracting it here keeps the surface area honest.
export function Card({
  as: Tag = "div",
  className = "",
  active = false,
  padding = "p-4",
  children,
  ...rest
}) {
  return (
    <Tag
      className={
        `bg-card border ${active ? "border-line-hi" : "border-line"} ` +
        `rounded-[14px] ${padding} transition-colors ${className}`
      }
      {...rest}
    >
      {children}
    </Tag>
  );
}
