"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, UserIcon, CheckCircle, XCircle, Loader2, Trash2 } from "lucide-react"
import { appointments } from "@/lib/api"
import { useRouter } from "next/navigation"

interface Appointment {
  id: number
  patient_id: number
  doctor_id: number
  appointment_date: string
  symptoms: string
  diagnosis: string | null
  prescription: string | null
  status: "pending" | "confirmed" | "cancelled" | "completed"
  notes: string | null
  created_at: string
  updated_at: string
  patient: { full_name: string; email: string }
  doctor: { full_name: string; email: string }
}

export default function DoctorAppointmentsPage() {
  const [appointmentsList, setAppointmentsList] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [userRole, setUserRole] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (userData) {
      const user = JSON.parse(userData)
      setUserRole(user.role)
    } else {
      router.push("/login")
    }
    fetchAppointments()
  }, [router])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      setError("")
      const response = await appointments.getAll() // This will fetch appointments for the current user (doctor)
      setAppointmentsList(response.data)
    } catch (err: any) {
      console.error("Error fetching appointments:", err)
      setError(err.response?.data?.detail || "Failed to fetch appointments. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (id: number, newStatus: Appointment["status"]) => {
    try {
      setLoading(true)
      await appointments.update(id, { status: newStatus })
      fetchAppointments() // Re-fetch appointments to update the list
    } catch (err: any) {
      console.error("Error updating appointment status:", err)
      setError(err.response?.data?.detail || "Failed to update appointment status.")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAppointment = async (id: number) => {
    try {
      setLoading(true)
      await appointments.cancel(id)
      fetchAppointments() // Re-fetch appointments to update the list
    } catch (err: any) {
      console.error("Error deleting appointment:", err)
      setError(err.response?.data?.detail || "Failed to delete appointment.")
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadgeVariant = (status: Appointment["status"]) => {
    switch (status) {
      case "pending":
        return "default"
      case "confirmed":
        return "success"
      case "completed":
        return "secondary"
      case "cancelled":
        return "destructive"
      default:
        return "default"
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col space-y-4">
          <h1 className="text-3xl font-bold">{userRole === "doctor" ? "My Appointments" : "My Booked Appointments"}</h1>
          <p className="text-gray-600">Manage your upcoming and past patient appointments</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : appointmentsList.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No appointments found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {appointmentsList.map((appointment) => (
              <Card key={appointment.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <UserIcon className="w-5 h-5 text-blue-600" />
                      {userRole === "doctor" ? `Patient: ${appointment.patient.full_name}` : `Doctor: ${appointment.doctor.full_name}`}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant={getStatusBadgeVariant(appointment.status)}>{appointment.status}</Badge>
                      {appointment.status === "pending" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteAppointment(appointment.id)}
                          className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <CardDescription className="text-gray-500">
                    {userRole === "doctor" ? appointment.patient.email : appointment.doctor.email}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    <span>{new Date(appointment.appointment_date).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="w-4 h-4 text-green-400" />
                    <span>Symptoms: {appointment.symptoms}</span>
                  </div>
                  {appointment.diagnosis && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <span>Diagnosis: {appointment.diagnosis}</span>
                    </div>
                  )}
                  {appointment.prescription && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <span>Prescription: {appointment.prescription}</span>
                    </div>
                  )}
                  {appointment.notes && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <span>Notes: {appointment.notes}</span>
                    </div>
                  )}
                  <div className="flex gap-2 mt-4">
                    {userRole === "doctor" && appointment.status === "pending" && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleStatusUpdate(appointment.id, "confirmed")}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" /> Confirm
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleStatusUpdate(appointment.id, "cancelled")}
                        >
                          <XCircle className="w-4 h-4 mr-2" /> Cancel
                        </Button>
                      </>
                    )}
                    {userRole === "doctor" && appointment.status === "confirmed" && (
                      <Button
                        size="sm"
                        onClick={() => handleStatusUpdate(appointment.id, "completed")}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" /> Mark as Completed
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
} 