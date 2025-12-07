from .models import db, User, Transaction, Escalation, FetchedDetails, MotorFetchedData, HealthFetchedData, Garage, Hospital, RenewalReminder, FAQ, RefreshToken
from werkzeug.security import generate_password_hash
from datetime import datetime
import json

def _get_or_create(session, model, pk_name, pk_value, defaults=None):
    obj = session.query(model).get(pk_value) if pk_value is not None else None
    if obj:
        return obj, False
    # try lookup by unique fields if pk not provided
    if pk_value is None and defaults:
        # attempt to find by provided unique field in defaults (email / policy_number etc.)
        for key in ("email", "policy_number", "veh_registration_no", "hospital_name", "garage_name"):
            if defaults.get(key):
                obj = session.query(model).filter(getattr(model, key)==defaults[key]).first()
                if obj:
                    return obj, False
    obj = model(**(defaults or {}))
    session.add(obj)
    return obj, True

def seed_all(app):
    """
    Idempotent seeding of sample data. Call inside app.app_context().
    """
    with app.app_context():
        try:
            # USERS (use explicit user_id when provided)
            users = [
                {"user_id": 0, "role": "admin", "name": "Admin1_SaralBima", "email": "admin@saralbima.com", "password": "Admin@1", "creation_date": datetime(2024,5,1,10,0,0), "preferred_language":"en"},
                {"user_id": 7, "role": "agent", "name": "Ravi Kumar", "email": "ravi.kumar@example.com", "password": "agent_pw_2", "creation_date": datetime(2024,6,5,11,30,0), "preferred_language":"hi"},
                {"user_id": 8, "role": "customer", "name": "Meera Singh", "email": "meera.singh@example.com", "password": "cust_pw_3", "creation_date": datetime(2025,1,10,9,15,0), "preferred_language":"en"},
                {"user_id": 9, "role": "customer", "name": "Vikram Rao", "email": "vikram.rao@example.com", "password": "cust_pw_4", "creation_date": datetime(2025,3,20,14,0,0), "preferred_language":"en"},
                {"user_id": 10, "role": "support", "name": "Nidhi Verma", "email": "nidhi.verma@example.com", "password": "support_pw_5", "creation_date": datetime(2025,7,2,8,45,0), "preferred_language":"en"},
            ]
            for u in users:
                existing = User.query.filter_by(email=u["email"]).first()
                if existing:
                    # ensure preferred_language and name are updated
                    existing.name = existing.name or u["name"]
                    existing.preferred_language = existing.preferred_language or u.get("preferred_language","en")
                    # don't overwrite existing hashed password
                    db.session.add(existing)
                else:
                    hashed = generate_password_hash(u["password"])
                    nu = User(
                        user_id = u.get("user_id"),
                        role = u["role"],
                        name = u["name"],
                        email = u["email"],
                        password = hashed,
                        creation_date = u["creation_date"],
                        preferred_language = u.get("preferred_language","en")
                    )
                    db.session.add(nu)

            db.session.commit()

            # TRANSACTIONS
            txs = [
                {"transaction_id":101,"user_id":8,"policy_document":"POL101.pdf","transaction_date":datetime(2025,10,1,10,0,0)},
                {"transaction_id":102,"user_id":9,"policy_document":"POL102.pdf","transaction_date":datetime(2025,9,20,12,0,0)},
                {"transaction_id":103,"user_id":10,"policy_document":"POL103.pdf","transaction_date":datetime(2025,11,1,9,30,0)},
                {"transaction_id":104,"user_id":1,"policy_document":"POL104.pdf","transaction_date":datetime(2025,8,15,16,20,0)},
                {"transaction_id":105,"user_id":2,"policy_document":"POL105.pdf","transaction_date":datetime(2025,7,30,14,10,0)},
            ]
            for t in txs:
                existing = Transaction.query.get(t["transaction_id"])
                if not existing:
                    db.session.add(Transaction(**t))
            db.session.commit()

            # FETCHED_DETAILS (policy -> transaction mapping)
            fds = [
                {"policy_number":"POL101","transaction_id":101,"product":"motor","granular_data_field_id":10001},
                {"policy_number":"POL102","transaction_id":102,"product":"motor","granular_data_field_id":10002},
                {"policy_number":"POL103","transaction_id":103,"product":"health","granular_data_field_id":20001},
                {"policy_number":"POL104","transaction_id":104,"product":"health","granular_data_field_id":20002},
                {"policy_number":"POL105","transaction_id":105,"product":"motor","granular_data_field_id":10005},
            ]
            for fd in fds:
                existing = FetchedDetails.query.filter_by(policy_number=fd["policy_number"]).first()
                if not existing:
                    db.session.add(FetchedDetails(**fd))
            db.session.commit()

            # # MOTOR FETCHED DATA
            # motors = [
            #     {"granular_data_field_id":10001,"policy_start_date":datetime(2025,1,1).date(),"policy_end_date":datetime(2025,12,31).date(),"premiumamount":12000.5,"idv":350000,"coverages":"OD,TP,PA,RSA,RTI","insurer":"Bajaj General","od_premium":9000,"tp_premium":3000.5,"veh_registration_no":"MH12AB1234","mfg_year":2018,"veh_make":"Maruti","veh_model":"Swift","policy_holder_name":"Meera Singh","policyholder_address":"Mumbai","policyholder_pincode":"400001","fuel":"Petrol","ncb":20,"package_type":"Comprehensive"},
            #     {"granular_data_field_id":10002,"policy_start_date":datetime(2025,6,1).date(),"policy_end_date":datetime(2026,5,31).date(),"premiumamount":15000,"idv":450000,"coverages":"OD,TP,ZD,Engine_secure","insurer":"ICICI Lombard","od_premium":11000,"tp_premium":4000,"veh_registration_no":"DL3CAB1111","mfg_year":2020,"veh_make":"Hyundai","veh_model":"i20","policy_holder_name":"Vikram Rao","policyholder_address":"Delhi","policyholder_pincode":"110001","fuel":"Diesel","ncb":25,"package_type":"Comprehensive"},
            #     {"granular_data_field_id":10003,"policy_start_date":datetime(2024,11,15).date(),"policy_end_date":datetime(2025,11,14).date(),"premiumamount":8000.75,"idv":200000,"coverages":"OD,ZD,RTI","insurer":"Tata AIG","od_premium":8000.75,"tp_premium":0,"veh_registration_no":"GJ5XY9999","mfg_year":2015,"veh_make":"Toyota","veh_model":"Etios","policy_holder_name":"Ravi Kumar","policyholder_address":"Ahmedabad","policyholder_pincode":"380001","fuel":"Petrol","ncb":0,"package_type":"Standalone OD"},
            #     {"granular_data_field_id":10004,"policy_start_date":datetime(2025,3,1).date(),"policy_end_date":datetime(2026,2,28).date(),"premiumamount":22000,"idv":750000,"coverages":"OD,TP,PA,ZeroDep","insurer":"HDFC ERGO","od_premium":17000,"tp_premium":5000,"veh_registration_no":"KA01ZZ1111","mfg_year":2021,"veh_make":"Kia","veh_model":"Seltos","policy_holder_name":"Asha Patel","policyholder_address":"Bengaluru","policyholder_pincode":"560001","fuel":"Petrol","ncb":30,"package_type":"Comprehensive"},
            #     {"granular_data_field_id":10005,"policy_start_date":datetime(2025,9,10).date(),"policy_end_date":datetime(2026,9,9).date(),"premiumamount":5000,"idv":120000,"coverages":"TP","insurer":"New India","od_premium":0,"tp_premium":5000,"veh_registration_no":"MH14CD4444","mfg_year":2012,"veh_make":"Honda","veh_model":"City","policy_holder_name":"Nidhi Verma","policyholder_address":"Pune","policyholder_pincode":"411001","fuel":"Petrol","ncb":0,"package_type":"Third-Party"},
            # ]
            # for m in motors:
            #     existing = MotorFetchedData.query.get(m["granular_data_field_id"])
            #     if not existing:
            #         db.session.add(MotorFetchedData(**m))
            # db.session.commit()

            # HEALTH FETCHED DATA
            # healths = [
            #     {"granular_data_field_id":20001,"policy_start_date":datetime(2025,4,1).date(),"policy_end_date":datetime(2026,3,31).date(),"premiumamount":18000,"suminsured":500000,"coverages":"Hospitalization,OPD","waiting_period":"24 months","policyholder_name":"Meera Singh","policyholder_age":34,"policyholder_gender":"F","policyholder_address":"Mumbai","policyholder_pincode":"400001","plan_type":"Family","policy_tenure":1,"insurer":"Max Bupa","inclusion":"Maternity cover","exclusion":"Pre-existing conditions"},
            #     {"granular_data_field_id":20002,"policy_start_date":datetime(2025,2,1).date(),"policy_end_date":datetime(2026,1,31).date(),"premiumamount":9500.5,"suminsured":300000,"coverages":"Hospitalization","waiting_period":"12 months","policyholder_name":"Vikram Rao","policyholder_age":29,"policyholder_gender":"M","policyholder_address":"Delhi","policyholder_pincode":"110001","plan_type":"Individual","policy_tenure":1,"insurer":"Star Health","inclusion":"Ambulance","exclusion":"Dental"},
            #     {"granular_data_field_id":20003,"policy_start_date":datetime(2024,7,1).date(),"policy_end_date":datetime(2025,6,30).date(),"premiumamount":12000,"suminsured":400000,"coverages":"Hospitalization,Daycare","waiting_period":"18 months","policyholder_name":"Ravi Kumar","policyholder_age":41,"policyholder_gender":"M","policyholder_address":"Ahmedabad","policyholder_pincode":"380001","plan_type":"Senior","policy_tenure":1,"insurer":"Religare","inclusion":"Health check","exclusion":"Cosmetic"},
            #     {"granular_data_field_id":20004,"policy_start_date":datetime(2025,9,1).date(),"policy_end_date":datetime(2026,8,31).date(),"premiumamount":25000,"suminsured":1000000,"coverages":"Comprehensive","waiting_period":"24 months","policyholder_name":"Asha Patel","policyholder_age":46,"policyholder_gender":"F","policyholder_address":"Bengaluru","policyholder_pincode":"560001","plan_type":"Family Floater","policy_tenure":1,"insurer":"HDFC ERGO","inclusion":"Maternity","exclusion":"Substance abuse"},
            #     {"granular_data_field_id":20005,"policy_start_date":datetime(2025,11,1).date(),"policy_end_date":datetime(2026,10,31).date(),"premiumamount":7000,"suminsured":200000,"coverages":"Hospitalization","waiting_period":"6 months","policyholder_name":"Nidhi Verma","policyholder_age":31,"policyholder_gender":"F","policyholder_address":"Pune","policyholder_pincode":"411001","plan_type":"Individual","policy_tenure":1,"insurer":"Bajaj Allianz","inclusion":"OPD","exclusion":"Cosmetic"},
            # ]
            # for h in healths:
            #     existing = HealthFetchedData.query.get(h["granular_data_field_id"])
            #     if not existing:
            #         db.session.add(HealthFetchedData(**h))
            # db.session.commit()

            # ESCALATIONS
            escalations = [
                {"escalation_id":201,"user_id":3,"escalation_text":"Claim processing delay for policy X","creation_date":datetime(2025,10,5,10,0,0),"assigned_to":5,"current_status":"Open"},
                {"escalation_id":202,"user_id":4,"escalation_text":"Incorrect premium charged","creation_date":datetime(2025,9,25,11,0,0),"assigned_to":1,"current_status":"Investigating"},
                {"escalation_id":203,"user_id":2,"escalation_text":"Document upload failed","creation_date":datetime(2025,8,10,9,0,0),"assigned_to":5,"current_status":"Resolved"},
                {"escalation_id":204,"user_id":1,"escalation_text":"API timeout on upload","creation_date":datetime(2025,11,5,13,30,0),"assigned_to":None,"current_status":"Open"},
                {"escalation_id":205,"user_id":5,"escalation_text":"Need invoice copy","creation_date":datetime(2025,7,20,15,0,0),"assigned_to":2,"current_status":"Closed"},
            ]
            for e in escalations:
                if not Escalation.query.get(e["escalation_id"]):
                    db.session.add(Escalation(**e))
            db.session.commit()

            # GARAGES
            garages = [
                {"garage_id":301,"garage_name":"Speedy Repairs","garage_owner":"Suresh Mehta","garage_owner_mail":"suresh@speedy.com","garage_city":"Mumbai","garage_pincode":"400058","garage_state":"Maharashtra"},
                {"garage_id":302,"garage_name":"AutoFix","garage_owner":"Rajesh Sharma","garage_owner_mail":"rajesh@autofix.com","garage_city":"Delhi","garage_pincode":"110001","garage_state":"Delhi"},
                {"garage_id":303,"garage_name":"Car Care","garage_owner":"Anil Kumar","garage_owner_mail":"anil@carcare.com","garage_city":"Ahmedabad","garage_pincode":"361006","garage_state":"Gujarat"},
                {"garage_id":304,"garage_name":"QuickFix","garage_owner":"Kamal Singh","garage_owner_mail":"kamal@quickfix.com","garage_city":"Ahmedabad","garage_pincode":"361006","garage_state":"Gujarat"},
                {"garage_id":305,"garage_name":"Pro Garage","garage_owner":"Deepa Rao","garage_owner_mail":"deepa@progarage.com","garage_city":"Surat","garage_pincode":"395005","garage_state":"Gujarat"},
            ]
            for g in garages:
                if not Garage.query.get(g["garage_id"]):
                    db.session.add(Garage(**g))
            db.session.commit()

            # HOSPITALS
            hospitals = [
                {"hospital_id":401,"hospital_name":"City Hospital","hospital_email":"info@cityhospital.com","hospital_city":"Kozhikode","hospital_pincode":"673524","hospital_state":"Kerala"},
                {"hospital_id":402,"hospital_name":"Green Care","hospital_email":"contact@greencare.com","hospital_city":"Kannur","hospital_pincode":"670691","hospital_state":"Kerala"},
                {"hospital_id":403,"hospital_name":"Hope Medical","hospital_email":"support@hopemed.com","hospital_city":"Bengaluru","hospital_pincode":"560001","hospital_state":"Karnataka"},
                {"hospital_id":404,"hospital_name":"CarePlus","hospital_email":"care@careplus.com","hospital_city":"Pune","hospital_pincode":"411001","hospital_state":"Maharashtra"},
                {"hospital_id":405,"hospital_name":"Sunrise Clinic","hospital_email":"hello@sunrise.com","hospital_city":"Kottayam","hospital_pincode":"686516","hospital_state":"Kerala"},
            ]
            for h in hospitals:
                if not Hospital.query.get(h["hospital_id"]):
                    db.session.add(Hospital(**h))
            db.session.commit()

            # RENEWAL REMINDERS
            reminders = [
                {"id":701,"policy_number":"POL101","reminder_type":"30d","sent_at":datetime(2025,10,1,9,0,0)},
                {"id":702,"policy_number":"POL102","reminder_type":"7d","sent_at":datetime(2025,11,22,9,0,0)},
                {"id":703,"policy_number":"POL103","reminder_type":"1d","sent_at":datetime(2025,11,27,9,0,0)},
                {"id":704,"policy_number":"POL104","reminder_type":"30d","sent_at":datetime(2025,9,1,9,0,0)},
                {"id":705,"policy_number":"POL105","reminder_type":"7d","sent_at":datetime(2025,9,30,9,0,0)},
            ]
            for r in reminders:
                if not RenewalReminder.query.get(r["id"]):
                    db.session.add(RenewalReminder(**r))
            db.session.commit()

            # FAQ
            faqs = [
                {"id":802,"question":"What documents required?","answer":"Insurance policy copy.","source":"ai","created_at":datetime(2025,2,1,8,0,0)},
                {"id":803,"question":"How to change password?","answer":"Click forgot password.","source":"manual","created_at":datetime(2025,3,1,8,0,0)},
                {"id":804,"question":"How to contact support?","answer":"Email support@saralbima.com","source":"ai","created_at":datetime(2025,4,1,8,0,0)}
            ]
            for f in faqs:
                if not FAQ.query.get(f["id"]):
                    db.session.add(FAQ(**f))
            db.session.commit()

            # optionally ensure refresh_tokens table exists: no seed required
            # Done
            app.logger.info("Seeding completed (idempotent).")
        except Exception as e:
            try:
                db.session.rollback()
            except Exception:
                pass
            app.logger.exception("Error while seeding data: %s", e)

if __name__ == "__main__":
    # Allow running the seeder standalone for local DB population/debugging.
    from backend.app import app
    with app.app_context():
        # call the idempotent seeding function
        seed_all(app)
        print("Seeding completed.")