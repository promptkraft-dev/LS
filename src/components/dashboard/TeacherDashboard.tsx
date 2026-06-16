"use client";

import React, { useState } from "react";

interface Student {
  id: string;
  name: string;
  password: string;
  status: "Active" | "Inactive";
}

interface Module {
  id: number;
  title: string;
  status: "Completed" | "Active" | "Locked";
}

interface Result {
  student: string;
  progress: number;
  timeSpent: string;
  grade: string;
}

interface VocabError {
  word: string;
  errorRate: number;
  reason: string;
}

interface GrammarError {
  topic: string;
  errorRate: number;
  reason: string;
}

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState<"group" | "process" | "results" | "heatmaps">("group");

  // Tab 1: Group state
  const [students, setStudents] = useState<Student[]>([
    { id: "1", name: "Anna Smirnova", password: "uH7x9p", status: "Active" },
    { id: "2", name: "Maxim Volkov", password: "qL2k8m", status: "Active" },
    { id: "3", name: "Elena Popova", password: "zW4n9s", status: "Active" },
    { id: "4", name: "Denis Orlov", password: "rT1v5c", status: "Active" },
    { id: "5", name: "Sofia Lebedeva", password: "yX8b3f", status: "Active" },
  ]);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFullName(val);
    if (val.trim() && !password) {
      setPassword(generateRandomPassword());
    } else if (!val.trim()) {
      setPassword("");
    }
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !password) return;

    const newStudent: Student = {
      id: Date.now().toString(),
      name: fullName.trim(),
      password: password,
      status: "Active",
    };

    setStudents((prev) => [...prev, newStudent]);
    setFullName("");
    setPassword("");
  };

  // Tab 2: Learning Process state
  const [modules, setModules] = useState<Module[]>([
    { id: 1, title: "Lektion 1: Begrüßung & Familie", status: "Completed" },
    { id: 2, title: "Lektion 2: Meine Wohnung", status: "Completed" },
    { id: 3, title: "Lektion 3: Essen und Trinken", status: "Completed" },
    { id: 4, title: "Lektion 4: Mein Alltag", status: "Completed" },
    { id: 5, title: "Lektion 5: Freizeit & Hobbys", status: "Completed" },
    { id: 6, title: "Lektion 6: Im Kaufhaus", status: "Completed" },
    { id: 7, title: "Lektion 7: Gesundheit & Körper", status: "Completed" },
    { id: 8, title: "Einheit 1: Stadtleben - Landleben", status: "Active" },
    { id: 9, title: "Einheit 2: Reisen & Verkehr", status: "Locked" },
    { id: 10, title: "Einheit 3: Beruf & Ausbildung", status: "Locked" },
  ]);

  const toggleModuleAccess = (id: number) => {
    setModules((prev) =>
      prev.map((mod) => {
        if (mod.id === id) {
          if (mod.status === "Active") {
            return { ...mod, status: "Locked" };
          } else if (mod.status === "Locked") {
            return { ...mod, status: "Active" };
          }
        }
        return mod;
      })
    );
  };

  // Tab 3: Results mock data
  const results: Result[] = [
    { student: "Anna Smirnova", progress: 100, timeSpent: "45 min", grade: "A" },
    { student: "Maxim Volkov", progress: 80, timeSpent: "32 min", grade: "B" },
    { student: "Elena Popova", progress: 100, timeSpent: "50 min", grade: "A" },
    { student: "Denis Orlov", progress: 40, timeSpent: "15 min", grade: "C" },
    { student: "Sofia Lebedeva", progress: 60, timeSpent: "25 min", grade: "B" },
  ];

  // Tab 4: Heatmaps data
  const vocabErrors: VocabError[] = [
    { word: "der Spielplatz", errorRate: 65, reason: "Confused article" },
    { word: "werden", errorRate: 40, reason: "Wrong conjugation" },
    { word: "der Frühling", errorRate: 35, reason: "Missing umlaut" },
  ];

  const grammarErrors: GrammarError[] = [
    { topic: "Errors with dass construction", errorRate: 70, reason: "Verb end position violation" },
    { topic: "Modal verb end position", errorRate: 50, reason: "Wrong infinitive order" },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Title */}
      <div className="pb-4 border-b border-gray-300">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Teacher Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Manage groups, configure the curriculum, and analyze classroom performance.</p>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-gray-300 bg-white p-1 rounded-lg shadow-sm w-full overflow-x-auto">
        {[
          { key: "group", label: "Group" },
          { key: "process", label: "Learning Process" },
          { key: "results", label: "Results" },
          { key: "heatmaps", label: "Knowledge Heatmaps" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 min-w-[120px] py-2.5 text-center text-sm font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active Tab Panel */}
      <div className="py-2">
        {/* GROUP TAB */}
        {activeTab === "group" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Add Student Form */}
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm space-y-4 h-fit">
              <h2 className="text-lg font-bold text-gray-900">Add New Student</h2>
              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="fullname" className="text-xs font-semibold text-gray-500 uppercase">
                    Full Name
                  </label>
                  <input
                    id="fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={handleNameChange}
                    placeholder="Enter student name..."
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="password" className="text-xs font-semibold text-gray-500 uppercase">
                    Password
                  </label>
                  <input
                    id="password"
                    type="text"
                    readOnly
                    value={password}
                    placeholder="Generated automatically..."
                    className="w-full px-3 py-2 border border-gray-250 bg-gray-50 text-gray-700 rounded focus:outline-none text-sm font-mono cursor-not-allowed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!fullName.trim()}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded shadow transition-colors text-sm cursor-pointer"
                >
                  Add Student
                </button>
              </form>
            </div>

            {/* Students Table */}
            <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg p-5 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-gray-900">Group Roster ({students.length} students)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500 uppercase text-[10px] font-bold tracking-wider bg-gray-50">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Generated Password</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {students.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-gray-900">{student.name}</td>
                        <td className="py-3.5 px-4 font-mono text-gray-650">{student.password}</td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                            {student.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* LEARNING PROCESS TAB */}
        {activeTab === "process" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">Module Access Control</h2>
              <span className="text-xs font-medium text-gray-500">Enable or disable educational content for the classroom.</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {modules.map((mod) => {
                let badgeClass = "bg-gray-100 text-gray-600 border-gray-300";
                let bgCard = "bg-white border-gray-200";

                if (mod.status === "Completed") {
                  badgeClass = "bg-green-150 text-green-800 border-green-300";
                  bgCard = "bg-white border-gray-200 opacity-80";
                } else if (mod.status === "Active") {
                  badgeClass = "bg-blue-100 text-blue-800 border-blue-200 font-bold";
                  bgCard = "bg-blue-50/30 border-blue-200 ring-2 ring-blue-500/10";
                } else if (mod.status === "Locked") {
                  badgeClass = "bg-red-50 text-red-700 border-red-200";
                  bgCard = "bg-white border-gray-200 opacity-70";
                }

                return (
                  <div key={mod.id} className={`p-5 rounded-lg border flex flex-col justify-between space-y-4 shadow-sm transition-all ${bgCard}`}>
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-gray-400">MODULE #{mod.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${badgeClass}`}>
                          {mod.status}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-gray-900">{mod.title}</h3>
                    </div>

                    <div className="pt-2">
                      {mod.status === "Completed" && (
                        <button disabled className="w-full py-1.5 bg-gray-100 border border-gray-200 text-gray-400 rounded text-xs font-bold cursor-not-allowed">
                          Completed
                        </button>
                      )}

                      {mod.status === "Active" && (
                        <button
                          onClick={() => toggleModuleAccess(mod.id)}
                          className="w-full py-1.5 bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 rounded text-xs font-bold transition-colors cursor-pointer"
                        >
                          Close Access
                        </button>
                      )}

                      {mod.status === "Locked" && (
                        <button
                          onClick={() => toggleModuleAccess(mod.id)}
                          className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition-colors cursor-pointer"
                        >
                          Open for Group
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RESULTS TAB */}
        {activeTab === "results" && (
          <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Gradebook & Activity Report</h2>
              <span className="text-xs font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded">
                Active Module: Einheit 1
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 uppercase text-[10px] font-bold tracking-wider bg-gray-50">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Module Progress</th>
                    <th className="py-3 px-4">Time Spent</th>
                    <th className="py-3 px-4">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {results.map((res, idx) => {
                    let gradeColor = "bg-green-50 text-green-700 border-green-200";
                    if (res.grade === "B") gradeColor = "bg-blue-50 text-blue-700 border-blue-200";
                    if (res.grade === "C") gradeColor = "bg-orange-50 text-orange-700 border-orange-200";

                    return (
                      <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-gray-900">{res.student}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-[150px]">
                            <span className="text-xs font-bold text-gray-650 w-10">{res.progress}%</span>
                            <div className="flex-1 bg-gray-200 h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${res.progress === 100 ? "bg-green-500" : "bg-blue-600"}`}
                                style={{ width: `${res.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">{res.timeSpent}</td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${gradeColor}`}>
                            {res.grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HEATMAPS TAB */}
        {activeTab === "heatmaps" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Vocabulary Bottlenecks */}
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm space-y-4">
              <div className="border-b border-gray-100 pb-2 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Vocabulary Bottlenecks</h2>
                <span className="text-[10px] uppercase font-bold text-red-500 px-2 py-0.5 bg-red-50 rounded border border-red-200">
                  Critical
                </span>
              </div>
              <p className="text-xs text-gray-500">Vocabulary items that students struggle with the most (highest error rates).</p>

              <div className="space-y-4 pt-2">
                {vocabErrors.map((error, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-gray-900">{error.word}</span>
                      <span className="font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">{error.errorRate}% Errors</span>
                    </div>
                    <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden border border-gray-200">
                      <div
                        className="bg-red-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${error.errorRate}%` }}
                      ></div>
                    </div>
                    <div className="text-[11px] text-gray-400 italic">
                      Primary issue: {error.reason}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Grammar Stumbling Blocks */}
            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm space-y-4">
              <div className="border-b border-gray-100 pb-2 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Grammar Stumbling Blocks</h2>
                <span className="text-[10px] uppercase font-bold text-red-500 px-2 py-0.5 bg-red-50 rounded border border-red-200">
                  Critical
                </span>
              </div>
              <p className="text-xs text-gray-500">Sentence structures and syntax configurations causing grammatical confusion.</p>

              <div className="space-y-4 pt-2">
                {grammarErrors.map((error, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-gray-900">{error.topic}</span>
                      <span className="font-bold text-red-650 bg-red-50 px-1.5 py-0.5 rounded">{error.errorRate}% Errors</span>
                    </div>
                    <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden border border-gray-200">
                      <div
                        className="bg-red-400 h-full rounded-full transition-all duration-300"
                        style={{ width: `${error.errorRate}%` }}
                      ></div>
                    </div>
                    <div className="text-[11px] text-gray-400 italic">
                      Primary issue: {error.reason}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
