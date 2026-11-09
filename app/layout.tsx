import "./globals.css";
import Link from "next/link";

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
        <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <nav
            style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 24px",
                background: "#1a1a2e",
                color: "white",
            }}
        >
            <Link
                href="/"
                style={{ color: "white", fontWeight: 700, textDecoration: "none", fontSize: 18 }}
            >
                Admin
            </Link>

            <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
                <Link href="/dashboard" style={navLink}>
                    Dashboard
                </Link>
                <Link href="/users" style={navLink}>
                    Users
                </Link>
                <Link href="/media" style={navLink}>
                    Media
                </Link>
                <Link href="/prompt_chains" style={navLink}>
                    Prompt chains
                </Link>
                <Link href="/prompt_chain_mix" style={navLink}>
                    Chain mix
                </Link>
                <Link href="/prompt-chain-steps" style={navLink}>
                    Chain steps
                </Link>
                <Link href="/generation_requests" style={navLink}>
                    Generation requests
                </Link>
                <Link href="/ai_generation_examples" style={navLink}>
                    AI examples
                </Link>
                <Link href="/terms" style={navLink}>
                    Terms
                </Link>
                <Link href="/llm_models" style={navLink}>
                    LLM models
                </Link>
                <Link href="/llm_providers" style={navLink}>
                    LLM providers
                </Link>
                <Link href="/llm_responses" style={navLink}>
                    LLM responses
                </Link>
                <Link href="/allowed_signup_domains" style={navLink}>
                    Signup domains
                </Link>
                <Link href="/whitelisted_emails" style={navLink}>
                    Whitelisted emails
                </Link>
                <Link href="/votes" style={navLink}>
                    Votes
                </Link>
                <Link href="/login" style={navLink}>
                    Log in
                </Link>
            </div>
        </nav>
        {children}
        </body>
        </html>
    );
}

const navLink: React.CSSProperties = {
    color: "#e4def0",
    textDecoration: "none",
};
