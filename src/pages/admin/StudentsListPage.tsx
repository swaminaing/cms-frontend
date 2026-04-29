import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AdminPageHeader,
  AdminSectionCard,
  SearchIcon,
  StudentsIcon,
  PlusIcon,
  ActionPill,
} from "../../components/admin/AdminUI";
import ConfirmModal from "../../components/ConfirmModal";
import PasswordResetModal from "../../components/PasswordResetModal";
import { resetStudentPassword } from "../../api/admin";
import { deleteStudent, getStudents } from "../../api/student";
import { getPrograms } from "../../api/lookup";
import type { Student } from "../../types/student";
import type { Program } from "../../types/program";

type StudentsResponse = {
  status: "success" | "error";
  message?: string;
  data: Student[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export default function StudentsListPage() {
  // data
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);

  // filters + paging (matches backend index(): page, limit, search, programId)
  const [searchInput, setSearchInput] = useState("");
  const [programId, setProgramId] = useState<number | "">("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // server meta
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // ui
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [studentForPasswordReset, setStudentForPasswordReset] =
    useState<Student | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordResetError, setPasswordResetError] = useState("");

  // debounce search so we don’t spam /api/students
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // When filters change, reset to page 1 (backend uses offset)
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, programId, limit]);

  // load programs for dropdown
  useEffect(() => {
    let alive = true;
    getPrograms()
      .then((res: any) => {
        if (!alive) return;
        if (res?.status === "success") setPrograms(res.data ?? []);
      })
      .catch(() => {
        // keep page usable even if lookups fail
      });
    return () => {
      alive = false;
    };
  }, []);

  const queryParams = useMemo(() => {
    const params: any = { page, limit };
    if (debouncedSearch) params.search = debouncedSearch;
    if (programId !== "") params.programId = programId;
    return params;
  }, [page, limit, debouncedSearch, programId]);

  const fetchStudents = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = (await getStudents(queryParams)) as StudentsResponse;
      if (res?.status === "success") {
        setStudents(res.data ?? []);
        setTotal(res.meta?.total ?? 0);
        setTotalPages(res.meta?.totalPages ?? 1);
      } else {
        setError(res?.message ?? "Failed to load students");
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!alive) return;
      await fetchStudents();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryParams]);

  const canPrev = page > 1;
  const canNext = page < totalPages;

  const showingFrom = total === 0 ? 0 : (page - 1) * limit + 1;
  const showingTo = Math.min(page * limit, total);

  const handleConfirmDelete = async () => {
    if (selectedId == null) return;
    setDeleting(true);
    try {
      const res = await deleteStudent(selectedId);
      if (res?.status === "success") {
        setSelectedId(null);
        setSuccess("Student deactivated successfully");
        // safest: refetch, so counts/pages stay correct
        await fetchStudents();
      } else {
        setError(res?.message ?? "Failed to delete student");
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Server error");
    } finally {
      setDeleting(false);
    }
  };

  const handlePasswordReset = async (password: string) => {
    if (!studentForPasswordReset) return;
    setResettingPassword(true);
    setPasswordResetError("");
    setError("");
    setSuccess("");

    try {
      const res = await resetStudentPassword(
        studentForPasswordReset.studentId,
        {
          password,
        },
      );

      if (res?.status === "success") {
        setSuccess(
          res.message ??
            `Password reset successfully for ${studentForPasswordReset.userName}`,
        );
        setStudentForPasswordReset(null);
        return;
      }

      setPasswordResetError(res?.message ?? "Failed to reset password");
    } catch (err: any) {
      setPasswordResetError(
        err?.response?.data?.message || "Failed to reset password",
      );
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        eyebrow="Admin workspace"
        title="Student Directory"
        description="Search, filter, reset credentials, and manage enrollment records from one responsive directory."
        icon={<StudentsIcon className="h-7 w-7" />}
        action={
          <Link
            to="/admin/students/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create Student</span>
          </Link>
        }
      />

      <AdminSectionCard
        title="Filter Students"
        description="Narrow down records by search, program, and page size."
        icon={<SearchIcon className="h-5 w-5" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Search</label>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by username or email"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Program</label>
            <select
              value={programId === "" ? "" : String(programId)}
              onChange={(e) => {
                const v = e.target.value;
                setProgramId(v === "" ? "" : Number(v));
              }}
              className="w-full border rounded-lg px-3 py-2 bg-white"
            >
              <option value="">All programs</option>
              {programs.map((p) => (
                <option key={p.programId} value={p.programId}>
                  {p.programName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Rows</label>
            <select
              value={String(limit)}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-full border rounded-lg px-3 py-2 bg-white"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-600">
          Showing <span className="font-medium">{showingFrom}</span>-
          <span className="font-medium">{showingTo}</span> of{" "}
          <span className="font-medium">{total}</span>
        </div>
      </AdminSectionCard>

      {/* States */}
      {loading && (
        <div className="text-center py-10 text-gray-500">
          Loading students...
        </div>
      )}

      {!loading && error && (
        <div className="text-center py-10 text-red-600">{error}</div>
      )}

      {!loading && !error && success && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <AdminSectionCard
          title="Student Records"
          description="Responsive list of enrolled students with quick account actions."
          icon={<StudentsIcon className="h-5 w-5" />}
          action={<ActionPill tone="indigo">{total} total</ActionPill>}
        >
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                {/* Header */}
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left">Username</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Program</th>
                    <th className="px-4 py-3 text-left">Semester</th>
                    <th className="px-4 py-3 text-left">Class</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>

                {/* Body */}
                <tbody className="divide-y divide-slate-100">
                  {students.length === 0 ? (
                    <tr>
                      <td
                        className="px-4 py-6 text-center text-slate-500"
                        colSpan={7}
                      >
                        No students found.
                      </td>
                    </tr>
                  ) : (
                    students.map((student) => (
                      <tr
                        key={student.studentId}
                        className="hover:bg-slate-50 transition"
                      >
                        {/* Username */}
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {student.userName}
                        </td>

                        {/* Email (truncate to prevent overflow) */}
                        <td className="px-4 py-3 max-w-[180px] truncate text-slate-600">
                          {student.email}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {student.programName}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {student.semesterNumber}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {student.className}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              student.userStatus === 1
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {student.userStatus === 1 ? "Active" : "Inactive"}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              to={`/admin/students/${student.studentId}/edit`}
                              className="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                            >
                              Edit
                            </Link>

                            <button
                              type="button"
                              onClick={() => {
                                setPasswordResetError("");
                                setStudentForPasswordReset(student);
                              }}
                              className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition"
                            >
                              Reset
                            </button>

                            <button
                              onClick={() => setSelectedId(student.studentId)}
                              className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </AdminSectionCard>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-gray-600">
            Page <span className="font-medium">{page}</span> of{" "}
            <span className="font-medium">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={!canPrev}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={[
                "px-3 py-2 rounded-lg border",
                canPrev
                  ? "bg-white hover:bg-gray-50"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed",
              ].join(" ")}
            >
              Prev
            </button>

            <button
              disabled={!canNext}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={[
                "px-3 py-2 rounded-lg border",
                canNext
                  ? "bg-white hover:bg-gray-50"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed",
              ].join(" ")}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {selectedId !== null && (
        <ConfirmModal
          title="Deactivate Student"
          message="Are you sure you want to deactivate this student? This action cannot be undone."
          onCancel={() => (deleting ? null : setSelectedId(null))}
          onConfirm={handleConfirmDelete}
        />
      )}

      {studentForPasswordReset && (
        <PasswordResetModal
          title="Reset Student Password"
          description={`Set a new password for ${studentForPasswordReset.userName}. The student will need to use this password on the next sign-in.`}
          error={passwordResetError}
          submitting={resettingPassword}
          onCancel={() => {
            if (resettingPassword) return;
            setStudentForPasswordReset(null);
            setPasswordResetError("");
          }}
          onSubmit={handlePasswordReset}
        />
      )}
    </div>
  );
}
