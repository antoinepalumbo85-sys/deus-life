import { SideNav, TabBar } from "./Nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <div className="shell">
        <SideNav />
        <main className="main">{children}</main>
      </div>
      <TabBar />
    </div>
  );
}
