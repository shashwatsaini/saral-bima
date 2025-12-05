# motor_api.py
from flask import Blueprint, request, jsonify, current_app
from decimal import Decimal
from datetime import date, datetime
from ..models import db, MotorFetchedData
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import jwt_required
from ..rbac import role_required

motor_bp = Blueprint('motor_bp', __name__)

# Helper: serialize SQLAlchemy MotorFetchedData -> JSON-friendly dict
def serialize_motor(m: MotorFetchedData):
    def conv(v):
        if v is None:
            return None
        if isinstance(v, (date, datetime)):
            return v.isoformat()
        if isinstance(v, Decimal):
            # convert to float if safe; otherwise string:
            try:
                return float(v)
            except Exception:
                return str(v)
        return v

    return {
        "granular_data_field_id": m.granular_data_field_id,
        "policy_start_date": conv(m.policy_start_date),
        "policy_end_date": conv(m.policy_end_date),
        "premiumamount": conv(m.premiumamount),
        "idv": conv(m.idv),
        "coverages": m.coverages,
        "insurer": m.insurer,
        "od_premium": conv(m.od_premium),
        "tp_premium": conv(m.tp_premium),
        "veh_registration_no": m.veh_registration_no,
        "mfg_year": m.mfg_year,
        "veh_make": m.veh_make,
        "veh_model": m.veh_model,
        "policy_holder_name": m.policy_holder_name,
        "policyholder_address": m.policyholder_address,
        "policyholder_pincode": m.policyholder_pincode,
        "fuel": m.fuel,
        "ncb": conv(m.ncb),
        "package_type": m.package_type
    }

# GET /api/motor/              -> list all (with optional query params)
# GET /api/motor/<int:id>      -> single record
@motor_bp.route('/all', methods=['GET'])
# @jwt_required()
# @role_required(["customer"])
def list_motor():
    args = request.args
    # optional filters: veh_registration_no, insurer, mfg_year
    query = MotorFetchedData.query
    if 'veh_registration_no' in args:
        query = query.filter_by(veh_registration_no=args.get('veh_registration_no'))
    if 'insurer' in args:
        query = query.filter_by(insurer=args.get('insurer'))
    if 'mfg_year' in args:
        try:
            query = query.filter_by(mfg_year=int(args.get('mfg_year')))
        except ValueError:
            return jsonify({"error": "mfg_year must be an integer"}), 400

    results = query.all()
    return jsonify([serialize_motor(r) for r in results]), 200

@motor_bp.route('/get/<int:gid>', methods=['GET'])
@jwt_required()
@role_required(["customer"])
def get_motor(gid):
    record = MotorFetchedData.query.get(gid)
    if not record:
        return jsonify({"error": "MotorFetchedData not found"}), 404
    return jsonify(serialize_motor(record)), 200

# POST /api/motor/  -> create record
@motor_bp.route('/create', methods=['POST'])
@jwt_required()
@role_required(["customer"])
def create_motor():
    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    # whitelist allowed fields
    allowed = {
        "granular_data_field_id", "policy_start_date", "policy_end_date",
        "premiumamount", "idv", "coverages", "insurer", "od_premium", "tp_premium",
        "veh_registration_no", "mfg_year", "veh_make", "veh_model",
        "policy_holder_name", "policyholder_address", "policyholder_pincode",
        "fuel", "ncb", "package_type"
    }
    data = {k: payload.get(k) for k in allowed if k in payload}

    # parse dates if present (ISO format expected)
    for dfield in ('policy_start_date', 'policy_end_date'):
        if dfield in data and data[dfield] is not None:
            try:
                data[dfield] = datetime.fromisoformat(data[dfield]).date()
            except Exception:
                return jsonify({"error": f"{dfield} must be ISO date string (YYYY-MM-DD)"}), 400

    # convert numeric fields optionally
    for nfield in ('premiumamount', 'idv', 'od_premium', 'tp_premium', 'ncb'):
        if nfield in data and data[nfield] is not None:
            try:
                # using Decimal ensures precision
                data[nfield] = Decimal(str(data[nfield]))
            except Exception:
                return jsonify({"error": f"{nfield} must be numeric"}), 400

    # mfg_year
    if 'mfg_year' in data and data['mfg_year'] is not None:
        try:
            data['mfg_year'] = int(data['mfg_year'])
        except Exception:
            return jsonify({"error": "mfg_year must be integer"}), 400

    # create model
    try:
        obj = MotorFetchedData(**data)
        db.session.add(obj)
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError creating MotorFetchedData")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error creating MotorFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_motor(obj)), 201

# PUT /api/motor/<int:id>  -> update record (partial updates allowed)
@motor_bp.route('/update/<int:gid>', methods=['PUT', 'PATCH'])
@jwt_required()
@role_required(["customer"])
def update_motor(gid):
    obj = MotorFetchedData.query.get(gid)
    if not obj:
        return jsonify({"error": "MotorFetchedData not found"}), 404

    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    allowed = {
        "policy_start_date", "policy_end_date",
        "premiumamount", "idv", "coverages", "insurer", "od_premium", "tp_premium",
        "veh_registration_no", "mfg_year", "veh_make", "veh_model",
        "policy_holder_name", "policyholder_address", "policyholder_pincode",
        "fuel", "ncb", "package_type"
    }

    for key in allowed:
        if key in payload:
            val = payload.get(key)
            if key in ('policy_start_date', 'policy_end_date') and val is not None:
                try:
                    setattr(obj, key, datetime.fromisoformat(val).date())
                    continue
                except Exception:
                    return jsonify({"error": f"{key} must be ISO date string (YYYY-MM-DD)"}), 400
            if key in ('premiumamount', 'idv', 'od_premium', 'tp_premium', 'ncb') and val is not None:
                try:
                    setattr(obj, key, Decimal(str(val)))
                    continue
                except Exception:
                    return jsonify({"error": f"{key} must be numeric"}), 400
            if key == 'mfg_year' and val is not None:
                try:
                    setattr(obj, key, int(val))
                    continue
                except Exception:
                    return jsonify({"error": "mfg_year must be integer"}), 400
            setattr(obj, key, val)

    try:
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError updating MotorFetchedData")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error updating MotorFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_motor(obj)), 200

# DELETE /api/motor/<int:id>
@motor_bp.route('/delete/<int:gid>', methods=['DELETE'])
@jwt_required()
@role_required(["customer"])
def delete_motor(gid):
    obj = MotorFetchedData.query.get(gid)
    if not obj:
        return jsonify({"error": "MotorFetchedData not found"}), 404
    try:
        db.session.delete(obj)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error deleting MotorFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500
    return jsonify({"message": "Deleted"}), 200
