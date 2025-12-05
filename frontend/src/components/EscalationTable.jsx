import React, { useEffect, useState } from 'react';

const EscalationTable = ({ statusFilter = "All" }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEscalation, setSelectedEscalation] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [updateError, setUpdateError] = useState(null);

  const STATUS_OPTIONS = ['Open', 'Closed', 'Resolved', 'Investigating'];

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // call backend explicitly to avoid Vite/proxy 404 issues during development
        const res = await fetch('http://localhost:5000/api/escalations/get/all');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setData(Array.isArray(json) ? json : []);
      } catch (err) {
        console.error("Error fetching escalation data:", err);
        setError(err.message || 'Failed to load escalations');
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getStatusBadge = (status) => {
    let colorClasses = '';
    switch (status) {
      case 'In Progress':
        colorClasses = 'bg-yellow-100 text-yellow-800';
        break;
      case 'Open':
        colorClasses = 'bg-blue-100 text-blue-800';
        break;
      case 'Resolved':
        colorClasses = 'bg-green-100 text-green-800';
        break;
      case 'On Hold':
        colorClasses = 'bg-gray-200 text-gray-700';
        break;
      case 'Closed':
        colorClasses = 'bg-gray-300 text-gray-800';
        break;
      case 'Investigating':
        colorClasses = 'bg-orange-100 text-orange-800';
        break;
      default:
        colorClasses = 'bg-gray-100 text-gray-600';
    }
    return (
      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${colorClasses}`}>
        {status}
      </span>
    );
  };
  
  const getPriorityBadge = (priority) => {
    let colorClasses = '';
    switch (priority) {
      case 'High':
        colorClasses = 'bg-red-100 text-red-800';
        break;
      case 'Medium':
        colorClasses = 'bg-yellow-100 text-yellow-800';
        break;
      case 'Low':
        colorClasses = 'bg-green-100 text-green-800';
        break;
      default:
        colorClasses = 'bg-gray-100 text-gray-600';
    }
    return (
      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${colorClasses}`}>
        {priority}
      </span>
    );
  };

  const formatDate = (val) => {
    if (!val) return '-';
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return String(val);
      return d.toLocaleString();
    } catch {
      return String(val);
    }
  };
  
  const mapRecord = (rec) => {
    return {
      caseId: rec.escalation_id ?? rec.id ?? '-',
      customer: rec.user_id ? `User #${rec.user_id}` : '-',
      issue: rec.escalation_text ?? rec.issue ?? '-',
      status: rec.current_status ?? rec.status ?? 'Unknown',
      priority: rec.priority ?? null,
      assigned: rec.assigned_to ? `Agent #${rec.assigned_to}` : 'Unassigned',
      updated: rec.creation_date ?? rec.updated_at ?? rec.updated ?? null
    };
  };

  // Apply status filter
  const filteredData = data.filter((rec) => {
    if (statusFilter === "All") return true;
    const mapped = mapRecord(rec);
    return mapped.status === statusFilter;
  });

  // Handle status update
  const handleStatusUpdate = async (escalationId, newStatus) => {
    setUpdatingId(escalationId);
    setUpdateError(null);
    try {
      const res = await fetch(`http://localhost:5000/api/escalations/update/${escalationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_status: newStatus })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      
      // Update local state with new data
      setData(prevData =>
        prevData.map(item =>
          item.escalation_id === escalationId
            ? { ...item, current_status: updated.current_status }
            : item
        )
      );
      setSelectedEscalation(null);
    } catch (err) {
      console.error("Error updating escalation:", err);
      setUpdateError(err.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {loading && (
        <div className="p-6 text-center text-sm text-gray-500">Loading escalation cases...</div>
      )}
      {error && (
        <div className="p-4 mb-4 bg-red-50 text-red-700 rounded text-sm">{`Error: ${error}`}</div>
      )}
      
      {/* Fixed-size scrollable table container */}
      <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              {['Case ID', 'Customer Name', 'Issue', 'Status', 'Priority', 'Assigned To', 'Last Updated', 'Action'].map((header) => (
                <th
                  key={header}
                  className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider bg-gray-50"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {!loading && filteredData.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-8 text-center text-sm text-gray-500">
                  No escalation cases found.
                </td>
              </tr>
            )}

            {filteredData.map((row, index) => {
              const r = mapRecord(row);
              return (
                <tr key={index} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{r.caseId}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{r.customer}</td>
                  <td className="px-6 py-4 max-w-sm text-sm text-gray-700 truncate">{r.issue}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{getStatusBadge(r.status)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{getPriorityBadge(r.priority ?? 'Unknown')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{r.assigned}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(r.updated)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setSelectedEscalation(row)}
                      className="text-purple-600 hover:text-purple-800 font-semibold"
                    >
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Status Update Modal */}
      {selectedEscalation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Update Escalation Status
            </h3>
            <p className="text-sm text-gray-600 mb-2">
              <strong>Case ID:</strong> {selectedEscalation.escalation_id}
            </p>
            <p className="text-sm text-gray-600 mb-4">
              <strong>Issue:</strong> {selectedEscalation.escalation_text}
            </p>
            <p className="text-sm text-gray-600 mb-6">
              <strong>Current Status:</strong> {selectedEscalation.current_status}
            </p>

            {updateError && (
              <div className="p-3 mb-4 bg-red-50 text-red-700 rounded text-sm">
                {updateError}
              </div>
            )}

            <div className="space-y-2 mb-6">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusUpdate(selectedEscalation.escalation_id, status)}
                  disabled={updatingId === selectedEscalation.escalation_id}
                  className={`w-full px-4 py-2 rounded text-sm font-medium transition-colors ${
                    selectedEscalation.current_status === status
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  } ${updatingId === selectedEscalation.escalation_id ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {updatingId === selectedEscalation.escalation_id ? 'Updating...' : status}
                </button>
              ))}
            </div>

            <button
              onClick={() => setSelectedEscalation(null)}
              className="w-full px-4 py-2 bg-gray-300 text-gray-700 rounded font-medium hover:bg-gray-400 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EscalationTable;