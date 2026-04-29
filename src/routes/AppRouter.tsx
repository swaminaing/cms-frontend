import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { useAuth } from '../auth/useAuth'

import LoginPage from '../pages/LoginPage'
import AdminDashboard from '../pages/AdminDashboard'
import CreateStudentPage from '../pages/admin/CreateStudentPage'
import AdminProfilePage from '../pages/admin/AdminProfilePage'

import AdminLayout from '../layouts/AdminLayout'
import ProtectedRoute from './ProtectedRoute'
import StudentsListPage from '../pages/admin/StudentsListPage'
import EditStudentPage from '../pages/admin/EditStudentPage'
import TeacherLayout from '../layouts/TeacherLayout'
import AttendancePage from '../pages/teacher/AttendancePage'
import TeacherDashboard from '../pages/TeacherDashboard'
import TeacherTimetablePage from '../pages/teacher/TeacherTimetablePage'
import TeacherProfilePage from '../pages/teacher/TeacherProfilePage'
import TeacherSubjectsPage from '../pages/teacher/TeacherSubjectsPage'
import TeacherCreateAssignmentPage from '../pages/teacher/TeacherCreateAssignmentPage'
import TeacherSubjectAssignmentsPage from '../pages/teacher/TeacherSubjectAssignmentsPage'
import TeacherSubjectStudentsPage from '../pages/teacher/TeacherSubjectStudentsPage'
import ProgramListPage from '../pages/admin/ProgramListPage'
import CreateProgramPage from '../pages/admin/CreateProgramPage'
import EditProgramPage from '../pages/admin/EditProgramPage'
import TeachersListPage from '../pages/admin/TeachersListPage'
import CreateTeacherPage from '../pages/admin/CreateTeacherPage'
import EditTeacherPage from '../pages/admin/EditTeacherPage'
import ProgramSubjectsPage from '../pages/admin/ProgramSubjectsPage'
import SubjectsListPage from '../pages/admin/SubjectsListPage'
import CreateSubjectPage from '../pages/admin/CreateSubjectPage'
import EditSubjectPage from '../pages/admin/EditSubjectPage'
import TeacherSubjectRelationsPage from '../pages/admin/TeacherSubjectRelationsPage'
import ClassListPage from '../pages/admin/ClassListPage'
import ClassDetailsPage from '../pages/admin/ClassDetailsPage'
import CreateClassPage from '../pages/admin/CreateClassPage'
import EditClassPage from '../pages/admin/EditClassPage'
import StudentLayout from '../layouts/StudentLayout'
import StudentDashboard from '../pages/StudentDashboard'
import StudentProgramPage from '../pages/student/StudentProgramPage'
import StudentClassesPage from '../pages/student/StudentClassesPage'
import StudentSubjectsPage from '../pages/student/StudentSubjectsPage'
import StudentSubjectAssignmentsPage from '../pages/student/StudentSubjectAssignmentsPage'
import StudentProfilePage from '../pages/student/StudentProfilePage'

export default function AppRouter() {
  const { user } = useAuth()

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={[1]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path='/admin' element={<AdminDashboard />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="students/create" element={<CreateStudentPage />} />
          {/* students list will come next */}
          <Route path="students" element={<StudentsListPage />} />
          <Route path="students/:id/edit" element={<EditStudentPage />} />

          <Route path="/admin/programs" element={<ProgramListPage />} />
          <Route path="/admin/programs/create" element={<CreateProgramPage />} />
          <Route path="/admin/programs/:id/edit" element={<EditProgramPage />} />

          <Route path="classes" element={<ClassListPage />} />
          <Route path="classes/create" element={<CreateClassPage />} />
          <Route path="classes/:id/edit" element={<EditClassPage />} />
          <Route path="classes/:id/details" element={<ClassDetailsPage />} />

          <Route path="teachers" element={<TeachersListPage />} />
          <Route path="teachers/create" element={<CreateTeacherPage />} />
          <Route path="teachers/:id/edit" element={<EditTeacherPage />} />

          <Route path="programs/:id/subjects" element={<ProgramSubjectsPage />} />

          <Route path="subjects" element={<SubjectsListPage />} />
          <Route path="subjects/create" element={<CreateSubjectPage />} />
          <Route path="subjects/:id/edit" element={<EditSubjectPage />} />
          <Route
            path="teacher-subjects"
            element={<TeacherSubjectRelationsPage />}
          />
        </Route>

        {/* Teacher routes  */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={[2]}>
              <TeacherLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<TeacherDashboard/>} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="timetable" element={<TeacherTimetablePage />} />
          <Route path="subjects" element={<TeacherSubjectsPage />} />
          <Route
            path="subjects/:subjectId/students"
            element={<TeacherSubjectStudentsPage />}
          />
          <Route
            path="subjects/:subjectId/assignments"
            element={<TeacherSubjectAssignmentsPage />}
          />
          <Route
            path="assignments/create"
            element={<TeacherCreateAssignmentPage />}
          />
          <Route path="profile" element={<TeacherProfilePage />} />
        </Route>

        {/* Student routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={[3]}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="check-in" element={<StudentDashboard />} />
          <Route path="program" element={<StudentProgramPage />} />
          <Route path="classes" element={<StudentClassesPage />} />
          <Route path="subjects" element={<StudentSubjectsPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route
            path="subjects/:subjectId/assignments"
            element={<StudentSubjectAssignmentsPage />}
          />
        </Route>

        {/* Redirect */}
        <Route
          path="*"
          element={
            user
              ? user.roleId === 1
                ? <Navigate to="/admin" />
                : user.roleId === 2
                  ? <Navigate to="/teacher" />
                  : user.roleId === 3
                    ? <Navigate to="/student" />
                    : <Navigate to="/login" />
              : <Navigate to="/login" />
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
