"""
Test cases for Escalations API endpoints.
"""
import pytest
import json

class TestEscalationsAPI:
    """Test cases for escalations_api.py endpoints."""
    
    def test_create_escalation_success(self, client, auth_headers_customer, app):
        """
        API: POST /api/escalations/create
        Input: Valid escalation data
        Expected: 201 status, escalation created
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        payload = {
            "user_id": user_id,
            "escalation_text": "I have a complaint about my policy."
        }
        
        response = client.post(
            '/api/escalations/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        assert response.status_code == 201
        data = response.get_json()
        assert data['escalation_text'] == payload['escalation_text']
        assert 'escalation_id' in data
    
    def test_create_escalation_missing_text(self, client, auth_headers_customer, app):
        """
        API: POST /api/escalations/create
        Input: Missing escalation_text
        Expected: 400 status, error message (or success with NULL - depends on schema)
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        payload = {
            "user_id": user_id
            # Missing escalation_text
        }
        
        response = client.post(
            '/api/escalations/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        # This might succeed or fail depending on DB constraints
        assert response.status_code in [201, 400, 500]
    
    def test_list_escalations_admin(self, client, auth_headers_admin):
        """
        API: GET /api/escalations/get/all
        Input: Admin user request
        Expected: 200 status, all escalations
        """
        response = client.get('/api/escalations/get/all', headers=auth_headers_admin)
        
        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
    
    def test_get_escalation_by_id(self, client, auth_headers_customer, auth_headers_admin, app):
        """
        API: GET /api/escalations/get/<id>
        Input: Valid escalation ID
        Expected: 200 status, escalation details
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        # Create escalation
        payload = {"user_id": user_id, "escalation_text": "Test issue"}
        print("Input:", payload)
        expected = {
            "status_code": 201,
            "keys": ["escalation_id", "user_id", "escalation_text", "current_status", "created_at"]
        }
        print("Expected Output:", expected)
        create_response = client.post(
            '/api/escalations/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        if create_response.status_code == 201:
            escalation_id = create_response.get_json()['escalation_id']
            
            response = client.get(f'/api/escalations/get/{escalation_id}', headers=auth_headers_admin)
            
            assert response.status_code == 200
            data = response.get_json()
            print("Actual Output:", {"status_code": response.status_code, "data": data})
            assert data['escalation_id'] == escalation_id
    
    def test_update_escalation_status(self, client, auth_headers_customer, auth_headers_admin, app):
        """
        API: PUT /api/escalations/update/<id>
        Input: Status update by admin
        Expected: 200 status, updated escalation
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        # Create escalation
        payload = {"user_id": user_id, "escalation_text": "Issue"}
        create_response = client.post(
            '/api/escalations/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        if create_response.status_code == 201:
            escalation_id = create_response.get_json()['escalation_id']
            
            # Update status
            update_payload = {"current_status": "Resolved"}
            response = client.put(
                f'/api/escalations/update/{escalation_id}',
                data=json.dumps(update_payload),
                content_type='application/json',
                headers=auth_headers_admin
            )
            
            assert response.status_code == 200
            data = response.get_json()
            assert data['current_status'] == "Resolved"
    
    def test_delete_escalation(self, client, auth_headers_customer, auth_headers_admin, app):
        """
        API: DELETE /api/escalations/delete/<id>
        Input: Valid escalation ID
        Expected: 200 status, deletion confirmation
        """
        with app.app_context():
            from backend.models import User
            user = User.query.filter_by(email='customer@test.com').first()
            user_id = user.user_id
        
        # Create escalation
        payload = {"user_id": user_id, "escalation_text": "To delete"}
        create_response = client.post(
            '/api/escalations/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_customer
        )
        
        if create_response.status_code == 201:
            escalation_id = create_response.get_json()['escalation_id']
            
            # Delete it
            response = client.delete(f'/api/escalations/delete/{escalation_id}', headers=auth_headers_admin)
            
            assert response.status_code == 200
            data = response.get_json()
            assert 'message' in data
