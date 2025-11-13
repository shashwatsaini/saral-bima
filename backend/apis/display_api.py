import json
from flask import Blueprint, request, jsonify
from backend.models import db, Transaction, FetchedDetails, MotorFetchedData, HealthFetchedData

display_bp = Blueprint('display_bp', __name__)

@display_bp.route("/policy/<int:user_id>", methods=["GET"])
def get_user_policies(user_id):

    transactions = Transaction.query.filter_by(user_id=user_id).all()
    output = []

    for t in transactions:
        fd = FetchedDetails.query.filter_by(transaction_id=t.transaction_id).first()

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
                "granular_data": json.loads(details.coverages) if details else {}
            }
        })

    return jsonify({"policies": output}), 200

#add display for showing nearest hospitals and garages