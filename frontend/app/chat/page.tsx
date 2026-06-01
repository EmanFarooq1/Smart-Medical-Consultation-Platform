"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Send,
  Bot,
  User,
  Heart,
  ArrowLeft,
  Calendar as CalendarIcon,
  Loader2,
  Stethoscope,
  AlertCircle,
  CheckCircle,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { chat, doctors, appointments } from "@/lib/api"
import { useRouter } from "next/navigation"
import { Calendar as DatePicker } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { format } from "date-fns"

interface Message {
  id: string
  content: string
  sender: "user" | "ai"
  timestamp: Date
  symptoms?: string[]
  suggestedSpecialization?: string
  suggestedDoctors?: any[]
  appointmentDetails?: {
    doctorName: string
    date: string
    symptoms: string
    specialization: string
    experience: number
    appointmentId?: string
  }
}

interface AppointmentData {
  doctor_id: number;
  appointment_date: string;
  symptoms: string;
}

interface AppointmentResponse {
  data: {
    appointment_id: string;
    // Add other response fields as needed
  };
}

interface Appointment {
  id: number;
  appointment_date: string;
  symptoms: string;
  doctor: {
    full_name: string;
    specialization: string;
    experience_years: number;
  };
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "Hello! I'm your AI health assistant. I can help you understand your symptoms and connect you with the right medical professionals. What health concerns would you like to discuss today?",
      sender: "ai",
      timestamp: new Date(),
    },
  ])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [showDateInput, setShowDateInput] = useState(false);
  const [appointmentsList, setAppointmentsList] = useState<any[]>([]);

  // Custom classNames for the DatePicker to match the image
  const customCalendarClassNames = {
    // Header (Month/Year display)
    caption: "flex justify-between items-center bg-indigo-500 rounded-t-md text-white py-2 px-4",
    caption_label: "font-semibold text-lg",

    // Navigation buttons (arrows)
    nav_button: "h-8 w-8 bg-indigo-500 hover:bg-indigo-600 text-white opacity-100 p-0 rounded-full",
    nav_button_previous: "absolute left-1", // Rely on default positioning relative to caption
    nav_button_next: "absolute right-1", // Rely on default positioning relative to caption

    // Day of the week headers (Sun, Mon, Tue)
    head_cell: "text-gray-600 font-medium text-sm py-2", // Simplified to match image

    // Individual day cells
    day: "h-9 w-9 p-0 font-normal hover:bg-gray-100 rounded-full aria-selected:opacity-100 flex items-center justify-center", // Rounded days, hover effect

    // Selected day
    day_selected:
      "bg-indigo-500 text-white hover:bg-indigo-600 focus:bg-indigo-600 rounded-full",

    // Today's date
    day_today: "bg-gray-200 text-gray-800 rounded-full",

    // Days outside current month (not needed for styling visible in image)
    day_outside: "text-muted-foreground opacity-50", // simplified, keeping the core style

    // Disabled days (not explicitly in image but good to keep basic style)
    day_disabled: "text-muted-foreground opacity-50",
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputMessage("")
    setIsLoading(true)

    try {
      const response = await chat.sendMessage({
        message: inputMessage,
        session_id: sessionId,
      })

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: response.data.response,
        sender: "ai",
        timestamp: new Date(),
        symptoms: response.data.symptoms_detected ? response.data.symptoms_detected.split(", ") : undefined,
        suggestedSpecialization: response.data.suggested_specialization,
        suggestedDoctors: response.data.suggested_doctors,
      }

      setMessages((prev) => [...prev, aiResponse])

      if (!sessionId) {
        setSessionId(response.data.session_id)
      }
    } catch (error) {
      console.error("Error:", error)
      const errorMessage: Message = {
        id: Date.now().toString(),
        content: "I apologize, but I'm having trouble processing your request. Please try again or rephrase your question.",
        sender: "ai",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false)
    }
  }

  const generateAIResponse = (userInput: string): string => {
    const input = userInput.toLowerCase()

    if (input.includes("chest pain") || input.includes("heart")) {
      return "I understand you're experiencing chest pain. This could be related to various conditions ranging from muscle strain to more serious cardiac issues. Based on your symptoms, I'd recommend consulting with a cardiologist. In the meantime, if you're experiencing severe chest pain, shortness of breath, or pain radiating to your arm or jaw, please seek immediate medical attention."
    }

    if (input.includes("headache") || input.includes("migraine")) {
      return "Headaches can have many causes, from tension and stress to more complex neurological conditions. For persistent or severe headaches, I'd suggest consulting with a neurologist. Try to note any triggers, frequency, and intensity of your headaches to help with diagnosis."
    }

    if (input.includes("fever") || input.includes("temperature")) {
      return "A fever is your body's natural response to infection or illness. For adults, a fever above 103°F (39.4°C) or persistent fever should be evaluated by a healthcare provider. I'd recommend consulting with an internal medicine physician or your primary care doctor."
    }

    return "Thank you for sharing your concerns. Based on what you've described, I'd recommend scheduling a consultation with a healthcare professional who can provide a proper examination and diagnosis. Would you like me to help you find suitable doctors in your area?"
  }

  const extractSymptoms = (input: string): string[] => {
    const symptoms: string[] = []
    const symptomKeywords = [
      "chest pain",
      "headache",
      "fever",
      "nausea",
      "dizziness",
      "shortness of breath",
      "fatigue",
      "cough",
      "sore throat",
    ]

    symptomKeywords.forEach((symptom) => {
      if (input.toLowerCase().includes(symptom)) {
        symptoms.push(symptom)
      }
    })

    return symptoms
  }

  const getSuggestedSpecialization = (input: string): string => {
    const input_lower = input.toLowerCase()

    if (input_lower.includes("chest") || input_lower.includes("heart")) return "cardiology"
    if (input_lower.includes("head") || input_lower.includes("migraine")) return "neurology"
    if (input_lower.includes("skin") || input_lower.includes("rash")) return "dermatology"
    if (input_lower.includes("bone") || input_lower.includes("joint")) return "orthopedics"

    return "internal medicine"
  }

  const getMockDoctors = () => [
    { id: 1, name: "Dr. Sarah Johnson", specialization: "Cardiology", rating: 4.9 },
    { id: 2, name: "Dr. Michael Chen", specialization: "Neurology", rating: 4.8 },
    { id: 3, name: "Dr. Emily Davis", specialization: "Internal Medicine", rating: 4.7 },
  ]

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleBookAppointment = async () => {
    try {
      router.push("/book-appointment")
    } catch (error) {
      console.error("Error navigating to book appointment:", error)
    }
  }

  const handleFindDoctor = async () => {
    try {
      router.push("/doctors")
    } catch (error) {
      console.error("Error navigating to doctors:", error)
    }
  }

  const handleViewHistory = async () => {
    try {
      if (!sessionId) return;
      const response = await chat.getHistory(sessionId)
      setMessages(response.data.messages)
    } catch (error) {
      console.error("Error fetching chat history:", error)
    }
  }

  const handleDeleteAppointment = async (appointmentId: string) => {
    try {
      await appointments.cancel(parseInt(appointmentId));
      // Remove the appointment message from chat
      setMessages(prev => prev.filter(msg =>
        msg.appointmentDetails?.appointmentId !== appointmentId
      ));
      // Add confirmation message
      const confirmationMessage: Message = {
        id: Date.now().toString(),
        content: "Your appointment has been successfully cancelled.",
        sender: "ai",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, confirmationMessage]);
    } catch (error) {
      console.error("Error cancelling appointment:", error);
      alert("Failed to cancel appointment. Please try again.");
    }
  };

  const handleAppointmentBooking = async (dateStr: string) => {
    if (!selectedDoctor || !dateStr) return;

    try {
      const date = new Date(dateStr);
      const appointmentData: AppointmentData = {
        doctor_id: selectedDoctor.id,
        appointment_date: date.toISOString(),
        symptoms: selectedSymptoms
      };

      const response = await appointments.book(appointmentData) as AppointmentResponse;

      if (response.data) {
        const appointmentMessage: Message = {
          id: Date.now().toString(),
          content: "Your appointment has been booked successfully.",
          sender: "ai",
          timestamp: new Date(),
          appointmentDetails: {
            doctorName: selectedDoctor.full_name,
            date: date.toLocaleString(),
            symptoms: selectedSymptoms || "Not specified",
            specialization: selectedDoctor.specialization,
            experience: selectedDoctor.experience_years,
            appointmentId: response.data.appointment_id
          }
        };
        setMessages(prev => [...prev, appointmentMessage]);
        setShowDateInput(false);
      }
    } catch (error) {
      console.error("Error booking appointment:", error);
      alert("Failed to book appointment. Please try again.");
    }
  };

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
              <span className="text-xl font-bold text-gray-800">AI Health Assistant</span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-green-600 border-green-200">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
              Online
            </Badge>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Chat Area */}
          <div className="lg:col-span-3">
            <Card className="h-[600px] flex flex-col border-blue-100">
              <CardHeader className="border-b bg-blue-50">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-gray-800">AI Health Assistant</CardTitle>
                    <p className="text-sm text-gray-600">Available 24/7 for health consultations</p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 p-0">
                <ScrollArea className="h-full p-4">
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex items-start space-x-3 ${message.sender === "user" ? "flex-row-reverse space-x-reverse" : ""
                          }`}
                      >
                        <Avatar className="w-8 h-8">
                          {message.sender === "ai" ? (
                            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                              <Bot className="w-4 h-4 text-white" />
                            </div>
                          ) : (
                            <>
                              <AvatarImage src="/placeholder.svg?height=32&width=32" />
                              <AvatarFallback className="bg-gray-100">
                                <User className="w-4 h-4" />
                              </AvatarFallback>
                            </>
                          )}
                        </Avatar>

                        <div className={`flex-1 max-w-xs lg:max-w-md ${message.sender === "user" ? "text-right" : ""}`}>
                          <div
                            className={`p-3 rounded-lg ${message.sender === "user" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-800"
                              }`}
                          >
                            <p className="text-sm">{message.content}</p>
                          </div>

                          {/* AI Response Extras */}
                          {message.sender === "ai" &&
                            (message.symptoms?.length || message.suggestedDoctors?.length) && (
                              <div className="mt-3 space-y-2">
                                {message.symptoms && message.symptoms.length > 0 && (
                                  <div className="p-2 bg-orange-50 rounded-lg border border-orange-200">
                                    <div className="flex items-center space-x-2 mb-1">
                                      <AlertCircle className="w-4 h-4 text-orange-500" />
                                      <span className="text-xs font-medium text-orange-700">Detected Symptoms</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {message.symptoms.map((symptom, index) => (
                                        <Badge
                                          key={index}
                                          variant="outline"
                                          className="text-xs border-orange-300 text-orange-700"
                                        >
                                          {symptom}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {message.suggestedDoctors && message.suggestedDoctors.length > 0 && (
                                  <div className="p-2 bg-green-50 rounded-lg border border-green-200">
                                    <div className="flex items-center space-x-2 mb-2">
                                      <Stethoscope className="w-4 h-4 text-green-500" />
                                      <span className="text-xs font-medium text-green-700">Recommended Doctors</span>
                                    </div>
                                    <div className="space-y-1">
                                      {message.suggestedDoctors.slice(0, 2).map((doctor) => (
                                        <div key={doctor.id} className="flex items-center justify-between text-xs">
                                          <span className="text-green-700">{doctor.name}</span>
                                          <Badge variant="outline" className="text-xs border-green-300 text-green-600">
                                            {doctor.specialization}
                                          </Badge>
                                        </div>
                                      ))}
                                    </div>
                                    <Button
                                      size="sm"
                                      className="w-full mt-2 bg-green-500 hover:bg-green-600 text-white text-xs"
                                      onClick={async () => {
                                        if (message.suggestedDoctors?.[0]) {
                                          const doctorsResponse = await doctors.search(
                                            "",
                                            message.suggestedDoctors[0].specialization
                                          );

                                          const experiencedDoctors = doctorsResponse.data
                                            .sort((a: any, b: any) => (b.experience_years || 0) - (a.experience_years || 0));

                                          if (experiencedDoctors.length > 0) {
                                            const bestDoctor = experiencedDoctors[0];
                                            setSelectedDoctor(bestDoctor);
                                            setSelectedSymptoms(message.symptoms?.join(", ") || "");
                                            setShowDateInput(true);
                                          } else {
                                            alert("No doctors found for this specialization.");
                                          }
                                        }
                                      }}
                                    >
                                      <CalendarIcon className="w-3 h-3 mr-1" />
                                      Book Appointment
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}

                          {/* Add Appointment Card */}
                          {message.appointmentDetails && (
                            <div className="mt-3 max-w-md">
                              <Card className="border-blue-200 bg-blue-50">
                                <CardHeader className="p-4">
                                  <CardTitle className="text-sm text-blue-800">Appointment Details</CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 pt-0">
                                  <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Doctor:</span>
                                      <span className="font-medium">{message.appointmentDetails.doctorName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Date:</span>
                                      <span className="font-medium">{message.appointmentDetails.date}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Symptoms:</span>
                                      <span className="font-medium">{message.appointmentDetails.symptoms}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Specialization:</span>
                                      <span className="font-medium">{message.appointmentDetails.specialization}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Experience:</span>
                                      <span className="font-medium">{message.appointmentDetails.experience} years</span>
                                    </div>
                                  </div>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    className="w-full mt-4"
                                    onClick={() => message.appointmentDetails?.appointmentId &&
                                      handleDeleteAppointment(message.appointmentDetails.appointmentId)}
                                  >
                                    Cancel Appointment
                                  </Button>
                                </CardContent>
                              </Card>
                            </div>
                          )}

                          <p className="text-xs text-gray-500 mt-1">
                            {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))}

                    {isLoading && (
                      <div className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                          <Bot className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="p-3 bg-gray-100 rounded-lg max-w-xs">
                            <div className="flex items-center space-x-2">
                              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                              <span className="text-sm text-gray-600">AI is thinking...</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
              </CardContent>

              <div className="border-t p-4">
                <div className="flex space-x-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Describe your symptoms or health concerns..."
                    className="flex-1 border-blue-200 focus:border-blue-500"
                    disabled={isLoading}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isLoading}
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  This AI assistant provides preliminary health information. Always consult with healthcare
                  professionals for medical advice.
                </p>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Quick Actions */}
            <Card className="border-blue-100">
              <CardHeader>
                <CardTitle className="text-sm text-gray-800">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBookAppointment}
                    className="flex-1 min-w-[120px]"
                  >
                    Book Appointment
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleFindDoctor}
                    className="flex-1 min-w-[120px]"
                  >
                    Find Doctor
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleViewHistory}
                    className="flex-1 min-w-[120px]"
                  >
                    View History
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Health Tips */}
            <Card className="border-blue-100">
              <CardHeader>
                <CardTitle className="text-sm text-gray-800">Health Tips</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-2 bg-blue-50 rounded text-xs">
                  <div className="flex items-center space-x-1 mb-1">
                    <CheckCircle className="w-3 h-3 text-blue-500" />
                    <span className="font-medium text-blue-800">Stay Hydrated</span>
                  </div>
                  <p className="text-blue-600">Drink 8 glasses of water daily</p>
                </div>
                <div className="p-2 bg-green-50 rounded text-xs">
                  <div className="flex items-center space-x-1 mb-1">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span className="font-medium text-green-800">Regular Exercise</span>
                  </div>
                  <p className="text-green-600">30 minutes of activity daily</p>
                </div>
                <div className="p-2 bg-orange-50 rounded text-xs">
                  <div className="flex items-center space-x-1 mb-1">
                    <CheckCircle className="w-3 h-3 text-orange-500" />
                    <span className="font-medium text-orange-800">Balanced Diet</span>
                  </div>
                  <p className="text-orange-600">Include fruits and vegetables</p>
                </div>
              </CardContent>
            </Card>

            {/* Emergency */}
            <Card className="border-red-100 bg-red-50">
              <CardHeader>
                <CardTitle className="text-sm text-red-800">Emergency</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-red-700 mb-2">
                  If you're experiencing a medical emergency, call 911 immediately.
                </p>
                <Button size="sm" className="w-full bg-red-500 hover:bg-red-600 text-white text-xs">
                  Call Emergency Services
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {showDateInput && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">Select Appointment Date</h3>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              max={new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split('T')[0]}
              className="mb-4"
            />
            <div className="mt-4 flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowDateInput(false)}
                className="text-sm"
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleAppointmentBooking(selectedDate)}
                disabled={!selectedDate}
                className="text-sm bg-blue-500 hover:bg-blue-600 text-white"
              >
                Book Appointment
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
