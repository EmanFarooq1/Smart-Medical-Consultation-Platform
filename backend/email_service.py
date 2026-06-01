import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from datetime import datetime

class EmailService:
    def __init__(self):
        self.smtp_server = os.getenv("SMTP_SERVER")
        self.smtp_port = int(os.getenv("SMTP_PORT"))
        self.email_username = os.getenv("EMAIL_USERNAME")
        self.email_password = os.getenv("EMAIL_PASSWORD")
    
    def send_email(self, to_email: str, subject: str, body: str):
        try:
            msg = MIMEMultipart()
            msg['From'] = self.email_username
            msg['To'] = to_email
            msg['Subject'] = subject
            
            msg.attach(MIMEText(body, 'plain'))
            
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            server.starttls()
            server.login(self.email_username, self.email_password)
            text = msg.as_string()
            server.sendmail(self.email_username, to_email, text)
            server.quit()
            return True
        except Exception as e:
            print(f"Email sending failed: {e}")
            return False
    
    def send_registration_email(self, to_email: str, username: str, role: str):
        subject = "Welcome to Health Consultation System"
        body = f"""
        Dear {username},
        
        Welcome to our Health Consultation System!
        
        Your account has been successfully created as a {role}.
        You can now log in to access your dashboard and start using our services.
        
        Best regards,
        Health Consultation Team
        """
        return self.send_email(to_email, subject, body)
    
    def send_appointment_email(self, to_email: str, appointment_data: dict, action: str):
        if action == "booked":
            subject = "Appointment Confirmation"
            body = f"""
            Dear {appointment_data['patient_name']},
            
            Your appointment has been successfully booked!
            
            Details:
            Doctor: {appointment_data['doctor_name']}
            Specialization: {appointment_data['specialization']}
            Date & Time: {appointment_data['appointment_date']}
            Symptoms: {appointment_data['symptoms']}
            
            Please arrive 15 minutes before your scheduled time.
            
            Best regards,
            Health Consultation Team
            """
        elif action == "updated":
            subject = "Appointment Updated"
            body = f"""
            Dear {appointment_data['patient_name']},
            
            Your appointment has been updated.
            
            Updated Details:
            Doctor: {appointment_data['doctor_name']}
            Date & Time: {appointment_data['appointment_date']}
            Status: {appointment_data['status']}
            
            Best regards,
            Health Consultation Team
            """
        elif action == "cancelled":
            subject = "Appointment Cancelled"
            body = f"""
            Dear {appointment_data['patient_name']},
            
            Your appointment scheduled for {appointment_data['appointment_date']} 
            with Dr. {appointment_data['doctor_name']} has been cancelled.
            
            If you need to reschedule, please book a new appointment.
            
            Best regards,
            Health Consultation Team
            """
        
        return self.send_email(to_email, subject, body)