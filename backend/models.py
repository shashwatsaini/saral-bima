from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'

    user_id = db.Column(db.Integer, primary_key=True)
    role = db.Column(db.String(50), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    creation_date = db.Column(db.DateTime, server_default=db.func.now())
<<<<<<< HEAD
    profile_picture = db.Column(db.String(255))
=======
    profile_picture = db.Column(db.String(255),nullable=True)
>>>>>>> 0af5586 (Integration-1 Implemented)
    preferred_language = db.Column(db.String(50), default='en')

    # Relationships
    transactions = db.relationship('Transaction', backref='user', lazy=True)
    escalations_raised = db.relationship('Escalation', foreign_keys='Escalation.user_id', backref='raised_by', lazy=True)
    escalations_assigned = db.relationship('Escalation', foreign_keys='Escalation.assigned_to', backref='assigned_user', lazy=True)

class Transaction(db.Model):
    __tablename__ = 'transactions'

    transaction_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    policy_document = db.Column(db.String(255))
    transaction_date = db.Column(db.DateTime, server_default=db.func.now())

    # Relationship
    fetched_details = db.relationship('FetchedDetails', backref='transaction', lazy=True, uselist=False)

class Escalation(db.Model):
    __tablename__ = 'escalations'

    escalation_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    escalation_text = db.Column(db.Text, nullable=False)
    creation_date = db.Column(db.DateTime, server_default=db.func.now())
    assigned_to = db.Column(db.Integer, db.ForeignKey('users.user_id'))
    current_status = db.Column(db.String(50), default='Open')

class FetchedDetails(db.Model):
    __tablename__ = 'fetched_details'

    policy_number = db.Column(db.String(50), primary_key=True)
    transaction_id = db.Column(db.Integer, db.ForeignKey('transactions.transaction_id'), nullable=False)
    product = db.Column(db.String(50), nullable=False)
<<<<<<< HEAD
    granular_data_field_id = db.Column(db.BigInteger, nullable=False)
=======
    granular_data_field_id = db.Column(db.Integer, nullable=False)
>>>>>>> 0af5586 (Integration-1 Implemented)

    # Relationships (conditional — either Motor or Health)
    motor_data = db.relationship('MotorFetchedData', foreign_keys=[granular_data_field_id],
                                 primaryjoin='FetchedDetails.granular_data_field_id==MotorFetchedData.granular_data_field_id',
                                 backref='fetched_detail', uselist=False, overlaps="health_data")
    health_data = db.relationship('HealthFetchedData', foreign_keys=[granular_data_field_id],
                                  primaryjoin='FetchedDetails.granular_data_field_id==HealthFetchedData.granular_data_field_id',
                                  backref='fetched_detail', uselist=False, overlaps="motor_data")

class MotorFetchedData(db.Model):
    __tablename__ = 'motor_fetched_data'

    granular_data_field_id = db.Column(db.BigInteger, primary_key=True)
    policy_start_date = db.Column(db.Date)
    policy_end_date = db.Column(db.Date)
    premiumamount = db.Column(db.Numeric(12, 2))
    idv = db.Column(db.Numeric(12, 2))
    coverages = db.Column(db.Text)
<<<<<<< HEAD
    insurer = db.Column(db.Text)
    od_premium = db.Column(db.Numeric(12, 2))
    tp_premium = db.Column(db.Numeric(12, 2))
    veh_registration_no = db.Column(db.Text, unique=True)
    mfg_year = db.Column(db.Integer)
    veh_make = db.Column(db.Text)
    veh_model = db.Column(db.Text)
    policy_holder_name = db.Column(db.Text)
    policyholder_address = db.Column(db.Text)
    policyholder_pincode = db.Column(db.Text)
    fuel = db.Column(db.Text)
    ncb = db.Column(db.Numeric(5, 2))
    package_type = db.Column(db.Text)
=======
    insurer = db.Column(db.String(100))
    od_premium = db.Column(db.Numeric(12, 2))
    tp_premium = db.Column(db.Numeric(12, 2))
    veh_registration_no = db.Column(db.String(50), unique=True)
    mfg_year = db.Column(db.Integer)
    veh_make = db.Column(db.String(100))
    veh_model = db.Column(db.String(100))
    policy_holder_name = db.Column(db.String(100))
    policyholder_address = db.Column(db.String(255))
    policyholder_pincode = db.Column(db.String(10))
    fuel = db.Column(db.String(20))
    ncb = db.Column(db.Numeric(5, 2))
    package_type = db.Column(db.String(50))
>>>>>>> 0af5586 (Integration-1 Implemented)

class HealthFetchedData(db.Model):
    __tablename__ = 'health_fetched_data'

    granular_data_field_id = db.Column(db.BigInteger, primary_key=True)
    policy_start_date = db.Column(db.Date)
    policy_end_date = db.Column(db.Date)
    premiumamount = db.Column(db.Numeric(12, 2))
    suminsured = db.Column(db.Numeric(12, 2))
    coverages = db.Column(db.Text)
<<<<<<< HEAD
    waiting_period = db.Column(db.Text)
    policyholder_name = db.Column(db.Text)
    policyholder_age = db.Column(db.Integer)
    policyholder_gender = db.Column(db.Text)
    policyholder_address = db.Column(db.Text)
    policyholder_pincode = db.Column(db.Text)
    plan_type = db.Column(db.Text)
    policy_tenure = db.Column(db.Integer)
    insurer = db.Column(db.Text)
    inclusion = db.Column(db.Text)
    exclusion = db.Column(db.Text)
    health_freebie = db.Column(db.Text)
=======
    waiting_period = db.Column(db.String(50))
    policyholder_name = db.Column(db.String(100))
    policyholder_age = db.Column(db.Integer)
    policyholder_gender = db.Column(db.String(1))
    policyholder_address = db.Column(db.String(255))
    policyholder_pincode = db.Column(db.String(10))
    plan_type = db.Column(db.String(100))
    policy_tenure = db.Column(db.Integer)
    insurer = db.Column(db.String(100))
    inclusion = db.Column(db.Text)
    exclusion = db.Column(db.Text)
    health_freebie = db.Column(db.String(255))
>>>>>>> 0af5586 (Integration-1 Implemented)

class Garage(db.Model):
    __tablename__ = 'garages'

    garage_id = db.Column(db.Integer, primary_key=True)
    garage_name = db.Column(db.String(100), nullable=False)
    garage_owner = db.Column(db.String(100))
    garage_owner_mail = db.Column(db.String(150))
    garage_city = db.Column(db.String(100))
    garage_pincode = db.Column(db.String(10))
    garage_state = db.Column(db.String(100))

class Hospital(db.Model):
    __tablename__ = 'hospitals'

    hospital_id = db.Column(db.Integer, primary_key=True)
    hospital_name = db.Column(db.String(150), nullable=False)
    hospital_email = db.Column(db.String(150))
    hospital_city = db.Column(db.String(100))
    hospital_pincode = db.Column(db.String(10))
    hospital_state = db.Column(db.String(100))

class AnalyticsSnapshot(db.Model):
    __tablename__ = 'analytics_snapshots'
    id = db.Column(db.Integer, primary_key=True)
    snapshot_date = db.Column(db.Date, nullable=False, unique=True, index=True)
    total_users = db.Column(db.Integer, nullable=False)
    active_users_30d = db.Column(db.Integer, nullable=False)
    engagement_rate = db.Column(db.Numeric(5,4), nullable=False)   # e.g. 0.1234
    uploads_per_day = db.Column(db.JSON, nullable=False)           # { "2025-11-01": 12, ... }
    policy_type_counts = db.Column(db.JSON, nullable=False)        # { "motor": 120, "health": 45 }
    demographics = db.Column(db.JSON, nullable=False)              # { "age_buckets": {...}, "gender": {...}, "city": {...} }
    created_at = db.Column(db.DateTime, server_default=db.func.now())

class ClaimProcessStep(db.Model):
    __tablename__ = 'claim_process_steps'

    id = db.Column(db.Integer, primary_key=True)
    product_type = db.Column(db.String(50), nullable=False)  
    step_number = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(255))
    description = db.Column(db.Text)
    icon = db.Column(db.String(100))

class RenewalReminder(db.Model):
    __tablename__ = 'renewal_reminders'

    id = db.Column(db.Integer, primary_key=True)
    policy_number = db.Column(db.String(50), nullable=False)
    reminder_type = db.Column(db.String(10), nullable=False)  # "30d", "7d", "1d"
    sent_at = db.Column(db.DateTime, server_default=db.func.now())

class FAQ(db.Model):
    __tablename__ = 'faqs'

    id = db.Column(db.Integer, primary_key=True)
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)
    source = db.Column(db.String(50), default="ai")  # ai/manual
    created_at = db.Column(db.DateTime, server_default=db.func.now())

class RefreshToken(db.Model):
    __tablename__ = "refresh_tokens"

    jti = db.Column(db.String(255), primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    revoked = db.Column(db.Boolean, default=False)
    replaced_by = db.Column(db.String(255))
    expires_at = db.Column(db.DateTime)
    user_agent = db.Column(db.String(255))
    ip = db.Column(db.String(50))

#need to add my company policies table later