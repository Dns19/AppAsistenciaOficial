import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { file, data, type } = await request.json();
    
    if (!file || !data || !type) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Crear directorio data si no existe
    const dataDir = path.join(process.cwd(), 'data');
    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }

    const filePath = path.join(dataDir, file);
    
    // Crear workbook
    const workbook = XLSX.utils.book_new();
    
    if (type === 'students') {
      // Estructura para estudiantes
      const studentsData = data.map((student: any) => ({
        ID: student.id,
        Nombre: student.firstName,
        Apellido: student.lastName,
        Grado: student.grade,
        Aula: student.classroom,
        'Fecha de Inscripción': student.enrollmentDate
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(studentsData);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Estudiantes');
      
    } else if (type === 'attendance') {
      // Estructura para asistencia
      const attendanceData = data.map((record: any) => ({
        Fecha: record.date,
        'ID Estudiante': record.studentId,
        Estado: record.status,
        Aula: record.classroom,
        'Hora de Registro': record.timestamp
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(attendanceData);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Asistencia');
    }

    // Escribir archivo
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    await fs.writeFile(filePath, buffer);
    
    return NextResponse.json({ success: true, message: 'File saved successfully' });
  } catch (error) {
    console.error('Error writing Excel file:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
