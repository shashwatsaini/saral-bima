import json
from flask import Blueprint, request, jsonify, current_app
from ..models import db, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData, AnalyticsSnapshot, ClaimProcessStep
from ..functions.get_hospital_garage_functions import get_nearest_hospitals, get_nearest_garages
from flask_jwt_extended import jwt_required, current_user
import pandas as pd
from ..rbac import role_required

display_bp = Blueprint('display_bp', __name__)

@display_bp.route("/policy/<int:user_id>", methods=["GET"])
@jwt_required()
@role_required(["customer"])
def get_user_policies(user_id):
    try:
        transactions = Transaction.query.filter_by(user_id=user_id).all()
        output = []

        for t in transactions:
            fd = FetchedDetails.query.filter_by(transaction_id=t.transaction_id).first()

            if fd is None:
                continue

            if fd.product == "health":
                details = HealthFetchedData.query.filter_by(
                    granular_data_field_id=fd.granular_data_field_id
                ).first()
            else:
                details = MotorFetchedData.query.filter_by(
                    granular_data_field_id=fd.granular_data_field_id
                ).first()

            output.append({
                "transaction_id": t.transaction_id,
                "policy_number": fd.policy_number,
                "product": fd.product,
                "raw_details": {
                    "fetched_details": {
                        "policy_number": fd.policy_number,
                        "product": fd.product
                    },
                    "granular_data": json.loads(details.coverages) if details and details.coverages else {}
                }
            })

        return jsonify({"policies": output}), 200
    except Exception as e:
        current_app.logger.exception("Error in get_user_policies")
        return jsonify({"error": "Server error", "details": str(e)}), 500

@display_bp.route("/analytics", methods=["GET"])
@jwt_required()
@role_required(["admin"])
def get_latest_snapshot():
    try:
        snap = AnalyticsSnapshot.query.order_by(AnalyticsSnapshot.snapshot_date.desc()).first()
        if not snap:
            return jsonify({"message": "No analytics available"}), 404
        return jsonify({
            "snapshot_date": snap.snapshot_date.isoformat(),
            "total_users": snap.total_users,
            "active_users_30d": snap.active_users_30d,
            "engagement_rate": float(snap.engagement_rate),
            "uploads_per_day": snap.uploads_per_day,
            "policy_type_counts": snap.policy_type_counts,
            "demographics": snap.demographics
        }), 200
    except Exception as e:
        current_app.logger.exception("Error in get_latest_snapshot")
        return jsonify({"error": "Server error", "details": str(e)}), 500

@display_bp.route("/hospitals/nearest/<string:policy_number>", methods=["GET"])
# @jwt_required()
# @role_required(["customer"])
def nearest_hospitals(policy_number):
    try:
        data, error = get_nearest_hospitals(policy_number)
        if error:
            return jsonify({"error": error}), 400

        return jsonify({
            "policy_number": policy_number,
            "nearest_hospitals": data
        }), 200
    except Exception as e:
        current_app.logger.exception("Error in nearest_hospitals")
        return jsonify({"error": "Server error", "details": str(e)}), 500
    
@display_bp.route("/garages/nearest/<string:policy_number>", methods=["GET"])
# @jwt_required()
# @role_required(["customer"])
def nearest_garages(policy_number):
    try:
        data, error = get_nearest_garages(policy_number)
        if error:
            return jsonify({"error": error}), 400

        return jsonify({
            "policy_number": policy_number,
            "nearest_garages": data
        }), 200
    except Exception as e:
        current_app.logger.exception("Error in nearest_garages")
        return jsonify({"error": "Server error", "details": str(e)}), 500
    
@display_bp.route("/language", methods=["GET"])
@jwt_required()
@role_required(["customer"])
def get_language():
    try:
        return jsonify({
            "user_id": current_user.user_id,
            "preferred_language": current_user.preferred_language
        }), 200
    except Exception as e:
        current_app.logger.exception("Error in get_language")
        return jsonify({"error": "Server error", "details": str(e)}), 500

@display_bp.route("/update_language", methods=["PUT"])
@jwt_required()
@role_required(["customer"])
def update_language():
    try:
        data = request.get_json()
        new_lang = data.get("preferred_language")

        if not new_lang:
            return jsonify({"error": "preferred_language is required"}), 400

        # Optional: validate allowed languages
        allowed = ["en", "hi", "mr", "ta", "te", "bn", "gu", "kn", "ml"]
        if new_lang not in allowed:
            return jsonify({"error": "Unsupported language"}), 400

        current_user.preferred_language = new_lang
        db.session.commit()

        return jsonify({
            "message": "Language updated successfully",
            "preferred_language": new_lang
        }), 200
    except Exception as e:
        try:
            db.session.rollback()
        except Exception:
            pass
        current_app.logger.exception("Error in update_language")
        return jsonify({"error": "Server error", "details": str(e)}), 500

@display_bp.route("/claim_steps", methods=["GET"])
@jwt_required()
@role_required(["customer"])
def get_health_claim_steps():
    try:
        steps = ClaimProcessStep.query.filter_by(product_type="health") \
                                      .order_by(ClaimProcessStep.step_number.asc()) \
                                      .all()

        serialized = [{
            "step_number": s.step_number,
            "title": s.title,
            "description": s.description,
            "icon": s.icon
        } for s in steps]

        return jsonify({
            "process_type": "health",
            "steps": serialized
        }), 200
    except Exception as e:
        current_app.logger.exception("Error in get_health_claim_steps")
        return jsonify({"error": "Server error", "details": str(e)}), 500