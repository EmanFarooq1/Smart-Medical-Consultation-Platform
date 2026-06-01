"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Heart,
  MessageCircle,
  Calendar,
  Clock,
  UserIcon,
  Bell,
  Settings,
  LogOut,
  Plus,
  Activity,
  Users,
  FileText,
  TrendingUp,
  CheckCircle,
  Stethoscope,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { dashboard, auth, appointments } from "@/lib/api"

interface UserType {
  id: number
  username: string
  role: string
  full_name: string
}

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

export default function DashboardPage() {
  const [user, setUser] = useState<UserType | null>(null)
  const [stats, setStats] = useState<any>(null)
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [activePatients, setActivePatients] = useState(0)
  const router = useRouter()

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (userData) {
      setUser(JSON.parse(userData))
    } else {
      router.push("/login")
    }
  }, [router])

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return

      try {
        setLoading(true)
        const [statsResponse, appointmentsResponse] = await Promise.all([
          user.role === "doctor" ? dashboard.getDoctorStats() : dashboard.getPatientStats(),
          appointments.getAll()
        ])
        setStats(statsResponse.data)
        setRecentAppointments(appointmentsResponse.data.slice(0, 3))

        // Calculate active patients (those with confirmed appointments)
        if (user.role === "doctor") {
          const confirmedAppointments = appointmentsResponse.data.filter(
            (app: Appointment) => app.status === "confirmed"
          )
          const uniquePatients = new Set(confirmedAppointments.map((app: Appointment) => app.patient_id))
          setActivePatients(uniquePatients.size)
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [user])

  const handleLogout = async () => {
    try {
      localStorage.removeItem("user")
      localStorage.removeItem("token")
      router.push("/")
    } catch (error) {
      console.error("Error during logout:", error)
    }
  }

  if (!user || !stats) {
    return <div>Loading...</div>
  }

  const isDoctor = user.role === "doctor"

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Image
                src="/mediconsult-logo.png"
                alt="MediConsult Logo"
                width={32}
                height={32}
                className="rounded-lg object-contain"
              />
              <span className="text-xl font-bold text-gray-800">MediConsult</span>
            </div>
            <div className="hidden md:block">
              <Badge variant="outline" className="text-blue-600 border-blue-200">
                {isDoctor ? "Doctor Dashboard" : "Patient Dashboard"}
              </Badge>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome back, {user.full_name}!</h1>
          <p className="text-gray-600">
            {isDoctor ? "Manage your appointments and patient consultations" : "Your health journey starts here"}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {isDoctor ? (
            <>
              <Card className="border-blue-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Appointments</p>
                      <p className="text-2xl font-bold text-gray-800">{stats.total_appointments}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-green-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Active Patients</p>
                      <p className="text-2xl font-bold text-gray-800">{activePatients}</p>
                      <p className="text-xs text-gray-500 mt-1">With confirmed appointments</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-orange-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Completed Appointments</p>
                      <p className="text-2xl font-bold text-gray-800">{stats.completed_appointments}</p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-orange-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <>
              <Card className="border-blue-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Appointments</p>
                      <p className="text-2xl font-bold text-gray-800">{stats.total_appointments}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-blue-500" />
                    </div>
                  </div>
                  <Link href="/dashboard/appointments">
                    <Button className="mt-4 w-full">View My Appointments</Button>
                  </Link>
                </CardContent>
              </Card>
              <Card className="border-green-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Chat Sessions</p>
                      <p className="text-2xl font-bold text-gray-800">{stats.chat_sessions}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <MessageCircle className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Actions */}
            <Card className="border-blue-100">
              <CardHeader>
                <CardTitle className="text-gray-800">Quick Actions</CardTitle>
                <CardDescription>
                  {isDoctor ? "Manage your practice efficiently" : "Get the care you need"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {isDoctor ? (
                    <>
                      <Link href="/dashboard/appointments">
                        <Button className="w-full justify-start bg-blue-500 hover:bg-blue-600 text-white">
                          <Calendar className="w-4 h-4 mr-2" />
                          View Appointments
                        </Button>
                      </Link>
                      <Link href="/patients">
                        <Button
                          variant="outline"
                          className="w-full justify-start border-blue-200 text-blue-600 hover:bg-blue-50"
                        >
                          <Users className="w-4 h-4 mr-2" />
                          Patient Records
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link href="/chat">
                        <Button className="w-full justify-start bg-green-500 hover:bg-green-600 text-white">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          AI Health Chat
                        </Button>
                      </Link>
                      <Link href="/book-appointment">
                        <Button
                          variant="outline"
                          className="w-full justify-start border-blue-200 text-blue-600 hover:bg-blue-50"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Book Appointment
                        </Button>
                      </Link>
                      <Link href="/dashboard/appointments">
                        <Button
                          variant="outline"
                          className="w-full justify-start border-blue-200 text-blue-600 hover:bg-blue-50"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          My Appointments
                        </Button>
                      </Link>
                      <Link href="/doctors">
                        <Button
                          variant="outline"
                          className="w-full justify-start border-blue-200 text-blue-600 hover:bg-blue-50"
                        >
                          <UserIcon className="w-4 h-4 mr-2" />
                          Find Doctors
                        </Button>
                      </Link>
                      <Link href="/ai-guidance">
                        <Button
                          variant="outline"
                          className="w-full justify-start border-purple-200 text-purple-600 hover:bg-purple-50"
                        >
                          <Stethoscope className="w-4 h-4 mr-2" />
                          AI Health Guidance
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="border-blue-100">
              <CardHeader>
                <CardTitle className="text-gray-800">{isDoctor ? "Recent Appointments" : "Recent Activity"}</CardTitle>
                <CardDescription>
                  {isDoctor ? "Your upcoming and recent consultations" : "Your latest health interactions"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loading ? (
                    <div className="flex justify-center items-center py-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                    </div>
                  ) : recentAppointments.length === 0 ? (
                    <div className="text-center py-4 text-gray-500">
                      No recent appointments found
                    </div>
                  ) : (
                    recentAppointments.map((appointment) => (
                      <div key={appointment.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <UserIcon className="w-5 h-5 text-blue-500" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-800">
                            {isDoctor ? `Patient: ${appointment.patient.full_name}` : `Doctor: ${appointment.doctor.full_name}`}
                          </p>
                          <p className="text-sm text-gray-600">
                            {appointment.symptoms}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-500">
                            {new Date(appointment.appointment_date).toLocaleDateString()}
                          </p>
                          <Badge variant="outline" className="text-xs">
                            {appointment.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
