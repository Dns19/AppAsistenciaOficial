"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Student } from "@/lib/excel-utils";

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    grade: "",
    classroom: "",
  });
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/students");
      const data = await response.json();
      setStudents(data.students || []);
    } catch (error) {
      console.error("Error loading students:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddOrUpdateStudent = async () => {
    if (!form.firstName || !form.lastName || !form.grade || !form.classroom) {
      alert("Por favor completa todos los campos");
      return;
    }

    try {
      if (editingStudentId) {
        // Actualizar estudiante
        const response = await fetch("/api/students", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingStudentId, ...form }),
        });
        const data = await response.json();
        if (data.error) {
          alert(data.error);
        } else {
          alert("Estudiante actualizado correctamente");
          setEditingStudentId(null);
          setForm({ firstName: "", lastName: "", grade: "", classroom: "" });
          loadStudents();
        }
      } else {
        // Agregar estudiante
        const response = await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await response.json();
        if (data.error) {
          alert(data.error);
        } else {
          alert("Estudiante agregado correctamente");
          setForm({ firstName: "", lastName: "", grade: "", classroom: "" });
          loadStudents();
        }
      }
    } catch (error) {
      console.error("Error saving student:", error);
      alert("Error al guardar el estudiante");
    }
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudentId(student.id);
    setForm({
      firstName: student.firstName,
      lastName: student.lastName,
      grade: student.grade,
      classroom: student.classroom,
    });
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar este estudiante?")) return;

    try {
      const response = await fetch(`/api/students?id=${id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (data.error) {
        alert(data.error);
      } else {
        alert("Estudiante eliminado correctamente");
        loadStudents();
      }
    } catch (error) {
      console.error("Error deleting student:", error);
      alert("Error al eliminar el estudiante");
    }
  };

  const filteredStudents = students.filter((student) => {
    const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
    return (
      fullName.includes(searchTerm.toLowerCase()) ||
      student.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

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
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Estudiantes</h1>
          <p className="text-gray-600">Agrega, edita o elimina estudiantes</p>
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
          <input
            type="text"
            name="firstName"
            placeholder="Nombre"
            value={form.firstName}
            onChange={handleInputChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            name="lastName"
            placeholder="Apellido"
            value={form.lastName}
            onChange={handleInputChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            name="grade"
            placeholder="Grado"
            value={form.grade}
            onChange={handleInputChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            name="classroom"
            placeholder="Aula"
            value={form.classroom}
            onChange={handleInputChange}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleAddOrUpdateStudent}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            {editingStudentId ? "Actualizar Estudiante" : "Agregar Estudiante"}
          </button>
          {editingStudentId && (
            <button
              onClick={() => {
                setEditingStudentId(null);
                setForm({ firstName: "", lastName: "", grade: "", classroom: "" });
              }}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <input
            type="text"
            placeholder="Buscar estudiante por nombre o ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
          {filteredStudents.map((student) => (
            <div
              key={student.id}
              className="px-6 py-4 flex items-center justify-between"
            >
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {student.firstName} {student.lastName}
                </div>
                <div className="text-sm text-gray-500">
                  ID: {student.id} | Grado: {student.grade} | Aula: {student.classroom}
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEditStudent(student)}
                  className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded-md hover:bg-yellow-200"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDeleteStudent(student.id)}
                  className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded-md hover:bg-red-200"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
          {filteredStudents.length === 0 && (
            <div className="px-6 py-4 text-center text-gray-500">
              No se encontraron estudiantes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
