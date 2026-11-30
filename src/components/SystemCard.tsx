import { ArrowRight } from "lucide-react";
import { DynamicIcon } from "./DynamicIcon";
import type { Category, SystemEntry } from "@/lib/api";

interface Props {
  system: SystemEntry;
  category?: Category;
}

const NEW_DAYS = 15;

function isNew(createdAt?: string) {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return false;
  return Date.now() - created < NEW_DAYS * 24 * 60 * 60 * 1000;
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

export function SystemCard({ system, category }: Props) {
  const color = category?.color || "#0a7347";
  const showCategory = category && normalize(category.name) !== normalize(system.name);

  return (
    <a
      href={system.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col gap-3 rounded-2xl border bg-card p-5 transition-smooth hover:-translate-y-0.5 hover:border-primary hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {isNew(system.created_at) && (
        <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-primary-foreground">
          NOVO
        </span>
      )}

      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl"
        style={{ backgroundColor: color + "1a", color: color }}
      >
        <DynamicIcon name={system.icon} className="h-6 w-6" strokeWidth={2} />
      </div>

      <div>
        <h3 className="text-[17px] font-bold leading-snug text-foreground">{system.name}</h3>
        {showCategory && (
          <span className="text-[13px] font-semibold" style={{ color: color }}>
            {category?.name}
          </span>
        )}
      </div>

      {system.description && (
        <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
          {system.description}
        </p>
      )}
      {!system.description && <div className="flex-1" />}

      <span className="mt-1 flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-[15px] font-bold text-accent-foreground transition-smooth group-hover:bg-primary group-hover:text-primary-foreground">
        Acessar
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </a>
  );
}
