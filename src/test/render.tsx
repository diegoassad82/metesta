import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { AppProvider } from "@/lib/app-store";

function Providers({ children }: { children: ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}

export function renderWithApp(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  return render(ui, { wrapper: Providers, ...options });
}

export * from "@testing-library/react";
