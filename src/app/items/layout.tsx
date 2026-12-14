import { AppShell } from "@/components/layout/AppShell";

export default function ItemsLayout({ children }: LayoutProps<"/items">) {
  return <AppShell>{children}</AppShell>;
}
