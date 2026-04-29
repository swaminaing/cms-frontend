import api from './client'

export type CreateTimetableRequest = {
  classId: number
  subjectId: number
  teacherId: number
  dayOfWeek: string
  startTime: string
  endTime: string
  room: string
}

export type TimetableRow = {
  timetableId: number
  classId?: number
  className: string
  subjectId?: number
  subjectName: string
  subjectCode?: string
  teacherId?: number
  teacherName?: string
  teacherFullName?: string | null
  teacherEmail?: string
  dayOfWeek: string
  startTime: string
  endTime: string
  room: string
}

type TimetableApiResponse = {
  status: 'success' | 'error'
  message?: string
  data?: unknown
}

export type TimetableResponse = {
  status: 'success' | 'error'
  message?: string
  data: TimetableRow[]
}

function normalizeTimetableRow(raw: Record<string, unknown>): TimetableRow {
  return {
    timetableId: Number(raw.timetableId ?? raw.timetableid ?? raw.id ?? 0),
    classId:
      raw.classId != null || raw.classid != null
        ? Number(raw.classId ?? raw.classid)
        : undefined,
    className: String(raw.className ?? raw.classname ?? ''),
    subjectId:
      raw.subjectId != null || raw.subjectid != null
        ? Number(raw.subjectId ?? raw.subjectid)
        : undefined,
    subjectName: String(raw.subjectName ?? raw.subjectname ?? ''),
    subjectCode:
      raw.subjectCode != null || raw.subjectcode != null
        ? String(raw.subjectCode ?? raw.subjectcode)
        : undefined,
    teacherId:
      raw.teacherId != null || raw.teacherid != null
        ? Number(raw.teacherId ?? raw.teacherid)
        : undefined,
    teacherName:
      raw.teacherName != null || raw.teachername != null
        ? String(raw.teacherName ?? raw.teachername)
        : undefined,
    teacherFullName:
      raw.teacherFullName != null || raw.teacherfullname != null
        ? String(raw.teacherFullName ?? raw.teacherfullname)
        : undefined,
    teacherEmail:
      raw.teacherEmail != null || raw.teacheremail != null
        ? String(raw.teacherEmail ?? raw.teacheremail)
        : undefined,
    dayOfWeek: String(raw.dayOfWeek ?? raw.dayofweek ?? ''),
    startTime: String(raw.startTime ?? raw.starttime ?? ''),
    endTime: String(raw.endTime ?? raw.endtime ?? ''),
    room: String(raw.room ?? ''),
  }
}

function normalizeTimetableResponse(body: TimetableApiResponse): TimetableResponse {
  if (body?.status !== 'success' || !Array.isArray(body.data)) {
    return {
      status: 'error',
      message: body?.message ?? 'Failed to load timetable',
      data: [],
    }
  }

  const rows: TimetableRow[] = []

  for (const item of body.data) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>

    // /api/timetable (index): grouped by teacher with nested timetables[]
    if (Array.isArray(obj.timetables)) {
      const teacherMeta = {
        teacherId:
          obj.teacherId != null || obj.teacherid != null
            ? Number(obj.teacherId ?? obj.teacherid)
            : undefined,
        teacherName:
          obj.teacherName != null || obj.teachername != null
            ? String(obj.teacherName ?? obj.teachername)
            : undefined,
        teacherFullName:
          obj.teacherFullName != null || obj.teacherfullname != null
            ? String(obj.teacherFullName ?? obj.teacherfullname)
            : undefined,
        teacherEmail:
          obj.teacherEmail != null || obj.teacheremail != null
            ? String(obj.teacherEmail ?? obj.teacheremail)
            : undefined,
      }

      for (const nested of obj.timetables) {
        if (!nested || typeof nested !== 'object') continue
        rows.push({
          ...normalizeTimetableRow(nested as Record<string, unknown>),
          ...teacherMeta,
        })
      }
      continue
    }

    // /api/timetables/teacher/:id (byTeacher): flat rows
    rows.push(normalizeTimetableRow(obj))
  }

  return {
    status: 'success',
    message: body.message,
    data: rows,
  }
}

export async function createTimetable(data: CreateTimetableRequest) {
  const res = await api.post('/api/timetable', data)
  return res.data
}

export async function getTimetable() {
  const res = await api.get('/api/timetable')
  return normalizeTimetableResponse(res.data as TimetableApiResponse)
}

export async function getTimetableByTeacher(teacherId: number) {
  const res = await api.get(`/api/timetables/teacher/${teacherId}`)
  return normalizeTimetableResponse(res.data as TimetableApiResponse)
}

export async function getMyTeacherTimetable() {
  const res = await api.get('/api/teacher/timetable')
  return normalizeTimetableResponse(res.data as TimetableApiResponse)
}
