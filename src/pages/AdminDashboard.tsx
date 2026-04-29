import { useEffect, useState } from "react";
import { Link } from "react-router";
import api from "../api/client";
import { getSubjects } from "../api/course";
import {
  getClasses,
  assignTeacherToClass,
  getTeachersByClass,
  type ClassRow,
} from "../api/class";
import { getTeachers } from "../api/teacher";
import {
  assignTeacherSubject,
  getSubjectsByTeacher,
  getTeachersBySubject,
} from "../api/teacherSubject";
import { getDegrees, createDegree, deleteDegree } from "../api/degree";

import {
  getSpecializations,
  createSpecialization,
  deleteSpecialization,
} from "../api/specialization";

import {
  createTeacherQualification,
  getTeacherQualifications,
} from "../api/teacherqualification";

import {
  createTimetable,
  getTimetable,
  getTimetableByTeacher,
  type TimetableRow,
} from "../api/timetable";
import type { SubjectRow } from "../types/course";
import type { Teacher } from "../types/teacher";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";
import {
  ActionPill,
  AdminPageHeader,
  AdminSectionCard,
  AlertIcon,
  ClassesIcon,
  DashboardIcon,
  ProgramsIcon,
  SparkIcon,
  StatCard,
  StudentsIcon,
  SubjectsIcon,
  TeachersIcon,
  TimetableIcon,
} from "../components/admin/AdminUI";
import { getAttendanceRecords } from "../api/attendanceRecord";

const COLORS = ["#6366f1", "#22c55e", "#f97316", "#ef4444"];
const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

interface ChartDatum {
  name: string;
  value: number;
}

interface AdminDashboardData {
  totals: {
    students: number;
    programs: number;
    teachers?: number;
    subjects?: number;
  };
  studentsByProgram: ChartDatum[];
  studentsBySemester: ChartDatum[];
}

/** Accepts camelCase or snake_case from the API. */
function parseDashboardPayload(raw: unknown): AdminDashboardData {
  const o = raw as Record<string, unknown>;
  const totalsRaw = (o.totals ?? {}) as Record<string, unknown>;
  const toNum = (v: unknown) => {
    if (typeof v === "number" && !Number.isNaN(v)) return v;
    if (typeof v === "string" && v !== "") {
      const n = Number(v);
      return Number.isNaN(n) ? 0 : n;
    }
    return 0;
  };
  const teachersFromTotals =
    totalsRaw.teachers ?? totalsRaw.teacher_count ?? o.teacher_count;
  let teachers: number | undefined;
  if (
    typeof teachersFromTotals === "number" &&
    !Number.isNaN(teachersFromTotals)
  ) {
    teachers = teachersFromTotals;
  } else if (
    typeof teachersFromTotals === "string" &&
    teachersFromTotals !== ""
  ) {
    const n = Number(teachersFromTotals);
    if (!Number.isNaN(n)) teachers = n;
  }

  const subjectsFromTotals =
    totalsRaw.subjects ??
    totalsRaw.subject_count ??
    totalsRaw.courses ??
    o.subject_count ??
    o.course_count;
  let subjects: number | undefined;
  if (
    typeof subjectsFromTotals === "number" &&
    !Number.isNaN(subjectsFromTotals)
  ) {
    subjects = subjectsFromTotals;
  } else if (
    typeof subjectsFromTotals === "string" &&
    subjectsFromTotals !== ""
  ) {
    const n = Number(subjectsFromTotals);
    if (!Number.isNaN(n)) subjects = n;
  }

  return {
    totals: {
      students: toNum(totalsRaw.students),
      programs: toNum(totalsRaw.programs),
      teachers,
      subjects,
    },
    studentsByProgram: Array.isArray(o.studentsByProgram)
      ? (o.studentsByProgram as ChartDatum[])
      : [],
    studentsBySemester: Array.isArray(o.studentsBySemester)
      ? (o.studentsBySemester as ChartDatum[])
      : [],
  };
}

async function resolveTeacherCount(
  parsed: AdminDashboardData,
): Promise<AdminDashboardData> {
  if (parsed.totals.teachers !== undefined) return parsed;
  try {
    const res = (await getTeachers()) as {
      status?: string;
      data?: unknown[];
    };
    if (res?.status === "success" && Array.isArray(res.data)) {
      return {
        ...parsed,
        totals: { ...parsed.totals, teachers: res.data.length },
      };
    }
  } catch {
    /* use undefined → displayed as 0 */
  }
  return { ...parsed, totals: { ...parsed.totals, teachers: 0 } };
}

async function resolveSubjectCount(
  parsed: AdminDashboardData,
): Promise<AdminDashboardData> {
  if (parsed.totals.subjects !== undefined) return parsed;
  try {
    const res = await getSubjects();
    if (res?.status === "success" && Array.isArray(res.data)) {
      return {
        ...parsed,
        totals: { ...parsed.totals, subjects: res.data.length },
      };
    }
  } catch {
    /* fall through */
  }
  return { ...parsed, totals: { ...parsed.totals, subjects: 0 } };
}

function hasPieData(items: ChartDatum[] | undefined) {
  return !!items?.length && items.some((d) => Number(d.value) > 0);
}

function hasBarData(items: ChartDatum[] | undefined) {
  return !!items?.length && items.some((d) => Number(d.value) > 0);
}

