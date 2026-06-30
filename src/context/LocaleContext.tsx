"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export type Locale = "ru" | "fr";

interface LocaleContextType {
  uiLocale: Locale;
  nativeLocale: Locale;
  setUiLocale: (locale: Locale) => void;
  setNativeLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [uiLocale, setUiLocale] = useState<Locale>("fr");
  const [nativeLocale, setNativeLocale] = useState<Locale>("fr");

  return (
    <LocaleContext.Provider
      value={{
        uiLocale,
        nativeLocale,
        setUiLocale,
        setNativeLocale,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
