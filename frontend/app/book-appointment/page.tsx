"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Heart,
  ArrowLeft,
  CalendarIcon,
  Clock,
  Star,
  MapPin,
  Loader2,
  CheckCircle,
  User,
  Stethoscope,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { format } from "date-fns"
import { doctors, appointments } from "@/lib/api"
import { Input } from "@/components/ui/input"
import { useRouter } from "next/navigation"

interface Doctor {
  id: string;
  full_name: string;
  specialization: string;
  experience_years: number;
  email: string;
  clinic_address: string;
  consulation_fee: number;
  available_slots?: string[];
}

const mockDoctors: Doctor[] = [
  {
    id: "1",
    full_name: "Dr. Sarah Johnson",
    specialization: "Cardiology",
    experience_years: 15,
    email: "sarah.johnson@example.com",
    clinic_address: "123 Medical Center Dr, Suite 100",
    consulation_fee: 150,
    available_slots: ["9:00 AM", "10:00 AM", "2:00 PM", "3:00 PM"]
  },
  {
    id: "2",
    full_name: "Dr. Michael Chen",
    specialization: "Neurology",
    experience_years: 12,
    email: "michael.chen@example.com",
    clinic_address: "456 Health Plaza, Suite 200",
    consulation_fee: 175,
    available_slots: ["11:00 AM", "1:00 PM", "4:00 PM", "5:00 PM"]
  },
  {
    id: "3",
    full_name: "Dr. Emily Davis",
    specialization: "Pediatrics",
    experience_years: 8,
    email: "emily.davis@example.com",
    clinic_address: "789 Children's Hospital Way",
    consulation_fee: 125,
    available_slots: ["8:00 AM", "9:30 AM", "2:30 PM", "4:30 PM"]
  }
]

