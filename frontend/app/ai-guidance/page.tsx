"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useState } from "react"
import { Loader2, Send } from "lucide-react"

export default function AiGuidancePage() {
  const [query, setQuery] = useState("")
  const [response, setResponse] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleQuery = async () => {
    if (!query.trim()) return

    setIsLoading(true)
    setResponse("")

    // In a real application, you would send the query to a backend AI service (e.g., GPT model)
    // For now, let's simulate a response that provides general medical guidance.
    setTimeout(() => {
      setResponse(`Thank you for your query about "${query}".
      
Based on your symptoms, it sounds like you might be experiencing [potential condition]. While I'm an AI and cannot provide medical advice, here are some general recommendations:

**For mild symptoms:**
*   **Rest:** Get plenty of rest to help your body recover.
*   **Hydration:** Drink lots of fluids like water, herbal teas, and clear broths.
*   **Over-the-counter medication:** Consider pain relievers like ibuprofen or acetaminophen, or cough suppressants if applicable.
*   **Home remedies:** [Suggest a relevant home remedy, e.g., warm compresses for muscle pain, honey for cough].

**When to seek medical attention:**
*   If your symptoms worsen or do not improve within [number] days.
*   If you experience [specific severe symptom, e.g., difficulty breathing, severe pain, high fever].
*   If you have underlying health conditions that might complicate your symptoms.

**Healthcare Options:**
*   **Primary Care Physician:** For general concerns, routine check-ups, and non-emergency issues.
*   **Urgent Care Clinic:** For immediate, non-life-threatening conditions that can't wait for a regular doctor's appointment.
*   **Emergency Room:** For severe or life-threatening conditions (e.g., severe chest pain, sudden weakness, uncontrolled bleeding).

Please remember to always consult with a qualified healthcare professional for accurate diagnosis and personalized treatment plans.
`)
      setIsLoading(false)
    }, 2000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white p-8">
      <Card className="max-w-3xl mx-auto border-blue-100 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-gray-800">AI Health Guidance</CardTitle>
          <CardDescription className="text-gray-600">
            Get general health information and guidance based on your symptoms.
            <br />
            <span className="font-semibold text-red-500">Disclaimer: This AI cannot provide medical advice. Always consult a healthcare professional.</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex space-x-3">
            <Input
              type="text"
              placeholder="Describe your symptoms or health query..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-grow border-blue-200"
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleQuery()
                }
              }}
            />
            <Button onClick={handleQuery} disabled={isLoading || !query.trim()} className="bg-blue-500 hover:bg-blue-600">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
          {response && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 text-gray-700 whitespace-pre-wrap">
              {response}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
} 