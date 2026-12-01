"use client";

import { useState, useRef, type SVGProps, type JSX } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HomeIcon, DumbbellIcon, BookIcon, CalendarWeekIcon, HistoryIcon, TargetIcon, UserIcon, WorkoutIcon, CogIcon, LogoutIcon } from "./icons";

export default function Sidebar() {
  const [open, setOpen] = useState(false);
    useRef(false);
    const pathname = usePathname();
    const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/login");
  }

  const navLink = (href: string, label: string, type: string, Icon: (props: SVGProps<SVGSVGElement>) => JSX.Element) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={`${type} ${active ? "btn-sidebar-active" : "dark:border-white/[.145]"}`}
      >
        <Icon className="icon" />
        {label}
      </Link>
    );
  };

  return (
    <>
      <button
        className="fixed top-4 left-4 z-30 flex flex-col gap-1.5 p-2 rounded-md bg-white dark:bg-gray-800 shadow md:hidden cursor-pointer"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        <span className={`block h-0.5 w-5 bg-gray-800 dark:bg-white transition-transform ${open ? "translate-y-2 rotate-45" : ""}`} />
        <span className={`block h-0.5 w-5 bg-gray-800 dark:bg-white transition-opacity ${open ? "opacity-0" : ""}`} />
        <span className={`block h-0.5 w-5 bg-gray-800 dark:bg-white transition-transform ${open ? "-translate-y-2 -rotate-45" : ""}`} />
      </button>

      <div
          className={`fixed inset-0 z-20 bg-black/40 md:hidden transition-opacity duration-300 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
          onClick={() => setOpen(false)}
        />

      <aside
        className={`
          fixed top-0 left-0 h-full w-64 bg-white dark:bg-gray-800 shadow-lg z-20 flex flex-col
          transition-transform duration-280 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        <div className="flex justify-center p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="py-4 text-2xl font-semibold text-gray-900 dark:text-white">RepLog</h2>
        </div>
        <nav className="flex flex-col justify-between p-4 flex-1">
            <div className="flex flex-col gap-2">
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
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    {navLink(href, label, "btn-sidebar", Icon)}
                  </div>
                ))}
            </div>
            <div className="flex gap-2">
                {navLink("/pages/profile", "", "btn-sidebar btn-sidebar-footer", UserIcon)}
                {navLink("", "", "btn-sidebar btn-sidebar-footer", CogIcon)}
                <button onClick={handleLogout} className="btn-sidebar btn-sidebar-footer" aria-label="Log out">
                  <LogoutIcon className="icon" />
                </button>
            </div>
        </nav>
      </aside>
    </>
  );
}