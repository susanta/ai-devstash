import { AppShell } from "@/components/layout/AppShell";

export default function CollectionsLayout({ children }: LayoutProps<"/collections">) {
  return <AppShell>{children}</AppShell>;
}
