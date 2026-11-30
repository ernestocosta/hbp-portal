import { icons, HelpCircle } from "lucide-react";
import type { LucideProps } from "lucide-react";

export function DynamicIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = (icons as Record<string, React.ComponentType<LucideProps>>)[name] ?? HelpCircle;
  return <Icon {...props} />;
}
