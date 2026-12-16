import { Main } from "./Main";
import { SideNav, TabBar } from "./Nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <div className="shell">
        <SideNav />
        <Main>{children}</Main>
      </div>
      <TabBar />
    </div>
  );
}
