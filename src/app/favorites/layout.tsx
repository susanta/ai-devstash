import { AppShell } from "@/components/layout/AppShell";

export default function FavoritesLayout({ children }: LayoutProps<"/favorites">) {
  return <AppShell>{children}</AppShell>;
}
