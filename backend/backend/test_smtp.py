import os
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv

load_dotenv()

sender_email = os.getenv("SMTP_EMAIL")
sender_password = os.getenv("SMTP_PASSWORD")
recipient_email = sender_email  # Send to self

print(f"Testing SMTP for: {sender_email}")

if not sender_email or not sender_password:
    print("Error: SMTP credentials missing in .env")
    exit(1)

try:
    msg = MIMEText("This is a test email from your portfolio backend script.")
    msg['Subject'] = 'Portfolio SMTP Test'
    msg['From'] = sender_email
    msg['To'] = recipient_email

    print("Connecting to smtp.gmail.com:465...")
    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        print("Logging in...")
        server.login(sender_email, sender_password)
        print("Sending email...")
        server.sendmail(sender_email, recipient_email, msg.as_string())
    
    print("✅ SUCCESS: Test email sent successfully!")
except Exception as e:
    print(f"❌ FAILED: {e}")
