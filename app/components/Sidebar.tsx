"use client";

import React, { useState, useRef, type SVGProps, type JSX } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HomeIcon, DumbbellIcon, BookIcon, CalendarWeekIcon, HistoryIcon, TargetIcon, UserIcon, WorkoutIcon, DarkModeIcon, LightModeIcon, LogoutIcon } from "./icons";
import { useTheme } from "../context/ThemeContext";
import Image from "next/image";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  useRef(false);
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();

  async function handleLogout() {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/login");
  }

  const navLink = (href: string, label: string, type: string, Icon: (props: SVGProps<SVGSVGElement>) => JSX.Element) => {
    const active = pathname === href;
    return (
      <Link href={href} className={`${type} ${active ? "btn-sidebar-active" : ""}`}>
        <Icon className="icon" />
        {label}
      </Link>
    );
  };

  return (
    <>
      <button
        className="sidebar-menu-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        <span className={`sidebar-menu-bar ${open ? "sidebar-menu-bar-open-top" : ""}`} />
        <span className={`sidebar-menu-bar ${open ? "sidebar-menu-bar-open-mid" : ""}`} />
        <span className={`sidebar-menu-bar ${open ? "sidebar-menu-bar-open-bottom" : ""}`} />
      </button>

      <div
        className={`sidebar-overlay ${open ? "sidebar-overlay-open" : "sidebar-overlay-closed"}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? "sidebar-open" : "sidebar-closed"}`}>
        <div className="sidebar-header">
          <Image
              src="/logo.png"
              alt="logo"
              width={50}
              height={50}
          />
          <h2 className="sidebar-title">RepLog</h2>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-links">
            {[
              { href: "/", label: "Dashboard", Icon: HomeIcon },
              { href: "/pages/exercises", label: "Exercises", Icon: DumbbellIcon },
              { href: "/pages/workouts", label: "Workouts", Icon: WorkoutIcon },
              { href: "/pages/log", label: "Logs", Icon: BookIcon },
              { href: "/pages/history", label: "History", Icon: HistoryIcon },
              { href: "/pages/week", label: "Week", Icon: CalendarWeekIcon },
              { href: "/pages/goals", label: "Goals", Icon: TargetIcon },
            ].map(({ href, label, Icon }, i) => (
              <div
                key={href}
                className="animate-nav-item"
                style={{ "--delay": `${i * 40}ms` } as React.CSSProperties}
              >
                {navLink(href, label, "btn-sidebar", Icon)}
              </div>
            ))}
          </div>
          <div className="sidebar-footer">
            {navLink("/pages/profile", "", "btn-sidebar btn-sidebar-footer", UserIcon)}
            <button onClick={toggle} className="btn-sidebar btn-sidebar-footer" aria-label="Toggle theme">
              {theme === "dark" ? <DarkModeIcon className="icon" /> : <LightModeIcon className="icon" />}
            </button>
            <button onClick={handleLogout} className="btn-sidebar btn-sidebar-footer" aria-label="Log out">
              <LogoutIcon className="icon" />
            </button>
          </div>
        </nav>
      </aside>
    </>
  );
}