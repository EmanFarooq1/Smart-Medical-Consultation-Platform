from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List
from models import UserRole, AppointmentStatus

class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    phone: str

class UserCreate(UserBase):
    password: str
    role: UserRole
    # Doctor specific
    specialization: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = None
    # Patient specific
    date_of_birth: Optional[datetime] = None
    medical_history: Optional[str] = None
    consulation_fee:Optional[int]= None
    clinic_address:Optional[str]=None

class UserLogin(BaseModel):
    username: str
    password: str

class User(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime
    specialization: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = None
    date_of_birth: Optional[datetime] = None
    medical_history: Optional[str] = None
    consulation_fee: Optional[int]=None
    clinic_address: Optional[str]=None
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class AppointmentBase(BaseModel):
    doctor_id: int
    appointment_date: datetime
    symptoms: str

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    appointment_date: Optional[datetime] = None
    symptoms: Optional[str] = None
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    status: Optional[AppointmentStatus] = None
    notes: Optional[str] = None

class Appointment(AppointmentBase):
    id: int
    patient_id: int
    status: AppointmentStatus
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    doctor: User
    patient: User
    
    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str
    symptoms_detected: Optional[str] = None
    suggested_specialization: Optional[str] = None
    suggested_doctors: Optional[List[User]] = None