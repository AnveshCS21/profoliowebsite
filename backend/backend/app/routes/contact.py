from fastapi import APIRouter, Depends, HTTPException
from app.db.mongodb import contacts_collection, profiles_collection
from app.core.security import get_current_user
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from datetime import datetime
from bson import ObjectId

router = APIRouter(prefix="/contact", tags=["Contact"])

@router.get("/")
async def get_messages(user_id: str = Depends(get_current_user)):
    messages = list(contacts_collection.find({}, {"_id": 1, "name": 1, "email": 1, "message": 1, "createdAt": 1}))
    for m in messages:
        m["id"] = str(m.pop("_id"))
    return messages

@router.delete("/{message_id}")
async def delete_message(message_id: str, user_id: str = Depends(get_current_user)):
    try:
        result = contacts_collection.delete_one({"_id": ObjectId(message_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Message not found")
        return {"message": "Message deleted"}
    except:
        raise HTTPException(status_code=400, detail="Invalid message ID")

@router.post("/")
async def send_message(data: dict):
    # Save to database
    data["createdAt"] = datetime.utcnow().isoformat()
    contacts_collection.insert_one(data)
    
    # Get recipient email (priority: profile email, then SMTP_EMAIL)
    profile = profiles_collection.find_one({})
    recipient_email = profile.get("email") if profile else None
    sender_email = os.getenv("SMTP_EMAIL")
    sender_password = os.getenv("SMTP_PASSWORD")
    
    if not recipient_email:
        recipient_email = sender_email # Fallback to sender email if no profile found
    
    if recipient_email and sender_email and sender_password:
        try:
            # Create message
            msg = MIMEMultipart("alternative")
            msg["Subject"] = f"New Portfolio Message: {data.get('name', 'Unknown')}"
            msg["From"] = sender_email
            msg["To"] = recipient_email
            
            # Email body
            html = f"""
            <html>
              <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                  <h2 style="color: #007bff; border-bottom: 2px solid #007bff; padding-bottom: 10px;">New Contact Form Submission</h2>
                  <p><strong>Name:</strong> {data.get('name', 'N/A')}</p>
                  <p><strong>Email:</strong> <a href="mailto:{data.get('email', '')}">{data.get('email', 'N/A')}</a></p>
                  <p><strong>Date:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
                  <p><strong>Message:</strong></p>
                  <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; white-space: pre-wrap;">
                    {data.get('message', 'N/A')}
                  </div>
                </div>
              </body>
            </html>
            """
            
            part = MIMEText(html, "html")
            msg.attach(part)
            
            # Send email
            with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                server.login(sender_email, sender_password)
                server.sendmail(sender_email, recipient_email, msg.as_string())
            print(f"Email successfully sent to {recipient_email}")
        except Exception as e:
            print(f"SMTP Error: {e}")
    else:
        print("Skipping email: SMTP_EMAIL or SMTP_PASSWORD not configured in .env")
    
    return {"message": "Message received"}
