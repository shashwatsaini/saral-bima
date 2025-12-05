# Celery Beat + MailHog Setup Guide

## Overview
This guide will help you run Celery Beat to send renewal reminder emails via MailHog (a local email testing tool).

## Prerequisites

1. **Redis** - Message broker for Celery
2. **MailHog** - Email testing server
3. **Python packages** - celery, redis

## Installation Steps

### 1. Install Redis (if not already installed)

```bash
# On Ubuntu/Debian
sudo apt-get update
sudo apt-get install redis-server

# Start Redis
sudo systemctl start redis
sudo systemctl enable redis

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

### 2. Install MailHog

```bash
# Download MailHog binary
wget https://github.com/mailhog/MailHog/releases/download/v1.0.1/MailHog_linux_amd64
chmod +x MailHog_linux_amd64
sudo mv MailHog_linux_amd64 /usr/local/bin/mailhog

# Or use Go (if you have it installed)
go install github.com/mailhog/MailHog@latest
```

### 3. Install Python Dependencies

```bash
cd /home/soham9040/se_project
source .venv/bin/activate
pip install celery redis
```

## Running the Services

### Terminal 1: Start MailHog

```bash
mailhog
```

- SMTP Server: `localhost:1025` (already configured in renewal_email.py)
- Web UI: `http://localhost:8025`

Open your browser and go to `http://localhost:8025` to see received emails.

### Terminal 2: Start Flask Application

```bash
cd /home/soham9040/se_project
source .venv/bin/activate
python -m backend.app
# OR
flask run
```

### Terminal 3: Start Celery Worker

```bash
cd /home/soham9040/se_project
source .venv/bin/activate
celery -A backend.app.celery worker --loglevel=info
```

### Terminal 4: Start Celery Beat (Scheduler)

```bash
cd /home/soham9040/se_project
source .venv/bin/activate
celery -A backend.app.celery beat --loglevel=info
```

## Testing the Renewal Reminder

### Option 1: Wait for Scheduled Run (Midnight Daily)
The task is scheduled to run daily at midnight (00:00).

### Option 2: Trigger Manually (For Testing)

Open a Python shell in your project:

```bash
cd /home/soham9040/se_project
source .venv/bin/activate
python
```

Then run:

```python
from backend.app import app, celery
from backend.celery_tasks import send_policy_renewal_reminders

# Trigger the task manually
with app.app_context():
    result = send_policy_renewal_reminders.delay()
    print(f"Task submitted: {result.id}")
```

Or use Celery's call command:

```bash
celery -A backend.app.celery call send_renewal_reminders
```

### Option 3: Change Schedule for Testing

Edit `backend/celery_config.py` to run every minute for testing:

```python
beat_schedule = {
    'send-renewal-reminders-daily': {
        'task': 'send_renewal_reminders',
        'schedule': 60.0,  # Run every 60 seconds
    },
}
```

Then restart Celery Beat.

## Verifying Emails

1. Go to `http://localhost:8025` in your browser
2. You should see the MailHog web interface
3. Emails sent by your application will appear here
4. Click on any email to view its contents

## Database Setup

Make sure you have policies in your database that are expiring within 30, 7, or 1 day(s) to trigger emails.

You can add test data:

```python
from backend.app import app
from backend.models import db, User, Transaction, FetchedDetails, HealthFetchedData
from datetime import date, timedelta

with app.app_context():
    # Create a test user
    user = User(email="test@example.com", name="Test User", role="customer")
    db.session.add(user)
    db.session.flush()
    
    # Create a transaction
    transaction = Transaction(user_id=user.user_id)
    db.session.add(transaction)
    db.session.flush()
    
    # Create a policy expiring in 30 days
    policy = FetchedDetails(
        transaction_id=transaction.transaction_id,
        policy_number="TEST-HEALTH-001",
        product="health"
    )
    db.session.add(policy)
    db.session.flush()
    
    # Create health data with expiry date
    health_data = HealthFetchedData(
        granular_data_field_id=policy.granular_data_field_id,
        policy_end_date=date.today() + timedelta(days=30)
    )
    db.session.add(health_data)
    db.session.commit()
    
    print("Test policy created!")
```

## Troubleshooting

### Redis Connection Error
```
celery.exceptions.OperationalError: Error 111 connecting to localhost:6379
```
**Solution**: Start Redis service
```bash
sudo systemctl start redis
```

### MailHog Not Receiving Emails
- Check if MailHog is running on port 1025: `sudo lsof -i :1025`
- Check SMTP configuration in `renewal_email.py`

### Task Not Running
- Check Celery worker logs for errors
- Verify task is registered: `celery -A backend.app.celery inspect registered`
- Check beat schedule: `celery -A backend.app.celery inspect scheduled`

### Import Errors
Make sure you run commands from the project root (`/home/soham9040/se_project`) and that `.venv` is activated.

## Environment Variables

Optional `.env` variables for customization:

```bash
# Redis
BROKER_URL=redis://localhost:6379/0
RESULT_BACKEND=redis://localhost:6379/1

# SMTP (already defaults to MailHog)
SMTP_SERVER_HOST=localhost
SMTP_SERVER_PORT=1025
SENDER_ADDRESS=saralbima@donotreply.in
SENDER_PASSWORD=
```

## Summary

Your Celery Beat setup is now configured to:
- ✅ Send renewal reminders at 30, 7, and 1 day(s) before policy expiry
- ✅ Run daily at midnight
- ✅ Use MailHog for email testing (localhost:1025)
- ✅ Avoid sending duplicate reminders
- ✅ Log all sent reminders in the database

All emails will appear in MailHog web UI at `http://localhost:8025` instead of being sent to real email addresses.
