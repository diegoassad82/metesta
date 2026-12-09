"use client";

import { AppProvider } from "@/lib/app-store";

export function Providers({ children }: { children: React.ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
