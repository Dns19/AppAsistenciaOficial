import { NextRequest, NextResponse } from 'next/server';
import { readStudentsFromExcel, writeStudentsToExcel, generateStudentId, Student } from '@/lib/excel-utils';

export async function GET() {
  try {
    const students = await readStudentsFromExcel();
    return NextResponse.json({ students });
  } catch (error) {
    console.error('Error fetching students:', error);
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { firstName, lastName, grade, classroom } = await request.json();
    
    if (!firstName || !lastName || !grade || !classroom) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const students = await readStudentsFromExcel();
    const newId = generateStudentId(students, classroom);
    
    const newStudent: Student = {
      id: newId,
      firstName,
      lastName,
      grade,
      classroom,
      enrollmentDate: new Date().toISOString().split('T')[0]
    };

    const updatedStudents = [...students, newStudent];
    const success = await writeStudentsToExcel(updatedStudents);
    
    if (success) {
      return NextResponse.json({ student: newStudent, message: 'Student added successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to save student' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error adding student:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const updatedStudent = await request.json();
    
    if (!updatedStudent.id) {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 });
    }

    const students = await readStudentsFromExcel();
    const studentIndex = students.findIndex(s => s.id === updatedStudent.id);
    
    if (studentIndex === -1) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    students[studentIndex] = { ...students[studentIndex], ...updatedStudent };
    const success = await writeStudentsToExcel(students);
    
    if (success) {
      return NextResponse.json({ student: students[studentIndex], message: 'Student updated successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to update student' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error updating student:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('id');
    
    if (!studentId) {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 });
    }

    const students = await readStudentsFromExcel();
    const filteredStudents = students.filter(s => s.id !== studentId);
    
    if (filteredStudents.length === students.length) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const success = await writeStudentsToExcel(filteredStudents);
    
    if (success) {
      return NextResponse.json({ message: 'Student deleted successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to delete student' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error deleting student:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
