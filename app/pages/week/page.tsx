"use client";

import { startTransition, useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import SummaryCards from "../../components/SummaryCards";
import Modal from "../../components/Modal";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
type Weekday = (typeof WEEKDAYS)[number];

type WeekEvent = { workoutId: number; title: string };
type WeekSchedule = Record<Weekday, WeekEvent[]>;
type Workout = { id: number; name: string; exerciseCount: number };

const EMPTY_SCHEDULE: WeekSchedule = {
  Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [],
};

function getTodayLabel(): Weekday | null {
  const jsDay = new Date().getDay();
  const map: Record<number, Weekday> = {
    1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 0: "Sun",
  };
  return map[jsDay] ?? null;
}

async function fetchSchedule(): Promise<WeekSchedule> {
  try {
    const res = await fetch("/api/week-schedule");
    if (!res.ok) return { ...EMPTY_SCHEDULE };
    const data = await res.json();
    return { ...EMPTY_SCHEDULE, ...data };
  } catch {
    return { ...EMPTY_SCHEDULE };
  }
}

async function persistSchedule(schedule: WeekSchedule) {
  await fetch("/api/week-schedule", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(schedule),
  });
}

export default function YourWeekPage() {
  const [todayLabel, setTodayLabel] = useState<Weekday | null>(null);
  const [schedule, setSchedule] = useState<WeekSchedule>(EMPTY_SCHEDULE);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Weekday>("Mon");
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<number | null>(null);

  useEffect(() => {
    startTransition(() => setTodayLabel(getTodayLabel()));
    fetchSchedule().then((s) => setSchedule(s));
    fetch("/api/workouts")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setWorkouts(data));
  }, []);

  function openModal() {
    setSelectedDay(todayLabel ?? "Mon");
    setSelectedWorkoutId(workouts[0]?.id ?? null);
    setModalOpen(true);
  }

  function addWorkout() {
    if (!selectedWorkoutId) return;
    const workout = workouts.find((w) => w.id === selectedWorkoutId);
    if (!workout) return;
    const updated: WeekSchedule = {
      ...schedule,
      [selectedDay]: [
        ...schedule[selectedDay],
        { workoutId: workout.id, title: workout.name },
      ],
    };
    setSchedule(updated);
    persistSchedule(updated);
    setModalOpen(false);
  }

  function removeEvent(day: Weekday, index: number) {
    const updated: WeekSchedule = {
      ...schedule,
      [day]: schedule[day].filter((_, i) => i !== index),
    };
    setSchedule(updated);
    persistSchedule(updated);
  }

  const days = WEEKDAYS.map((label) => ({
    label,
    isToday: label === todayLabel,
    events: schedule[label] ?? [],
  }));

  const totalWorkouts = WEEKDAYS.reduce((sum, d) => sum + schedule[d].length, 0);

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
            <button className="btn btn-primary shrink-0" onClick={openModal}>Add workout</button>
          </div>

          {/* Calendar grid */}
          <div className="overflow-x-auto -mx-8 px-8 md:mx-0 md:px-0 pb-2">
            <div className="grid grid-cols-7 gap-2 min-w-240 max-w-5xl">
              {days.map(({ label, isToday, events }) => (
                <div
                  key={label}
                  className={`flex flex-col rounded-xl border transition-colors ${isToday ? "week-day-card-today" : "week-day-card"}`}
                >
                  <div className={`flex flex-row gap-2 px-3 pt-3 pb-2 border-b ${isToday ? "week-day-header-divider-today" : "week-day-header-divider"}`}>
                    <p className={`text-xs font-semibold uppercase tracking-widest ${isToday ? "week-day-label-today" : "week-day-label"}`}>
                      {label}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 p-2 flex-1 min-h-30">
                    {events.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                        <span className="week-day-empty text-xs">—</span>
                      </div>
                    ) : (
                      events.map((event, i) => (
                        <div key={i} className="week-event-strength week-event-wrap w-full rounded-lg border px-2 py-1.5 relative">
                          <p className="text-xs font-medium leading-tight pr-4">{event.title}</p>
                          <button
                            onClick={() => removeEvent(label, i)}
                            aria-label="Remove"
                            className="week-event-remove"
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Week summary cards */}
          <div className="mt-6">
            <SummaryCards cards={[
              { label: "Workouts", value: totalWorkouts },
              { label: "Rest days", value: days.filter((d) => d.events.length === 0).length },
              { label: "Active days", value: days.filter((d) => d.events.length > 0).length },
            ]} />
          </div>
        </div>
      </main>

      <Modal isOpen={modalOpen} onCloseAction={() => setModalOpen(false)} title="Add workout to week">
        <div className="week-modal-body">
          {workouts.length === 0 ? (
            <p className="week-modal-empty">
              No workouts yet. Create one first on the Workouts page.
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="week-modal-label">Day</label>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map((day) => (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`btn btn-sm rounded-lg py-2 text-xs font-semibold transition-colors ${selectedDay === day ? "btn-primary" : "btn-secondary"}`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="week-modal-label">Workout</label>
                <div className="week-modal-workout-list">
                  {workouts.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => setSelectedWorkoutId(w.id)}
                      className={`week-modal-workout-item ${selectedWorkoutId === w.id ? "week-modal-workout-item-selected" : ""}`}
                    >
                      <span className="font-medium">{w.name}</span>
                      <span className="week-modal-workout-count">{w.exerciseCount} ex.</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="week-modal-footer">
                <button className="btn btn-secondary btn-sm mt-3" onClick={() => setModalOpen(false)}>Cancel</button>
                <button
                  className="btn btn-primary btn-sm mt-3"
                  onClick={addWorkout}
                  disabled={!selectedWorkoutId}
                >
                  Add
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}