function teacherLabel(t: Teacher) {
  const name = `${t.firstName ?? ""} ${t.lastName ?? ""}`.trim();
  return name || t.userName;
}

function classLabel(row: ClassRow) {
  return row.programName
    ? `${row.className} - ${row.programName}`
    : row.className;
}

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [teachersPick, setTeachersPick] = useState<Teacher[]>([]);
  const [subjectsPick, setSubjectsPick] = useState<SubjectRow[]>([]);
  const [pickTeacherId, setPickTeacherId] = useState<number | "">("");
  const [pickSubjectId, setPickSubjectId] = useState<number | "">("");
  const [assigningPick, setAssigningPick] = useState(false);
  const [assignPickError, setAssignPickError] = useState("");
  const [assignPickSuccess, setAssignPickSuccess] = useState("");

  const [classesPick, setClassesPick] = useState<ClassRow[]>([]);
  const [pickClassTeacherId, setPickClassTeacherId] = useState<number | "">("");
  const [pickClassId, setPickClassId] = useState<number | "">("");
  const [assigningClassPick, setAssigningClassPick] = useState(false);
  const [assignClassPickError, setAssignClassPickError] = useState("");
  const [assignClassPickSuccess, setAssignClassPickSuccess] = useState("");
  const [ttClassId, setTtClassId] = useState<number | "">("");
  const [ttSubjectId, setTtSubjectId] = useState<number | "">("");
  const [ttTeacherId, setTtTeacherId] = useState<number | "">("");
  const [ttDayOfWeek, setTtDayOfWeek] = useState("");
  const [ttStartTime, setTtStartTime] = useState("");
  const [ttEndTime, setTtEndTime] = useState("");
  const [ttRoom, setTtRoom] = useState("");
  const [creatingTimetable, setCreatingTimetable] = useState(false);
  const [createTimetableError, setCreateTimetableError] = useState("");
  const [createTimetableSuccess, setCreateTimetableSuccess] = useState("");
  const [allTimetable, setAllTimetable] = useState<TimetableRow[]>([]);
  const [allTimetableError, setAllTimetableError] = useState("");
  const [selectedTeacherForTimetable, setSelectedTeacherForTimetable] =
    useState<number | "">("");
  const [teacherTimetable, setTeacherTimetable] = useState<TimetableRow[]>([]);
  const [teacherTimetableError, setTeacherTimetableError] = useState("");
  const [classesWithoutTeacher, setClassesWithoutTeacher] = useState<
    ClassRow[]
  >([]);
  const [subjectsWithoutTeacher, setSubjectsWithoutTeacher] = useState<
    SubjectRow[]
  >([]);
  const [teachersWithoutSubject, setTeachersWithoutSubject] = useState<
    Teacher[]
  >([]);
  const [setupHealthLoading, setSetupHealthLoading] = useState(true);
  const [setupHealthError, setSetupHealthError] = useState("");

  const [degrees, setDegrees] = useState<any[]>([]);
  const [specializations, setSpecializations] = useState<any[]>([]);

  const [qualificationTeacherId, setQualificationTeacherId] = useState<
    number | ""
  >("");
  const [qualificationDegreeId, setQualificationDegreeId] = useState<
    number | ""
  >("");
  const [qualificationSpecId, setQualificationSpecId] = useState<number | "">(
    "",
  );

  const [qualifications, setQualifications] = useState<any[]>([]);

  const [creatingQualification, setCreatingQualification] = useState(false);
  const [qualificationSuccess, setQualificationSuccess] = useState("");
  const [qualificationError, setQualificationError] = useState("");

  const [newDegree, setNewDegree] = useState("");
  const [newSpec, setNewSpec] = useState("");

  const [loadingDegree, setLoadingDegree] = useState(false);
  const [loadingSpec, setLoadingSpec] = useState(false);

  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);

  const [degreeMsg, setDegreeMsg] = useState("");
  const [specMsg, setSpecMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([getTeachers(), getSubjects(), getClasses()])
      .then(([tRes, sRes, cRes]) => {
        if (!alive) return;
        const tr = tRes as { status?: string; data?: Teacher[] };
        if (tr?.status === "success" && Array.isArray(tr.data)) {
          setTeachersPick(tr.data);
        }
        if (sRes?.status === "success" && Array.isArray(sRes.data)) {
          setSubjectsPick(sRes.data);
        }
        if (cRes?.status === "success" && Array.isArray(cRes.data)) {
          setClassesPick(cRes.data);
        }
      })
      .catch(() => {
        if (!alive) return;
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    Promise.all([getDegrees(), getSpecializations()])
      .then(([dRes, sRes]) => {
        if (!alive) return;

        if (dRes.data.status === "success") setDegrees(dRes.data.data);
        if (sRes.data.status === "success") setSpecializations(sRes.data.data);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setAttendanceError(null);

    api
      .get("/api/admin/attendance-records")
      .then((res) => {
        if (res.data.status === "success") {
          setAttendanceRecords(res.data.data || []);
        } else {
          setAttendanceError("Could not load attendance data.");
        }
      })
      .catch(() =>
        setAttendanceError("Could not load attendance. Try again later."),
      );
  }, []);

  useEffect(() => {
    let alive = true;

    Promise.all([
      getDegrees(),
      getSpecializations(),
      getTeacherQualifications(),
    ]).then(([dRes, sRes, qRes]) => {
      if (!alive) return;

      if (dRes.data.status === "success") setDegrees(dRes.data.data);
      if (sRes.data.status === "success") setSpecializations(sRes.data.data);
      if (qRes.data.status === "success") setQualifications(qRes.data.data);
    });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    const loadSetupHealth = async () => {
      setSetupHealthLoading(true);
      setSetupHealthError("");

      try {
        const [classTeacherRows, subjectTeacherRows, teacherSubjectRows] =
          await Promise.all([
            Promise.all(
              classesPick.map(async (classRow) => ({
                classRow,
                res: await getTeachersByClass(classRow.classId),
              })),
            ),
            Promise.all(
              subjectsPick.map(async (subject) => ({
                subject,
                res: await getTeachersBySubject(subject.subjectId),
              })),
            ),
            Promise.all(
              teachersPick.map(async (teacher) => ({
                teacher,
                res: await getSubjectsByTeacher(teacher.teacherId),
              })),
            ),
          ]);

        if (!alive) return;

        setClassesWithoutTeacher(
          classTeacherRows
            .filter(
              (item) =>
                item.res.status !== "success" ||
                (item.res.data?.length ?? 0) === 0,
            )
            .map((item) => item.classRow),
        );

        setSubjectsWithoutTeacher(
          subjectTeacherRows
            .filter(
              (item) =>
                item.res.status !== "success" ||
                (item.res.data?.length ?? 0) === 0,
            )
            .map((item) => item.subject),
        );

        setTeachersWithoutSubject(
          teacherSubjectRows
            .filter(
              (item) =>
                item.res.status !== "success" ||
                (item.res.data?.length ?? 0) === 0,
            )
            .map((item) => item.teacher),
        );
      } catch {
        if (!alive) return;
        setClassesWithoutTeacher([]);
        setSubjectsWithoutTeacher([]);
        setTeachersWithoutSubject([]);
        setSetupHealthError("Failed to load setup health details");
      } finally {
        if (alive) setSetupHealthLoading(false);
      }
    };

    void loadSetupHealth();

    return () => {
      alive = false;
    };
  }, [classesPick, subjectsPick, teachersPick]);

  const handleCreateDegree = async () => {
    if (!newDegree.trim()) return;

    setLoadingDegree(true);
    setDegreeMsg("");
    setErrorMsg("");

    try {
      const res = await createDegree({ degreeName: newDegree });

      if (res.data.status === "success") {
        setDegreeMsg("Degree created successfully");
        setNewDegree("");

        const updated = await getDegrees();
        if (updated.data.status === "success") setDegrees(updated.data.data);
      } else {
        setErrorMsg(res.data.message || "Failed to create degree");
      }
    } catch {
      setErrorMsg("Server error");
    } finally {
      setLoadingDegree(false);
    }
  };

  const handleDeleteDegree = async (id: number) => {
    await deleteDegree(id);
    const res = await getDegrees();
    if (res.data.status === "success") setDegrees(res.data.data);
  };

  const handleCreateSpec = async () => {
    if (!newSpec.trim()) return;

    setLoadingSpec(true);
    setSpecMsg("");
    setErrorMsg("");

    try {
      const res = await createSpecialization({ specName: newSpec });

      if (res.data.status === "success") {
        setSpecMsg("Specialization created successfully");
        setNewSpec("");

        const updated = await getSpecializations();
        if (updated.data.status === "success")
          setSpecializations(updated.data.data);
      } else {
        setErrorMsg(res.data.message || "Failed to create specialization");
      }
    } catch {
      setErrorMsg("Server error");
    } finally {
      setLoadingSpec(false);
    }
  };

  const handleDeleteSpec = async (id: number) => {
    await deleteSpecialization(id);
    const res = await getSpecializations();
    if (res.data.status === "success") setSpecializations(res.data.data);
  };

  const handleCreateQualification = async () => {
    if (
      qualificationTeacherId === "" ||
      qualificationDegreeId === "" ||
      qualificationSpecId === ""
    )
      return;

    setCreatingQualification(true);
    setQualificationError("");
    setQualificationSuccess("");

    try {
      const res = await createTeacherQualification({
        teacherId: Number(qualificationTeacherId),
        degreeId: Number(qualificationDegreeId),
        specId: Number(qualificationSpecId),
      });

      if (res.data.status === "success") {
        setQualificationSuccess("Qualification assigned successfully");

        const qRes = await getTeacherQualifications();
        if (qRes.data.status === "success") {
          setQualifications(qRes.data.data);
        }

        setQualificationTeacherId("");
        setQualificationDegreeId("");
        setQualificationSpecId("");
      } else {
        setQualificationError("Failed to assign qualification");
      }
    } catch {
      setQualificationError("Server error");
    } finally {
      setCreatingQualification(false);
    }
  };

  const handleDashboardAssign = async () => {
    if (pickTeacherId === "" || pickSubjectId === "") return;
    setAssigningPick(true);
    setAssignPickError("");
    setAssignPickSuccess("");
    try {
      const res = (await assignTeacherSubject({
        teacherId: Number(pickTeacherId),
        subjectId: Number(pickSubjectId),
      })) as { status?: string; message?: string };
      if (res?.status === "success") {
        setAssignPickSuccess(res.message ?? "Subject assigned to teacher");
        setPickSubjectId("");
      } else {
        setAssignPickError(res?.message ?? "Assignment failed");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setAssignPickError(msg ?? "Assignment failed");
    } finally {
      setAssigningPick(false);
    }
  };

  const handleDashboardAssignClass = async () => {
    if (pickClassTeacherId === "" || pickClassId === "") return;
    setAssigningClassPick(true);
    setAssignClassPickError("");
    setAssignClassPickSuccess("");
    try {
      const res = (await assignTeacherToClass(Number(pickClassId), {
        teacherId: Number(pickClassTeacherId),
      })) as { status?: string; message?: string };
      if (res?.status === "success") {
        setAssignClassPickSuccess(
          res.message ?? "Teacher assigned to class successfully",
        );
        setPickClassTeacherId("");
      } else {
        setAssignClassPickError(res?.message ?? "Assignment failed");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setAssignClassPickError(msg ?? "Assignment failed");
    } finally {
      setAssigningClassPick(false);
    }
  };

  const handleCreateTimetable = async () => {
    if (
      ttClassId === "" ||
      ttSubjectId === "" ||
      ttTeacherId === "" ||
      !ttDayOfWeek ||
      !ttStartTime ||
      !ttEndTime ||
      !ttRoom.trim()
    ) {
      return;
    }

    setCreatingTimetable(true);
    setCreateTimetableError("");
    setCreateTimetableSuccess("");
    try {
      const res = await createTimetable({
        classId: Number(ttClassId),
        subjectId: Number(ttSubjectId),
        teacherId: Number(ttTeacherId),
        dayOfWeek: ttDayOfWeek,
        startTime: ttStartTime,
        endTime: ttEndTime,
        room: ttRoom.trim(),
      });

      if (res?.status === "success") {
        setCreateTimetableSuccess(
          res.message ?? "Timetable created successfully",
        );
        setTtSubjectId("");
        setTtTeacherId("");
        setTtDayOfWeek("");
        setTtStartTime("");
        setTtEndTime("");
        setTtRoom("");
        try {
          const listRes = await getTimetable();
          if (listRes.status === "success") {
            setAllTimetable(listRes.data);
            setAllTimetableError("");
          }
          if (selectedTeacherForTimetable !== "") {
            const teacherRes = await getTimetableByTeacher(
              Number(selectedTeacherForTimetable),
            );
            if (teacherRes.status === "success") {
              setTeacherTimetable(teacherRes.data);
              setTeacherTimetableError("");
            }
          }
        } catch {
          /* keep create success even if refresh fails */
        }
      } else {
        setCreateTimetableError(res?.message ?? "Failed to create timetable");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setCreateTimetableError(msg ?? "Failed to create timetable");
    } finally {
      setCreatingTimetable(false);
    }
  };

  useEffect(() => {
    setError(null);
    api
      .get("/api/admin/uidashboard")
      .then(async (res) => {
        if (res.data.status === "success") {
          const parsed = parseDashboardPayload(res.data.data);
          const withTeachers = await resolveTeacherCount(parsed);
          setData(await resolveSubjectCount(withTeachers));
        } else {
          setError("Could not load dashboard data.");
        }
      })
      .catch(() => setError("Could not load dashboard. Try again later."));
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      setAllTimetableError("");
      try {
        const res = await getTimetable();
        if (!alive) return;
        if (res.status === "success") {
          setAllTimetable(res.data);
        } else {
          setAllTimetable([]);
          setAllTimetableError(res.message ?? "Failed to load timetable");
        }
      } catch {
        if (!alive) return;
        setAllTimetable([]);
        setAllTimetableError("Failed to load timetable");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (selectedTeacherForTimetable === "") {
      setTeacherTimetable([]);
      setTeacherTimetableError("");
      return () => {
        alive = false;
      };
    }
    void (async () => {
      setTeacherTimetableError("");
      try {
        const res = await getTimetableByTeacher(
          Number(selectedTeacherForTimetable),
        );
        if (!alive) return;
        if (res.status === "success") {
          setTeacherTimetable(res.data);
        } else {
          setTeacherTimetable([]);
          setTeacherTimetableError(
            res.message ?? "Failed to load teacher timetable",
          );
        }
      } catch {
        if (!alive) return;
        setTeacherTimetable([]);
        setTeacherTimetableError("Failed to load teacher timetable");
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedTeacherForTimetable]);

  if (error) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Admin command"
          title="Dashboard"
          description="Track academic setup, resolve missing assignments, and manage the working schedule from one responsive control room."
          icon={<DashboardIcon className="h-7 w-7" />}
        />
        <div className="rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-sm">
          {error}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Admin command"
          title="Dashboard"
          description="Track academic setup, resolve missing assignments, and manage the working schedule from one responsive control room."
          icon={<DashboardIcon className="h-7 w-7" />}
        />
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-slate-500 shadow-sm">
          Loading dashboard...
        </div>
      </div>
    );
  }

  const teacherCount = data.totals.teachers ?? 0;
  const subjectCount = data.totals.subjects ?? 0;
  const uniqueTimetableClasses = new Set(
    allTimetable.map((row) => Number(row.classId ?? 0)).filter((id) => id > 0),
  ).size;
  const uniqueTimetableTeachers = new Set(
    allTimetable
      .map((row) => Number(row.teacherId ?? 0))
      .filter((id) => id > 0),
  ).size;
  const uniqueTimetableSubjects = new Set(
    allTimetable
      .map((row) => Number(row.subjectId ?? 0))
      .filter((id) => id > 0),
  ).size;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Admin command"
        title="Academic Operations Dashboard"
        description="Monitor setup health, launch common actions faster, and keep timetable coverage, staffing, and student distribution visible across devices."
        icon={<DashboardIcon className="h-7 w-7" />}
        action={
          <div className="flex flex-wrap gap-2">
            <ActionPill tone="indigo">{teacherCount} teachers</ActionPill>
            <ActionPill tone="emerald">
              {data.totals.students} students
            </ActionPill>
            <ActionPill tone="amber">
              {allTimetable.length} timetable rows
            </ActionPill>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Link
          to="/admin/students/create"
          className="group rounded-[26px] border border-indigo-300/30 bg-[linear-gradient(135deg,#4338ca_0%,#4f46e5_42%,#312e81_100%)] p-5 text-white shadow-lg shadow-indigo-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <StudentsIcon className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-medium text-indigo-100">
            Quick Action
          </p>
          <p className="mt-2 text-xl font-semibold">Add Student</p>
          <p className="mt-2 text-sm text-indigo-100/90">
            Create a student account and place them into the right class
            quickly.
          </p>
        </Link>
        <Link
          to="/admin/teachers/create"
          className="group rounded-[26px] border border-sky-300/30 bg-[linear-gradient(135deg,#0369a1_0%,#0284c7_45%,#164e63_100%)] p-5 text-white shadow-lg shadow-sky-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <TeachersIcon className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-medium text-sky-100">Quick Action</p>
          <p className="mt-2 text-xl font-semibold">Add Teacher</p>
          <p className="mt-2 text-sm text-sky-100/90">
            Bring new lecturers into the system and prepare subject assignments.
          </p>
        </Link>
        <Link
          to="/admin/programs/create"
          className="group rounded-[26px] border border-emerald-300/30 bg-[linear-gradient(135deg,#059669_0%,#10b981_42%,#14532d_100%)] p-5 text-white shadow-lg shadow-emerald-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <ProgramsIcon className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-medium text-emerald-100">
            Quick Action
          </p>
          <p className="mt-2 text-xl font-semibold">Add Program</p>
          <p className="mt-2 text-sm text-emerald-100/90">
            Expand the academic catalog with a new program structure.
          </p>
        </Link>
        <Link
          to="/admin/subjects/create"
          className="group rounded-[26px] border border-amber-300/40 bg-[linear-gradient(135deg,#d97706_0%,#f59e0b_42%,#7c2d12_100%)] p-5 text-white shadow-lg shadow-amber-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <SubjectsIcon className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-medium text-amber-100">
            Quick Action
          </p>
          <p className="mt-2 text-xl font-semibold">Add Subject</p>
          <p className="mt-2 text-sm text-amber-100/90">
            Create a subject before assigning it to programs and teachers.
          </p>
        </Link>
        <Link
          to="/admin/teacher-subjects"
          className="rounded-[26px] border border-slate-200 bg-white p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/50 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
            <SparkIcon className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-medium text-indigo-500">
            Quick Action
          </p>
          <p className="mt-2 text-xl font-semibold">Teacher Subjects</p>
          <p className="mt-2 text-sm text-slate-500">
            Finish staff-to-subject mapping before scheduling classes.
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Students"
          value={data.totals.students}
          icon={<StudentsIcon className="h-6 w-6" />}
          tone="indigo"
        />
        <StatCard
          label="Total Teachers"
          value={teacherCount}
          icon={<TeachersIcon className="h-6 w-6" />}
          tone="sky"
        />
        <StatCard
          label="Programs"
          value={data.totals.programs}
          icon={<ProgramsIcon className="h-6 w-6" />}
          tone="emerald"
        />
        <StatCard
          label="Total Subjects"
          value={subjectCount}
          icon={<SubjectsIcon className="h-6 w-6" />}
          tone="amber"
        />
      </div>

      <AdminSectionCard
        title="Timetable Totals"
        description="Quick overview of current timetable coverage."
        icon={<TimetableIcon className="h-5 w-5" />}
      >
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-indigo-50 p-4">
            <p className="text-sm text-indigo-700">Rows</p>
            <p className="text-3xl font-semibold text-indigo-900">
              {allTimetable.length}
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 p-4">
            <p className="text-sm text-sky-700">Classes Covered</p>
            <p className="text-3xl font-semibold text-sky-900">
              {uniqueTimetableClasses}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4">
            <p className="text-sm text-emerald-700">Teachers Scheduled</p>
            <p className="text-3xl font-semibold text-emerald-900">
              {uniqueTimetableTeachers}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Subjects Scheduled</p>
            <p className="text-3xl font-semibold text-amber-900">
              {uniqueTimetableSubjects}
            </p>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Setup Health"
        description="Missing teacher assignments that are easy to fix from the dashboard."
        icon={<AlertIcon className="h-5 w-5" />}
        action={
          <Link
            to="/admin/teacher-subjects"
            className="rounded-2xl border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-50"
          >
            Manage Teacher Subjects
          </Link>
        }
      >
        {setupHealthError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {setupHealthError}
          </div>
        )}

        {setupHealthLoading ? (
          <p className="mt-4 text-sm text-gray-500">Loading setup health...</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-semibold text-gray-900">
                  Classes Without Teacher
                </h4>
                <ActionPill tone="rose">
                  {classesWithoutTeacher.length}
                </ActionPill>
              </div>
              <div className="mt-4 space-y-2">
                {classesWithoutTeacher.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    All classes have at least one teacher.
                  </p>
                ) : (
                  classesWithoutTeacher.slice(0, 6).map((classRow) => (
                    <div
                      key={classRow.classId}
                      className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700"
                    >
                      {classLabel(classRow)}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-semibold text-gray-900">
                  Subjects Without Teacher
                </h4>
                <ActionPill tone="amber">
                  {subjectsWithoutTeacher.length}
                </ActionPill>
              </div>
              <div className="mt-4 space-y-2">
                {subjectsWithoutTeacher.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    All subjects are assigned to a teacher.
                  </p>
                ) : (
                  subjectsWithoutTeacher.slice(0, 6).map((subject) => (
                    <div
                      key={subject.subjectId}
                      className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700"
                    >
                      {subject.subjectName}
                      {subject.subjectCode ? ` (${subject.subjectCode})` : ""}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-semibold text-gray-900">
                  Teachers Without Subject
                </h4>
                <ActionPill tone="indigo">
                  {teachersWithoutSubject.length}
                </ActionPill>
              </div>
              <div className="mt-4 space-y-2">
                {teachersWithoutSubject.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    All teachers have at least one subject.
                  </p>
                ) : (
                  teachersWithoutSubject.slice(0, 6).map((teacher) => (
                    <div
                      key={teacher.teacherId}
                      className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700"
                    >
                      {teacherLabel(teacher)}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </AdminSectionCard>

      <AdminSectionCard
        title="Assign Teacher to Subject"
        description="Link a teacher to a subject they teach. You can also do this from a teacher's edit page."
        icon={<SparkIcon className="h-5 w-5" />}
      >
        {assignPickSuccess && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {assignPickSuccess}
          </div>
        )}
        {assignPickError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {assignPickError}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:items-end">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Teacher
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={pickTeacherId === "" ? "" : String(pickTeacherId)}
              onChange={(e) => {
                const v = e.target.value;
                setPickTeacherId(v === "" ? "" : Number(v));
              }}
              disabled={teachersPick.length === 0}
            >
              <option value="">
                {teachersPick.length === 0
                  ? "No teachers available"
                  : "Select teacher"}
              </option>
              {teachersPick.map((t) => (
                <option key={t.teacherId} value={t.teacherId}>
                  {teacherLabel(t)} ({t.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Subject
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={pickSubjectId === "" ? "" : String(pickSubjectId)}
              onChange={(e) => {
                const v = e.target.value;
                setPickSubjectId(v === "" ? "" : Number(v));
              }}
              disabled={subjectsPick.length === 0}
            >
              <option value="">
                {subjectsPick.length === 0
                  ? "No subjects available"
                  : "Select subject"}
              </option>
              {subjectsPick.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName}
                  {s.subjectCode ? ` (${s.subjectCode})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={() => void handleDashboardAssign()}
              disabled={
                assigningPick || pickTeacherId === "" || pickSubjectId === ""
              }
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 disabled:opacity-50 md:w-auto"
            >
              {assigningPick ? "Assigning..." : "Assign"}
            </button>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Assign Teacher to Class"
        description="Link a teacher to a class. View assigned teachers from each class's details page."
        icon={<ClassesIcon className="h-5 w-5" />}
      >
        {assignClassPickSuccess && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {assignClassPickSuccess}
          </div>
        )}
        {assignClassPickError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {assignClassPickError}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:items-end">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Teacher
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={
                pickClassTeacherId === "" ? "" : String(pickClassTeacherId)
              }
              onChange={(e) => {
                const v = e.target.value;
                setPickClassTeacherId(v === "" ? "" : Number(v));
              }}
              disabled={teachersPick.length === 0}
            >
              <option value="">
                {teachersPick.length === 0
                  ? "No teachers available"
                  : "Select teacher"}
              </option>
              {teachersPick.map((t) => (
                <option key={`class-${t.teacherId}`} value={t.teacherId}>
                  {teacherLabel(t)} ({t.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Class
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={pickClassId === "" ? "" : String(pickClassId)}
              onChange={(e) => {
                const v = e.target.value;
                setPickClassId(v === "" ? "" : Number(v));
              }}
              disabled={classesPick.length === 0}
            >
              <option value="">
                {classesPick.length === 0
                  ? "No classes available"
                  : "Select class"}
              </option>
              {classesPick.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.className}
                  {c.programName ? ` — ${c.programName}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={() => void handleDashboardAssignClass()}
              disabled={
                assigningClassPick ||
                pickClassTeacherId === "" ||
                pickClassId === ""
              }
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 disabled:opacity-50 md:w-auto"
            >
              {assigningClassPick ? "Assigning..." : "Assign"}
            </button>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Create Timetable"
        description="Create a timetable row by selecting class, subject, teacher, day, time, and room."
        icon={<TimetableIcon className="h-5 w-5" />}
      >
        {createTimetableSuccess && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {createTimetableSuccess}
          </div>
        )}
        {createTimetableError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {createTimetableError}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Class
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttClassId === "" ? "" : String(ttClassId)}
              onChange={(e) => {
                const v = e.target.value;
                setTtClassId(v === "" ? "" : Number(v));
              }}
              disabled={classesPick.length === 0}
            >
              <option value="">
                {classesPick.length === 0
                  ? "No classes available"
                  : "Select class"}
              </option>
              {classesPick.map((c) => (
                <option key={`tt-class-${c.classId}`} value={c.classId}>
                  {c.className}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Subject
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttSubjectId === "" ? "" : String(ttSubjectId)}
              onChange={(e) => {
                const v = e.target.value;
                setTtSubjectId(v === "" ? "" : Number(v));
              }}
              disabled={subjectsPick.length === 0}
            >
              <option value="">
                {subjectsPick.length === 0
                  ? "No subjects available"
                  : "Select subject"}
              </option>
              {subjectsPick.map((s) => (
                <option key={`tt-subject-${s.subjectId}`} value={s.subjectId}>
                  {s.subjectName}
                  {s.subjectCode ? ` (${s.subjectCode})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Teacher
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttTeacherId === "" ? "" : String(ttTeacherId)}
              onChange={(e) => {
                const v = e.target.value;
                setTtTeacherId(v === "" ? "" : Number(v));
              }}
              disabled={teachersPick.length === 0}
            >
              <option value="">
                {teachersPick.length === 0
                  ? "No teachers available"
                  : "Select teacher"}
              </option>
              {teachersPick.map((t) => (
                <option key={`tt-teacher-${t.teacherId}`} value={t.teacherId}>
                  {teacherLabel(t)} ({t.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Day of Week
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttDayOfWeek}
              onChange={(e) => setTtDayOfWeek(e.target.value)}
            >
              <option value="">Select day</option>
              {WEEK_DAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Start Time
            </label>
            <input
              type="time"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttStartTime}
              onChange={(e) => setTtStartTime(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              End Time
            </label>
            <input
              type="time"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              value={ttEndTime}
              onChange={(e) => setTtEndTime(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">
              Room
            </label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. A-101"
              value={ttRoom}
              onChange={(e) => setTtRoom(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void handleCreateTimetable()}
              disabled={
                creatingTimetable ||
                ttClassId === "" ||
                ttSubjectId === "" ||
                ttTeacherId === "" ||
                !ttDayOfWeek ||
                !ttStartTime ||
                !ttEndTime ||
                !ttRoom.trim()
              }
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 disabled:opacity-50 md:w-auto"
            >
              {creatingTimetable ? "Creating..." : "Create Timetable"}
            </button>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="All Timetable Rows"
        description="Review every scheduled row in one responsive table."
        icon={<TimetableIcon className="h-5 w-5" />}
      >
        {allTimetableError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {allTimetableError}
          </div>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">Day</th>
                <th className="px-3 py-2 text-left">Start</th>
                <th className="px-3 py-2 text-left">End</th>
                <th className="px-3 py-2 text-left">Class</th>
                <th className="px-3 py-2 text-left">Subject</th>
                <th className="px-3 py-2 text-left">Room</th>
              </tr>
            </thead>
            <tbody>
              {allTimetable.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-gray-500">
                    No timetable rows found
                  </td>
                </tr>
              ) : (
                allTimetable.map((row) => (
                  <tr key={`all-tt-${row.timetableId}`} className="border-t">
                    <td className="px-3 py-2">{row.dayOfWeek}</td>
                    <td className="px-3 py-2">{row.startTime}</td>
                    <td className="px-3 py-2">{row.endTime}</td>
                    <td className="px-3 py-2">{row.className}</td>
                    <td className="px-3 py-2">{row.subjectName}</td>
                    <td className="px-3 py-2">{row.room}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Timetable by Teacher"
        description="Select a teacher to view only their timetable rows."
        icon={<TeachersIcon className="h-5 w-5" />}
      >
        <div className="mt-4 max-w-md">
          <label className="mb-1 block text-sm font-medium text-gray-600">
            Teacher
          </label>
          <select
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            value={
              selectedTeacherForTimetable === ""
                ? ""
                : String(selectedTeacherForTimetable)
            }
            onChange={(e) => {
              const v = e.target.value;
              setSelectedTeacherForTimetable(v === "" ? "" : Number(v));
            }}
            disabled={teachersPick.length === 0}
          >
            <option value="">
              {teachersPick.length === 0
                ? "No teachers available"
                : "Select teacher"}
            </option>
            {teachersPick.map((t) => (
              <option key={`teacher-tt-${t.teacherId}`} value={t.teacherId}>
                {teacherLabel(t)} ({t.email})
              </option>
            ))}
          </select>
        </div>
        {teacherTimetableError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {teacherTimetableError}
          </div>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">Day</th>
                <th className="px-3 py-2 text-left">Start</th>
                <th className="px-3 py-2 text-left">End</th>
                <th className="px-3 py-2 text-left">Class</th>
                <th className="px-3 py-2 text-left">Subject</th>
                <th className="px-3 py-2 text-left">Room</th>
              </tr>
            </thead>
            <tbody>
              {selectedTeacherForTimetable === "" ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-gray-500">
                    Select a teacher to view timetable
                  </td>
                </tr>
              ) : teacherTimetable.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-gray-500">
                    No timetable rows for this teacher
                  </td>
                </tr>
              ) : (
                teacherTimetable.map((row) => (
                  <tr
                    key={`teacher-tt-row-${row.timetableId}`}
                    className="border-t"
                  >
                    <td className="px-3 py-2">{row.dayOfWeek}</td>
                    <td className="px-3 py-2">{row.startTime}</td>
                    <td className="px-3 py-2">{row.endTime}</td>
                    <td className="px-3 py-2">{row.className}</td>
                    <td className="px-3 py-2">{row.subjectName}</td>
                    <td className="px-3 py-2">{row.room}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Degree Management"
        description="Create and manage academic degrees like BSc, MSc, PhD"
      >
        {degreeMsg && (
          <div className="mb-3 rounded bg-green-50 p-2 text-green-700 text-sm">
            {degreeMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 rounded bg-red-50 p-2 text-red-700 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg border p-2"
            placeholder="Enter degree name"
            value={newDegree}
            onChange={(e) => setNewDegree(e.target.value)}
          />

          <button
            onClick={handleCreateDegree}
            disabled={loadingDegree}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
          >
            {loadingDegree ? "Saving..." : "Add"}
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {degrees.map((d) => (
            <div
              key={d.degreeId}
              className="flex items-center justify-between rounded-lg border p-2"
            >
              <span>{d.degreeName}</span>
              <button
                onClick={() => handleDeleteDegree(d.degreeId)}
                className="text-red-600 text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Specialization Management"
        description="Create and manage fields like Software Engineering, Networking, etc."
      >
        {specMsg && (
          <div className="mb-3 rounded bg-green-50 p-2 text-green-700 text-sm">
            {specMsg}
          </div>
        )}

        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg border p-2"
            placeholder="Enter specialization name"
            value={newSpec}
            onChange={(e) => setNewSpec(e.target.value)}
          />

          <button
            onClick={handleCreateSpec}
            disabled={loadingSpec}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
          >
            {loadingSpec ? "Saving..." : "Add"}
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {specializations.map((s) => (
            <div
              key={s.specId}
              className="flex items-center justify-between rounded-lg border p-2"
            >
              <span>{s.specName}</span>
              <button
                onClick={() => handleDeleteSpec(s.specId)}
                className="text-red-600 text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Teacher Qualifications"
        description="Assign academic degree and specialization to teachers."
        icon={<TeachersIcon className="h-5 w-5" />}
      >
        {qualificationSuccess && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {qualificationSuccess}
          </div>
        )}

        {qualificationError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {qualificationError}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Teacher */}
          <select
            className="rounded-lg border p-2"
            value={
              qualificationTeacherId === ""
                ? ""
                : String(qualificationTeacherId)
            }
            onChange={(e) =>
              setQualificationTeacherId(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
          >
            <option value="">Select Teacher</option>
            {teachersPick.map((t) => (
              <option key={t.teacherId} value={t.teacherId}>
                {teacherLabel(t)}
              </option>
            ))}
          </select>

          {/* Degree */}
          <select
            className="rounded-lg border p-2"
            value={
              qualificationDegreeId === "" ? "" : String(qualificationDegreeId)
            }
            onChange={(e) =>
              setQualificationDegreeId(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
          >
            <option value="">Select Degree</option>
            {degrees.map((d) => (
              <option key={d.degreeId} value={d.degreeId}>
                {d.degreeName}
              </option>
            ))}
          </select>

          {/* Specialization */}
          <select
            className="rounded-lg border p-2"
            value={
              qualificationSpecId === "" ? "" : String(qualificationSpecId)
            }
            onChange={(e) =>
              setQualificationSpecId(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
          >
            <option value="">Select Specialization</option>
            {specializations.map((s) => (
              <option key={s.specId} value={s.specId}>
                {s.specName}
              </option>
            ))}
          </select>
        </div>

        <button
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-white"
          onClick={() => void handleCreateQualification()}
          disabled={creatingQualification}
        >
          {creatingQualification ? "Saving..." : "Assign Qualification"}
        </button>

        {/* LIST */}
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">Teacher</th>
                <th className="px-3 py-2 text-left">Degree</th>
                <th className="px-3 py-2 text-left">Specialization</th>
              </tr>
            </thead>
            <tbody>
              {qualifications.map((q) => (
                <tr key={q.qualificationId} className="border-t">
                  <td className="px-3 py-2">{q.teacherName}</td>
                  <td className="px-3 py-2">{q.degreeName}</td>
                  <td className="px-3 py-2">{q.specName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSectionCard>

      <AdminSectionCard
        title="Attendance Records"
        description="View student attendance with detailed information."
        icon={<StudentsIcon className="h-5 w-5" />}
      >
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">Student</th>
                <th className="px-3 py-2 text-left">Username</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">Time</th>
              </tr>
            </thead>

            <tbody>
              {attendanceRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-500">
                    No attendance records found
                  </td>
                </tr>
              ) : (
                attendanceRecords.map((row) => (
                  <tr key={row.recordId} className="border-t">
                    {/* Student Name */}
                    <td className="px-3 py-2">
                      {row.firstName || row.lastName
                        ? `${row.firstName ?? ""} ${row.lastName ?? ""}`
                        : "N/A"}
                    </td>

                    {/* Username */}
                    <td className="px-3 py-2">{row.userName || "N/A"}</td>

                    {/* Email */}
                    <td className="px-3 py-2">{row.email || "N/A"}</td>

                    {/* Status */}
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          row.status === "present"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>

                    {/* Time */}
                    <td className="px-3 py-2">
                      {new Date(row.markedTime).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminSectionCard>
    </div>
  );
}
