"use client";

import { startTransition, useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const SAMPLE_EVENTS: Record<string, { time: string; title: string; type: "strength" | "cardio" }[]> = {
  Mon: [{ time: "07:00", title: "Upper Body Strength", type: "strength" }],
  Tue: [{ time: "18:00", title: "5K Run", type: "cardio" }],
  Wed: [{ time: "06:30", title: "Pull Day", type: "strength" }, { time: "12:00", title: "Core Circuit", type: "strength" }],
  Thu: [],
  Fri: [{ time: "07:30", title: "Push Day", type: "strength" }],
  Sat: [],
  Sun: [],
};

const TYPE_STYLES = {
  strength: "week-event-strength",
  cardio:   "week-event-cardio",
};

function getTodayLabel(): (typeof WEEKDAYS)[number] | null {
  const jsDay = new Date().getDay();
  const map: Record<number, (typeof WEEKDAYS)[number]> = {
    1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 0: "Sun",
  };
  return map[jsDay] ?? null;
}

export default function YourWeekPage() {
  const [todayLabel, setTodayLabel] = useState<(typeof WEEKDAYS)[number] | null>(null);

  useEffect(() => {
    startTransition(() => {
      setTodayLabel(getTodayLabel());
    });
  }, []);

  const days = WEEKDAYS.map((label) => ({
    label,
    isToday: label === todayLabel,
    events: SAMPLE_EVENTS[label] ?? [],
  }));

  const totalWorkouts = Object.values(SAMPLE_EVENTS).flat().length;

  return (
    <div className="page">
      <Sidebar />
      <main className="page-content">
        <div className="w-full max-w-5xl">

          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <h1 className="page-title mb-0">Your Week</h1>
              <p className="page-subtitle mb-0">Plan and review your weekly training schedule.</p>
            </div>
          </div>

          {/* Legend + Add workout */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-4">
              {(["strength", "cardio"] as const).map((type) => (
                <div key={type} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full border ${
                    type === "strength"
                      ? "week-event-strength"
                      : "week-event-cardio"
                  }`} />
                  <span className="week-legend-label text-xs capitalize">{type}</span>
                </div>
              ))}
            </div>
            <button className="btn btn-primary shrink-0">Add workout</button>
          </div>

          {/* Calendar grid */}
          <div className="overflow-x-auto -mx-8 px-8 md:mx-0 md:px-0 pb-2">
            <div className="grid grid-cols-7 gap-2 min-w-240 max-w-5xl">
              {days.map(({ label, isToday, events }) => (
                <div
                  key={label}
                  className={`flex flex-col rounded-xl border transition-colors ${
                    isToday ? "week-day-card-today" : "week-day-card"
                  }`}
                >
                  {/* Day header */}
                  <div className={`flex flex-row gap-2 px-3 pt-3 pb-2 border-b ${
                    isToday ? "week-day-header-divider-today" : "week-day-header-divider"
                  }`}>
                    <p className={`text-xs font-semibold uppercase tracking-widest ${
                      isToday ? "week-day-label-today" : "week-day-label"
                    }`}>
                      {label}
                    </p>
                  </div>

                  {/* Events */}
                  <div className="flex flex-col gap-1.5 p-2 flex-1 min-h-30">
                    {events.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                        <span className="week-day-empty text-xs">—</span>
                      </div>
                    ) : (
                      events.map((event, i) => (
                        <button
                          key={i}
                          className={`w-full text-left rounded-lg border px-2 py-1.5 transition-opacity ${TYPE_STYLES[event.type]}`}
                        >
                          <p className="text-xs font-medium leading-tight">{event.title}</p>
                          <p className="text-xs opacity-60 mt-0.5">{event.time}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Week summary cards */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { label: "Workouts", value: totalWorkouts },
              { label: "Rest days", value: days.filter((d) => d.events.length === 0).length },
              { label: "Active days", value: days.filter((d) => d.events.length > 0).length },
            ].map(({ label, value }) => (
              <div key={label} className="week-summary-card flex flex-col justify-between px-4 py-3 rounded-xl border">
                <span className="week-summary-label text-xs">{label}</span>
                <span className="week-summary-value text-lg font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}