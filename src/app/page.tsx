import React from "react";
import TrainerBase from "@/components/trainer/TrainerBase";

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Центральный интерактивный элемент */}
      <main id="trainer" className="py-4">
        <TrainerBase />
      </main>
    </div>
  );
}
