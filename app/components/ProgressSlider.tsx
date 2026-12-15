"use client";

import React, { useRef, useState, useCallback } from "react";

type Props = {
    value: number;
    max: number;
    onChangeAction?: (value: number) => void;
    onCommitAction?: (value: number) => void;
    disabled?: boolean;
};

export default function ProgressSlider({ value, max, onChangeAction: onChange, onCommitAction: onCommit, disabled }: Props) {
    const pct = max === 0 ? 100 : Math.min(100, Math.max(0, (value / max) * 100));
    const trackRef = useRef<HTMLDivElement>(null);
    const [dragging, setDragging] = useState(false);

    const computeValue = useCallback(
        (clientX: number) => {
            const rect = trackRef.current?.getBoundingClientRect();
            if (!rect) return value;
            const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
            return Math.round(ratio * max);
        },
        [max, value]
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        onChange?.(computeValue(e.clientX));
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragging || disabled) return;
        onChange?.(computeValue(e.clientX));
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragging) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        setDragging(false);
        const committed = computeValue(e.clientX);
        onChange?.(committed);
        onCommit?.(committed);
    };

    return (
        <div
            ref={trackRef}
            role="slider"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : 0}
            className="progress-slider-track"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onKeyDown={(e) => {
                if (disabled) return;
                let next: number | null = null;
                if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                    e.preventDefault();
                    next = Math.min(max, value + 1);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                    e.preventDefault();
                    next = Math.max(0, value - 1);
                }
                if (next !== null) {
                    onChange?.(next);
                    onCommit?.(next);
                }
            }}
        >
            <div
                className="progress-slider-fill"
                style={{ width: `${pct}%` }}
            />
            {!disabled && (
                <div
                    className={`progress-slider-thumb${dragging ? " progress-slider-thumb-active" : ""}`}
                    style={{ left: `${pct}%` }}
                />
            )}
        </div>
    );
}