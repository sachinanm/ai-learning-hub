import Nav from "@/components/Nav";
import { requireAuth } from "@/lib/auth";
import { storageConfigured } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HubLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  return (
    <div className="shell">
      <Nav />
      <div className="main">
        <main className="container">
          {!storageConfigured() && (
            <p className="error">Storage is not configured. Set GITHUB_TOKEN and VAULT_REPO (or LOCAL_VAULT_DIR for local dev).</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
