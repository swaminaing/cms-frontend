/** Row shape from GET /api/teachers (list) */
export type Teacher = {
    teacherId: number
    firstName: string | null
    lastName: string | null
    userName: string
    email: string
    phone: string | null
    city: string | null
    hireDate: string
  }
  
  /** Payload for PUT /api/teachers/:id — align with TeacherController::update */
  export type UpdateTeacherRequest = {
    firstName?: string | null
    lastName?: string | null
    userName: string
    dob?: string | null
    gender?: string | null
    email: string
    phone?: string | null
    city?: string | null
    status?: number
    hireDate?: string
    password?: string
  }