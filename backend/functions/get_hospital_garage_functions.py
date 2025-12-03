from ..models import db, Hospital, MotorFetchedData, HealthFetchedData, FetchedDetails
from sqlalchemy import func
import requests
import math

def haversine(lat1, lon1, lat2, lon2):
    R = 6371  # km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * \
        math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    return R * c

def geocode_pincode(pincode):
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "postalcode": pincode,
        "country": "India",
        "format": "json"
    }
    headers = {"User-Agent": "SaralBima/1.0 (contact@saralbima.com)"}

    r = requests.get(url, params=params, headers=headers, timeout=10)
    data = r.json()

    if not data:
        return None, None

    return float(data[0]["lat"]), float(data[0]["lon"])

def query_osm(lat, lon, tag_key, tag_value, radius=5000):
    # radius in meters
    overpass_url = "https://overpass-api.de/api/interpreter"
    query = f"""
    [out:json];
    (
      node["{tag_key}"="{tag_value}"](around:{radius},{lat},{lon});
      way["{tag_key}"="{tag_value}"](around:{radius},{lat},{lon});
      relation["{tag_key}"="{tag_value}"](around:{radius},{lat},{lon});
    );
    out center;
    """

    headers = {"User-Agent": "YourAppName/1.0 (contact@example.com)"}
    r = requests.post(overpass_url, data=query, headers=headers, timeout=30)

    return r.json().get("elements", [])

def get_nearest_hospitals(policy_number):
    # Step 1: fetch policy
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
        return None, "No pincode found in policy copy"

    # Step 3: Geocode pincode → lat/lon
    lat, lon = geocode_pincode(pincode)
    if not lat:
        return None, "Unable to geocode pincode"

    # Step 4: Query OSM for hospitals
    elements = query_osm(lat, lon, "amenity", "hospital")

    # Step 5: Compute distances
    hospitals = []
    for e in elements:
        name = e["tags"].get("name", "Unknown Hospital")
        lat2 = e.get("lat") or e.get("center", {}).get("lat")
        lon2 = e.get("lon") or e.get("center", {}).get("lon")

        if not lat2 or not lon2:
            continue

        dist = haversine(lat, lon, lat2, lon2)
        hospitals.append({
            "name": name,
            "lat": lat2,
            "lon": lon2,
            "distance_km": dist
        })

    # Step 6: Sort and pick top 5
    hospitals.sort(key=lambda x: x["distance_km"])
    return hospitals[:5], None

def get_nearest_garages(policy_number):
    policy = FetchedDetails.query.filter_by(policy_number=policy_number).first()
    if not policy:
        return None, "Policy not found"

    pincode = None
    if policy.product.lower() == "motor" and policy.motor_data:
        pincode = policy.motor_data.policyholder_pincode
    elif policy.product.lower() == "health" and policy.health_data:
        pincode = policy.health_data.policyholder_pincode

    if not pincode:
        return None, "No pincode found in policy copy"

    lat, lon = geocode_pincode(pincode)
    if not lat:
        return None, "Unable to geocode pincode"

    # OSM garages = shop=car_repair
    elements = query_osm(lat, lon, "shop", "car_repair")

    garages = []
    for e in elements:
        name = e["tags"].get("name", "Unknown Garage")
        lat2 = e.get("lat") or e.get("center", {}).get("lat")
        lon2 = e.get("lon") or e.get("center", {}).get("lon")

        if not lat2 or not lon2:
            continue

        dist = haversine(lat, lon, lat2, lon2)
        garages.append({
            "name": name,
            "lat": lat2,
            "lon": lon2,
            "distance_km": dist
        })

    garages.sort(key=lambda x: x["distance_km"])
    return garages[:5], None
