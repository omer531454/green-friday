import { requireAdmin } from "@/lib/admin";
import Link from "next/link";
import { Users, Clock, CheckCircle2, XCircle, Sprout, TreePine, Download, ChevronRight, Search, Mail } from "lucide-react";
import { getServiceSupabase } from "@/lib/supabase/server";
import { StatCard, Badge } from "@/components/admin/AdminShell";
import { formatDate } from "@/lib/format";
import { isEmailConfigured } from "@/lib/email/send";
import { pledgeOf, type Participant } from "@/lib/types";

const FILTERS = [
  { key: "all", label: "Alle" },
  { key: "pending", label: "In afwachting" },
  { key: "approved", label: "Goedgekeurd" },
  { key: "rejected", label: "Afgewezen" },
  { key: "pledged", label: "Boom toegezegd" },
  { key: "planted", label: "Boom geplant" },
] as const;
const PAGE_SIZE = 25;

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = FILTERS.some((f) => f.key === sp.filter) ? sp.filter! : "all";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const svc = getServiceSupabase();

  const count = async (build: (q: ReturnType<typeof svc.from>) => PromiseLike<{ count: number | null }>) => (await build(svc.from("participants"))).count ?? 0;
  const [total, pending, approved, rejected, pledged, planted, stats] = await Promise.all([
    count((t) => t.select("id", { count: "exact", head: true })),
    count((t) => t.select("id", { count: "exact", head: true }).eq("status", "pending")),
    count((t) => t.select("id", { count: "exact", head: true }).eq("status", "approved")),
    count((t) => t.select("id", { count: "exact", head: true }).eq("status", "rejected")),
    svc.from("tree_pledges").select("id", { count: "exact", head: true }).then((r) => r.count ?? 0),
    svc.from("tree_pledges").select("id", { count: "exact", head: true }).eq("status", "planted").then((r) => r.count ?? 0),
    svc.from("campaign_settings").select("campaign_goal,max_tree_pledges").eq("id", 1).single(),
  ]);

  const joinInner = filter === "pledged" || filter === "planted";
  let query = svc
    .from("participants")
    .select(joinInner ? "*, tree_pledges!inner(*)" : "*, tree_pledges(*)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (["pending", "approved", "rejected"].includes(filter)) query = query.eq("status", filter);
  if (joinInner) query = query.eq("tree_pledges.status", filter);
  if (q) {
    const safe = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,email.ilike.%${safe}%,reference.ilike.%${safe}%`);
  }
  const { data, count: rowCount, error } = await query;
  const rows = (data ?? []) as unknown as Participant[];

  const paths = rows.map((r) => r.photo_path).filter(Boolean) as string[];
  const signed = paths.length ? (await svc.storage.from("submissions").createSignedUrls(paths, 600)).data ?? [] : [];
  const urlFor = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const pages = Math.max(1, Math.ceil((rowCount ?? 0) / PAGE_SIZE));
  const href = (o: Record<string, string | number>) => {
    const p = new URLSearchParams({ filter, ...(q ? { q } : {}), page: "1", ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) });
    return `/admin?${p}`;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overzicht</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-forest-900 sm:text-4xl">Dashboard</h1>
        </div>
        <a href="/api/admin/export" className="btn-outline"><Download className="h-4 w-4" /> Exporteer CSV</a>
      </div>

      {!isEmailConfigured() && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Mail className="h-4 w-4" /> E-mail is niet geconfigureerd (RESEND_API_KEY / EMAIL_FROM). Er worden geen e-mails verzonden.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Totaal registraties" value={total} icon={Users} />
        <StatCard label="In afwachting" value={pending} icon={Clock} tone="warn" />
        <StatCard label="Goedgekeurd" value={approved} icon={CheckCircle2} tone="good" />
        <StatCard label="Afgewezen" value={rejected} icon={XCircle} tone="bad" />
        <StatCard label={`Toegezegd (max ${stats.data?.max_tree_pledges ?? "—"})`} value={pledged} icon={Sprout} />
        <StatCard label={`Geplant (doel ${stats.data?.campaign_goal ?? "—"})`} value={planted} icon={TreePine} tone="good" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-forest-900/10 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Link key={f.key} href={href({ filter: f.key })} className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === f.key ? "bg-forest-900 text-white" : "bg-mist text-forest-900/70 hover:bg-forest-900/10"}`}>
                {f.label}
              </Link>
            ))}
          </div>
          <form className="relative" action="/admin">
            <input type="hidden" name="filter" value={filter} />
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-900/40" />
            <input name="q" defaultValue={q} placeholder="Zoek naam, e-mail of referentie" className="input !py-2 !pl-9 lg:w-72" />
          </form>
        </div>

        {error && <p className="p-5 text-sm text-red-600">Fout bij laden: {error.message}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-mist/60 text-xs uppercase tracking-wider text-forest-900/50">
              <tr>
                <th className="px-5 py-3">Foto</th><th className="px-5 py-3">Deelnemer</th><th className="px-5 py-3">Aangemeld</th>
                <th className="px-5 py-3">Status</th><th className="px-5 py-3">Boom</th><th className="px-5 py-3">Planting</th><th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-900/5">
              {rows.map((r) => {
                const t = pledgeOf(r);
                const url = r.photo_path ? urlFor.get(r.photo_path) : null;
                return (
                  <tr key={r.id} className="hover:bg-mist/50">
                    <td className="px-5 py-3">
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url} alt="" className="h-12 w-12 rounded-xl object-cover" loading="lazy" />
                      ) : (
                        <span className="block h-12 w-12 rounded-xl bg-mist" />
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-forest-900">{r.first_name} {r.last_name}</p>
                      <p className="text-forest-900/55">{r.email}</p>
                      <p className="font-mono text-[11px] text-forest-900/40">{r.reference}</p>
                    </td>
                    <td className="px-5 py-3 text-forest-900/70">{formatDate(r.created_at, true)}</td>
                    <td className="px-5 py-3"><Badge value={r.status} /></td>
                    <td className="px-5 py-3"><Badge value={t ? "pledged" : "none"} /></td>
                    <td className="px-5 py-3">{t?.status === "planted" ? <Badge value="planted" /> : <Badge value="none" />}</td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/admin/registraties/${r.id}`} className="inline-flex items-center gap-1 font-semibold text-forest-700 hover:underline">
                        Openen <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-16 text-center text-forest-900/50">Geen registraties gevonden.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-forest-900/10 p-4 text-sm">
            <span className="text-forest-900/60">Pagina {page} van {pages}</span>
            <div className="flex gap-2">
              {page > 1 && <Link className="btn-outline !py-1.5" href={href({ page: page - 1 })}>Vorige</Link>}
              {page < pages && <Link className="btn-outline !py-1.5" href={href({ page: page + 1 })}>Volgende</Link>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
