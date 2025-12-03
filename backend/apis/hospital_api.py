# hospital_api.py
from flask import Blueprint, request, jsonify, current_app
from decimal import Decimal
from datetime import date, datetime
from ..models import db, Hospital
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import jwt_required
from ..rbac import role_required

hospital_bp = Blueprint('hospital_bp', __name__)

# dynamic serializer using SQLAlchemy table columns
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

# helper: get all column names except primary key(s) for writable fields
def get_writable_columns():
    pk_names = {c.name for c in Hospital.__table__.primary_key.columns}
    return [c.name for c in Hospital.__table__.columns if c.name not in pk_names]

# GET list (supports optional filters if columns exist: hospital_city, hospital_state, hospital_pincode)
@hospital_bp.route('/get', methods=['GET'])
@jwt_required()
@role_required(["customer"])
def list_hospitals():
    try:
        q = Hospital.query
        args = request.args

        # support filtering by any column provided in query params (defensive: only for existing columns)
        columns = {c.name for c in Hospital.__table__.columns}
        for k, v in args.items():
            if k in columns:
                q = q.filter(getattr(Hospital, k) == v)

        results = q.all()
        return jsonify([serialize_model(r) for r in results]), 200
    except Exception as e:
        current_app.logger.exception("Error in list_hospitals")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# GET single by primary key. If table uses composite PK this will try first PK only.
@hospital_bp.route('/get/<int:hid>', methods=['GET'])
@jwt_required()
@role_required(["customer"])
def get_hospital(hid):
    try:
        obj = Hospital.query.get(hid)
        if not obj:
            return jsonify({"error": "Hospital not found"}), 404
        return jsonify(serialize_model(obj)), 200
    except Exception as e:
        current_app.logger.exception("Error in get_hospital")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# POST create
@hospital_bp.route('/create', methods=['POST'])
@jwt_required()
@role_required(["admin"])
def create_hospital():
    try:
        payload = request.get_json()
        if not payload:
            return jsonify({"error": "JSON body required"}), 400

        writable = set(get_writable_columns())
        data = {k: payload.get(k) for k in writable if k in payload}

        # basic required field: try hospital_name if present in model
        if 'hospital_name' in {c.name for c in Hospital.__table__.columns}:
            if not data.get('hospital_name'):
                return jsonify({"error": "hospital_name is required"}), 400

        # parse date-like fields if any column has 'date' in its type name (best-effort)
        # and numeric conversions for Decimal columns
        for col in Hospital.__table__.columns:
            name = col.name
            if name not in data or data[name] is None:
                continue
            # try date parse heuristics
            if 'date' in str(col.type).lower():
                try:
                    data[name] = datetime.fromisoformat(str(data[name])).date()
                except Exception:
                    return jsonify({"error": f"{name} must be ISO date string (YYYY-MM-DD)"}), 400
            # numeric (Decimal) handling
            elif 'NUMERIC' in str(col.type).upper() or 'DECIMAL' in str(col.type).upper() or 'FLOAT' in str(col.type).upper() or 'INTEGER' in str(col.type).upper():
                # keep integers/floats as-is but convert strings to Decimal for consistent DB insertion when model expects DECIMAL
                try:
                    # only convert if value is not already numeric
                    if not isinstance(data[name], (int, float, Decimal)):
                        data[name] = Decimal(str(data[name]))
                except Exception:
                    # fallback: leave as provided (DB will raise if invalid)
                    pass

        try:
            obj = Hospital(**data)
            db.session.add(obj)
            db.session.commit()
        except IntegrityError as e:
            db.session.rollback()
            current_app.logger.exception("IntegrityError creating Hospital")
            return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error creating Hospital")
            return jsonify({"error": "Server error", "details": str(e)}), 500

        return jsonify(serialize_model(obj)), 201
    except Exception as e:
        current_app.logger.exception("Error in create_hospital")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# PUT/PATCH update (partial updates allowed)
@hospital_bp.route('/update/<int:hid>', methods=['PUT', 'PATCH'])
@jwt_required()
@role_required(["admin"])
def update_hospital(hid):
    try:
        obj = Hospital.query.get(hid)
        if not obj:
            return jsonify({"error": "Hospital not found"}), 404

        payload = request.get_json()
        if not payload:
            return jsonify({"error": "JSON body required"}), 400

        writable = set(get_writable_columns())
        columns = {c.name: c for c in Hospital.__table__.columns}

        for key, val in payload.items():
            if key not in writable:
                continue
            if val is None:
                setattr(obj, key, None)
                continue

            col = columns.get(key)
            # handle date-ish columns
            if col is not None and 'date' in str(col.type).lower():
                try:
                    setattr(obj, key, datetime.fromisoformat(str(val)).date())
                    continue
                except Exception:
                    return jsonify({"error": f"{key} must be ISO date string (YYYY-MM-DD)"}), 400

            # handle numeric conversions
            if col is not None and ('NUMERIC' in str(col.type).upper() or 'DECIMAL' in str(col.type).upper()):
                try:
                    setattr(obj, key, Decimal(str(val)))
                    continue
                except Exception:
                    return jsonify({"error": f"{key} must be numeric"}), 400

            # default: set value directly
            setattr(obj, key, val)

        try:
            db.session.commit()
        except IntegrityError as e:
            db.session.rollback()
            current_app.logger.exception("IntegrityError updating Hospital")
            return jsonify({"error": "Database integrity error", "details": str(e.orig)}), 400
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error updating Hospital")
            return jsonify({"error": "Server error", "details": str(e)}), 500

        return jsonify(serialize_model(obj)), 200
    except Exception as e:
        current_app.logger.exception("Error in update_hospital")
        return jsonify({"error": "Server error", "details": str(e)}), 500

# DELETE
@hospital_bp.route('/delete/<int:hid>', methods=['DELETE'])
@jwt_required()
@role_required(["admin"])
def delete_hospital(hid):
    try:
        obj = Hospital.query.get(hid)
        if not obj:
            return jsonify({"error": "Hospital not found"}), 404
        try:
            db.session.delete(obj)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            current_app.logger.exception("Error deleting Hospital")
            return jsonify({"error": "Server error", "details": str(e)}), 500
        return jsonify({"message": "Deleted"}), 200
    except Exception as e:
        current_app.logger.exception("Error in delete_hospital")
        return jsonify({"error": "Server error", "details": str(e)}), 500
