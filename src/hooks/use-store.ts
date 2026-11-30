import { useEffect, useState } from "react";
import { api, type Category, type SystemEntry } from "@/lib/api";
import { checkAuth, isAuthenticated } from "@/lib/auth";

export function useStore() {
  const [systems, setSystems] = useState<SystemEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const [sys, cats] = await Promise.all([
        api.public.systems(),
        api.public.categories(),
      ]);
      setSystems(sys);
      setCategories(cats);
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("hbp:storage-changed", handler);
    return () => window.removeEventListener("hbp:storage-changed", handler);
  }, []);

  return { systems, categories, loading, refresh };
}

export function useAuth() {
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    checkAuth().then((ok) => {
      if (mounted) {
        setAuthed(ok);
        setLoading(false);
      }
    });

    const handler = () => setAuthed(isAuthenticated());
    window.addEventListener("hbp:auth-changed", handler);

    return () => {
      mounted = false;
      window.removeEventListener("hbp:auth-changed", handler);
    };
  }, []);

  return { authed, loading };
}
