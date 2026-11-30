import { Link } from "@tanstack/react-router";
import { Activity, LogOut, ShieldCheck, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-store";
import { logout } from "@/lib/auth";
import { getSwitchUrl, getSwitchLabel, isPortal } from "@/lib/env";

export function SiteHeader() {
  const { authed } = useAuth();
  const switchUrl   = getSwitchUrl();
  const switchLabel = getSwitchLabel();
  const onPortal    = isPortal();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">

        {/* ── Logo ── */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary shadow-elegant transition-smooth group-hover:shadow-glow">
            <Activity className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-tight">HBP</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {onPortal ? "Portal Corporativo" : "Intranet"}
            </div>
          </div>
        </Link>

        {/* ── Nav ── */}
        <nav className="flex items-center gap-2">

          {/* Botão de alternância Portal ↔ Intranet */}
          {switchUrl && switchUrl !== "#" ? (
            <a href={switchUrl} rel="noopener noreferrer">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-teal-600/40 text-teal-700 hover:bg-teal-50 hover:text-teal-800 hover:border-teal-600"
              >
                <ArrowLeftRight className="h-4 w-4" />
                {switchLabel}
              </Button>
            </a>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled
              title="URL do ambiente de destino não configurada"
              className="gap-2 border-teal-600/30 text-teal-700/50"
            >
              <ArrowLeftRight className="h-4 w-4" />
              {switchLabel}
            </Button>
          )}

          {/* Botão Entrar / Painel / Sair */}
          {authed ? (
            <>
              <Link to="/admin">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ShieldCheck className="h-4 w-4" /> Painel
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => logout()}
              >
                <LogOut className="h-4 w-4" /> Sair
              </Button>
            </>
          ) : (
            <Link to="/admin">
              <Button
                size="sm"
                className="gap-2 bg-gradient-primary text-primary-foreground hover:opacity-90"
              >
                <ShieldCheck className="h-4 w-4" /> Entrar
              </Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
