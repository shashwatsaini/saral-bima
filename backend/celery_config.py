import os
from celery.schedules import crontab

broker_url = os.environ.get('BROKER_URL', 'redis://localhost:6379/0')
result_backend = os.environ.get('RESULT_BACKEND', 'redis://localhost:6379/1')

# Beat schedule for periodic tasks
beat_schedule = {
    'send-renewal-reminders-daily': {
        'task': 'send_renewal_reminders',
        'schedule': 120.0,  # Run every 2 minutes (120 seconds) for testing
    },
}

# Timezone setting
timezone = 'Asia/Kolkata'