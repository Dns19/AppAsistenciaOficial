import { NextRequest, NextResponse } from 'next/server';
import { readAttendanceFromExcel, writeAttendanceToExcel, AttendanceRecord } from '@/lib/excel-utils';
import { format } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const classroom = searchParams.get('classroom');
    
    const attendance = await readAttendanceFromExcel();
    
    let filteredAttendance = attendance;
    
    if (date) {
      filteredAttendance = filteredAttendance.filter(record => record.date === date);
    }
    
    if (classroom) {
      filteredAttendance = filteredAttendance.filter(record => record.classroom === classroom);
    }
    
    return NextResponse.json({ attendance: filteredAttendance });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    return NextResponse.json({ error: 'Failed to fetch attendance' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Esperamos un array de registros de asistencia
    const recordsToUpdate: AttendanceRecord[] = await request.json();
    
    if (!Array.isArray(recordsToUpdate) || recordsToUpdate.length === 0) {
      return NextResponse.json({ error: 'Invalid or empty array of attendance records provided' }, { status: 400 });
    }

    // Leer la asistencia actual del Excel una sola vez
    let attendance = await readAttendanceFromExcel();
    let recordsProcessedCount = 0;

    // Iterar sobre cada registro en el lote recibido
    for (const newRecord of recordsToUpdate) {
      // Validar campos mínimos para cada registro
      if (!newRecord.date || !newRecord.studentId || !newRecord.status || !newRecord.classroom) {
        console.warn('Skipping invalid attendance record due to missing fields:', newRecord);
        continue; // Saltar este registro y continuar con el siguiente
      }

      // Validar el estado
      if (!['ASISTIÓ', 'TARDANZA', 'FALTA'].includes(newRecord.status)) {
        console.warn('Skipping invalid attendance record due to invalid status:', newRecord);
        continue; // Saltar este registro
      }

      // Buscar si ya existe un registro para este estudiante en esta fecha
      const existingRecordIndex = attendance.findIndex(
        record => record.date === newRecord.date && record.studentId === newRecord.studentId
      );

      // Crear el registro con el timestamp actualizado
      const recordWithTimestamp: AttendanceRecord = {
        ...newRecord,
        timestamp: new Date().toISOString() // Asegurar que el timestamp siempre se actualice/añada
      };

      if (existingRecordIndex !== -1) {
        // Actualizar registro existente
        attendance[existingRecordIndex] = recordWithTimestamp;
      } else {
        // Agregar nuevo registro
        attendance.push(recordWithTimestamp);
      }
      recordsProcessedCount++;
    }

    if (recordsProcessedCount === 0) {
      return NextResponse.json({ message: 'No valid attendance records were processed.' }, { status: 200 });
    }

    // Escribir la asistencia actualizada al Excel una sola vez
    const success = await writeAttendanceToExcel(attendance);
    
    if (success) {
      return NextResponse.json({ 
        message: `Successfully processed ${recordsProcessedCount} attendance records.` 
      });
    } else {
      return NextResponse.json({ error: 'Failed to save attendance batch' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error recording attendance batch:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { date, studentId, status, classroom } = await request.json();
    
    if (!date || !studentId || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['ASISTIÓ', 'TARDANZA', 'FALTA'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const attendance = await readAttendanceFromExcel();
    const recordIndex = attendance.findIndex(
      record => record.date === date && record.studentId === studentId
    );

    if (recordIndex === -1) {
      return NextResponse.json({ error: 'Attendance record not found' }, { status: 404 });
    }

    attendance[recordIndex] = {
      ...attendance[recordIndex],
      status: status as 'ASISTIÓ' | 'TARDANZA' | 'FALTA',
      timestamp: new Date().toISOString()
    };

    const success = await writeAttendanceToExcel(attendance);
    
    if (success) {
      return NextResponse.json({ 
        record: attendance[recordIndex], 
        message: 'Attendance updated successfully' 
      });
    } else {
      return NextResponse.json({ error: 'Failed to update attendance' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error updating attendance:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const studentId = searchParams.get('studentId');
    
    if (!date || !studentId) {
      return NextResponse.json({ error: 'Date and student ID are required' }, { status: 400 });
    }

    const attendance = await readAttendanceFromExcel();
    const filteredAttendance = attendance.filter(
      record => !(record.date === date && record.studentId === studentId)
    );
    
    if (filteredAttendance.length === attendance.length) {
      return NextResponse.json({ error: 'Attendance record not found' }, { status: 404 });
    }

    const success = await writeAttendanceToExcel(filteredAttendance);
    
    if (success) {
      return NextResponse.json({ message: 'Attendance record deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete attendance record' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error deleting attendance:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

