import { Main } from "./Main";
import { SideNav, TabBar } from "./Nav";
import { Shortcuts } from "./Shortcuts";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <div className="shell">
        <SideNav />
        <Main>{children}</Main>
      </div>
      <TabBar />
      <Shortcuts />
    </div>
  );
}
