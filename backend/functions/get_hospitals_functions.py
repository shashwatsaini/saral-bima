from backend.models import db, Hospital, MotorFetchedData, HealthFetchedData, FetchedDetails
from sqlalchemy import func

def pincode_distance(p1: str, p2: str):
    try:
        return abs(int(p1) - int(p2))
    except:
        return 999999
    
def get_nearest_hospitals(policy_number):
    # Step 1: fetch policy details
    policy = FetchedDetails.query.filter_by(policy_number=policy_number).first()
    if not policy:
        return None, "Policy not found"

    # Step 2: get pincode
    pincode = None
    if policy.product.lower() == "motor" and policy.motor_data:
        pincode = policy.motor_data.policyholder_pincode
    elif policy.product.lower() == "health" and policy.health_data:
        pincode = policy.health_data.policyholder_pincode

    if not pincode:
        return None, "No pincode found in the policy copy"

    # Step 3: fetch all hospitals from DB
    hospitals = Hospital.query.all()
    if not hospitals:
        return None, "No hospital data available"

    # Step 4: compute "distance" based on pincode
    hospitals_with_distances = []
    for h in hospitals:
        dist = pincode_distance(pincode, h.hospital_pincode or "")
        hospitals_with_distances.append((dist, h))

    # Step 5: sort by nearest
    hospitals_with_distances.sort(key=lambda x: x[0])

    # Step 6: pick top 5
    nearest_hospitals = [h for _, h in hospitals_with_distances[:5]]

    return nearest_hospitals, None