from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from datetime import timedelta
import uuid
from typing import List

import models
import schemas
from database import engine, get_db
from auth import authenticate_user, create_access_token, get_current_user, get_password_hash, ACCESS_TOKEN_EXPIRE_MINUTES
from ai_agent import HealthConsultationAgent
from email_service import EmailService
from datetime import datetime

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Health Consultation API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
ai_agent = HealthConsultationAgent()
email_service = EmailService()

# Authentication endpoints
@app.post("/register", response_model=schemas.User)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password,
        full_name=user.full_name,
        role=user.role,
        phone=user.phone,
        specialization=user.specialization,
        license_number=user.license_number,
        experience_years=user.experience_years,
        date_of_birth=user.date_of_birth,
        medical_history=user.medical_history,
        consulation_fee=user.consulation_fee,
        clinic_address=user.clinic_address
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Send registration email
    email_service.send_registration_email(user.email, user.username, user.role.value)
    
    return db_user

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "user": user}

# User endpoints
@app.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.get("/doctors", response_model=List[schemas.User])
def get_doctors(specialization: str = None, db: Session = Depends(get_db)):
    query = db.query(models.User).filter(models.User.role == models.UserRole.DOCTOR)
    if specialization:
        query = query.filter(models.User.specialization.ilike(f"%{specialization}%"))
    return query.all()

