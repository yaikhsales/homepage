"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Menu } from "lucide-react";
import { useLang } from "@/app/i18n";
import LangFlags from "@/components/lang-flags";
import ClaudeMark from "@/components/claude-mark";

export default function MobileNav({
  hideLanguages = false,
  hideLogin = false,
}: {
  hideLanguages?: boolean;
  hideLogin?: boolean;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(""); // the label of the open submenu

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [open]);

  const navLinks = [
    { label: t("nav.about"), href: "/about" },
    { label: t("nav.product"), href: "/#product" },
    { label: t("nav.partners"), children: [{ label: t("nav.customers"), href: "/#partners" }, { label: t("nav.portal"), href: "/SDTV" }] },
    { label: t("nav.subscription"), children: [{ label: t("nav.prices"), href: "/subscribe" }, { label: t("nav.payment"), href: "/subscribe#company" }] },
    {
      label: ["nav.experience", "nav.events", "nav.training"].map((k) => t(k)).join(" · "),
      children: [
        { label: t("nav.agents"), href: "/experience?cover=1" },
        { label: t("nav.media"), href: "https://main.yaikh.com/" },
        { label: t("nav.upcoming"), href: "/events" },
        { label: t("nav.teamcal"), href: "/task" },
      ],
    },
    { label: t("nav.exam"), href: "/claude-exam" },
    { label: t("nav.feed"), href: "/ai-feed" },
    { label: t("nav.chat"), href: "#chat" },
  ];

  return (
    <>
      {/* Mobile nav — visible only on small screens */}
      <div
        className={`xl:hidden fixed top-0 inset-x-0 z-40 transition-all duration-300 bg-yai-navy/95 backdrop-blur-sm border-b border-white/10`}
      >
        <div className="flex items-center justify-between px-4 py-3 h-20">
          {/* Logo + Slogan (matches desktop style) */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src="/images/yai-logo.jpg"
              alt="Yai"
              width={1280}
              height={1280}
              priority
              unoptimized
              className="w-12 h-12 rounded-full drop-shadow-lg shrink-0"
            />
            <span className={`leading-tight transition-colors ${
              "text-white"
            }`}>
              <span className="block font-serif font-semibold text-[13px] tracking-tight">
                {t("slogan1")}
              </span>
              <span className="block text-[10px] font-semibold tracking-tight mt-0.5">
                {t("slogan2")}
              </span>
            </span>
          </Link>

          {/* Hamburger button */}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
            className={`xl:hidden flex items-center justify-center w-10 h-10 rounded-lg transition ${
              "text-white hover:bg-white/10"
            }`}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu backdrop + drawer */}
      {open && (
        <div
          className="fixed inset-0 bg-black/70 z-[38] xl:hidden"
          onClick={() => setOpen(false)}
          role="presentation"
        />
      )}

      {/* Slide-out menu */}
      <div
        className={`fixed top-20 left-0 right-0 z-[39] xl:hidden bg-yai-navy border-b border-white/20 transition-all duration-300 overflow-hidden ${
          open ? "max-h-[calc(100vh-5rem)] overflow-y-auto opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <nav className="flex flex-col p-4 space-y-1">
          {!hideLanguages && <div className="px-4 pb-3 pt-1"><LangFlags big /></div>}
          {navLinks.map((link) => link.children ? (
            <div key={link.label}>
              <button
                type="button"
                onClick={() => setSub((v) => (v === link.label ? "" : link.label))}
                aria-expanded={sub === link.label}
                className="flex w-full items-center justify-between px-4 py-3 rounded-lg text-white/90 hover:text-yai-orange hover:bg-white/5 transition font-medium text-sm"
              >
                {link.label}
                <span className={`text-xs transition-transform ${sub === link.label ? "rotate-180" : ""}`}>▼</span>
              </button>
              {sub === link.label && (
                <div className="ml-4 border-l border-white/15 pl-2">
                  {link.children.map((child) => (
                    <Link key={child.href} href={child.href} onClick={() => { setOpen(false); setSub(""); }} className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg text-white/75 hover:text-yai-orange hover:bg-white/5 transition text-sm">
                      <span>{child.label}</span>
                      {child.label === t("nav.payment") && <span className="inline-flex items-center gap-1" aria-label="ABA KHQR" title="ABA KHQR">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/brand/aba.svg" alt="" className="h-3.5 w-auto rounded-[2px]" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/brand/khqr.svg" alt="" className="h-3.5 w-auto rounded-[2px]" />
                      </span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            link.href === "#chat" ? (
              /* Opens the same panel the desktop header and the floating
                 bubble open, rather than jumping to the email block. */
              <button
                key={link.href}
                type="button"
                onClick={() => { setOpen(false); window.dispatchEvent(new Event("yai-chat:open")); }}
                className="px-4 py-3 rounded-lg text-left text-white/90 hover:text-yai-orange hover:bg-white/5 transition font-medium text-sm"
              >
                {link.label}
              </button>
            ) : (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-4 py-3 rounded-lg text-white/90 hover:text-yai-orange hover:bg-white/5 transition font-medium text-sm"
            >
              {link.href === "/claude-exam" && <ClaudeMark className="mr-2 h-4 w-4 align-[-3px]" />}{link.label}
            </Link>
            )
          ))}

          {!hideLogin && (
            <a
              href="https://main.yaikh.com/login"
              onClick={() => setOpen(false)}
              className="px-4 py-3 mt-4 rounded-lg bg-yai-orange text-white hover:bg-yai-orange/90 transition font-semibold text-center text-sm"
            >
              {t("nav.login")} · {t("nav.loginSub")}
            </a>
          )}
        </nav>
      </div>

      {/* Spacer to prevent content overlap on mobile */}
      <div className="xl:hidden h-20" />
    </>
  );
}
