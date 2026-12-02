"use client";
import { useCallback, useEffect, useState } from "react";
import { Users, Sprout, TreePine, Target, Radio, AlertTriangle, RefreshCw } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { computeProgress, type CampaignStats } from "@/lib/types";

type Status = "loading" | "live" | "polling" | "error";

export function ImpactDashboard({ initial, variant = "full" }: { initial: CampaignStats | null; variant?: "full" | "compact" }) {
  const [stats, setStats] = useState<CampaignStats | null>(initial);
  const [status, setStatus] = useState<Status>(initial ? "polling" : "loading");
  const [mounted, setMounted] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setStats(await res.json());
      setStatus((s) => (s === "live" ? "live" : "polling"));
    } catch {
      setStatus((s) => (stats ? s : "error"));
    }
  }, [stats]);

  useEffect(() => {
    setMounted(true);
    if (!initial) load();
    const sb = getBrowserSupabase();
    let poll: ReturnType<typeof setInterval> | null = null;
    if (!sb) {
      poll = setInterval(load, 30_000);
      return () => { if (poll) clearInterval(poll); };
    }
    const channel = sb
      .channel("public:campaign_stats")
      .on("postgres_changes", { event: "*", schema: "public", table: "campaign_stats" }, (payload) => {
        const row = payload.new as Partial<CampaignStats>;
        if (row && typeof row.participants === "number") setStats((prev) => ({ ...(prev as CampaignStats), ...row }));
        else load();
      })
      .subscribe((s) => {
        if (s === "SUBSCRIBED") setStatus("live");
        if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") {
          setStatus("polling");
          if (!poll) poll = setInterval(load, 30_000);
        }
      });
    return () => {
      if (poll) clearInterval(poll);
      sb.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!stats) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-white backdrop-blur">
        {status === "error" ? (
          <div className="flex flex-col items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-lime-glow" />
            <p className="text-white/80">De live statistieken zijn op dit moment niet beschikbaar.</p>
            <button onClick={load} className="btn-ghost !py-2"><RefreshCw className="h-4 w-4" /> Opnieuw proberen</button>
          </div>
        ) : (
          <div className="animate-pulse space-y-4">
            <div className="h-4 w-40 rounded bg-white/15" />
            <div className="h-14 w-64 rounded bg-white/15" />
            <div className="h-4 w-full rounded-full bg-white/10" />
          </div>
        )}
      </div>
    );
  }

  const progress = computeProgress(stats);
  const remaining = Math.max(0, stats.campaign_goal - stats.trees_pledged);

  const items = [
    { icon: Users, label: "Goedgekeurde deelnemers", value: stats.participants },
    { icon: Sprout, label: "Bomen toegezegd", value: stats.trees_pledged },
    { icon: TreePine, label: "Bomen geplant", value: stats.trees_planted, hint: "Geverifieerd" },
    { icon: Target, label: "Nog te gaan", value: remaining },
  ];

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-6 text-white shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-10">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime-glow/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-glow">Live Green Friday impact</p>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">
          {status === "live" ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-glow opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-glow" />
              </span>
              Live
            </>
          ) : (
            <><Radio className="h-3 w-3" /> Automatisch bijgewerkt</>
          )}
        </span>
      </div>

      <div className="relative mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
        <span className="font-display text-6xl font-bold leading-none tracking-tight sm:text-8xl">
          <AnimatedNumber value={stats.trees_pledged} />
        </span>
        <span className="pb-2 font-display text-2xl font-medium text-white/50 sm:text-4xl">
          / <AnimatedNumber value={stats.campaign_goal} />
        </span>
        <span className="w-full pb-1 text-sm font-semibold uppercase tracking-[0.2em] text-white/60 sm:w-auto sm:pb-3">bomen toegezegd</span>
      </div>

      <div
        className="relative mt-6 h-5 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-label="Voortgang campagnedoel"
      >
        <div
          className="relative h-full rounded-full bg-gradient-to-r from-forest-600 via-lime-glow to-lime-soft transition-[width] duration-[1600ms] ease-[cubic-bezier(.22,1,.36,1)]"
          style={{ width: mounted ? `${progress}%` : "0%" }}
        >
          <div className="absolute inset-0 animate-pulse bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent)]" />
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-white/55">
        <span>{progress.toFixed(0)}% van het doel</span>
        <span>Doel: {stats.campaign_goal} bomen</span>
      </div>

      {variant === "full" && (
        <dl className="relative mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {items.map(({ icon: Icon, label, value, hint }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
              <Icon className="h-5 w-5 text-lime-glow" />
              <dd className="mt-3 font-display text-3xl font-bold sm:text-4xl"><AnimatedNumber value={value} /></dd>
              <dt className="mt-1 text-xs text-white/60 sm:text-sm">
                {label}
                {hint && <span className="ml-1 text-lime-glow/80">· {hint}</span>}
              </dt>
            </div>
          ))}
        </dl>
      )}
      <p className="relative mt-6 text-xs leading-relaxed text-white/45">
        Alleen goedgekeurde deelnames tellen mee. Een boom telt als &lsquo;geplant&rsquo; zodra de planting daadwerkelijk is vastgelegd en gecontroleerd.
      </p>
    </div>
  );
}
