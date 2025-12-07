import asyncio
from ..models import FetchedDetails, MotorFetchedData, HealthFetchedData, db
from ..functions.ai_functions import call_llm_recommendation_async
from flask import Blueprint, jsonify

recommendation_api = Blueprint("api", __name__)


@recommendation_api.route("/policy/<policy_number>", methods=["GET"])
def get_recommendation_input(policy_number):

    fetched = FetchedDetails.query.filter_by(policy_number=policy_number).first()

    if not fetched:
        return jsonify({"error": "Policy not found"}), 404

    product = fetched.product.lower()

    # ---------------------------------------------------
    # PRODUCT TYPE: MOTOR
    # ---------------------------------------------------
    if product == "motor":
        m = fetched.motor_data

        if not m:
            return jsonify({"error": "Motor data not found"}), 404

        payload = {
            "customer_type": "motor",
            "customer_id": policy_number,
            "vehicle_model": m.veh_model,
            "vehicle_segment": None,
            "sum_insured": None,
            "notes": None,

            # Include ALL motor fields:
            "raw_motor_data": {
                "policy_start_date": m.policy_start_date,
                "policy_end_date": m.policy_end_date,
                "premiumamount": float(m.premiumamount) if m.premiumamount else None,
                "idv": float(m.idv) if m.idv else None,
                "coverages": m.coverages,
                "insurer": m.insurer,
                "od_premium": float(m.od_premium) if m.od_premium else None,
                "tp_premium": float(m.tp_premium) if m.tp_premium else None,
                "veh_registration_no": m.veh_registration_no,
                "mfg_year": m.mfg_year,
                "veh_make": m.veh_make,
                "veh_model": m.veh_model,
                "policy_holder_name": m.policy_holder_name,
                "policyholder_address": m.policyholder_address,
                "policyholder_pincode": m.policyholder_pincode,
                "fuel": m.fuel,
                "ncb": float(m.ncb) if m.ncb else None,
                "package_type": m.package_type
            }
        }

    # ---------------------------------------------------
    # PRODUCT TYPE: HEALTH
    # ---------------------------------------------------
    elif product == "health":
        h = fetched.health_data

        if not h:
            return jsonify({"error": "Health data not found"}), 404

        payload = {
            "customer_type": "health",
            "customer_id": policy_number,
            "vehicle_model": None,
            "vehicle_segment": None,
            "sum_insured": int(h.suminsured) if h.suminsured else None,
            "notes": None,

            # Include ALL health fields:
            "raw_health_data": {
                "policy_start_date": h.policy_start_date,
                "policy_end_date": h.policy_end_date,
                "premiumamount": float(h.premiumamount) if h.premiumamount else None,
                "suminsured": float(h.suminsured) if h.suminsured else None,
                "coverages": h.coverages,
                "waiting_period": h.waiting_period,
                "policyholder_name": h.policyholder_name,
                "policyholder_age": h.policyholder_age,
                "policyholder_gender": h.policyholder_gender,
                "policyholder_address": h.policyholder_address,
                "policyholder_pincode": h.policyholder_pincode,
                "plan_type": h.plan_type,
                "policy_tenure": h.policy_tenure,
                "insurer": h.insurer,
                "inclusion": h.inclusion,
                "exclusion": h.exclusion,
                "health_freebie": h.health_freebie
            }
        }

    else:
        return jsonify({"error": "Unsupported product type"}), 400

    try:
        llm_output = asyncio.run(call_llm_recommendation_async(
            model="mistral-medium-2505",
            payload=payload
        ))
    except:
        llm_output = asyncio.run(call_llm_recommendation_async(
            model="mistral-small-2402",
            payload=payload
        ))

    parsed = {
        "recommendation": llm_output.get("recommendation"),
        "rule_applied": llm_output.get("rule_applied"),
        "confidence": llm_output.get("confidence"),
        "notes": llm_output.get("notes"),
        "reason": llm_output.get("policy_type_reason"),
        "customer_id": llm_output.get("customer_id"),
        "vehicle_segment": llm_output.get("inferred_vehicle_segment")
    }

    return jsonify(parsed), 200