import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, X, LifeBuoy } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SystemCard } from "@/components/SystemCard";
import { useStore } from "@/hooks/use-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Portal Corporativo HBP" },
      {
        name: "description",
        content: "Encontre e acesse os sistemas do Hospital Beneficente Portuguesa em um só lugar.",
      },
      { property: "og:title", content: "Portal Corporativo HBP" },
      {
        property: "og:description",
        content: "Acesso centralizado aos sistemas institucionais do HBP.",
      },
    ],
  }),
  component: HomePage,
});

function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function HomePage() {
  const { systems, categories, loading } = useStore();
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const visibleSystems = useMemo(() => systems.filter((s) => s.visible), [systems]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const catOrder = useMemo(() => new Map(categories.map((c, i) => [c.id, i])), [categories]);

  const usedCategories = useMemo(
    () => categories.filter((c) => visibleSystems.some((s) => s.category_id === c.id)),
    [categories, visibleSystems],
  );

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return visibleSystems
      .filter((s) => {
        if (activeCat && s.category_id !== activeCat) return false;
        if (!q) return true;
        const cat = catMap.get(s.category_id);
        return normalize(s.name + " " + s.description + " " + (cat ? cat.name : "")).includes(q);
      })
      .sort((a, b) => (catOrder.get(a.category_id) ?? 999) - (catOrder.get(b.category_id) ?? 999));
  }, [visibleSystems, query, activeCat, catMap, catOrder]);

  const activeName = activeCat ? catMap.get(activeCat)?.name : null;
  const title = query.trim()
    ? "Resultados para “" + query.trim() + "”"
    : activeName || "Todos os sistemas";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* Hero com busca */}
      <section className="bg-gradient-hero text-primary-foreground">
        <div className="container mx-auto flex flex-col items-center px-4 pb-16 pt-10 text-center md:pb-20 md:pt-14">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Portal Corporativo HBP</h1>
          <p className="mt-2 max-w-xl text-base text-white/85">
            Encontre e acesse os sistemas do hospital em um só lugar.
          </p>

          <label
            htmlFor="busca-sistemas"
            className="mt-6 flex h-14 w-full max-w-2xl items-center gap-3 rounded-2xl bg-white px-4 text-left text-slate-900 shadow-elevated md:h-[60px]"
          >
            <Search className="h-5 w-5 shrink-0 text-slate-500" />
            <input
              id="busca-sistemas"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Qual sistema você procura?"
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 md:text-[17px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" /> Limpar
              </button>
            )}
          </label>
        </div>
      </section>

      <main className="container mx-auto px-4 pb-14">
        {/* Setores */}
        {usedCategories.length > 0 && (
          <div className="relative -mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCat(null)}
              className={
                "rounded-full border px-4 py-2 text-sm font-bold shadow-sm transition-smooth " +
                (activeCat === null
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground")
              }
            >
              Todos
            </button>
            {usedCategories.map((c) => {
              const active = activeCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCat(active ? null : c.id)}
                  className={
                    "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold shadow-sm transition-smooth " +
                    (active ? "text-white" : "bg-card text-muted-foreground hover:text-foreground")
                  }
                  style={active ? { backgroundColor: c.color, borderColor: c.color } : undefined}
                >
                  {!active && (
                    <span className="h-2.5 w-2.5 rounded-[4px]" style={{ backgroundColor: c.color }} />
                  )}
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Catálogo */}
        <div className="mb-4 mt-8 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <span className="text-sm text-muted-foreground">
            {filtered.length === 1 ? "1 sistema" : filtered.length + " sistemas"}
          </span>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl border bg-card" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
            <p className="text-lg font-bold">Nenhum sistema encontrado</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Confira a grafia ou escolha “Todos”. Se precisar, fale com o suporte do DTI.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((s) => (
              <SystemCard key={s.id} system={s} category={catMap.get(s.category_id)} />
            ))}
          </div>
        )}

        {/* Ajuda */}
        <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border bg-card p-6 text-center md:flex-row md:text-left">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <LifeBuoy className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold">Não conseguiu acessar?</p>
            <p className="text-sm text-muted-foreground">
              Fale com o suporte do DTI e informe seu nome, setor e o sistema com problema.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t">
        <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} Hospital Beneficente Portuguesa</p>
          <p>Portal Corporativo · DTI</p>
        </div>
      </footer>
    </div>
  );
}
