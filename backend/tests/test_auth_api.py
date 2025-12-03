"""
Test cases for Authentication API endpoints.
"""
import pytest
import json

class TestAuthAPI:
    """Test cases for auth_api.py endpoints."""
    
    # NOTE: Register endpoint not implemented - skipping those tests
    
    def test_login_success(self, client):
        """
        API: POST /api/auth/login
        Input: Valid credentials
        Expected: 200 status, access and refresh tokens
        """
        payload = {
            "email": "admin@test.com",
            "password": "admin123"
        }
        
        print("Input:", payload)

        expected = {
        "status_code": 200,
        "keys": ["access_token", "refresh_token", "user_id", "role"]
        }
        print("Expected Output:", expected)

        response = client.post(
            '/api/auth/login',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        assert response.status_code == 200
        data = response.get_json()
        print("Actual Output:", {"status_code": response.status_code, "data": data})
        assert 'access_token' in data
        assert 'refresh_token' in data
        assert 'user_id' in data
        assert 'role' in data
    
    def test_login_invalid_credentials(self, client):
        """
        API: POST /api/auth/login
        Input: Invalid password
        Expected: 401 status, error message
        """
        payload = {
            "email": "admin@test.com",
            "password": "wrongpassword"
        }
        
        response = client.post(
            '/api/auth/login',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        assert response.status_code == 401
        data = response.get_json()
        assert 'message' in data
    
    def test_login_nonexistent_user(self, client):
        """
        API: POST /api/auth/login
        Input: Email that doesn't exist
        Expected: 401 status, error message
        """
        payload = {
            "email": "nonexistent@test.com",
            "password": "password123"
        }
        
        response = client.post(
            '/api/auth/login',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        assert response.status_code == 401
        data = response.get_json()
        assert 'message' in data
    
    def test_login_missing_fields(self, client):
        """
        API: POST /api/auth/login
        Input: Missing required fields
        Expected: 400 status, error message
        """
        payload = {
            "email": "admin@test.com"
            # Missing password
        }
        
        response = client.post(
            '/api/auth/login',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        assert response.status_code == 400
        data = response.get_json()
        assert 'message' in data
