import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ActionPill,
  AdminPageHeader,
  AdminSectionCard,
  PlusIcon,
  SearchIcon,
  TeachersIcon,
} from "../../components/admin/AdminUI";
import ConfirmModal from "../../components/ConfirmModal";
import PasswordResetModal from "../../components/PasswordResetModal";
import { resetTeacherPassword } from "../../api/admin";
import { deleteTeacher, getTeachers } from "../../api/teacher";
import type { Teacher } from "../../types/teacher";

type TeachersResponse = {
  status: "success" | "error";
  message?: string;
  data: Teacher[];
};

export default function TeachersListPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [teacherForPasswordReset, setTeacherForPasswordReset] =
    useState<Teacher | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordResetError, setPasswordResetError] = useState("");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filtered = useMemo(() => {
    if (!debouncedSearch) return teachers;
    const q = debouncedSearch.toLowerCase();
    return teachers.filter(
      (t) =>
        t.userName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        `${t.firstName ?? ""} ${t.lastName ?? ""}`.toLowerCase().includes(q),
    );
  }, [teachers, debouncedSearch]);

  const fetchTeachers = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = (await getTeachers()) as TeachersResponse;
      if (res?.status === "success") {
        setTeachers(res.data ?? []);
      } else {
        setError(res?.message ?? "Failed to load teachers");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Server error";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!alive) return;
      await fetchTeachers();
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleConfirmDelete = async () => {
    if (selectedId == null) return;
    setDeleting(true);
    try {
      const res = await deleteTeacher(selectedId);
      if (res?.status === "success") {
        setSelectedId(null);
        setSuccess("Teacher deactivated successfully");
        await fetchTeachers();
      } else {
        setError(res?.message ?? "Failed to deactivate teacher");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Server error";
      setError(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handlePasswordReset = async (password: string) => {
    if (!teacherForPasswordReset) return;
    setResettingPassword(true);
    setPasswordResetError("");
    setError("");
    setSuccess("");

    try {
      const res = await resetTeacherPassword(
        teacherForPasswordReset.teacherId,
        {
          password,
        },
      );
      if (res?.status === "success") {
        setSuccess(
          res.message ??
            `Password reset successfully for ${teacherForPasswordReset.userName}`,
        );
        setTeacherForPasswordReset(null);
        return;
      }
      setPasswordResetError(res?.message ?? "Failed to reset password");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to reset password";
      setPasswordResetError(msg);
    } finally {
      setResettingPassword(false);
    }
  };

  const formatName = (t: Teacher) =>
    [t.firstName, t.lastName].filter(Boolean).join(" ") || "—";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        eyebrow="Admin workspace"
        title="Teacher Directory"
        description="Manage staff accounts, search teaching records, and reset access from a cleaner responsive directory."
        icon={<TeachersIcon className="h-7 w-7" />}
        action={
          <Link
            to="/admin/teachers/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create Teacher</span>
          </Link>
        }
      />

      <AdminSectionCard
        title="Filter Teachers"
        description="Search by full name, username, or email."
        icon={<SearchIcon className="h-5 w-5" />}
      >
        <label className="block text-sm text-gray-600 mb-1">Search</label>
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Name, username, or email"
          className="w-full border rounded-lg px-3 py-2 max-w-md"
        />
      </AdminSectionCard>

      {loading && (
        <div className="text-center py-10 text-gray-500">
          Loading teachers...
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

      {!loading && !error && (
        <AdminSectionCard
          title="Teacher Records"
          description="Review current staff accounts and perform common account actions."
          icon={<TeachersIcon className="h-5 w-5" />}
          action={<ActionPill tone="amber">{filtered.length} shown</ActionPill>}
        >
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                {/* Header */}
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Username</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Phone</th>
                    <th className="px-4 py-3 text-left">City</th>
                    <th className="px-4 py-3 text-left">Hire date</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>

                {/* Body */}
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        className="px-4 py-6 text-center text-slate-500"
                        colSpan={7}
                      >
                        No teachers found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((teacher) => (
                      <tr
                        key={teacher.teacherId}
                        className="hover:bg-slate-50 transition"
                      >
                        {/* Name */}
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {formatName(teacher)}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {teacher.userName}
                        </td>

                        {/* Email truncate */}
                        <td className="px-4 py-3 max-w-[180px] truncate text-slate-600">
                          {teacher.email}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {teacher.phone ?? "—"}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {teacher.city ?? "—"}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {teacher.hireDate}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              to={`/admin/teachers/${teacher.teacherId}/edit`}
                              state={{ teacher }}
                              className="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                            >
                              Edit
                            </Link>

                            <button
                              type="button"
                              onClick={() => {
                                setPasswordResetError("");
                                setTeacherForPasswordReset(teacher);
                              }}
                              className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition"
                            >
                              Reset
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedId(teacher.teacherId)}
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

      {selectedId !== null && (
        <ConfirmModal
          title="Deactivate Teacher"
          message="Deactivate this teacher account? They will no longer be able to sign in."
          onCancel={() => (deleting ? null : setSelectedId(null))}
          onConfirm={handleConfirmDelete}
        />
      )}

      {teacherForPasswordReset && (
        <PasswordResetModal
          title="Reset Teacher Password"
          description={`Set a new password for ${teacherForPasswordReset.userName}. The teacher will use this password the next time they sign in.`}
          error={passwordResetError}
          submitting={resettingPassword}
          onCancel={() => {
            if (resettingPassword) return;
            setTeacherForPasswordReset(null);
            setPasswordResetError("");
          }}
          onSubmit={handlePasswordReset}
        />
      )}
    </div>
  );
}
