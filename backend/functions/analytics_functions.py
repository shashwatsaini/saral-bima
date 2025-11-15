# analytics.py
from datetime import date, datetime, timedelta
from sqlalchemy import func
from backend.models import db, User, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData, AnalyticsSnapshot

def compute_daily_analytics(as_of_date: date = None):
    if as_of_date is None:
        as_of_date = date.today()

    # 1) total users
    total_users = db.session.query(func.count(User.user_id)).scalar() or 0

    # 2) active users in last 30 days (users who uploaded a transaction)
    since = datetime.combine(as_of_date - timedelta(days=30), datetime.min.time())
    active_users_30d = (db.session.query(func.count(func.distinct(Transaction.user_id)))
                        .filter(Transaction.transaction_date >= since).scalar()) or 0

    engagement_rate = (active_users_30d / total_users) if total_users else 0

    # 3) upload frequency (transactions per day) for last 30 days
    uploads = (db.session.query(func.date(Transaction.transaction_date).label('d'), func.count().label('cnt'))
               .filter(Transaction.transaction_date >= since)
               .group_by(func.date(Transaction.transaction_date))
               .order_by(func.date(Transaction.transaction_date))
               .all())
    uploads_per_day = {row.d.isoformat(): row.cnt for row in uploads}

    # 4) policy types counts (product field in FetchedDetails)
    policy_counts = (db.session.query(FetchedDetails.product, func.count().label('cnt'))
                     .group_by(FetchedDetails.product)
                     .all())
    policy_type_counts = {p: c for p, c in policy_counts}

    # 5) demographics
    gender_motor = (db.session.query(MotorFetchedData.policyholder_gender, func.count().label('cnt'))
                    .group_by(MotorFetchedData.policyholder_gender).all())
    gender_health = (db.session.query(HealthFetchedData.policyholder_gender, func.count().label('cnt'))
                    .group_by(HealthFetchedData.policyholder_gender).all())
    gender_counts = {}
    for g, c in gender_motor + gender_health:
        if not g: continue
        gender_counts[g] = gender_counts.get(g, 0) + c

    # Age buckets from HealthFetchedData
    age_rows = (db.session.query(HealthFetchedData.policyholder_age, func.count().label('cnt'))
                .filter(HealthFetchedData.policyholder_age != None)
                .group_by(HealthFetchedData.policyholder_age)
                .all())
    age_buckets = {"<25":0, "25-34":0, "35-44":0, "45-54":0, "55+":0}
    for age, cnt in age_rows:
        if age < 25: age_buckets["<25"] += cnt
        elif age < 35: age_buckets["25-34"] += cnt
        elif age < 45: age_buckets["35-44"] += cnt
        elif age < 55: age_buckets["45-54"] += cnt
        else: age_buckets["55+"] += cnt

    # City counts from both tables (policyholder_address/city fields if present)
    city_counts = {}
    city_health = (db.session.query(HealthFetchedData.policyholder_pincode, func.count().label('cnt'))
                   .group_by(HealthFetchedData.policyholder_pincode).all())
    city_motor = (db.session.query(MotorFetchedData.policyholder_pincode, func.count().label('cnt'))
                   .group_by(MotorFetchedData.policyholder_pincode).all())
    # store pincode counts as proxy for city
    for pincode, cnt in city_health + city_motor:
        if not pincode: continue
        city_counts[pincode] = city_counts.get(pincode, 0) + cnt

    demographics = {
        "age_buckets": age_buckets,
        "gender": gender_counts,
        "pincode_counts": city_counts
    }

    # Build snapshot object
    snapshot = AnalyticsSnapshot(
        snapshot_date=as_of_date,
        total_users=total_users,
        active_users_30d=active_users_30d,
        engagement_rate=float(engagement_rate),
        uploads_per_day=uploads_per_day,
        policy_type_counts=policy_type_counts,
        demographics=demographics
    )

    # Upsert: replace existing snapshot for the date if exists
    existing = AnalyticsSnapshot.query.filter_by(snapshot_date=as_of_date).first()
    if existing:
        existing.total_users = snapshot.total_users
        existing.active_users_30d = snapshot.active_users_30d
        existing.engagement_rate = snapshot.engagement_rate
        existing.uploads_per_day = snapshot.uploads_per_day
        existing.policy_type_counts = snapshot.policy_type_counts
        existing.demographics = snapshot.demographics
        db.session.add(existing)
    else:
        db.session.add(snapshot)
    db.session.commit()

    return snapshot
