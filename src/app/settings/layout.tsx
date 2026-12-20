import { AppShell } from "@/components/layout/AppShell";

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return <AppShell>{children}</AppShell>;
}
