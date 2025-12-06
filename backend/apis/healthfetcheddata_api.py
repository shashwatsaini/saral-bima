# healthfetcheddata_api.py
from flask import Blueprint, request, jsonify, current_app
from decimal import Decimal
from datetime import date, datetime
from ..models import db, HealthFetchedData
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import jwt_required
from ..rbac import role_required
import json  # Add this import at the top of the file

health_bp = Blueprint('health_bp', __name__)

# dynamic serializer
def serialize_model(obj):
    out = {}
    for col in obj.__table__.columns:
        val = getattr(obj, col.name)
        if val is None:
            out[col.name] = None
            continue
        if isinstance(val, (date, datetime)):
            out[col.name] = val.isoformat()
        elif isinstance(val, Decimal):
            try:
                out[col.name] = float(val)
            except Exception:
                out[col.name] = str(val)
        else:
            out[col.name] = val
    return out

# writable columns (exclude PKs)
def get_writable_columns():
    pk_names = {c.name for c in HealthFetchedData.__table__.primary_key.columns}
    return [c.name for c in HealthFetchedData.__table__.columns if c.name not in pk_names]

# LIST with optional query filters (only existing columns are accepted)
@health_bp.route('/get/all', methods=['GET'])
# @jwt_required()
# @role_required(["customer"])
def list_health():
    q = HealthFetchedData.query
    args = request.args
    columns = {c.name for c in HealthFetchedData.__table__.columns}
    for k, v in args.items():
        if k in columns:
            q = q.filter(getattr(HealthFetchedData, k) == v)
    results = q.all()
    return jsonify([serialize_model(r) for r in results]), 200

# GET single by integer primary key (adjust if PK is non-int)
@health_bp.route('/get/<int:hid>', methods=['GET'])
# @jwt_required()
# @role_required(["customer"])
def get_health(hid):
    obj = HealthFetchedData.query.get(hid)
    if not obj:
        return jsonify({"error": "HealthFetchedData not found"}), 404
    return jsonify(serialize_model(obj)), 200

# POST create
@health_bp.route('/create', methods=['POST'])
# @jwt_required()
# @role_required(["customer"])
def create_health():
    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    writable = set(get_writable_columns())
    data = {k: payload.get(k) for k in writable if k in payload}

    # Convert lists/dicts to JSON strings for known JSON/text fields
    # fields that may be lists or dicts in incoming payload and need to be stored as JSON/text
    json_like_keys = ['coverages', 'inclusion', 'exclusion', 'health_freebie', 'waiting_period']
    for key in json_like_keys:
        if key in data and isinstance(data[key], (list, dict)):
            try:
                data[key] = json.dumps(data[key])
            except Exception:
                # fallback: convert to string
                data[key] = str(data[key])

    # best-effort parse by inspecting column types
    columns = {c.name: c for c in HealthFetchedData.__table__.columns}
    for name, val in list(data.items()):
        if val is None:
            continue
        col = columns.get(name)
        if not col:
            continue
        t = str(col.type).lower()
        # date-like
        if 'date' in t or 'datetime' in t or 'timestamp' in t:
            try:
                data[name] = datetime.fromisoformat(str(val)).date()
            except Exception:
                return jsonify({"error": f"{name} must be ISO date string (YYYY-MM-DD)"}), 400
        # numeric / decimal
        elif 'numeric' in t or 'decimal' in t or 'float' in t or 'int' in t or 'integer' in t:
            try:
                # convert to Decimal for precision when DB expects decimal; ints/floats left as-is if already numeric
                if not isinstance(val, (int, float, Decimal)):
                    data[name] = Decimal(str(val))
            except Exception:
                return jsonify({"error": f"{name} must be numeric"}), 400
        # else: leave as-is

    try:
        obj = HealthFetchedData(**data)
        db.session.add(obj)
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError creating HealthFetchedData")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error creating HealthFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_model(obj)), 201

# PUT/PATCH update (partial updates allowed)
@health_bp.route('/update/<int:hid>', methods=['PUT', 'PATCH'])
@jwt_required()
@role_required(["customer"])
def update_health(hid):
    obj = HealthFetchedData.query.get(hid)
    if not obj:
        return jsonify({"error": "HealthFetchedData not found"}), 404

    payload = request.get_json()
    if not payload:
        return jsonify({"error": "JSON body required"}), 400

    writable = set(get_writable_columns())
    columns = {c.name: c for c in HealthFetchedData.__table__.columns}

    # convert incoming list/dict values for JSON/text-like fields to JSON strings
    json_like_keys = ['coverages', 'inclusion', 'exclusion', 'health_freebie', 'waiting_period']
    for key in json_like_keys:
        if key in payload and isinstance(payload[key], (list, dict)):
            try:
                payload[key] = json.dumps(payload[key])
            except Exception:
                payload[key] = str(payload[key])
    for key, val in payload.items():
        if key not in writable:
            continue
        if val is None:
            setattr(obj, key, None)
            continue

        col = columns.get(key)
        t = str(col.type).lower() if col else ''
        if 'date' in t or 'datetime' in t or 'timestamp' in t:
            try:
                setattr(obj, key, datetime.fromisoformat(str(val)).date())
                continue
            except Exception:
                return jsonify({"error": f"{key} must be ISO date string (YYYY-MM-DD)"}), 400
        if 'numeric' in t or 'decimal' in t or 'float' in t or 'int' in t or 'integer' in t:
            try:
                if not isinstance(val, (int, float, Decimal)):
                    setattr(obj, key, Decimal(str(val)))
                else:
                    setattr(obj, key, val)
                continue
            except Exception:
                return jsonify({"error": f"{key} must be numeric"}), 400

        setattr(obj, key, val)

    try:
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        current_app.logger.exception("IntegrityError updating HealthFetchedData")
        return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error updating HealthFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500

    return jsonify(serialize_model(obj)), 200

# DELETE
@health_bp.route('/delete/<int:hid>', methods=['DELETE'])
@jwt_required()
@role_required(["customer"])
def delete_health(hid):
    obj = HealthFetchedData.query.get(hid)
    if not obj:
        return jsonify({"error": "HealthFetchedData not found"}), 404
    try:
        db.session.delete(obj)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        current_app.logger.exception("Error deleting HealthFetchedData")
        return jsonify({"error": "Server error", "details": str(e)}), 500
    return jsonify({"message": "Deleted"}), 200
