"""
Test cases for Garage API endpoints.
"""
import pytest
import json

class TestGarageAPI:
    """Test cases for garage_api.py endpoints."""
    
    def test_create_garage_success(self, client, auth_headers_admin):
        """
        API: POST /api/garage/
        Input: Valid garage data with admin authentication
        Expected: 201 status, garage created
        """
        payload = {
            "garage_name": "Test Garage",
            "garage_owner": "John Doe",
            "garage_owner_mail": "john@garage.com",
            "garage_city": "Mumbai",
            "garage_pincode": "400001",
            "garage_state": "Maharashtra"
        }
        print("Input:", payload)
        expected = {
            "status_code": 201,
            "keys": ["garage_id", "garage_name", "garage_owner", "garage_owner", "garage_city", "garage_pincode", "garage_state"]
        }

        print("Expected Output:", expected)
        
        response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        
        assert response.status_code == 201
        data = response.get_json()
        print("Actual Output:", {"status_code": response.status_code, "data": data})
        assert data['garage_name'] == payload['garage_name']
        assert 'garage_id' in data
    
    def test_create_garage_missing_name(self, client, auth_headers_admin):
        """
        API: POST /api/garage/
        Input: Missing required garage_name field
        Expected: 400 status, error message
        """
        payload = {
            "garage_owner": "John Doe",
            "garage_city": "Mumbai"
        }
        
        response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        assert response.status_code == 400
        data = response.get_json()
        assert 'error' in data
    
    def test_create_garage_no_auth(self, client):
        """
        API: POST /api/garage/
        Input: Valid data but no authentication
        Expected: 401 status, unauthorized
        """
        payload = {
            "garage_name": "Test Garage"
        }
        
        response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        assert response.status_code == 401
    
    def test_list_garages_success(self, client, auth_headers_admin, auth_headers_customer):
        """
        API: GET /api/garage/
        Input: No filters
        Expected: 200 status, list of garages
        """
        # First create a garage
        payload = {
            "garage_name": "Test Garage",
            "garage_city": "Mumbai",
            "garage_state": "Maharashtra"
        }
        client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        response = client.get('/api/garage/', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_list_garages_with_filter(self, client, auth_headers_admin, auth_headers_customer):
        """
        API: GET /api/garage/?garage_city=Mumbai
        Input: Filter by city
        Expected: 200 status, filtered garages
        """
        # Create garages in different cities
        garage1 = {"garage_name": "Mumbai Garage", "garage_city": "Mumbai"}
        garage2 = {"garage_name": "Delhi Garage", "garage_city": "Delhi"}
        print("Input:", [garage1, garage2])
        expected = {
            "status_code": 200,
            "keys": ["garage_id", "garage_name", "garage_city"]
        }
        print("Expected Output:", expected)
        client.post('/api/garage/', data=json.dumps(garage1), 
                   content_type='application/json', headers=auth_headers_admin)
        client.post('/api/garage/', data=json.dumps(garage2), 
                   content_type='application/json', headers=auth_headers_admin)
        
        response = client.get('/api/garage/?garage_city=Mumbai', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        print("Actual Output:", {"status_code": response.status_code, "data": data})
        assert all(g['garage_city'] == 'Mumbai' for g in data)
    
    def test_get_garage_by_id_success(self, client, auth_headers_admin, auth_headers_customer):
        """
        API: GET /api/garage/<id>
        Input: Valid garage ID
        Expected: 200 status, garage details
        """
        # Create a garage
        payload = {"garage_name": "Test Garage"}
        create_response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        garage_id = create_response.get_json()['garage_id']
        
        response = client.get(f'/api/garage/{garage_id}', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert data['garage_id'] == garage_id
    
    def test_get_garage_not_found(self, client, auth_headers_customer):
        """
        API: GET /api/garage/<id>
        Input: Non-existent garage ID
        Expected: 404 status, error message
        """
        response = client.get('/api/garage/99999', headers=auth_headers_customer)
        
        assert response.status_code == 404
        data = response.get_json()
        assert 'error' in data
    
    def test_update_garage_success(self, client, auth_headers_admin):
        """
        API: PUT /api/garage/<id>
        Input: Valid garage ID and update data
        Expected: 200 status, updated garage
        """
        # Create a garage
        payload = {"garage_name": "Original Name"}
        create_response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        garage_id = create_response.get_json()['garage_id']
        
        # Update it
        update_payload = {"garage_name": "Updated Name"}
        response = client.put(
            f'/api/garage/{garage_id}',
            data=json.dumps(update_payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        assert response.status_code == 200
        data = response.get_json()
        assert data['garage_name'] == "Updated Name"
    
    def test_delete_garage_success(self, client, auth_headers_admin):
        """
        API: DELETE /api/garage/<id>
        Input: Valid garage ID
        Expected: 200 status, deletion confirmation
        """
        # Create a garage
        payload = {"garage_name": "To Be Deleted"}
        create_response = client.post(
            '/api/garage/',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        garage_id = create_response.get_json()['garage_id']
        
        # Delete it
        response = client.delete(f'/api/garage/{garage_id}', headers=auth_headers_admin)
        
        assert response.status_code == 200
        data = response.get_json()
        assert 'message' in data
    
    def test_delete_garage_not_found(self, client, auth_headers_admin):
        """
        API: DELETE /api/garage/<id>
        Input: Non-existent garage ID
        Expected: 404 status, error message
        """
        response = client.delete('/api/garage/99999', headers=auth_headers_admin)
        
        assert response.status_code == 404
        data = response.get_json()
        assert 'error' in data
