import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { VitalRecord } from '../types';

interface VitalChartProps {
  data: VitalRecord[];
  type: string;
  color: string;
  unit: string;
}

const VitalChart: React.FC<VitalChartProps> = ({ data, type, color, unit }) => {
  // Filter data for the specific type and sort by time
  const chartData = data
    .filter(d => d.type === type)
    .sort((a, b) => a.timestamp - b.timestamp)
    .map(d => ({
      ...d,
      date: new Date(d.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      displayValue: d.value
    }));

  if (chartData.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center bg-white rounded-xl border border-slate-100 text-slate-400">
        No data recorded yet
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
      <h3 className="text-sm font-semibold text-slate-500 mb-4 capitalize">{type.replace(/([A-Z])/g, ' $1').trim()} ({unit})</h3>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis 
                dataKey="date" 
                tick={{fontSize: 10, fill: '#64748b'}} 
                tickLine={false}
                axisLine={false}
            />
            <YAxis 
                tick={{fontSize: 10, fill: '#64748b'}} 
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
            />
            <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Line 
                type="monotone" 
                dataKey="value" 
                stroke={color} 
                strokeWidth={3} 
                dot={{ r: 4, strokeWidth: 0, fill: color }} 
                activeDot={{ r: 6 }} 
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default VitalChart;