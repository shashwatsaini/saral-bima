import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const policyData = [
  { name: 'Motor', value: 3200 },
  { name: 'Health', value: 2000 },
];

const COLORS = ['#6A5ACD', '#9B8AFB']; 

const PolicyTypesChart = () => {
  return (
    <div className="h-full flex flex-col">
      <h3 className="text-lg font-semibold text-gray-700">Policy Types</h3>
      <p className="text-sm text-gray-500 mb-4">
        Distribution of active insurance policies by type.
      </p>

      <div className="flex-grow">
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={policyData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              fill="#6A5ACD"
              label={({ name, value }) => `${name}: ${value}`}
            >
              {policyData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [`${value}`, 'Policies']}
              contentStyle={{
                borderRadius: '8px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
              }}
            />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PolicyTypesChart;