export default function BookAppointmentPage() {
  const [selectedSpecialization, setSelectedSpecialization] = useState("")
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [symptoms, setSymptoms] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isBooked, setIsBooked] = useState(false)
  const [doctorsList, setDoctorsList] = useState<Doctor[]>([])
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const router = useRouter()

  const specializations = [
    "Cardiology",
    "Neurology",
    "Pediatrics",
    "Dermatology",
    "Orthopedics",
    "Internal Medicine",
    "Psychiatry",
    "Radiology",
    "Surgery",
    "Emergency Medicine",
  ]

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setIsLoading(true)
        setError("")
        const response = await doctors.search("", selectedSpecialization)
        setDoctorsList(response.data)
      } catch (error) {
        console.error("Error fetching doctors:", error)
        setError("Failed to fetch doctors. Please try again.")
      } finally {
        setIsLoading(false)
      }
    }

    if (selectedSpecialization) {
      fetchDoctors()
    } else {
      setDoctorsList([])
    }
  }, [selectedSpecialization])

  const handleBookAppointment = async () => {
    try {
      setIsLoading(true)
      setError("")

      if (!selectedDoctor || !selectedDate || !symptoms) {
        setError("Please fill in all fields")
        return
      }

      const appointmentData = {
        doctor_id: selectedDoctor.id,
        appointment_date: selectedDate.toISOString(),
        symptoms: symptoms
      }

      const response = await appointments.book(appointmentData)

      setIsBooked(true)
      setSuccess("Appointment booked successfully!")

      setTimeout(() => {
        router.push("/dashboard")
      }, 2000)

      // Reset form
      setSelectedDoctor(null)
      setSelectedDate(undefined)
      setSymptoms("")
    } catch (error: any) {
      setError(error.response?.data?.detail || "Failed to book appointment")
    } finally {
      setIsLoading(false)
    }
  }

  if (isBooked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-green-200">
          <CardContent className="text-center p-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Appointment Booked!</h2>
            <p className="text-gray-600 mb-4">
              Your appointment with {selectedDoctor?.full_name} has been successfully scheduled.
            </p>
            <Button
              className="w-full"
              onClick={() => {
                setIsBooked(false)
                setSelectedSpecialization("")
              }}
            >
              Book Another Appointment
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div className="flex items-center space-x-2">
              <Image
                src="/mediconsult-logo.png"
                alt="MediConsult Logo"
                width={32}
                height={32}
                className="rounded-lg object-contain"
              />
              <span className="text-xl font-bold text-gray-800">Book Appointment</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Schedule Your Appointment</h1>
          <p className="text-gray-600">Find and book appointments with our certified medical professionals</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-600 p-4 rounded-lg mb-6">
            {success}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Booking Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Select Specialization */}
            <Card className="border-blue-100">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    1
                  </div>
                  <span>Select Specialization</span>
                </CardTitle>
                <CardDescription>Choose the medical specialty you need</CardDescription>
              </CardHeader>
              <CardContent>
                <Select onValueChange={setSelectedSpecialization}>
                  <SelectTrigger className="border-blue-200">
                    <SelectValue placeholder="Select a specialization" />
                  </SelectTrigger>
                  <SelectContent>
                    {specializations.map((spec) => (
                      <SelectItem key={spec} value={spec}>
                        {spec}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Step 2: Select Doctor */}
            {selectedSpecialization && (
              <Card className="border-blue-100">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      2
                    </div>
                    <span>Choose Doctor</span>
                  </CardTitle>
                  <CardDescription>
                    Select from available {selectedSpecialization.toLowerCase()} specialists
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    </div>
                  ) : doctorsList.length > 0 ? (
                    <div className="grid gap-4">
                      {doctorsList.map((doctor) => (
                        <div
                          key={doctor.id}
                          className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${selectedDoctor?.id === doctor.id
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                            }`}
                          onClick={() => setSelectedDoctor(doctor)}
                        >
                          <div className="flex flex-col space-y-3">
                            <div className="flex items-center justify-between">
                              <h3 className="font-semibold text-gray-800 text-xl">Dr. {doctor.full_name}</h3>
                            </div>
                            <Button
                              variant="default"
                              className="w-full bg-blue-500 hover:bg-blue-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDoctor(doctor);
                              }}
                            >
                              Book Appointment
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-600">
                      No doctors found for this specialization.
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Step 3: Select Date */}
            {selectedDoctor && (
              <Card className="border-blue-100">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      3
                    </div>
                    <span>Select Date</span>
                  </CardTitle>
                  <CardDescription>Choose your preferred appointment date</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <Label className="text-gray-700 mb-2 block">Select Date</Label>
                      <Input
                        type="date"
                        value={selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""}
                        onChange={(e) => setSelectedDate(new Date(e.target.value))}
                        className="border-blue-200"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 4: Describe Symptoms */}
            {selectedDoctor && selectedDate && (
              <Card className="border-blue-100">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      4
                    </div>
                    <span>Describe Your Symptoms</span>
                  </CardTitle>
                  <CardDescription>Help the doctor understand your condition better</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Textarea
                      placeholder="Describe your symptoms, concerns, or any other relevant information..."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      className="min-h-[100px] border-blue-200"
                    />
                    <Button
                      className="w-full"
                      onClick={handleBookAppointment}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Booking Appointment...
                        </>
                      ) : (
                        "Book Appointment"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Booking Summary */}
            {selectedDoctor && (
              <Card className="border-blue-100 bg-blue-50">
                <CardHeader>
                  <CardTitle className="text-gray-800">Booking Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Doctor:</span>
                    <span className="font-medium">{selectedDoctor.full_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Specialization:</span>
                    <span className="font-medium">{selectedDoctor.specialization}</span>
                  </div>
                  {selectedDate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium">{format(selectedDate, "PPP")}</span>
                    </div>
                  )}
                  <div className="border-t pt-2">
                    <div className="flex justify-between text-sm font-semibold">
                      <span>Consultation Fee:</span>
                      <span>${selectedDoctor.consulation_fee}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Important Notes */}
            <Card className="border-yellow-100 bg-yellow-50">
              <CardHeader>
                <CardTitle className="text-gray-800">Important Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-gray-600">
                <p>• Please arrive 15 minutes before your appointment time</p>
                <p>• Bring any relevant medical records or test results</p>
                <p>• Wear a mask and follow COVID-19 safety protocols</p>
                <p>• Cancellations must be made at least 24 hours in advance</p>
              </CardContent>
            </Card>

            {/* Emergency Contact */}
            <Card className="border-red-100 bg-red-50">
              <CardHeader>
                <CardTitle className="text-red-800 text-sm">Emergency</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-red-700 mb-2">
                  If you're experiencing a medical emergency, don't wait for an appointment.
                </p>
                <Button size="sm" className="w-full bg-red-500 hover:bg-red-600 text-white text-xs">
                  Call 911
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
