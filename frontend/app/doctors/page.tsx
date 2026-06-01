"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, User, Star, Calendar, MapPin } from "lucide-react"
import { doctors } from "@/lib/api"

interface Doctor {
  id: number
  full_name: string
  specialization: string
  experience_years: number
  email: string
  clinic_address?: string
  consulation_fee?: number
}

export default function DoctorsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [specialization, setSpecialization] = useState("all")
  const [doctorsList, setDoctorsList] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const specializations = [
    "Cardiology",
    "Dermatology",
    "Neurology",
    "Pediatrics",
    "Orthopedics",
    "Gynecology",
    "Ophthalmology",
    "Dentistry",
    "Psychiatry",
    "General Medicine"
  ]

  useEffect(() => {
    fetchDoctors()
  }, [searchQuery, specialization])

  const fetchDoctors = async () => {
    try {
      setLoading(true)
      setError("")
      const response = await doctors.search(
        searchQuery, 
        specialization === "all" ? "" : specialization
      )
      setDoctorsList(response.data)
    } catch (error) {
      console.error("Error fetching doctors:", error)
      setError("Failed to fetch doctors. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col space-y-4">
          <h1 className="text-3xl font-bold">Find a Doctor</h1>
          <p className="text-gray-600">Search and filter through our network of qualified healthcare professionals</p>
        </div>

        {/* Search and Filter Section */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by name or specialization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={specialization} onValueChange={setSpecialization}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Specialization" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Specializations</SelectItem>
              {specializations.map((spec) => (
                <SelectItem key={spec} value={spec}>
                  {spec}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : (
          /* Doctors Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctorsList.map((doctor) => (
              <Card key={doctor.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    Dr. {doctor.full_name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Star className="w-4 h-4 text-yellow-400" />
                      <span>{doctor.specialization}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="w-4 h-4 text-blue-400" />
                      <span>{doctor.experience_years} years experience</span>
                    </div>
                    {doctor.clinic_address && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="w-4 h-4 text-red-400" />
                        <span>{doctor.clinic_address}</span>
                      </div>
                    )}
                    {doctor.consulation_fee && (
                      <div className="text-sm text-gray-600">
                        Consultation Fee: ${doctor.consulation_fee}
                      </div>
                    )}
                    <Button 
                      className="w-full"
                      onClick={() => window.location.href = `/book-appointment?doctor=${doctor.id}`}
                    >
                      Book Appointment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* No Results */}
        {!loading && doctorsList.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-600">No doctors found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  )
} 