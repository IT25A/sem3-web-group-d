"use client";

import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Modal from "../../components/Modal";
import SummaryCards from "../../components/SummaryCards";
import { TrashIcon, EditIcon, CheckmarkIcon } from "../../components/icons";
import ProgressSlider from "../../components/ProgressSlider";

type GoalCategory = "strength" | "cardio" | "body" | "habit";
type GoalStatus = "active" | "completed";
type FilterCategory = "All" | GoalCategory;

type Goal = {
    id: number;
    userId: number;
    title: string;
    category: GoalCategory;
    targetValue: number;
    currentValue: number;
    unit: string;
    deadline?: string | null;
    status: GoalStatus;
    createdAt: string;
};

type GoalForm = {
    title: string;
    category: GoalCategory;
    targetValue: string;
    currentValue: string;
    unit: string;
    deadline: string;
};

const CATEGORIES: FilterCategory[] = ["All", "strength", "cardio", "body", "habit"];

const CATEGORY_LABEL: Record<GoalCategory, string> = {
    strength: "Strength",
    cardio: "Cardio",
    body: "Body",
    habit: "Habit",
};

const EMPTY_FORM: GoalForm = {
    title: "",
    category: "strength",
    targetValue: "",
    currentValue: "",
    unit: "",
    deadline: "",
};

function formatDeadline(iso: string): string {
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
}

function getProgressPct(goal: Goal): number {
    if (goal.targetValue === 0) return 100;
    return Math.min(100, Math.max(0, Math.round((goal.currentValue / goal.targetValue) * 100)));
}

function buildPayload(form: GoalForm) {
    return {
        title: form.title,
        category: form.category,
        targetValue: parseFloat(form.targetValue),
        currentValue: form.currentValue ? parseFloat(form.currentValue) : 0,
        unit: form.unit,
        deadline: form.deadline || null,
    };
}

