import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  classroom: string;
  enrollmentDate: string;
}

export interface AttendanceRecord {
  date: string;
  studentId: string;
  status: 'ASISTIÓ' | 'TARDANZA' | 'FALTA';
  classroom: string;
  timestamp: string;
}

const STUDENTS_FILE = 'lista_estudiantes_2025.xlsx';
const ATTENDANCE_FILE = 'asistencia_registro_2025.xlsx';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';

// Función para leer estudiantes desde Excel
export async function readStudentsFromExcel(): Promise<Student[]> {
  try {
    const response = await fetch(`${BASE_URL}/api/excel/read?file=${STUDENTS_FILE}`);
    if (!response.ok) {
      return [];
    }
    const data = await response.json();
    return data.students || [];
  } catch (error) {
    console.error('Error reading students:', error);
    return [];
  }
}

// Función para escribir estudiantes a Excel
export async function writeStudentsToExcel(students: Student[]): Promise<boolean> {
  try {
    const response = await fetch(`${BASE_URL}/api/excel/write`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: STUDENTS_FILE,
        data: students,
        type: 'students'
      }),
    });
    return response.ok;
  } catch (error) {
    console.error('Error writing students:', error);
    return false;
  }
}

// Función para leer asistencia desde Excel
function normalizeStatus(status: string): 'ASISTIÓ' | 'TARDANZA' | 'FALTA' {
  const s = status.trim().toUpperCase();
  if (s === 'ASISTIÓ') return 'ASISTIÓ';
  if (s === 'TARDANZA') return 'TARDANZA';
  return 'FALTA';
}

// Modifica la función readAttendanceFromExcel:
export async function readAttendanceFromExcel(): Promise<AttendanceRecord[]> {
  try {
    const response = await fetch(`${BASE_URL}/api/excel/read?file=${ATTENDANCE_FILE}`);
    if (!response.ok) {
      return [];
    }
    const data = await response.json();

    // Transforma los datos a la estructura esperada y normaliza status
    const attendance = (data.attendance || []).map((record: any) => ({
      date: record.Fecha || '',
      studentId: record['ID Estudiante'] || '',
      status: normalizeStatus(record.Estado || ''),
      classroom: record.Aula || '',
      timestamp: record['Hora de Registro'] || ''
    }));

    return attendance;
  } catch (error) {
    console.error('Error reading attendance:', error);
    return [];
  }
}

// Función para escribir asistencia a Excel
export async function writeAttendanceToExcel(newRecords: AttendanceRecord[]): Promise<boolean> {
  try {
    // 1. Leer toda la asistencia existente
    const allAttendance = await readAttendanceFromExcel();

    // 2. Filtrar los registros que NO son de la fecha y aula de los nuevos registros
    const filteredAttendance = allAttendance.filter(
      record =>
        !newRecords.some(
          newR =>
            newR.date === record.date &&
            newR.classroom === record.classroom &&
            newR.studentId === record.studentId
        )
    );

    // 3. Unir los registros antiguos con los nuevos
    const updatedAttendance = [...filteredAttendance, ...newRecords];

    // 4. Guardar la lista completa
    const response = await fetch(`${BASE_URL}/api/excel/write`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: ATTENDANCE_FILE,
        data: updatedAttendance,
        type: 'attendance'
      }),
    });
    return response.ok;
  } catch (error) {
    console.error('Error writing attendance:', error);
    return false;
  }
}

// Función para generar nuevo ID de estudiante
export function generateStudentId(students: Student[], classroom: string): string {
  const classroomStudents = students.filter(s => s.classroom === classroom);
  const maxId = classroomStudents.reduce((max, student) => {
    const numericId = parseInt(student.id.replace(/\D/g, ''));
    return numericId > max ? numericId : max;
  }, 0);
  
  const classroomPrefix = classroom.charAt(0).toUpperCase();
  return `${classroomPrefix}${String(maxId + 1).padStart(3, '0')}`;
}

// Función para obtener estadísticas de asistencia
export function calculateAttendanceStats(attendance: AttendanceRecord[], students: Student[]) {
  const stats = {
    total: students.length,
    present: 0,
    late: 0,
    absent: 0,
    byClassroom: {} as Record<string, any>,
    byDate: {} as Record<string, any>
  };

  // Estadísticas por aula
  students.forEach(student => {
    if (!stats.byClassroom[student.classroom]) {
      stats.byClassroom[student.classroom] = {
        total: 0,
        present: 0,
        late: 0,
        absent: 0
      };
    }
    stats.byClassroom[student.classroom].total++;
  });

  // Contar asistencia
  attendance.forEach(record => {
    switch (record.status) {
      case 'ASISTIÓ':
        stats.present++;
        if (stats.byClassroom[record.classroom]) {
          stats.byClassroom[record.classroom].present++;
        }
        break;
      case 'TARDANZA':
        stats.late++;
        if (stats.byClassroom[record.classroom]) {
          stats.byClassroom[record.classroom].late++;
        }
        break;
      case 'FALTA':
        stats.absent++;
        if (stats.byClassroom[record.classroom]) {
          stats.byClassroom[record.classroom].absent++;
        }
        break;
    }

    // Estadísticas por fecha
    if (!stats.byDate[record.date]) {
      stats.byDate[record.date] = {
        present: 0,
        late: 0,
        absent: 0
      };
    }
    stats.byDate[record.date][record.status === 'ASISTIÓ' ? 'present' : 
                              record.status === 'TARDANZA' ? 'late' : 'absent']++;
  });

  return stats;
}

// Función para exportar datos a CSV
export function exportToCSV(data: any[], filename: string) {
  const csvContent = convertToCSV(data);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(',')
    )
  ];
  
  return csvRows.join('\n');
}
