import { AlertCircle, CheckCircle2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export function StatusAlert({
  tone = "info",
  children,
  className,
}: {
  tone?: "success" | "error" | "info";
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <Alert
      variant={tone === "error" ? "destructive" : "default"}
      className={cn(
        tone === "success" && "border-primary/20 bg-secondary text-primary",
        tone === "info" && "border-border bg-card",
        className,
      )}
    >
      <Icon />
      <AlertDescription className={cn(tone === "success" && "text-primary font-semibold")}>
        {children}
      </AlertDescription>
    </Alert>
  );
}
