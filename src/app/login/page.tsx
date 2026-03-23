import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") ? params.next : "/";

  return (
    <main className="page-shell">
      <div className="page-grid" style={{ maxWidth: 560 }}>
        <section className="card stack-gap">
          <div>
            <span className="eyebrow">Protected app</span>
            <h1 style={{ fontSize: "2.4rem", lineHeight: 1.05 }}>Unlock Policy Ping</h1>
            <p style={{ marginTop: 12, color: "var(--muted)", lineHeight: 1.6 }}>
              This app may contain real employee policy data, so it stays behind a simple password gate.
            </p>
          </div>
          <LoginForm next={next} />
        </section>
      </div>
    </main>
  );
}