# Chat endpoints
@app.post("/chat", response_model=schemas.ChatResponse)
def chat_with_ai(
    chat_request: schemas.ChatRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can use chat consultation")
    
    # Get or create chat session
    session_id = chat_request.session_id
    if not session_id:
        session_id = str(uuid.uuid4())
        db_session = models.ChatSession(
            patient_id=current_user.id,
            session_id=session_id
        )
        db.add(db_session)
        db.commit()
        db.refresh(db_session)
    else:
        db_session = db.query(models.ChatSession).filter(
            models.ChatSession.session_id == session_id
        ).first()
        if not db_session:
            raise HTTPException(status_code=404, detail="Chat session not found")
    
    # Get AI response
    ai_response = ai_agent.get_response(chat_request.message, session_id)
    
    # Save chat message
    db_message = models.ChatMessage(
        session_id=db_session.id,
        message=chat_request.message,
        response=ai_response["response"],
        symptoms_detected=ai_response["symptoms_detected"],
        suggested_specialization=ai_response["suggested_specialization"]
    )
    db.add(db_message)
    db.commit()
    
    # Get suggested doctors if specialization is detected
    suggested_doctors = []
    if ai_response["suggested_specialization"]:
        suggested_doctors = db.query(models.User).filter(
            models.User.role == models.UserRole.DOCTOR,
            models.User.specialization.ilike(f"%{ai_response['suggested_specialization']}%")
        ).limit(5).all()
    
    return schemas.ChatResponse(
        response=ai_response["response"],
        session_id=session_id,
        symptoms_detected=ai_response["symptoms_detected"],
        suggested_specialization=ai_response["suggested_specialization"],
        suggested_doctors=suggested_doctors
    )

# Appointment endpoints
@app.post("/appointments", response_model=schemas.Appointment)
def book_appointment(
    appointment: schemas.AppointmentCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can book appointments")
    
    # Check if doctor exists
    doctor = db.query(models.User).filter(
        models.User.id == appointment.doctor_id,
        models.User.role == models.UserRole.DOCTOR
    ).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    db_appointment = models.Appointment(
        doctor_id=appointment.doctor_id,
        patient_id=current_user.id,
        appointment_date=appointment.appointment_date,
        symptoms=appointment.symptoms
    )
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)
    
    # Send email notifications
    appointment_data = {
        "patient_name": current_user.full_name,
        "doctor_name": doctor.full_name,
        "specialization": doctor.specialization,
        "appointment_date": appointment.appointment_date.strftime("%Y-%m-%d %H:%M"),
        "symptoms": appointment.symptoms
    }
    
    email_service.send_appointment_email(current_user.email, appointment_data, "booked")
    email_service.send_appointment_email(doctor.email, appointment_data, "booked")
    
    return db_appointment

@app.get("/appointments", response_model=List[schemas.Appointment])
def get_appointments(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == models.UserRole.PATIENT:
        appointments = db.query(models.Appointment).filter(
            models.Appointment.patient_id == current_user.id
        ).all()
    else:  # Doctor
        appointments = db.query(models.Appointment).filter(
            models.Appointment.doctor_id == current_user.id
        ).all()
    
    return appointments

@app.put("/appointments/{appointment_id}", response_model=schemas.Appointment)
def update_appointment(
    appointment_id: int,
    appointment_update: schemas.AppointmentUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_appointment = db.query(models.Appointment).options(
        joinedload(models.Appointment.doctor),
        joinedload(models.Appointment.patient)
    ).filter(
        models.Appointment.id == appointment_id
    ).first()
    
    if not db_appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    # Check permissions
    if current_user.role == models.UserRole.PATIENT and db_appointment.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    elif current_user.role == models.UserRole.DOCTOR and db_appointment.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update appointment
    update_data = appointment_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_appointment, field, value)
    
    db.commit()
    db.refresh(db_appointment)
    
    # Send update emails
    patient = db_appointment.patient
    doctor = db_appointment.doctor
    
    appointment_data = {
        "patient_name": patient.full_name,
        "doctor_name": doctor.full_name,
        "appointment_date": db_appointment.appointment_date.strftime("%Y-%m-%d %H:%M"),
        "status": db_appointment.status.value
    }
    
    email_service.send_appointment_email(patient.email, appointment_data, "updated")
    email_service.send_appointment_email(doctor.email, appointment_data, "updated")
    
    return db_appointment

# Dashboard endpoints
@app.get("/dashboard/doctor/stats")
def get_doctor_dashboard_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != models.UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Access denied")
    
    total_appointments = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == current_user.id
    ).count()
    
    pending_appointments = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == current_user.id,
        models.Appointment.status == models.AppointmentStatus.PENDING
    ).count()
    
    confirmed_appointments = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == current_user.id,
        models.Appointment.status == models.AppointmentStatus.CONFIRMED
    ).count()
    
    completed_appointments = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == current_user.id,
        models.Appointment.status == models.AppointmentStatus.COMPLETED
    ).count()
    
    # Calculate monthly earnings
    current_month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    next_month_start = (current_month_start + timedelta(days=32)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    monthly_earnings_query = db.query(models.Appointment).filter(
        models.Appointment.doctor_id == current_user.id,
        models.Appointment.status == models.AppointmentStatus.COMPLETED,
        models.Appointment.appointment_date >= current_month_start,
        models.Appointment.appointment_date < next_month_start
    ).join(models.User, models.Appointment.doctor_id == models.User.id)

    monthly_earnings = sum([appointment.doctor.consulation_fee or 0 for appointment in monthly_earnings_query.all()])

    # Calculate active patients (unique patients with completed appointments)
    active_patients = db.query(models.Appointment.patient_id).filter(
        models.Appointment.doctor_id == current_user.id,
        models.Appointment.status == models.AppointmentStatus.COMPLETED
    ).distinct().count()
    
    return {
        "total_appointments": total_appointments,
        "pending_appointments": pending_appointments,
        "confirmed_appointments": confirmed_appointments,
        "completed_appointments": completed_appointments,
        "specialization": current_user.specialization,
        "experience_years": current_user.experience_years,
        "monthly_earnings": monthly_earnings,
        "active_patients": active_patients,
        "pending_reviews": 12 # Placeholder, as there is no review model
    }

@app.get("/dashboard/patient/stats")
def get_patient_dashboard_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Access denied")
    
    total_appointments = db.query(models.Appointment).filter(
        models.Appointment.patient_id == current_user.id
    ).count()
    
    upcoming_appointments = db.query(models.Appointment).filter(
        models.Appointment.patient_id == current_user.id,
        models.Appointment.appointment_date > datetime.utcnow(),
        models.Appointment.status.in_([models.AppointmentStatus.PENDING, models.AppointmentStatus.CONFIRMED])
    ).count()
    
    chat_sessions = db.query(models.ChatSession).filter(
        models.ChatSession.patient_id == current_user.id
    ).count()
    
    return {
        "total_appointments": total_appointments,
        "upcoming_appointments": upcoming_appointments,
        "chat_sessions": chat_sessions,
        "medical_history": current_user.medical_history
    }

# Chat-based appointment booking
@app.post("/chat/book-appointment")
def chat_book_appointment(
    request: dict,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Book appointment through chat interface"""
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can book appointments")
    
    try:
        doctor_id = request.get("doctor_id")
        appointment_date = datetime.fromisoformat(request.get("appointment_date"))
        symptoms = request.get("symptoms", "")
        
        # Check if doctor exists
        doctor = db.query(models.User).filter(
            models.User.id == doctor_id,
            models.User.role == models.UserRole.DOCTOR
        ).first()
        if not doctor:
            return {"success": False, "message": "Doctor not found"}
        
        db_appointment = models.Appointment(
            doctor_id=doctor_id,
            patient_id=current_user.id,
            appointment_date=appointment_date,
            symptoms=symptoms
        )
        db.add(db_appointment)
        db.commit()
        db.refresh(db_appointment)
        
        # Send email notifications
        appointment_data = {
            "patient_name": current_user.full_name,
            "doctor_name": doctor.full_name,
            "specialization": doctor.specialization,
            "appointment_date": appointment_date.strftime("%Y-%m-%d %H:%M"),
            "symptoms": symptoms
        }
        
        email_service.send_appointment_email(current_user.email, appointment_data, "booked")
        email_service.send_appointment_email(doctor.email, appointment_data, "booked")
        
        return {
            "success": True,
            "message": f"Appointment booked successfully with Dr. {doctor.full_name} for {appointment_date.strftime('%Y-%m-%d %H:%M')}",
            "appointment_id": db_appointment.id
        }
        
    except Exception as e:
        return {"success": False, "message": f"Failed to book appointment: {str(e)}"}

@app.put("/chat/update-appointment/{appointment_id}")
def chat_update_appointment(
    appointment_id: int,
    request: dict,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update appointment through chat interface"""
    try:
        db_appointment = db.query(models.Appointment).filter(
            models.Appointment.id == appointment_id
        ).first()
        
        if not db_appointment:
            return {"success": False, "message": "Appointment not found"}
        
        # Check permissions
        if current_user.role == models.UserRole.PATIENT and db_appointment.patient_id != current_user.id:
            return {"success": False, "message": "Not authorized"}
        elif current_user.role == models.UserRole.DOCTOR and db_appointment.doctor_id != current_user.id:
            return {"success": False, "message": "Not authorized"}
        
        # Update fields
        if "appointment_date" in request:
            db_appointment.appointment_date = datetime.fromisoformat(request["appointment_date"])
        if "symptoms" in request:
            db_appointment.symptoms = request["symptoms"]
        if "status" in request:
            db_appointment.status = models.AppointmentStatus(request["status"])
        if "notes" in request:
            db_appointment.notes = request["notes"]
        
        db.commit()
        db.refresh(db_appointment)
        
        # Send update emails
        patient = db.query(models.User).filter(models.User.id == db_appointment.patient_id).first()
        doctor = db.query(models.User).filter(models.User.id == db_appointment.doctor_id).first()
        
        appointment_data = {
            "patient_name": patient.full_name,
            "doctor_name": doctor.full_name,
            "appointment_date": db_appointment.appointment_date.strftime("%Y-%m-%d %H:%M"),
            "status": db_appointment.status.value
        }
        
        email_service.send_appointment_email(patient.email, appointment_data, "updated")
        email_service.send_appointment_email(doctor.email, appointment_data, "updated")
        
        return {
            "success": True,
            "message": "Appointment updated successfully",
            "appointment": {
                "id": db_appointment.id,
                "date": db_appointment.appointment_date.isoformat(),
                "status": db_appointment.status.value,
                "symptoms": db_appointment.symptoms,
                "notes": db_appointment.notes
            }
        }
        
    except Exception as e:
        return {"success": False, "message": f"Failed to update appointment: {str(e)}"}

@app.delete("/chat/cancel-appointment/{appointment_id}")
def chat_cancel_appointment(
    appointment_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel appointment through chat interface"""
    try:
        db_appointment = db.query(models.Appointment).filter(
            models.Appointment.id == appointment_id
        ).first()
        
        if not db_appointment:
            return {"success": False, "message": "Appointment not found"}
        
        # Check permissions
        if current_user.role == models.UserRole.PATIENT and db_appointment.patient_id != current_user.id:
            return {"success": False, "message": "Not authorized"}
        elif current_user.role == models.UserRole.DOCTOR and db_appointment.doctor_id != current_user.id:
            return {"success": False, "message": "Not authorized"}
        
        # Get patient and doctor info before deletion
        patient = db.query(models.User).filter(models.User.id == db_appointment.patient_id).first()
        doctor = db.query(models.User).filter(models.User.id == db_appointment.doctor_id).first()
        
        appointment_data = {
            "patient_name": patient.full_name,
            "doctor_name": doctor.full_name,
            "appointment_date": db_appointment.appointment_date.strftime("%Y-%m-%d %H:%M")
        }
        
        # Delete appointment
        db.delete(db_appointment)
        db.commit()
        
        # Send cancellation emails
        email_service.send_appointment_email(patient.email, appointment_data, "cancelled")
        email_service.send_appointment_email(doctor.email, appointment_data, "cancelled")
        
        return {
            "success": True,
            "message": "Appointment cancelled successfully"
        }
        
    except Exception as e:
        return {"success": False, "message": f"Failed to cancel appointment: {str(e)}"}

# Chat history endpoints
@app.get("/chat/history/{session_id}")
def get_chat_history(
    session_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get chat history for a session"""
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can access chat history")
    
    session = db.query(models.ChatSession).filter(
        models.ChatSession.session_id == session_id,
        models.ChatSession.patient_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    
    messages = db.query(models.ChatMessage).filter(
        models.ChatMessage.session_id == session.id
    ).order_by(models.ChatMessage.timestamp).all()
    
    return {
        "session_id": session_id,
        "messages": [
            {
                "id": msg.id,
                "message": msg.message,
                "response": msg.response,
                "symptoms_detected": msg.symptoms_detected,
                "suggested_specialization": msg.suggested_specialization,
                "timestamp": msg.timestamp.isoformat()
            }
            for msg in messages
        ]
    }

@app.get("/chat/sessions")
def get_chat_sessions(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all chat sessions for current patient"""
    if current_user.role != models.UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can access chat sessions")
    
    sessions = db.query(models.ChatSession).filter(
        models.ChatSession.patient_id == current_user.id
    ).order_by(models.ChatSession.created_at.desc()).all()
    
    return [
        {
            "session_id": session.session_id,
            "created_at": session.created_at.isoformat(),
            "message_count": len(session.messages)
        }
        for session in sessions
    ]

# Search endpoints
@app.get("/search/doctors")
def search_doctors(
    query: str = "",
    specialization: str = "",
    db: Session = Depends(get_db)
):
    """Search doctors by name, specialization, or other criteria"""
    doctors_query = db.query(models.User).filter(models.User.role == models.UserRole.DOCTOR)
    
    if query:
        doctors_query = doctors_query.filter(
            models.User.full_name.ilike(f"%{query}%")
        )
    
    if specialization:
        doctors_query = doctors_query.filter(
            models.User.specialization.ilike(f"%{specialization}%")
        )
    
    doctors = doctors_query.limit(20).all()
    
    return [
        {
            "id": doctor.id,
            "full_name": doctor.full_name,
            "specialization": doctor.specialization,
            "experience_years": doctor.experience_years,
            "email": doctor.email,
            "clinic_address": doctor.clinic_address,
            "consulation_fee": doctor.consulation_fee
        }
        for doctor in doctors
    ]

# Health metrics endpoint
@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)