import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import api from "../api/client";

type AttendancePreview = {
  attendanceId: number;
  classSessionId: number;
  expires_at: string;
  classId: number;
  className: string;
};

type AttendanceRecord = {
  recordId: number;
  status: string;
  markedTime: string;
  attendanceSessionId: number;
};

type ApiResponse<T> = {
  status: "success" | "error";
  message?: string;
  data?: T;
};

function extractToken(input: string): string {
  const value = input.trim();
  if (!value) return "";

  try {
    const url = new URL(value);
    return (url.searchParams.get("token") ?? "").trim();
  } catch {
    return value;
  }
}

function formatDateTime(value?: string): string {
  if (!value) return "N/A";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function statusTone(status: string): string {
  switch (status.toLowerCase()) {
    case "present":
      return "bg-emerald-100 text-emerald-800";
    case "late":
      return "bg-amber-100 text-amber-800";
    case "absent":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default function StudentDashboard() {
  const location = useLocation();
  const isCheckInRoute = location.pathname === "/student/check-in";
  const queryToken = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return (params.get("token") ?? "").trim();
  }, [location.search]);

  const [tokenInput, setTokenInput] = useState(queryToken);
  const [preview, setPreview] = useState<AttendancePreview | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [previewing, setPreviewing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInComplete, setCheckInComplete] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const normalizedToken = useMemo(() => extractToken(tokenInput), [tokenInput]);
  const isQrWorkflow = isCheckInRoute || Boolean(queryToken);

  const loadHistory = async () => {
    setLoadingHistory(true);

    try {
      const res = await api.get<ApiResponse<AttendanceRecord[]>>(
        "/api/student/attendance/me",
      );

      if (res.data.status === "success") {
        setHistory(Array.isArray(res.data.data) ? res.data.data : []);
      } else {
        setHistory([]);
        setError(res.data.message ?? "Failed to load attendance history");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to load attendance history";
      setHistory([]);
      setError(message);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  useEffect(() => {
    if (!queryToken) return;
    setTokenInput(queryToken);
  }, [queryToken]);

  useEffect(() => {
    setCheckInComplete(false);
  }, [normalizedToken]);

  useEffect(() => {
    if (!queryToken) return;

    let cancelled = false;

    const autoPreview = async () => {
      setError("");
      setSuccess("");
      setPreviewing(true);

      try {
        const res = await api.post<ApiResponse<AttendancePreview>>(
          "/api/attendance/preview",
          { token: queryToken },
        );

        if (cancelled) return;

        if (res.data.status === "success" && res.data.data) {
          setPreview(res.data.data);
          setSuccess(
            "Attendance session detected. Review and confirm check-in.",
          );
          return;
        }

        setPreview(null);
        setError(res.data.message ?? "Unable to preview attendance session");
      } catch (err: unknown) {
        if (cancelled) return;

        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ?? "Unable to preview attendance session";
        setPreview(null);
        setError(message);
      } finally {
        if (!cancelled) setPreviewing(false);
      }
    };

    void autoPreview();

    return () => {
      cancelled = true;
    };
  }, [queryToken]);

  const handlePreview = async () => {
    setError("");
    setSuccess("");
    setPreview(null);

    if (!normalizedToken) {
      setError("Enter a QR token or paste the full student check-in URL.");
      return;
    }

    setPreviewing(true);
    try {
      const res = await api.post<ApiResponse<AttendancePreview>>(
        "/api/attendance/preview",
        { token: normalizedToken },
      );

      if (res.data.status === "success" && res.data.data) {
        setPreview(res.data.data);
        setSuccess("Attendance session is valid. You can check in now.");
        return;
      }

      setError(res.data.message ?? "Unable to preview attendance session");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Unable to preview attendance session";
      setError(message);
    } finally {
      setPreviewing(false);
    }
  };

  const handleCheckIn = async () => {
    setError("");
    setSuccess("");

    if (!normalizedToken) {
      setError("Enter a QR token before marking attendance.");
      return;
    }

    setCheckingIn(true);
    try {
      const res = await api.post<ApiResponse<null>>(
        "/api/attendance/check-in",
        {
          token: normalizedToken,
        },
      );

      if (res.data.status === "success") {
        setCheckInComplete(true);
        setSuccess(res.data.message ?? "Attendance marked successfully.");
        await loadHistory();
        return;
      }

      setError(res.data.message ?? "Failed to mark attendance");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to mark attendance";
      setError(message);
    } finally {
      setCheckingIn(false);
    }
  };

  if (isQrWorkflow) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-cyan-900 to-emerald-700 p-6 text-white shadow-xl">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200">
            QR Check-In
          </p>
          <h2 className="text-3xl font-semibold">
            Attendance for a specific class
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-cyan-50/90">
            Scan the teacher&apos;s QR code, open the link, and confirm
            attendance for that class session. You do not need to know the QR
            token manually.
          </p>
        </section>

        {(error || success) && (
          <section className="space-y-3">
            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}
            {!error && success && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {success}
              </div>
            )}
          </section>
        )}

        {!normalizedToken && (
          <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <h3 className="text-xl font-semibold text-slate-900">
              No QR session detected
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Open this page by scanning the teacher&apos;s QR code. The QR
              should send you to a link like `/student/check-in?token=...`.
            </p>
          </section>
        )}

        {normalizedToken && !checkInComplete && (
          <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <h3 className="text-xl font-semibold text-slate-900">
              Class Session Preview
            </h3>

            {!preview && (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
                {previewing
                  ? "Validating the QR session..."
                  : "This link does not have a valid active attendance session yet."}
              </div>
            )}

            {preview && (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl bg-cyan-50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
                    Ready to mark attendance
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {preview.className}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    This QR is tied to one active class session only.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Class ID
                    </p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {preview.classId}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Class Session
                    </p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {preview.classSessionId}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCheckIn()}
                  disabled={checkingIn || previewing}
                  className="w-full rounded-2xl bg-emerald-600 px-5 py-3 text-base font-semibold text-white shadow hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {checkingIn
                    ? "Marking attendance..."
                    : `Mark attendance for ${preview.className}`}
                </button>
              </div>
            )}
          </section>
        )}

        {checkInComplete && preview && (
          <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-emerald-200">
            <div className="rounded-2xl bg-emerald-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                Check-in complete
              </p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                {preview.className}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Your attendance has been recorded for this class session.
              </p>
              <p className="mt-3 text-sm text-slate-700">
                Recorded at {formatDateTime(new Date().toISOString())}
              </p>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-sky-950 via-cyan-900 to-emerald-800 p-6 text-white shadow-xl">
        <div className="max-w-3xl">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200">
            Student Attendance
          </p>
          <h2 className="text-3xl font-semibold">
            Check in to your class session
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-cyan-50/90">
            Paste the QR token or the teacher&apos;s check-in link to verify the
            session, then mark your attendance. Your recent attendance records
            are listed below for quick reference.
          </p>
        </div>
      </section>

      {(error || success) && (
        <section className="space-y-3">
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {!error && success && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
        <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <h3 className="text-xl font-semibold text-slate-900">
            Mark Attendance
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Enter the raw token or paste the full URL from the QR code.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="attendance-token"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                QR Token or Check-in URL
              </label>
              <textarea
                id="attendance-token"
                rows={4}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste token or URL here"
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-100"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handlePreview()}
                disabled={previewing || checkingIn}
                className="rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {previewing ? "Checking session..." : "Preview Session"}
              </button>
              <button
                type="button"
                onClick={() => void handleCheckIn()}
                disabled={!normalizedToken || checkingIn || previewing}
                className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {checkingIn ? "Marking attendance..." : "Mark Attendance"}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <h3 className="text-xl font-semibold text-slate-900">
            Session Preview
          </h3>
          {!preview && (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
              {previewing
                ? "Loading session details..."
                : "No session preview yet. Validate a token to see the class before checking in."}
            </div>
          )}

          {preview && (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl bg-cyan-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
                  Ready to Check In
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {preview.className}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Class ID
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {preview.classId}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Session ID
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {preview.classSessionId}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">
              My Attendance History
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Recent attendance records for your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHistory()}
            disabled={loadingHistory}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingHistory ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loadingHistory ? (
          <p className="mt-5 text-sm text-slate-500">
            Loading attendance history...
          </p>
        ) : history.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
            No attendance records yet.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 pr-4 font-medium">Marked Time</th>
                  <th className="pb-3 pr-4 font-medium">Attendance Session</th>
                  <th className="pb-3 font-medium">Record ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((record) => (
                  <tr key={record.recordId}>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusTone(
                          record.status,
                        )}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-sm text-slate-700">
                      {formatDateTime(record.markedTime)}
                    </td>
                    <td className="py-4 pr-4 text-sm text-slate-700">
                      {record.attendanceSessionId}
                    </td>
                    <td className="py-4 text-sm text-slate-700">
                      {record.recordId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
