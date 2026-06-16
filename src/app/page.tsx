import React from "react";
import TeacherDashboard from "@/components/dashboard/TeacherDashboard";

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <main className="py-4">
        <TeacherDashboard />
      </main>
    </div>
  );
}
