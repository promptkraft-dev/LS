"use client";

import React from "react";
import { useLocale } from "@/context/LocaleContext";

export default function LanguageSelector() {
  const { uiLocale, setUiLocale, setNativeLocale } = useLocale();

  const toggleLanguage = () => {
    const nextLocale = uiLocale === "ru" ? "fr" : "ru";
    setUiLocale(nextLocale);
    setNativeLocale(nextLocale);
  };

  return (
    <button
      onClick={toggleLanguage}
      className="inline-flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded bg-white hover:bg-gray-50 active:scale-95 text-xs font-bold text-gray-700 transition-all cursor-pointer shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <span className="uppercase">{uiLocale}</span>
      <span className="text-gray-300">|</span>
      <span className="text-gray-500 font-normal">
        {uiLocale === "ru" ? "Русский" : "Français"}
      </span>
    </button>
  );
}
