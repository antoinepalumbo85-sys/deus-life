const base = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const IconHome = () => <svg {...base}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
export const IconStudy = () => <svg {...base}><path d="M2 7l10-4 10 4-10 4z" /><path d="M6 9v5c0 2 3 3 6 3s6-1 6-3V9" /></svg>;
export const IconRun = () => <svg {...base}><circle cx="14" cy="4" r="2" /><path d="M6 21l3-6 3 2v4M9 15l2-6 4 3 3 1M11 9l-4 1-2 3" /></svg>;
export const IconSkills = () => <svg {...base}><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4" /></svg>;
export const IconMoon = () => <svg {...base}><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" /></svg>;
export const IconGear = () => <svg {...base}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></svg>;
export const Logo = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <circle cx="17" cy="11" r="7" fill="#1C1C1E" /><circle cx="10" cy="23" r="7" fill="#1C1C1E" /><circle cx="24" cy="23" r="7" fill="#F6C945" />
  </svg>
);
