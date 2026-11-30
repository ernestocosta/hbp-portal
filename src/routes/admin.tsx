import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Pencil, Trash2, Eye, EyeOff, Tags, LayoutGrid, LogIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { DynamicIcon } from "@/components/DynamicIcon";
import { useStore, useAuth } from "@/hooks/use-store";
import { login } from "@/lib/auth";
import { api, type Category, type SystemEntry } from "@/lib/api";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administração — Portal HBP" },
      { name: "description", content: "Área administrativa do Portal Corporativo HBP." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { authed, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-subtle">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!authed) return <LoginScreen />;
  return <AdminDashboard />;
}

function LoginScreen() {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(user, pass);
    setSubmitting(false);
    if (ok) {
      toast.success("Bem-vindo ao painel administrativo");
    } else {
      toast.error("Credenciais inválidas");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <SiteHeader />
      <div className="container mx-auto flex items-center justify-center px-4 py-20">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-elevated"
        >
          <div className="mb-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-elegant">
              <LogIn className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">
              Acesso administrativo
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Entre com suas credenciais para gerenciar o portal.
            </p>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user">Usuário</Label>
              <Input
                id="user" value={user} onChange={(e) => setUser(e.target.value)}
                placeholder="Usuário" autoFocus required autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pass">Senha</Label>
              <Input
                id="pass" type="password" value={pass}
                onChange={(e) => setPass(e.target.value)} placeholder="••••••" required
                autoComplete="current-password"
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-primary text-primary-foreground hover:opacity-95"
            >
              {submitting ? "Entrando..." : "Entrar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { systems, categories, refresh } = useStore();
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <SiteHeader />
      <div className="container mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Painel administrativo
          </h1>
          <p className="mt-1 text-muted-foreground">
            Gerencie sistemas, categorias e visibilidade do portal.
          </p>
        </div>

        <Tabs defaultValue="systems" className="space-y-6">
          <TabsList>
            <TabsTrigger value="systems" className="gap-2">
              <LayoutGrid className="h-4 w-4" /> Sistemas
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <Tags className="h-4 w-4" /> Categorias
            </TabsTrigger>
          </TabsList>

          <TabsContent value="systems" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {systems.length} sistemas cadastrados
              </div>
              <SystemDialog
                categories={categories}
                onSaved={refresh}
                trigger={
                  <Button className="bg-gradient-primary text-primary-foreground hover:opacity-95 gap-2">
                    <Plus className="h-4 w-4" /> Novo sistema
                  </Button>
                }
              />
            </div>

            <div className="overflow-hidden rounded-2xl border bg-card shadow-elegant">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Sistema</th>
                    <th className="px-4 py-3">Categoria</th>
                    <th className="px-4 py-3">Visível</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {systems.map((s) => {
                    const cat = catMap.get(s.category_id);
                    return (
                      <tr key={s.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary text-primary-foreground">
                              <DynamicIcon name={s.icon} className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="font-medium">{s.name}</div>
                              <div className="line-clamp-1 text-xs text-muted-foreground">
                                {s.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {cat && (
                            <Badge
                              variant="secondary"
                              style={{
                                backgroundColor: `${cat.color}1a`,
                                color: cat.color,
                              }}
                            >
                              {cat.name}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="ghost" size="sm" className="gap-1.5"
                            onClick={async () => {
                              try {
                                await api.systems.update(s.id, { visible: !s.visible });
                                toast.success(s.visible ? "Sistema ocultado" : "Sistema visível");
                                refresh();
                              } catch (err) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            {s.visible ? (
                              <><Eye className="h-4 w-4 text-success" /> Visível</>
                            ) : (
                              <><EyeOff className="h-4 w-4 text-muted-foreground" /> Oculto</>
                            )}
                          </Button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <SystemDialog
                              categories={categories}
                              system={s}
                              onSaved={refresh}
                              trigger={
                                <Button variant="ghost" size="icon">
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              }
                            />
                            <Button
                              variant="ghost" size="icon"
                              onClick={async () => {
                                if (!confirm(`Remover "${s.name}"?`)) return;
                                try {
                                  await api.systems.delete(s.id);
                                  toast.success("Sistema removido");
                                  refresh();
                                } catch (err) {
                                  toast.error((err as Error).message);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {systems.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                        Nenhum sistema cadastrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="categories" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {categories.length} categorias
              </div>
              <CategoryDialog
                onSaved={refresh}
                trigger={
                  <Button className="bg-gradient-primary text-primary-foreground hover:opacity-95 gap-2">
                    <Plus className="h-4 w-4" /> Nova categoria
                  </Button>
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => {
                const count = systems.filter((s) => s.category_id === c.id).length;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-elegant"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-9 w-9 rounded-lg"
                        style={{ backgroundColor: c.color }}
                      />
                      <div>
                        <div className="font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {count} {count === 1 ? "sistema" : "sistemas"}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <CategoryDialog
                        category={c}
                        onSaved={refresh}
                        trigger={
                          <Button variant="ghost" size="icon">
                            <Pencil className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost" size="icon"
                        onClick={async () => {
                          if (count > 0) {
                            toast.error("Existem sistemas nesta categoria");
                            return;
                          }
                          if (!confirm(`Remover "${c.name}"?`)) return;
                          try {
                            await api.categories.delete(c.id);
                            toast.success("Categoria removida");
                            refresh();
                          } catch (err) {
                            toast.error((err as Error).message);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/* ---------- System Dialog ---------- */

const ICON_OPTIONS = [
  "Stethoscope", "CalendarHeart", "Users", "LifeBuoy", "Wallet", "Package",
  "BarChart3", "GraduationCap", "FileText", "Shield", "Heart", "Activity",
  "Building2", "Briefcase", "Mail", "Database", "Settings", "BookOpen",
  "Pill", "Syringe", "FlaskConical", "Microscope", "ClipboardList", "BedDouble",
  "Ambulance", "HeartPulse", "Scan", "TestTube", "UserRound", "HardDrive",
];

interface SystemFormState {
  id?: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  category_id: string;
  visible: boolean;
}

function blankSystem(categories: Category[]): SystemFormState {
  return {
    name: "",
    description: "",
    url: "https://",
    icon: "Building2",
    category_id: categories[0]?.id ?? "",
    visible: true,
  };
}

function SystemDialog({
  categories, system, trigger, onSaved,
}: {
  categories: Category[];
  system?: SystemEntry;
  trigger: React.ReactNode;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<SystemFormState>(() =>
    system ? { ...system } : blankSystem(categories)
  );

  useEffect(() => {
    if (open) {
      setForm(system ? { ...system } : blankSystem(categories));
    }
  }, [open, system, categories]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.url.trim() || !form.category_id) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setSaving(true);
    try {
      if (system) {
        await api.systems.update(system.id, form);
        toast.success("Sistema atualizado");
      } else {
        await api.systems.create(form);
        toast.success("Sistema cadastrado");
      }
      onSaved();
      setOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{system ? "Editar sistema" : "Novo sistema"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3} />
          </div>
          <div className="space-y-2">
            <Label>URL de acesso *</Label>
            <Input type="url" value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Categoria *</Label>
              <Select value={form.category_id}
                onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Ícone</Label>
              <Select value={form.icon}
                onValueChange={(v) => setForm({ ...form, icon: v })}>
                <SelectTrigger>
                  <SelectValue>
                    <span className="flex items-center gap-2">
                      <DynamicIcon name={form.icon} className="h-4 w-4" />
                      {form.icon}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ICON_OPTIONS.map((n) => (
                    <SelectItem key={n} value={n}>
                      <span className="flex items-center gap-2">
                        <DynamicIcon name={n} className="h-4 w-4" /> {n}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label className="text-sm">Visível no portal</Label>
              <p className="text-xs text-muted-foreground">
                Controle se aparece para os usuários.
              </p>
            </div>
            <Switch checked={form.visible}
              onCheckedChange={(v) => setForm({ ...form, visible: v })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}
              className="bg-gradient-primary text-primary-foreground hover:opacity-95">
              {saving ? "Salvando..." : system ? "Salvar alterações" : "Cadastrar sistema"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Category Dialog ---------- */

interface CategoryFormState {
  name: string;
  color: string;
}

function CategoryDialog({
  category, trigger, onSaved,
}: {
  category?: Category;
  trigger: React.ReactNode;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(
    () => category ? { name: category.name, color: category.color } : { name: "", color: "#0ea674" }
  );

  useEffect(() => {
    if (open) {
      setForm(category ? { name: category.name, color: category.color } : { name: "", color: "#0ea674" });
    }
  }, [open, category]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Informe o nome");
      return;
    }
    setSaving(true);
    try {
      if (category) {
        await api.categories.update(category.id, form);
        toast.success("Categoria atualizada");
      } else {
        await api.categories.create(form);
        toast.success("Categoria criada");
      }
      onSaved();
      setOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{category ? "Editar categoria" : "Nova categoria"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Cor</Label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="h-10 w-16 cursor-pointer rounded border" />
              <Input value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}
              className="bg-gradient-primary text-primary-foreground hover:opacity-95">
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
