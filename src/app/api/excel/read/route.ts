import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('file');
    
    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), 'data', filename);
    
    try {
      // Verificar si el archivo existe
      await fs.access(filePath);
    } catch (error) {
      // Si el archivo no existe, crear la estructura inicial
      if (filename === 'lista_estudiantes_2025.xlsx') {
        return NextResponse.json({ students: [] });
      } else if (filename === 'asistencia_registro_2025.xlsx') {
        return NextResponse.json({ attendance: [] });
      }
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Leer el archivo Excel
    const fileBuffer = await fs.readFile(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    
    if (filename === 'lista_estudiantes_2025.xlsx') {
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawStudents = XLSX.utils.sheet_to_json(worksheet);
    // Mapear los datos a un formato más amigable
    const students = rawStudents.map((student: any) => ({
      id: student.ID || '',
      firstName: student.Nombre || '',
      lastName: student.Apellido || '',
      grade: student.Grado || '',
      classroom: student.Aula || '',
      enrollmentDate: student['Fecha de Inscripción'] || ''
    }));

    //console.log('Alumnos leídos:', students);
    return NextResponse.json({ students });
    } else if (filename === 'asistencia_registro_2025.xlsx') {
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const attendance = XLSX.utils.sheet_to_json(worksheet);
      return NextResponse.json({ attendance });
    }

    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 });
  } catch (error) {
    console.error('Error reading Excel file:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
