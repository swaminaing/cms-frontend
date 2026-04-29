import { useEffect, useState } from "react";
import { Link } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import {
  getMyStudentActiveClassSession,
  getMyStudentProgram,
  type MyStudentActiveClassSession,
  type MyStudentProgram,
} from "../../api/student";

function formatDateTime(value?: string | null) {
  if (!value) return "N/A";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function StudentClassesPage() {
  const [program, setProgram] = useState<MyStudentProgram | null>(null);
  const [activeSession, setActiveSession] =
    useState<MyStudentActiveClassSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClasses = async () => {
    setLoading(true);
    setError("");

    try {
      const [programRes, activeSessionRes] = await Promise.all([
        getMyStudentProgram(),
        getMyStudentActiveClassSession(),
      ]);

      if (programRes.status === "success" && programRes.data) {
        setProgram(programRes.data);
      } else {
        setProgram(null);
        setError(programRes.message ?? "Failed to load your class details");
      }

      if (activeSessionRes.status === "success") {
        setActiveSession(activeSessionRes.data ?? null);
      } else {
        setActiveSession(null);
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to load your class details";
      setProgram(null);
      setActiveSession(null);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadClasses();
  }, []);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              Active Class Session
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              When your class has an active attendance session, the QR and
              check-in link appear here.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">
            Loading active session...
          </p>
        ) : !activeSession ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
            No active class session is available right now.
          </div>
        ) : (
          <div className="mt-5 grid gap-6 lg:grid-cols-[0.95fr,1.05fr]">
            <div className="flex justify-center rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
              {activeSession.checkInUrl ? (
                <QRCodeSVG
                  value={activeSession.checkInUrl}
                  size={220}
                  includeMargin
                />
              ) : (
                <p className="text-sm text-slate-500">
                  Attendance QR not available yet.
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                  Ready for attendance
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {activeSession.className}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {activeSession.subjectName ??
                    "Subject information not available"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Class Session
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {activeSession.classSessionId}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Attendance Session
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {activeSession.attendanceSessionId ?? "Active"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Started At
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDateTime(activeSession.startedAt)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (activeSession.checkInUrl) {
                      window.location.href = activeSession.checkInUrl;
                    }
                  }}
                  className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow hover:bg-emerald-700"
                >
                  Open Check-In Page
                </button>

                {activeSession.checkInUrl && (
                  <a
                    href={activeSession.checkInUrl}
                    target="_self"
                    rel="noreferrer"
                    className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow hover:bg-emerald-700"
                  >
                    Open Full Link
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              My Classes
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              View the classes assigned to your student profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadClasses()}
            disabled={loading}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">
            Loading class details...
          </p>
        ) : error ? (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : !program || !program.classes || program.classes.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
            No classes assigned yet.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {program.classes.map((classItem) => (
              <div
                key={classItem.classId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                  Class
                </p>
                <p className="mt-2 text-xl font-semibold text-slate-900">
                  {classItem.className}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Class ID: {classItem.classId}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Program: {program.programName}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
