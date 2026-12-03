"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, toast, type ToasterProps } from "sonner";

/** App-wide toaster, styled with Datcha tokens. Use `toast()` from this module. */
function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={(resolvedTheme as ToasterProps["theme"]) ?? "light"}
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[var(--radius-card)] !border-champagne !bg-card !text-card-foreground !shadow-warm !font-sans dark:!border-border",
          description: "!text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster, toast };
