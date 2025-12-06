import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const UploadFrequency = ({ uploads = null }) => {
  // Default data
  let uploadData = [
    { day: 'Day 1', uploads: 12 },
    { day: 'Day 2', uploads: 15 },
    { day: 'Day 3', uploads: 23 },
    { day: 'Day 4', uploads: 11 },
    { day: 'Day 5', uploads: 15 },
    { day: 'Day 6', uploads: 10 },
    { day: 'Day 7', uploads: 22 },
  ];

  // If analytics data provided, extract uploads
  if (uploads) {
    try {
      const uploadsObj = typeof uploads === 'string'
        ? JSON.parse(uploads)
        : uploads;
      
      if (uploadsObj && typeof uploadsObj === 'object') {
        uploadData = Object.entries(uploadsObj).map(([day, count]) => ({
          day: day.substring(8), // extract day from date string like "2025-01-15"
          uploads: Number(count) || 0
        })).slice(0, 7); // limit to 7 days for clarity
      }
    } catch (e) {
      console.warn("Failed to parse uploads data", e);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-lg font-semibold text-gray-700">Upload Frequency</h3>
      <p className="text-sm text-gray-500 mb-3">Daily policy document uploads over the last month.</p>
      
      {/* make chart container flexible so dashboard grid controls the card height */}
      <div className="flex-grow min-h-[160px]"> 
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={uploadData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} />
            {/* let Recharts auto-scale the Y axis so charts align visually */}
            <YAxis hide={true} domain={['dataMin', 'dataMax']} /> 
            
            <Tooltip 
                contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                    border: '1px solid #ccc', 
                    borderRadius: '4px' 
                }}
                labelFormatter={(value) => `Day: ${value}`}
            />
            
            <Line 
                type="monotone" 
                dataKey="uploads" 
                stroke="#6A5ACD"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default UploadFrequency;