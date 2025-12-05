import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const CustomerDemographics = ({ data = null }) => {
  // Parse demographics from analytics data or use defaults
  let genderData = [
    { name: 'Male', value: 68, color: '#6A5ACD' },
    { name: 'Female', value: 32, color: '#BA55D3' },
  ];
  let ageData = [
    { name: '18-30', value: 25 },
    { name: '31-50', value: 50 },
    { name: '51+', value: 25 },
  ];

  // If analytics data provided, try to extract demographics
  if (data && data.demographics) {
    try {
      const demographics = typeof data.demographics === 'string' 
        ? JSON.parse(data.demographics) 
        : data.demographics;
      
      // Extract gender data if available
      if (demographics.gender && Array.isArray(demographics.gender)) {
        genderData = demographics.gender.map((item, idx) => ({
          ...item,
          color: idx === 0 ? '#6A5ACD' : '#BA55D3'
        }));
      }
      
      // Extract age bucket data if available
      if (demographics.age_buckets && Array.isArray(demographics.age_buckets)) {
        ageData = demographics.age_buckets;
      }
    } catch (e) {
      console.warn("Failed to parse demographics data", e);
    }
  }

  const ageColors = ['#9370DB', '#6A5ACD', '#BA55D3'];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <h3 className="text-lg font-semibold text-gray-700">Customer Demographics</h3>
      <p className="text-sm text-gray-500 mb-4">
        Gender distribution & age group trends across customer base.
      </p>

      <div className="flex items-center justify-between mb-4 flex-grow">
        <div className="w-1/2 h-36">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={genderData}
                cx="50%"
                cy="50%"
                innerRadius="45%"
                outerRadius="65%"
                paddingAngle={5}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
              >
                {genderData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="w-1/2 pl-4 space-y-2">
          {genderData.map((item) => (
            <div key={item.name} className="flex items-center">
              <div
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: item.color }}
              ></div>
              <span className="text-sm text-gray-600">
                {item.name} — <strong>{item.value}%</strong>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-around items-end flex-grow pb-2 mt-2 border-t border-gray-100">
        {ageData.map((group, index) => (
          <div
            key={group.name}
            className="flex flex-col items-center w-1/4"
          >
            <div
              className="w-full rounded-t-lg transition-all duration-500 flex justify-center items-end"
              style={{
                height: `${(group.value / 100) * 100}px`, 
                backgroundColor: ageColors[index % ageColors.length],
              }}
            ></div>
            <p className="mt-2 text-sm text-gray-600">{group.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CustomerDemographics;
