#!/usr/bin/env python3
"""
Create test policy data for renewal reminder testing.
Run this script to add a policy that expires in 30 days.
"""
import sys
import os
from datetime import date, timedelta

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

from backend.app import app
from backend.models import db, User, Transaction, FetchedDetails, HealthFetchedData
from werkzeug.security import generate_password_hash

def create_test_data():
    with app.app_context():
        # Check if test user exists
        user = User.query.filter_by(email='test@example.com').first()
        if not user:
            print("Creating test user...")
            user = User(
                email='test@example.com',
                name='Test User',
                role='customer',
                password=generate_password_hash('test123')
            )
            db.session.add(user)
            db.session.flush()
        else:
            print(f"Using existing user: {user.email}")
        
        # Create a transaction
        transaction = Transaction(user_id=user.user_id)
        db.session.add(transaction)
        db.session.flush()
        
        # Create policies expiring at different intervals
        test_policies = [
            (30, 'TEST-HEALTH-30D'),
            (7, 'TEST-HEALTH-7D'),
            (1, 'TEST-HEALTH-1D'),
        ]
        
        for days, policy_number in test_policies:
            # Check if policy already exists
            existing = FetchedDetails.query.filter_by(policy_number=policy_number).first()
            if existing:
                print(f"Policy {policy_number} already exists, skipping...")
                continue
            
            policy = FetchedDetails(
                transaction_id=transaction.transaction_id,
                policy_number=policy_number,
                product='health'
            )
            db.session.add(policy)
            db.session.flush()
            
            # Create health data with expiry date
            expiry_date = date.today() + timedelta(days=days)
            health_data = HealthFetchedData(
                granular_data_field_id=policy.granular_data_field_id,
                policy_end_date=expiry_date
            )
            db.session.add(health_data)
            
            print(f"✓ Created policy: {policy_number}")
            print(f"  Expires in {days} days: {expiry_date}")
        
        db.session.commit()
        print(f"\n✓ All test policies created!")
        print(f"  User email: {user.email}")
        print(f"  Renewal emails will be sent to this address")

if __name__ == '__main__':
    create_test_data()
