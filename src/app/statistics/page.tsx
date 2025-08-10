"use client";

import { useState, useEffect } from "react";
import { AttendanceRecord, Student, calculateAttendanceStats, exportToCSV } from "@/lib/excel-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Link from "next/link";

export default function StatisticsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const studentsResponse = await fetch("/api/students");
      const studentsData = await studentsResponse.json();
      setStudents(studentsData.students || []);

      const attendanceResponse = await fetch("/api/attendance");
      const attendanceData = await attendanceResponse.json();
      setAttendance(attendanceData.attendance || []);

      const calculatedStats = calculateAttendanceStats(
        attendanceData.attendance || [],
        studentsData.students || []
      );
      setStats(calculatedStats);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportAttendanceCSV = () => {
    if (!attendance || attendance.length === 0) {
      alert("No hay datos de asistencia para exportar.");
      return;
    }
    exportToCSV(attendance, "asistencia_exportacion.csv");
  };



const classrooms = Array.from(new Set(students.map(s => s.classroom))).sort();

const exportClassroomAttendanceCSV = () => {
  if (!selectedClassroom) {
    alert("Selecciona un aula para exportar.");
    return;
  }
  // Filtrar alumnos y asistencias del aula seleccionada
  const classroomStudents = students.filter(s => s.classroom === selectedClassroom);
  const classroomAttendance = attendance.filter(a => a.classroom === selectedClassroom);

  // Obtener días únicos ordenados
  const days = Array.from(new Set(classroomAttendance.map(a => a.date))).sort();

  // Construir filas
  const rows = classroomStudents.map(student => {
    const studentRecords = classroomAttendance.filter(a => a.studentId === student.id);
    const row: any = {
      ID: student.id,
      Nombre: `${student.firstName} ${student.lastName}`,
    };
    // Marcar asistencia por día
    days.forEach(day => {
      const record = studentRecords.find(r => r.date === day);
      row[day] = record ? record.status : '';
    });
    // Sumar asistencias
    row['ASISTIÓ'] = studentRecords.filter(r => r.status === 'ASISTIÓ').length;
    row['FALTA'] = studentRecords.filter(r => r.status === 'FALTA').length;
    row['TARDANZA'] = studentRecords.filter(r => r.status === 'TARDANZA').length;
    return row;
  });

  // Encabezados: ID, Nombre, ...días..., ASISTIÓ, FALTA, TARDANZA
  const headers = ['ID', 'Nombre', ...days, 'ASISTIÓ', 'FALTA', 'TARDANZA'];
  const csvRows = [
    headers.join(','),
    ...rows.map(row => headers.map(h => row[h] ?? '').join(',')),
  ];
  const csvContent = csvRows.join('\n');

  // Descargar CSV
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `asistencia_aula_${selectedClassroom}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Estadísticas de Asistencia</h1>
          <p className="text-gray-600">Análisis y reportes de asistencia por aula y fecha</p>
        </div>
        <Link
          href="/"
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ← Volver al Dashboard
        </Link>
      </div>

      {stats && (
        <>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Resumen General</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{stats.present}</div>
                <div className="text-sm text-green-700">Presentes</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">{stats.late}</div>
                <div className="text-sm text-yellow-700">Tardanzas</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
                <div className="text-sm text-red-700">Faltas</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-gray-600">{stats.total}</div>
                <div className="text-sm text-gray-700">Total Estudiantes</div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Asistencia por Aula</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={Object.entries(stats.byClassroom).map(([classroom, data]) => {
                const d = data as { present: number; late: number; absent: number };
                return {
                  classroom,
                  Presentes: d.present,
                  Tardanzas: d.late,
                  Faltas: d.absent,
                };
              })}>
                <XAxis dataKey="classroom" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Presentes" fill="#22c55e" />
                <Bar dataKey="Tardanzas" fill="#eab308" />
                <Bar dataKey="Faltas" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-end">
            <button
              onClick={exportAttendanceCSV}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Exportar Asistencia CSV
            </button>


            <div className="flex flex-col md:flex-row gap-2 justify-end items-center">
              <select
                className="border rounded px-3 py-2"
                value={selectedClassroom}
                onChange={e => setSelectedClassroom(e.target.value)}
              >
                <option value="">Selecciona un aula</option>
                {classrooms.map(aula => (
                  <option key={aula} value={aula}>{aula}</option>
                ))}
              </select>
              <button
                onClick={exportClassroomAttendanceCSV}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                disabled={!selectedClassroom}
              >
                Exportar Asistencia por Aula
              </button>
            </div>


          </div>
        </>
      )}
    </div>
  );
}
