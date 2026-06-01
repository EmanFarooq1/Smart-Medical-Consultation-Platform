# Mediconsult: AI-Powered Health Consultation Agent

My Mediconsult is an intelligent healthcare platform that combines AI-driven consultation with a robust doctor appointment booking system. The application bridges the gap between patients and healthcare providers by offering instant preliminary health advice through an AI agent and facilitating easy scheduling with certified doctors.

## 🚀 Project Overview

The project consists of two main components:
1.  **Backend**: A Python FastAPI server powerd by LangChain agencies for AI logic, SQLAlchemy for database management, and JWT for authentication.
2.  **Frontend**: A modern Next.js 14 application providing a responsive and interactive user interface for patients and doctors.

---

## 🏗️ Architecture & Workflow

### Core Workflow
1.  **Authentication**: Users (Patients/Doctors) register and login. JWT tokens secure the API sessions.
2.  **AI Consultation (Patient)**: 
    *   Patients chat with the **AI Health Agent**.
    *   The Agent (powered by LangChain & OpenAI) analyzes symptoms.
    *   If specific symptoms are detected, the Agent suggests a medical specialization (e.g., Cardiology, Dermatology).
3.  **Appointment Booking**:
    *   Patients can view doctors matched to the suggested specialization.
    *   Appointments can be booked directly or via the Chat interface.
    *   Email notifications are triggered for bookings, updates, and cancellations.
4.  **Dashboards**:
    *   **Doctors**: View upcoming appointments, earnings, and patient stats.
    *   **Patients**: View medical history, upcoming visits, and chat sessions.

---

## 🛠️ Tech Stack

### Backend (`/backend`)
*   **Framework**: FastAPI (High-performance web framework)
*   **AI/LLM**: LangChain, OpenAI API (GPT models)
*   **Database**: SQLite (Development), SQLAlchemy ORM
*   **Authentication**: OAuth2 with Password (JWT)
*   **Utilities**: Pydantic (Validation), Python-Multipart (FileUploads), Email-Validator

### Frontend (`/frontend`)
*   **Framework**: Next.js 14 (App Router)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS, Shadcn/UI (Component Library)
*   **Icons**: Lucide React
*   **State/Data**: React Hooks, Axios

---

## 📂 Project Structure

### Backend Structure (`/backend`)
| File/Directory | Description |
| :--- | :--- |
| `main.py` | **Entry Point**. Defines API routes (Auth, Chat, Appointments, Dashboard), initializes the app, and handles CORS. |
| `ai_agent.py` | **Core AI Logic**. Contains `HealthConsultationAgent` class. Uses LangChain to process chats, detect symptoms, and map them to medical specializations. |
| `auth.py` | Handles password hashing (bcrypt), JWT token creation, and user authentication dependencies. |
| `models.py` | SQLAlchemy database models (`User`, `Appointment`, `ChatSession`, `ChatMessage`). |
| `schemas.py` | Pydantic models for request/response validation (e.g., `UserCreate`, `ChatRequest`, `AppointmentCreate`). |
| `database.py` | Database connection setup and session management. |
| `email_service.py` | Service to handle sending emails for registration and appointment notifications. |
| `health_agent.db` | SQLite database file (created after running the app). |
| `requirements.txt` | Python dependencies list. |

### Frontend Structure (`/frontend`)
| File/Directory | Description |
| :--- | :--- |
| `app/` | **Next.js App Router**. Contains page routes. |
| `app/page.tsx` | Landing page with services, doctor listings, and stats. |
| `app/layout.tsx` | Root layout defining global styles and metadata. |
| `app/(auth)/` | (Inferred) Login and Register pages. |
| `app/dashboard/` | Dashboard pages for patients and doctors. |
| `components/` | Reusable UI components (Buttons, Cards, Forms). |
| `components/ui/` | Shadcn UI base components. |
| `lib/` | Utility functions and configurations. |
| `public/` | Static assets like `mediconsult-logo.png`. |
| `package.json` | Node.js dependencies and scripts. |

---

## ⚡ Getting Started

### Prerequisites
*   Python 3.9+
*   Node.js 18+ & npm/pnpm
*   OpenAI API Key

### 1. Backend Setup
Navigate to the backend directory:
```bash
cd backend
```

Create a virtual environment (optional but recommended):
```bash
python -m venv venv
# Windows
.\venv\Scripts\activate
# Mac/Linux
source venv/bin/activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

**Environment Variables**:
Create a `.env` file in the `backend` folder (or set them in your environment):
```env
OPENAI_API_KEY=sk-your_openai_api_key_here
SECRET_KEY=your_jwt_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Run the server:
```bash
python main.py
```
*The API will be available at `http://localhost:8000`*
*Swagger UI docs at `http://localhost:8000/docs`*

### 2. Frontend Setup
Navigate to the frontend directory:
```bash
cd frontend
```

Install dependencies:
```bash
pnpm install
# or
npm install
```

Run the development server:
```bash
pnpm dev
# or
npm run dev
```
*The application will be available at `http://localhost:3000`*

---

## 🧪 Key Features Explanation

### AI Symptom Detection (`backend/ai_agent.py`)
The `HealthConsultationAgent` class uses a prompt template to instruct the LLM to behave as a health consultant. It parses the LLM's response to extract:
*   `SYMPTOMS_DETECTED`: A list of symptoms identified in the user's message.
*   `SUGGESTED_SPECIALIZATION`: The medical field (e.g., Cardiology) relevant to the symptoms.
This structured data is then used by the frontend to recommend relevant doctors.

### Database Models (`backend/models.py`)
*   **User**: Stores Patient and Doctor profiles.
*   **Appointment**: Links Patients and Doctors with status (PENDING, CONFIRMED, etc.).
*   **ChatSession**: Groups chat messages for history tracking.
*   **ChatMessage**: Individual messages within a session.

### Frontend Integration
The frontend uses `axios` to communicate with the FastAPI backend. It manages authentication tokens and authenticates requests to protected endpoints (like booking or dashboard).

---

## 📧 Notes
*   **Email Service**: The `email_service.py` is configured to send notifications. Ensure you have valid SMTP settings if you plan to use this feature in production, or check the console/logs for simulated output in development.
*   **Security**: This project uses JWT for stateless authentication. Ensure `SECRET_KEY` is kept private in production.
