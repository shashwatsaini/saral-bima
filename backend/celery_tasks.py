from celery import Celery, shared_task
from datetime import date
from models import db, FetchedDetails, RenewalReminder
from renewal_email import send_email

def send_renewal_email(user_email, policy_number, days_left, expiry_date):
    subject = f"Policy Renewal Reminder – {policy_number}"

    message = f"""
Dear Customer,

Your policy {policy_number} will expire in {days_left} days.
Expiry Date: {expiry_date}

Please renew your policy before the deadline to avoid interruption of coverage.

Regards,
Saral Bima Team
"""

    # Uses existing mail.py SMTP function
    send_email(
        to_address=user_email,
        subject=subject,
        message=message,
        content="plain"
    )

@shared_task(name='send_renewal_reminders')
def send_policy_renewal_reminders():
    today = date.today()

    REMINDER_WINDOWS = {
        30: "30d",
        7: "7d",
        1: "1d"
    }

    policies = FetchedDetails.query.all()

    for p in policies:
        expiry = None

        # Pick expiry date based on policy type
        if p.product.lower() == "health" and p.health_data:
            expiry = p.health_data.policy_end_date
        elif p.product.lower() == "motor" and p.motor_data:
            expiry = p.motor_data.policy_end_date

        if not expiry:
            continue

        days_left = (expiry - today).days
        if days_left not in REMINDER_WINDOWS:
            continue

        reminder_type = REMINDER_WINDOWS[days_left]

        # Avoid duplicate reminders
        already = RenewalReminder.query.filter_by(
            policy_number=p.policy_number,
            reminder_type=reminder_type
        ).first()

        if already:
            continue

        # Send email
        user_email = p.transaction.user.email
        send_renewal_email(user_email, p.policy_number, days_left, expiry)

        # Log reminder sent
        record = RenewalReminder(
            policy_number=p.policy_number,
            reminder_type=reminder_type
        )
        db.session.add(record)
        db.session.commit()