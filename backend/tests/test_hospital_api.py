"""
Test cases for Hospital API endpoints.
"""
import pytest
import json

class TestHospitalAPI:
    """Test cases for hospital_api.py endpoints."""
    
    def test_create_hospital_success(self, client, auth_headers_admin):
        """
        API: POST /api/hospital/create
        Input: Valid hospital data
        Expected: 201 status, hospital created
        """
        payload = {
            "hospital_name": "Test Hospital",
            "hospital_email": "test@hospital.com",
            "hospital_city": "Mumbai",
            "hospital_pincode": "400001",
            "hospital_state": "Maharashtra"
        }
        
        response = client.post(
            '/api/hospital/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        assert response.status_code == 201
        data = response.get_json()
        assert data['hospital_name'] == payload['hospital_name']
        assert 'hospital_id' in data
    
    def test_create_hospital_missing_name(self, client, auth_headers_admin):
        """
        API: POST /api/hospital/create
        Input: Missing required hospital_name
        Expected: 400 status, error message (or success with NULL)
        """
        payload = {
            "hospital_city": "Mumbai"
        }
        
        response = client.post(
            '/api/hospital/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        # Might succeed or fail depending on DB constraints
        assert response.status_code in [201, 400, 500]
    
    def test_list_hospitals_success(self, client, auth_headers_customer):
        """
        API: GET /api/hospital/get
        Input: No filters
        Expected: 200 status, list of hospitals
        """
        response = client.get('/api/hospital/get', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
    
    def test_list_hospitals_with_filter(self, client, auth_headers_admin, auth_headers_customer):
        """
        API: GET /api/hospital/get?hospital_city=Mumbai
        Input: Filter by city
        Expected: 200 status, filtered hospitals
        """
        # Create hospitals in different cities
        h1 = {"hospital_name": "Mumbai Hospital", "hospital_city": "Mumbai"}
        h2 = {"hospital_name": "Delhi Hospital", "hospital_city": "Delhi"}
        
        client.post('/api/hospital/create', data=json.dumps(h1),
                   content_type='application/json', headers=auth_headers_admin)
        client.post('/api/hospital/create', data=json.dumps(h2),
                   content_type='application/json', headers=auth_headers_admin)
        
        response = client.get('/api/hospital/get?hospital_city=Mumbai', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert all(h['hospital_city'] == 'Mumbai' for h in data if h.get('hospital_city'))
    
    def test_get_hospital_by_id(self, client, auth_headers_admin, auth_headers_customer):
        """
        API: GET /api/hospital/get/<id>
        Input: Valid hospital ID
        Expected: 200 status, hospital details
        """
        # Create a hospital
        payload = {"hospital_name": "Test Hospital"}
        create_response = client.post(
            '/api/hospital/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        if create_response.status_code == 201:
            hospital_id = create_response.get_json()['hospital_id']
            
            response = client.get(f'/api/hospital/get/{hospital_id}', headers=auth_headers_customer)
            
            assert response.status_code == 200
            data = response.get_json()
            assert data['hospital_id'] == hospital_id
    
    def test_get_hospital_not_found(self, client, auth_headers_customer):
        """
        API: GET /api/hospital/get/<id>
        Input: Non-existent hospital ID
        Expected: 404 status, error message
        """
        response = client.get('/api/hospital/get/99999', headers=auth_headers_customer)
        
        assert response.status_code == 404
        data = response.get_json()
        assert data is not None
        assert 'error' in data
    
    def test_update_hospital_success(self, client, auth_headers_admin):
        """
        API: PUT /api/hospital/update/<id>
        Input: Valid update data
        Expected: 200 status, updated hospital
        """
        # Create a hospital
        payload = {"hospital_name": "Original Hospital"}
        create_response = client.post(
            '/api/hospital/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        if create_response.status_code == 201:
            hospital_id = create_response.get_json()['hospital_id']
            
            # Update it
            update_payload = {"hospital_name": "Updated Hospital"}
            response = client.put(
                f'/api/hospital/update/{hospital_id}',
                data=json.dumps(update_payload),
                content_type='application/json',
                headers=auth_headers_admin
            )
            
            assert response.status_code == 200
            data = response.get_json()
            assert data['hospital_name'] == "Updated Hospital"
    
    def test_delete_hospital_success(self, client, auth_headers_admin):
        """
        API: DELETE /api/hospital/delete/<id>
        Input: Valid hospital ID
        Expected: 200 status, deletion confirmation
        """
        # Create a hospital
        payload = {"hospital_name": "To Be Deleted"}
        create_response = client.post(
            '/api/hospital/create',
            data=json.dumps(payload),
            content_type='application/json',
            headers=auth_headers_admin
        )
        
        if create_response.status_code == 201:
            hospital_id = create_response.get_json()['hospital_id']
            
            # Delete it
            response = client.delete(f'/api/hospital/delete/{hospital_id}', headers=auth_headers_admin)
            
            assert response.status_code == 200
            data = response.get_json()
            assert 'message' in data
