"use client";

import { useState, useEffect } from 'react';
import { Student, AttendanceRecord } from '@/lib/excel-utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';

export default function AttendancePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadAttendance();
    }
  }, [selectedDate, selectedClassroom]);

  const loadStudents = async () => {
    try {
      const response = await fetch('/api/students');
      const data = await response.json();
      setStudents(data.students || []);
      
      if (data.students && data.students.length > 0) {
        const classrooms = [...new Set(data.students.map((s: Student) => s.classroom))];
        if (classrooms.length > 0 && !selectedClassroom) {
          setSelectedClassroom(classrooms[0]);
        }
      }
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendance = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedDate) params.append('date', selectedDate);
      if (selectedClassroom) params.append('classroom', selectedClassroom);
      
      const response = await fetch(`/api/attendance?${params}`);
      const data = await response.json();
      
      const attendanceMap: Record<string, string> = {};
      data.attendance?.forEach((record: AttendanceRecord) => {
        attendanceMap[record.studentId] = record.status;
      });
      
      setAttendance(attendanceMap);
    } catch (error) {
      console.error('Error loading attendance:', error);
    }
  };

  const handleAttendanceChange = (studentId: string, status: string) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

const saveAttendance = async () => {
  if (!selectedDate || !selectedClassroom) {
    alert('Por favor selecciona una fecha y aula');
    return;
  }

  setSaving(true);
  try {
    // 1. Cargar todo el historial de asistencia
    const allAttendance: AttendanceRecord[] = await fetch('/api/attendance')
      .then(res => res.json())
      .then(data => data.attendance || []);

    // 2. Prepara los nuevos registros de la fecha y aula actual
    const filteredStudents = getFilteredStudents();
    const newRecords: AttendanceRecord[] = filteredStudents
      .filter(student => attendance[student.id])
      .map(student => ({
        date: selectedDate,
        studentId: student.id,
        status: attendance[student.id],
        classroom: student.classroom,
        timestamp: new Date().toISOString(),
      }));

    // 3. Filtra los registros antiguos que NO son de la fecha y aula actual
    const filteredOld = allAttendance.filter(
      record =>
        !(record.date === selectedDate && record.classroom === selectedClassroom)
    );

    // 4. Une los antiguos con los nuevos
    const updatedAttendance = [...filteredOld, ...newRecords];

    // 5. Guarda el historial completo
    const response = await fetch('/api/excel/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file: 'asistencia_registro_2025.xlsx',
        data: updatedAttendance,
        type: 'attendance',
      }),
    });

    if (response.ok) {
      alert('Asistencia guardada exitosamente');
    } else {
      alert('Error al guardar la asistencia');
    }
  } catch (error) {
    console.error('Error saving attendance:', error);
    alert('Error al guardar la asistencia');
  } finally {
    setSaving(false);
  }
};

  const markAllAs = (status: string) => {
    const filteredStudents = getFilteredStudents();
    const newAttendance = { ...attendance };
    filteredStudents.forEach(student => {
      newAttendance[student.id] = status;
    });
    setAttendance(newAttendance);
  };

  const getFilteredStudents = () => {
    return students.filter(student => {
      const matchesClassroom = !selectedClassroom || student.classroom === selectedClassroom;
      const matchesSearch = !searchTerm || 
        `${student.firstName} ${student.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.id.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesClassroom && matchesSearch;
    });
  };

  const getClassrooms = () => {
    return [...new Set(students.map(s => s.classroom))].sort();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ASISTIÓ': return 'bg-green-100 text-green-800 border-green-200';
      case 'TARDANZA': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'FALTA': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const filteredStudents = getFilteredStudents();
  const attendanceCount = {
    present: filteredStudents.filter(s => attendance[s.id] === 'ASISTIÓ').length,
    late: filteredStudents.filter(s => attendance[s.id] === 'TARDANZA').length,
    absent: filteredStudents.filter(s => attendance[s.id] === 'FALTA').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando estudiantes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tomar Asistencia</h1>
          <p className="text-gray-600">Registra la asistencia de los estudiantes</p>
        </div>
        <Link 
          href="/"
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ← Volver al Dashboard
        </Link>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Fecha
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Aula
            </label>
            <select
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todas las aulas</option>
              {getClassrooms().map(classroom => (
                <option key={classroom} value={classroom}>
                  Aula {classroom}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Buscar Estudiante
            </label>
            <input
              type="text"
              placeholder="Nombre o ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => markAllAs('ASISTIÓ')}
            className="px-3 py-1 text-sm bg-green-100 text-green-800 rounded-md hover:bg-green-200"
          >
            Marcar Todos Presentes
          </button>
          <button
            onClick={() => markAllAs('FALTA')}
            className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded-md hover:bg-red-200"
          >
            Marcar Todos Ausentes
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="text-lg font-bold text-green-600">{attendanceCount.present}</div>
            <div className="text-sm text-green-700">Presentes</div>
          </div>
          <div className="bg-yellow-50 p-3 rounded-lg">
            <div className="text-lg font-bold text-yellow-600">{attendanceCount.late}</div>
            <div className="text-sm text-yellow-700">Tardanzas</div>
          </div>
          <div className="bg-red-50 p-3 rounded-lg">
            <div className="text-lg font-bold text-red-600">{attendanceCount.absent}</div>
            <div className="text-sm text-red-700">Faltas</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Lista de Estudiantes ({filteredStudents.length})
          </h2>
        </div>
        
        <div className="divide-y divide-gray-200">
          {filteredStudents.map(student => (
            <div key={student.id} className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">
                      {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {student.firstName} {student.lastName}
                  </div>
                  <div className="text-sm text-gray-500">
                    ID: {student.id} | Grado: {student.grade} | Aula: {student.classroom}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {attendance[student.id] && (
                  <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(attendance[student.id])}`}>
                    {attendance[student.id]}
                  </span>
                )}
                
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'ASISTIÓ')}
                    className={`px-3 py-1 text-xs font-medium rounded ${
                      attendance[student.id] === 'ASISTIÓ'
                        ? 'bg-green-600 text-white'
                        : 'bg-green-100 text-green-800 hover:bg-green-200'
                    }`}
                  >
                    Presente
                  </button>
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'TARDANZA')}
                    className={`px-3 py-1 text-xs font-medium rounded ${
                      attendance[student.id] === 'TARDANZA'
                        ? 'bg-yellow-600 text-white'
                        : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                    }`}
                  >
                    Tardanza
                  </button>
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'FALTA')}
                    className={`px-3 py-1 text-xs font-medium rounded ${
                      attendance[student.id] === 'FALTA'
                        ? 'bg-red-600 text-white'
                        : 'bg-red-100 text-red-800 hover:bg-red-200'
                    }`}
                  >
                    Falta
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          onClick={saveAttendance}
          disabled={saving || Object.keys(attendance).length === 0}
          className={`px-8 py-3 font-medium rounded-lg ${
            saving || Object.keys(attendance).length === 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {saving ? 'Guardando...' : 'Confirmar Asistencia'}
        </button>
      </div>
    </div>
  );
}
