"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/#home", label: "Home" },
  { href: "/#hoe-werkt-het", label: "Hoe werkt het?" },
  { href: "/#impact", label: "Onze impact" },
  { href: "/#faq", label: "Veelgestelde vragen" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open ? "bg-forest-950/85 shadow-lg shadow-black/10 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="container-gf flex h-18 items-center justify-between py-4">
        <Logo />
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Hoofdmenu">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm font-medium text-white/75 transition hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/meedoen" className="btn-primary hidden !py-2.5 sm:inline-flex">
            Doe mee <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Menu sluiten" : "Menu openen"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="container-gf flex flex-col gap-1 pb-6 lg:hidden" aria-label="Mobiel menu">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-base font-medium text-white/85 hover:bg-white/5">
              {n.label}
            </Link>
          ))}
          <Link href="/meedoen" onClick={() => setOpen(false)} className="btn-primary mt-3">
            Doe mee <ArrowRight className="h-4 w-4" />
          </Link>
        </nav>
      )}
    </header>
  );
}
