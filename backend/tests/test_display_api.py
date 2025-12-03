"""
Test cases for Display API endpoints.
"""
import pytest
import json
from datetime import date

class TestDisplayAPI:
    """Test cases for display_api.py endpoints."""
    
    def test_get_user_policies_empty(self, client, auth_headers_customer, app):
        """
        API: GET /api/display/policy/<user_id>
        Input: User with no policies
        Expected: 200 status, empty policies list
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        response = client.get(f'/api/display/policy/{user_id}', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert 'policies' in data
        assert len(data['policies']) == 0
    
    def test_get_user_policies_with_data(self, client, auth_headers_customer, app):
        """
        API: GET /api/display/policy/<user_id>
        Input: User with existing policies
        Expected: 200 status, list of policies
        """
        with app.app_context():
            from backend.models import User, Transaction, FetchedDetails, HealthFetchedData, db
            
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
            
            # Create a transaction
            transaction = Transaction(user_id=user_id, policy_document='/path/to/doc.pdf')
            db.session.add(transaction)
            db.session.commit()
            
            granular_id = 12345  # Use a small integer instead of UUID
            policy_number = "TEST123"
            
            # Create fetched details
            fd = FetchedDetails(
                policy_number=policy_number,
                transaction_id=transaction.transaction_id,
                product='health',
                granular_data_field_id=granular_id
            )
            db.session.add(fd)
            
            # Create health data
            hd = HealthFetchedData(
                granular_data_field_id=granular_id,
                coverages='{"coverage1": "test"}'
            )
            db.session.add(hd)
            db.session.commit()
        
        response = client.get(f'/api/display/policy/{user_id}', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert 'policies' in data
        assert len(data['policies']) >= 1
        assert data['policies'][0]['policy_number'] == policy_number
    
    def test_get_analytics_no_data(self, client, auth_headers_admin):
        """
        API: GET /api/display/analytics
        Input: No analytics snapshots in database
        Expected: 404 status, no analytics message
        """
        response = client.get('/api/display/analytics', headers=auth_headers_admin)
        
        assert response.status_code == 404
        data = response.get_json()
        assert data is not None
        assert 'message' in data
    
    def test_get_analytics_with_data(self, client, auth_headers_admin, app):
        """
        API: GET /api/display/analytics
        Input: Analytics snapshot exists
        Expected: 200 status, analytics data
        """
        with app.app_context():
            from backend.models import AnalyticsSnapshot, db
            from datetime import date
            
            snapshot = AnalyticsSnapshot(
                snapshot_date=date.today(),
                total_users=100,
                active_users_30d=50,
                engagement_rate=0.5,
                uploads_per_day={'2025-11-01': 10},
                policy_type_counts={'motor': 60, 'health': 40},
                demographics={'age': {'20-30': 30}}
            )
            db.session.add(snapshot)
            db.session.commit()
        
        response = client.get('/api/display/analytics', headers=auth_headers_admin)
        
        assert response.status_code == 200
        data = response.get_json()
        assert data['total_users'] == 100
        assert data['active_users_30d'] == 50
    
    def test_get_language_success(self, client, auth_headers_customer):
        """
        API: GET /api/display/language
        Input: Authenticated user request
        Expected: 200 status, user's preferred language
        """
        response = client.get('/api/display/language', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert 'preferred_language' in data
        assert 'user_id' in data
    
    def test_update_language_success(self, client, auth_headers_customer):
        """
        API: PUT /api/display/update_language
        Input: Valid language code
        Expected: 200 status, language updated
        """
        payload = {"preferred_language": "hi"}
        
        response = client.put(
            '/api/display/update_language',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        assert response.status_code == 200
        data = response.get_json()
        assert data['preferred_language'] == 'hi'
    
    def test_update_language_invalid(self, client, auth_headers_customer):
        """
        API: PUT /api/display/update_language
        Input: Unsupported language code
        Expected: 400 status, error message
        """
        payload = {"preferred_language": "xyz"}
        print("Input:", payload)
        expected = {
            "status_code": 400,
            "error": "Unsupported language code"
        }
        print("Expected Output:", expected)
        response = client.put(
            '/api/display/update_language',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        assert response.status_code == 400
        data = response.get_json()
        print("Actual Output:", {"status_code": response.status_code, "data": data})
        assert 'error' in data
    
    def test_update_language_missing_field(self, client, auth_headers_customer):
        """
        API: PUT /api/display/update_language
        Input: Missing preferred_language field
        Expected: 400 status, error message
        """
        payload = {}
        
        response = client.put(
            '/api/display/update_language',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        assert response.status_code == 400
        data = response.get_json()
        assert 'error' in data
    
    def test_get_claim_steps_success(self, client, auth_headers_customer, app):
        """
        API: GET /api/display/claim_steps
        Input: Request for health claim process steps
        Expected: 200 status, list of steps
        """
        with app.app_context():
            from backend.models import ClaimProcessStep, db
            
            # Create some claim steps
            step1 = ClaimProcessStep(
                product_type='health',
                step_number=1,
                title='File Claim',
                description='Submit claim form',
                icon='file-icon'
            )
            step2 = ClaimProcessStep(
                product_type='health',
                step_number=2,
                title='Verification',
                description='Claim verification',
                icon='verify-icon'
            )
            db.session.add_all([step1, step2])
            db.session.commit()
        
        print("Input:", [step1.title, step2.title])
        expected = {
            "status_code": 200,
            "keys": ["step_number", "title", "description", "icon"]
        }
        print("Expected Output:", expected)
        
        response = client.get('/api/display/claim_steps', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        print("Actual Output:", {"status_code": response.status_code, "data": data})
        assert 'steps' in data
        assert len(data['steps']) == 2
        assert data['process_type'] == 'health'
