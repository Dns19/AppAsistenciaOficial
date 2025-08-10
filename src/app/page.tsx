"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Student, AttendanceRecord, calculateAttendanceStats } from '@/lib/excel-utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Fragment } from 'react';



export default function Dashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentStats, setStudentStats] = useState<any>(null);
  const [loadingStudentStats, setLoadingStudentStats] = useState(false);



  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Cargar estudiantes
      const studentsResponse = await fetch('/api/students');
      const studentsData = await studentsResponse.json();
      setStudents(studentsData.students || []);

      // Cargar asistencia
      const attendanceResponse = await fetch('/api/attendance');
      const attendanceData = await attendanceResponse.json();
      setAttendance(attendanceData.attendance || []);

      // Calcular estadísticas
      const calculatedStats = calculateAttendanceStats(
        attendanceData.attendance || [], 
        studentsData.students || []
      );
      setStats(calculatedStats);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedStudentId(id);
    setStudentStats(null);
    if (!id) return;
    setLoadingStudentStats(true);
    try {
      const res = await fetch(`/api/student-stats/${id}`);
      const data = await res.json();
      setStudentStats(data);
    } catch (err) {
      setStudentStats(null);
    } finally {
      setLoadingStudentStats(false);
    }
  };


  const getTodayAttendance = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return attendance.filter(record => record.date === today);
  };

  const todayAttendance = getTodayAttendance();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando datos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="relative min-h-screen bg-white">
          {/* Marca de agua */}
          <img
            src="/insignia.jpg"
            alt="Marca de agua"
            className="absolute inset-0 w-full h-full object-contain opacity-10 z-0 pointer-events-none"
          />
           {/* Contenido principal sobre la imagen */}
           <div className="relative z-10 space-y-6">
            {/* Header */}
            <div className="text-center">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Panel de Control - Sistema de Asistencia
              </h1>
              <p className="text-gray-600">
                {format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
              </p>
            </div>

            {/* Cartas de entrada */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Link href="/attendance" className="group">
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 border-blue-500">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
                        Tomar Asistencia
                      </h3>
                      <p className="text-gray-600 mt-1">
                        Registrar asistencia diaria
                      </p>
                    </div>
                    <div className="text-3xl text-blue-500">📝</div>
                  </div>
                </div>
              </Link>

              <Link href="/students" className="group">
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 border-green-500">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-green-600">
                        Gestionar Estudiantes
                      </h3>
                      <p className="text-gray-600 mt-1">
                        Agregar y editar estudiantes
                      </p>
                    </div>
                    <div className="text-3xl text-green-500">👥</div>
                  </div>
                </div>
              </Link>

              <Link href="/statistics" className="group">
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 border-purple-500">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-purple-600">
                        Estadísticas
                      </h3>
                      <p className="text-gray-600 mt-1">
                        Ver reportes y análisis
                      </p>
                    </div>
                    <div className="text-3xl text-purple-500">📊</div>
                  </div>
                </div>
              </Link>
            </div>

            {/* Quick Stats */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-lg shadow-md">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                    <div className="text-sm text-gray-600">Total Estudiantes</div>
                  </div>
                </div>
                
                <div className="bg-white p-4 rounded-lg shadow-md">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{stats.present}</div>
                    <div className="text-sm text-gray-600">Presentes Hoy</div>
                  </div>
                </div>
                
                <div className="bg-white p-4 rounded-lg shadow-md">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{stats.late}</div>
                    <div className="text-sm text-gray-600">Tardanzas Hoy</div>
                  </div>
                </div>
                
                <div className="bg-white p-4 rounded-lg shadow-md">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
                    <div className="text-sm text-gray-600">Faltas Hoy</div>
                  </div>
                </div>
              </div>
            )}

            {/* Classroom Overview */}
            {stats && Object.keys(stats.byClassroom).length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Resumen por Aula
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.entries(stats.byClassroom).map(([classroom, data]: [string, any]) => (
                    <div key={classroom} className="border rounded-lg p-4">
                      <h3 className="font-semibold text-lg text-gray-800 mb-2">
                        Aula {classroom}
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Total:</span>
                          <span className="font-medium">{data.total}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Presentes:</span>
                          <span className="font-medium text-green-600">{data.present}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tardanzas:</span>
                          <span className="font-medium text-yellow-600">{data.late}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Faltas:</span>
                          <span className="font-medium text-red-600">{data.absent}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actividad Reciente */}
            {todayAttendance.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Actividad Reciente - Hoy
                </h2>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {todayAttendance.slice(-130).reverse().map((record, index) => {
                    const student = students.find(s => s.id === record.studentId);
                    const statusColor = 
                      record.status === 'ASISTIÓ' ? 'text-green-600' :
                      record.status === 'TARDANZA' ? 'text-yellow-600' : 'text-red-600';
                    
                    return (
                      <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100">
                        <div className="flex items-center space-x-3">
                          <div className="text-sm">
                            <span className="font-medium">
                              {student ? `${student.firstName} ${student.lastName}` : record.studentId}
                            </span>
                            <span className="text-gray-500 ml-2">
                              (Aula {record.classroom})
                            </span>
                          </div>
                        </div>
                        <div className={`text-sm font-medium ${statusColor}`}>
                          {record.status}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}


             {/* Selección de alumno para ver estadísticas */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-semibold mb-2">Estadísticas por Alumno</h2>
                <select
                  className="border rounded px-3 py-2 mb-4"
                  value={selectedStudentId}
                  onChange={handleStudentChange}
                >
                  <option value="">Selecciona un alumno...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} (Aula {s.classroom})
                    </option>
                  ))}
                </select>

                {loadingStudentStats && <div>Cargando estadísticas...</div>}

                {studentStats && !loadingStudentStats && (
                  <div className="space-y-2">
                    <div>
                      <span className="font-semibold">Alumno:</span> {studentStats.student.firstName} {studentStats.student.lastName}
                    </div>
                    <div>
                      <span className="font-semibold">Total registros:</span> {studentStats.stats.total}
                    </div>
                    <div>
                      <span className="font-semibold text-green-600">Asistió:</span> {studentStats.stats.present}
                    </div>
                    <div>
                      <span className="font-semibold text-yellow-600">Tardanza:</span> {studentStats.stats.late}
                    </div>
                    <div>
                      <span className="font-semibold text-red-600">Faltó:</span> {studentStats.stats.absent}
                    </div>
                    <div>
                      <span className="font-semibold">Historial:</span>
                      <ul className="list-disc ml-6">
                        {studentStats.stats.records.slice(-10).reverse().map((rec: any, idx: number) => (
                          <li key={idx}>
                            {rec.date}: <span className={
                              rec.status === 'ASISTIÓ' ? 'text-green-600' :
                              rec.status === 'TARDANZA' ? 'text-yellow-600' : 'text-red-600'
                            }>{rec.status}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
           </div>
      </div>
    </div>
  );
}
