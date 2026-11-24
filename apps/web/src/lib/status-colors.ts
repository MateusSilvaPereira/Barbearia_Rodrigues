/** Classes Tailwind (borda + fundo + texto) para badges de status com cor significativa. */
export const STATUS_COLOR = {
  success: "border-success/30 bg-success/10 text-success",
  destructive: "border-destructive/30 bg-destructive/10 text-destructive",
  warning: "border-warning/30 bg-warning/10 text-warning",
  info: "border-info/30 bg-info/10 text-info",
  purple: "border-purple/30 bg-purple/10 text-purple",
  muted: "border-border bg-muted text-muted-foreground",
} as const;

export type StatusColorKey = keyof typeof STATUS_COLOR;
