import { AppShell } from "@/components/AppShell";

// Affiché tout de suite au changement de page, le temps que les données arrivent.
export default function Loading() {
  return (
    <AppShell>
      <div className="skel" style={{ height: 56, width: "55%", borderRadius: 18 }} />
      <div className="row">
        <div className="skel f15" style={{ height: 260 }} />
        <div className="skel f1" style={{ height: 260 }} />
      </div>
      <div className="row">
        <div className="skel f1" style={{ height: 200 }} />
        <div className="skel f1" style={{ height: 200 }} />
      </div>
    </AppShell>
  );
}
