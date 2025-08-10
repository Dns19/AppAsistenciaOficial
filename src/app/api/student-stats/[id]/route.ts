import { NextRequest, NextResponse } from 'next/server';
import { readStudentsFromExcel, readAttendanceFromExcel, Student, AttendanceRecord } from '@/lib/excel-utils';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const studentId = params.id;
    const students: Student[] = await readStudentsFromExcel();
    const attendance: AttendanceRecord[] = await readAttendanceFromExcel();

    // Agrega estos logs para depuración:
    //console.log('studentId:', studentId);
    //console.log("espacio")
    //console.log('students:', students);
    //console.log("espacio2")
    //console.log('attendance:', attendance);

const student = students.find((s) => s.id.trim().toUpperCase() === studentId.trim().toUpperCase());    if (!student) {
      return NextResponse.json({ error: 'Estudiante no encontrado' }, { status: 404 });
    }

    // Filtrar asistencias del alumno
    const studentAttendance = attendance.filter((a) => a.studentId === studentId);

    // Calcular estadísticas individuales
    const stats = {
      total: studentAttendance.length,
      present: studentAttendance.filter((a) => a.status === 'ASISTIÓ').length,
      late: studentAttendance.filter((a) => a.status === 'TARDANZA').length,
      absent: studentAttendance.filter((a) => a.status === 'FALTA').length,
      records: studentAttendance,
    };

    return NextResponse.json({ student, stats });
  } catch (error) {
    console.error('Error obteniendo estadísticas del alumno:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}