"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  {
    label: "Overview",
    links: [{ href: "/dashboard", label: "Dashboard", icon: "▦" }],
  },
  {
    label: "Community",
    links: [
      { href: "/users", label: "Users", icon: "◉" },
      { href: "/media", label: "Generated media", icon: "▧" },
      { href: "/votes", label: "Votes & ratings", icon: "↕" },
    ],
  },
  {
    label: "AI workspace",
    links: [
      { href: "/generation_requests", label: "Generation requests", icon: "↗" },
      { href: "/llm_responses", label: "LLM responses", icon: "⌁" },
      { href: "/ai_generation_examples", label: "Examples", icon: "✳" },
      { href: "/prompt_chains", label: "Prompt chains", icon: "⟶" },
      { href: "/prompt-chain-steps", label: "Chain steps", icon: "☷" },
      { href: "/prompt_chain_mix", label: "Chain mix", icon: "◫" },
    ],
  },
  {
    label: "Configuration",
    links: [
      { href: "/terms", label: "Terms", icon: "Aa" },
      { href: "/llm_models", label: "LLM models", icon: "◌" },
      { href: "/llm_providers", label: "LLM providers", icon: "◇" },
      { href: "/allowed_signup_domains", label: "Signup domains", icon: "◎" },
      { href: "/whitelisted_emails", label: "Email allowlist", icon: "@" },
    ],
  },
];

export default function AdminShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  const current = sections.flatMap((section) => section.links).find((link) => pathname === link.href || pathname.startsWith(`${link.href}/`));

  return (
    <div className="admin-frame">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/dashboard">
          <span className="admin-brand-mark">H</span>
          <span><strong>Humor Project</strong><small>ADMIN CONSOLE</small></span>
        </Link>
        <div className="admin-sidebar-rule" />
        <nav className="admin-nav" aria-label="Admin navigation">
          {sections.map((section) => (
            <div className="admin-nav-section" key={section.label}>
              <p>{section.label}</p>
              {section.links.map((link) => {
                const active = current?.href === link.href;
                return <Link aria-current={active ? "page" : undefined} className={`admin-nav-link${active ? " is-active" : ""}`} href={link.href} key={link.href}>
                  <span className="admin-nav-icon" aria-hidden="true">{link.icon}</span><span>{link.label}</span>
                </Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-bottom"><span className="admin-live-dot" />Protected superadmin area</div>
      </aside>
      <div className="admin-stage">
        <header className="admin-topbar">
          <div className="admin-breadcrumb"><span>Workspace</span><b>/</b><strong>{current?.label ?? "Admin"}</strong></div>
          <div className="admin-topbar-user"><span className="admin-access-pill"><i /> Superadmin</span><span className="admin-user-avatar">{email.slice(0, 1).toUpperCase() || "A"}</span><span className="admin-user-email">{email}</span></div>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
