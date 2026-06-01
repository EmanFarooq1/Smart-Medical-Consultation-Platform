from langchain_openai import OpenAI
from langchain.chains import ConversationChain
from langchain.memory import ConversationBufferMemory
from langchain.prompts import PromptTemplate
import openai
import os
import re
from typing import Dict, List, Tuple

openai.api_key = os.getenv("OPENAI_API_KEY")

class HealthConsultationAgent:
    def __init__(self):
        self.llm = OpenAI(temperature=0.7, openai_api_key=os.getenv("OPENAI_API_KEY"))
        self.memory = ConversationBufferMemory()
        
        self.prompt_template = PromptTemplate(
            input_variables=["history", "input"],
            template="""You are a helpful AI health consultation assistant. Your role is to:
1. Listen to patient symptoms and concerns
2. Ask relevant follow-up questions
3. Provide general health information and advice
4. Identify potential symptoms and suggest appropriate medical specializations
5. NEVER provide specific medical diagnoses or prescriptions
6. Always recommend consulting with healthcare professionals

Previous conversation:
{history}

Patient: {input}

Important: If you detect specific symptoms, end your response with:
SYMPTOMS_DETECTED: [list of symptoms]
SUGGESTED_SPECIALIZATION: [medical specialization like cardiology, dermatology, etc.]

Response: """
        )
        
        self.chain = ConversationChain(
            llm=self.llm,
            memory=self.memory,
            prompt=self.prompt_template,
            verbose=False
        )
        
        self.specialization_mapping = {
            "heart": "cardiology",
            "chest pain": "cardiology",
            "blood pressure": "cardiology",
            "skin": "dermatology",
            "rash": "dermatology",
            "acne": "dermatology",
            "bones": "orthopedics",
            "joint pain": "orthopedics",
            "fracture": "orthopedics",
            "fever": "internal medicine",
            "headache": "neurology",
            "migraine": "neurology",
            "depression": "psychiatry",
            "anxiety": "psychiatry",
            "stomach": "gastroenterology",
            "digestive": "gastroenterology",
            "eye": "ophthalmology",
            "vision": "ophthalmology",
            "ear": "ent",
            "throat": "ent",
            "pregnancy": "gynecology",
            "menstrual": "gynecology"
        }
    
    def analyze_symptoms(self, message: str) -> Tuple[List[str], str]:
        """Analyze message for symptoms and suggest specialization"""
        message_lower = message.lower()
        detected_symptoms = []
        suggested_specialization = "general medicine"
        
        # Simple keyword-based symptom detection
        symptom_keywords = {
            "pain": ["pain", "ache", "hurt", "sore"],
            "fever": ["fever", "temperature", "hot", "chills"],
            "headache": ["headache", "head pain", "migraine"],
            "nausea": ["nausea", "vomiting", "throw up", "sick"],
            "fatigue": ["tired", "fatigue", "exhausted", "weak"],
            "cough": ["cough", "coughing"],
            "rash": ["rash", "itchy", "red spots", "skin irritation"]
        }
        
        for symptom, keywords in symptom_keywords.items():
            if any(keyword in message_lower for keyword in keywords):
                detected_symptoms.append(symptom)
        
        # Determine specialization based on detected symptoms and keywords
        for keyword, specialization in self.specialization_mapping.items():
            if keyword in message_lower:
                suggested_specialization = specialization
                break
        
        return detected_symptoms, suggested_specialization
    
    def get_response(self, message: str, session_id: str) -> Dict:
        """Get AI response and analyze for symptoms"""
        # Get AI response
        response = self.chain.predict(input=message)
        
        # Analyze symptoms
        detected_symptoms, suggested_specialization = self.analyze_symptoms(message)
        
        # Extract symptoms and specialization from AI response if present
        if "SYMPTOMS_DETECTED:" in response:
            parts = response.split("SYMPTOMS_DETECTED:")
            main_response = parts[0].strip()
            symptom_part = parts[1].split("SUGGESTED_SPECIALIZATION:")
            if len(symptom_part) > 1:
                ai_symptoms = symptom_part[0].strip()
                ai_specialization = symptom_part[1].strip()
                if ai_symptoms:
                    detected_symptoms.extend(ai_symptoms.split(","))
                if ai_specialization:
                    suggested_specialization = ai_specialization.lower()
            response = main_response
        
        return {
            "response": response,
            "symptoms_detected": ", ".join(detected_symptoms) if detected_symptoms else None,
            "suggested_specialization": suggested_specialization
        }