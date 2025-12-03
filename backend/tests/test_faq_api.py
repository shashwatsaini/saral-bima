"""
Test cases for FAQ API endpoints.
"""
import pytest
import json

class TestFAQAPI:
    """Test cases for faq_api.py endpoints."""
    
    def test_list_faqs_success(self, client, auth_headers_customer):
        """
        API: GET /api/faqs/
        Input: No filters
        Expected: 200 status, list of FAQs
        """
        response = client.get('/api/faqs/', headers=auth_headers_customer)
        
        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
    
    def test_generate_faqs_no_escalations(self, client, auth_headers_admin):
        """
        API: POST /api/faqs/generate
        Input: No escalations in database
        Expected: 404 status, no escalations message
        """
        response = client.post('/api/faqs/generate', headers=auth_headers_admin)
        
        assert response.status_code == 404
        data = response.get_json()
        assert 'message' in data
