// Bentuk data yang DIASUMSIKAN dari kontrak API (PRD 4.5 tidak merinci semua field `items[]`).
// Semua field memakai camelCase. Cocokkan dengan Code.gs; lihat README bagian "Asumsi bentuk data".
export type Role = 'admin' | 'kepala_sekolah' | 'guru' | 'siswa';
export type Rec = Record<string, any>;

export interface Me {
  profile: { id: string; fullName: string; username: string; role: Role; nip?: string | null };
  mustChangePassword: boolean;
  isHomeroom: boolean;
  homeroomClassId?: string | null;
  homeroomClassName?: string | null;
  activeYear?: { id: string; name: string } | null;
  activeSemester?: { id: string; term: 1 | 2; yearId?: string } | null;
  student?: Rec | null;
}
export interface Paged<T> { items: T[]; total: number }
export interface Semester { id: string; term: 1 | 2; startDate?: string; endDate?: string; isActive?: boolean }
export interface Year { id: string; name: string; startDate: string; endDate: string; isActive: boolean; isArchived: boolean; isCompacted?: boolean; semesters?: Semester[] }
export interface ClassRow { id: string; yearId?: string; name: string; gradeLevel: number; homeroomTeacherId?: string | null; homeroomTeacherName?: string | null; studentCount?: number }
export interface Subject { id: string; code: string; name: string }
export interface Assignment {
  id: string; yearId?: string; teacherId: string; teacherName?: string; subjectId: string; subjectCode?: string; subjectName?: string;
  classId: string; className?: string; hoursPerWeek?: number; hasData?: boolean;
}
export interface ScheduleRow {
  id: string; assignmentId: string; dayOfWeek: number; startTime: string; endTime: string; room?: string | null;
  subjectName?: string; subjectCode?: string; className?: string; teacherName?: string;
}
export interface Student { id: string; nisn?: string; nis?: string; fullName: string; gender?: 'L' | 'P'; birthDate?: string | null; status: string; className?: string; classId?: string }
export interface Objective { id: string; assignmentId?: string; code: string; description: string; sortOrder: number; semesterId?: string; masteryThreshold?: number; achieved?: boolean }
export interface AppEvent { id: string; yearId?: string; title: string; type: 'libur' | 'ujian' | 'kegiatan' | 'tenggat' | 'lainnya'; startDate: string; endDate: string; description?: string | null }