export default function GoalsPage() {
    const [goals, setGoals] = useState<Goal[]>([]);
    const [activeFilter, setActiveFilter] = useState<FilterCategory>("All");
    const [addModalOpen, setAddModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState<GoalForm>(EMPTY_FORM);

    useEffect(() => {
        fetch("/api/goals")
            .then((r) => r.json())
            .then((data) => Array.isArray(data) && setGoals(data));
    }, []);

    const filtered =
        activeFilter === "All" ? goals : goals.filter((g) => g.category === activeFilter);

    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.status === "completed").length;
    const activeGoals = goals.filter((g) => g.status === "active").length;

    async function updateCurrentValue(goal: Goal, newValue: number) {
        await fetch(`/api/goals/${goal.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currentValue: newValue }),
        });
    }

    function updateLocalValue(goal: Goal, newValue: number) {
        setGoals((prev) =>
            prev.map((g) => (g.id === goal.id ? { ...g, currentValue: newValue } : g))
        );
    }

    async function markComplete(goal: Goal) {
        const res = await fetch(`/api/goals/${goal.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "completed", currentValue: goal.targetValue, completedAt: new Date().toISOString() }),
        });
        if (res.ok) {
            const updated = await res.json();
            setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
        }
    }

    async function deleteGoal(id: number) {
        const res = await fetch(`/api/goals/${id}`, { method: "DELETE" });
        if (res.ok) {
            setGoals((prev) => prev.filter((g) => g.id !== id));
        }
    }

    function openEdit(goal: Goal) {
        setEditingGoal(goal);
        setForm({
            title: goal.title,
            category: goal.category,
            targetValue: String(goal.targetValue),
            currentValue: String(goal.currentValue),
            unit: goal.unit,
            deadline: goal.deadline ?? "",
        });
    }

    function closeEdit() {
        setEditingGoal(null);
        setForm(EMPTY_FORM);
    }

    async function handleAddGoal(e: { preventDefault: () => void }) {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        const res = await fetch("/api/goals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPayload(form)),
        });
        if (res.ok) {
            const newGoal = await res.json();
            setGoals((prev) => [newGoal, ...prev]);
            setAddModalOpen(false);
            setForm(EMPTY_FORM);
        }
        setSubmitting(false);
    }

    async function handleEditGoal(e: { preventDefault: () => void }) {
        e.preventDefault();
        if (submitting || !editingGoal) return;
        setSubmitting(true);
        const res = await fetch(`/api/goals/${editingGoal.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPayload(form)),
        });
        if (res.ok) {
            const updated = await res.json();
            setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
            closeEdit();
        }
        setSubmitting(false);
    }

    return (
        <div className="page">
            <Sidebar />
            <main className="page-content">
                <div className="w-full max-w-5xl">

                    {/* Header */}
                    <div className="flex items-start justify-between gap-4 mb-6">
                        <div className="flex flex-col gap-1">
                            <h1 className="page-title mb-0">Goals</h1>
                            <p className="page-subtitle mb-0">Set and track your fitness goals.</p>
                        </div>
                        <button className="btn btn-primary shrink-0" onClick={() => setAddModalOpen(true)}>
                            Add goal
                        </button>
                    </div>

                    {/* Summary stats */}
                    <div className="mb-6">
                        <SummaryCards cards={[
                            { label: "Total goals", value: totalGoals },
                            { label: "Completed", value: completedGoals },
                            { label: "In progress", value: activeGoals },
                        ]} />
                    </div>

                    {/* Filter row */}
                    <div className="flex items-center gap-2 mb-5 flex-wrap">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setActiveFilter(cat)}
                                className={`btn btn-sm ${activeFilter === cat ? "btn-primary" : "btn-secondary"}`}
                            >
                                {cat === "All" ? "All" : CATEGORY_LABEL[cat as GoalCategory]}
                            </button>
                        ))}
                    </div>

                    {/* Goal cards grid */}
                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-2">
                            <span className="text-sm" style={{ color: "var(--color-text-faint)" }}>
                                {goals.length === 0
                                    ? "No goals yet — add one to get started."
                                    : "No goals in this category."}
                            </span>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filtered.map((goal) => {
                                const pct = getProgressPct(goal);
                                const isComplete = goal.status === "completed";
                                return (
                                    <div
                                        key={goal.id}
                                        className={`goal-card ${isComplete ? "goal-card-completed" : ""} rounded-xl border p-4 flex flex-col gap-3 transition-opacity`}
                                    >
                                        {/* Card header */}
                                        <div className="flex items-start justify-between gap-2">
                                            <span
                                                className="text-sm font-semibold leading-snug"
                                                style={{ color: "var(--color-text-primary)" }}
                                            >
                                                {goal.title}
                                            </span>
                                            <span
                                                className={`goal-badge-${goal.category} shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border`}
                                            >
                                                {CATEGORY_LABEL[goal.category]}
                                            </span>
                                        </div>

                                        {/* Progress slider */}
                                        <div>
                                            <ProgressSlider
                                                value={goal.currentValue}
                                                max={goal.targetValue}
                                                disabled={isComplete}
                                                onChangeAction={(v) => updateLocalValue(goal, v)}
                                                onCommitAction={(v) => updateCurrentValue(goal, v)}
                                            />
                                            <div className="flex items-center justify-between mt-1.5">
                                                <span
                                                    className="text-xs"
                                                    style={{ color: "var(--color-text-muted)" }}
                                                >
                                                    {goal.currentValue} / {goal.targetValue} {goal.unit}
                                                </span>
                                                <span
                                                    className="text-xs font-medium"
                                                    style={{ color: "var(--color-text-secondary)" }}
                                                >
                                                    {pct}%
                                                </span>
                                            </div>
                                        </div>

                                        {/* Card footer */}
                                        <div className="flex items-center justify-between mt-auto pt-1">
                                            {goal.deadline ? (
                                                <span
                                                    className="text-xs"
                                                    style={{ color: "var(--color-text-faint)" }}
                                                >
                                                    Due {formatDeadline(goal.deadline)}
                                                </span>
                                            ) : (
                                                <span />
                                            )}

                                            <div className="flex items-center gap-1">
                                                {!isComplete && (
                                                    <button
                                                        onClick={() => markComplete(goal)}
                                                        className="btn btn-icon btn-sm"
                                                    >
                                                        <CheckmarkIcon className="icon" />
                                                    </button>
                                                )}
                                                {isComplete && (
                                                    <span
                                                        className="text-xs font-medium mr-2"
                                                        style={{ color: "var(--color-brand-text)" }}
                                                    >
                                                        Completed
                                                    </span>
                                                )}
                                                <button
                                                    onClick={() => openEdit(goal)}
                                                    className="btn btn-icon btn-sm"
                                                    aria-label="Edit goal"
                                                >
                                                    <EditIcon className="icon" />
                                                </button>
                                                <button
                                                    onClick={() => deleteGoal(goal.id)}
                                                    className="btn btn-icon btn-sm btn-destructive"
                                                    aria-label="Delete goal"
                                                >
                                                    <TrashIcon className="icon" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            {/* Add goal modal */}
            <Modal isOpen={addModalOpen} onCloseAction={() => { setAddModalOpen(false); setForm(EMPTY_FORM); }} title="Add goal">
                <GoalForm
                    form={form}
                    setForm={setForm}
                    onSubmit={handleAddGoal}
                    onCancel={() => { setAddModalOpen(false); setForm(EMPTY_FORM); }}
                    submitting={submitting}
                    submitLabel="Add"
                />
            </Modal>

            {/* Edit goal modal */}
            <Modal isOpen={!!editingGoal} onCloseAction={closeEdit} title="Edit goal">
                <GoalForm
                    form={form}
                    setForm={setForm}
                    onSubmit={handleEditGoal}
                    onCancel={closeEdit}
                    submitting={submitting}
                    submitLabel="Save"
                />
            </Modal>
        </div>
    );
}

function GoalForm({
    form,
    setForm,
    onSubmit,
    onCancel,
    submitting,
    submitLabel,
}: {
    form: GoalForm;
    setForm: (f: GoalForm) => void;
    onSubmit: (e: { preventDefault: () => void }) => void;
    onCancel: () => void;
    submitting: boolean;
    submitLabel: string;
}) {
    return (
        <form className="flex flex-col gap-4 min-w-72" onSubmit={onSubmit}>
            <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    Goal title
                </label>
                <input
                    type="text"
                    placeholder="e.g. Bench 100 kg"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="input"
                    required
                />
            </div>

            <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    Category
                </label>
                <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as GoalCategory })}
                    className="input"
                >
                    <option value="strength">Strength</option>
                    <option value="cardio">Cardio</option>
                    <option value="body">Body</option>
                    <option value="habit">Habit</option>
                </select>
            </div>

            <div className="flex gap-3">
                <div className="flex flex-col gap-1 flex-1">
                    <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                        Target
                    </label>
                    <input
                        type="number"
                        placeholder="100"
                        value={form.targetValue}
                        onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                        className="input"
                        required
                        min={0}
                        step="any"
                    />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                    <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                        Unit
                    </label>
                    <input
                        type="text"
                        placeholder="kg"
                        value={form.unit}
                        onChange={(e) => setForm({ ...form, unit: e.target.value })}
                        className="input"
                        required
                    />
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    Current value
                </label>
                <input
                    type="number"
                    placeholder="0"
                    value={form.currentValue}
                    onChange={(e) => setForm({ ...form, currentValue: e.target.value })}
                    className="input"
                    min={0}
                    step="any"
                />
            </div>

            <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    Deadline{" "}
                    <span style={{ color: "var(--color-text-faint)" }}>(optional)</span>
                </label>
                <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="input"
                />
            </div>

            <div className="flex gap-2 justify-end pt-1">
                <button type="button" onClick={onCancel} className="btn btn-secondary btn-sm">
                    Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                    {submitting ? "Saving…" : submitLabel}
                </button>
            </div>
        </form>
    );
}