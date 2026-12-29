import React from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SERIES_LABELS: Record<string, string> = {
  totalRevenue: 'Total Revenue',
  totalOrders: 'Total Orders',
  completedOrders: 'Completed Orders',
  averageOrderValue: 'Avg Order Value',
  totalCustomers: 'Total Customers',
};

function getSeriesLabel(dataKey: string, override?: string): string {
  if (override) return override;
  if (SERIES_LABELS[dataKey]) return SERIES_LABELS[dataKey];
  return dataKey
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
}

interface ChartCardProps {
  title: string;
  data: Array<{
    date: string;
    [key: string]: string | number | undefined;
  }>;
  dataKey: string;
  color: string;
  accentGradient?: string;
  seriesName?: string;
  type?: 'line' | 'bar';
  formatValue?: (value: number) => string;
  showTitle?: boolean;
  /** Denser panel chart for store admin overview */
  compact?: boolean;
  height?: number;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  data,
  dataKey,
  color,
  accentGradient = 'from-transparent via-button to-transparent',
  seriesName,
  type = 'line',
  formatValue,
  showTitle = true,
  compact = false,
  height,
}) => {
  const label = getSeriesLabel(dataKey, seriesName);
  const formatDate = (dateStr: string) => {
    try {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const ChartComponent = type === 'bar' ? BarChart : LineChart;
  const DataComponent = type === 'bar' ? Bar : Line;
  const chartHeight = height ?? (compact ? 220 : 300);

  if (compact) {
    return (
      <div className="w-full min-w-0">
        {showTitle ? (
          <h3 className="text-sm font-semibold text-foreground tracking-tight mb-3">{title}</h3>
        ) : null}
        <ResponsiveContainer width="100%" height={chartHeight}>
          <ChartComponent data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatDate}
              stroke="rgba(128,128,128,0.45)"
              style={{ fontSize: '11px' }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              stroke="rgba(128,128,128,0.45)"
              style={{ fontSize: '11px' }}
              tickFormatter={formatValue || ((val) => val.toString())}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              formatter={(value: number | string) => [
                formatValue && typeof value === 'number' ? formatValue(value) : value,
                label,
              ]}
              labelFormatter={(tooltipLabel) => formatDate(String(tooltipLabel))}
              contentStyle={{
                backgroundColor: 'var(--contrast, #fff)',
                border: '1px solid rgba(0,0,0,0.08)',
                borderRadius: '8px',
                padding: '8px 10px',
                fontSize: '12px',
              }}
            />
            <DataComponent
              type={type === 'line' ? 'monotone' : undefined}
              dataKey={dataKey}
              name={label}
              stroke={color}
              fill={type === 'bar' ? color : undefined}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: color }}
            />
          </ChartComponent>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="group relative bg-primary/80 backdrop-blur-xl rounded-3xl shadow-glass-lg p-6 md:p-8 border border-foreground/10 hover:border-foreground/30 transition-all duration-500 overflow-hidden">
      <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${accentGradient} opacity-90 group-hover:opacity-100 transition-opacity duration-500`} />
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl"
        style={{ background: `linear-gradient(to bottom right, ${color}22, transparent)` }}
      />
      {showTitle && <h3 className="text-xl md:text-2xl font-bold text-foreground mb-6">{title}</h3>}
      <ResponsiveContainer width="100%" height={chartHeight}>
        <ChartComponent data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(233, 239, 241, 0.1)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            stroke="rgba(233, 239, 241, 0.6)"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            stroke="rgba(233, 239, 241, 0.6)"
            style={{ fontSize: '12px' }}
            tickFormatter={formatValue || ((val) => val.toString())}
          />
          <Tooltip
            formatter={(value: number | string) => [
              formatValue && typeof value === 'number' ? formatValue(value) : value,
              label,
            ]}
            labelFormatter={(tooltipLabel) => `Date: ${formatDate(String(tooltipLabel))}`}
            contentStyle={{
              backgroundColor: 'rgba(18, 18, 20, 0.95)',
              border: '1px solid rgba(233, 239, 241, 0.2)',
              borderRadius: '12px',
              padding: '12px',
              backdropFilter: 'blur(10px)',
              color: '#E9EFF1',
            }}
            labelStyle={{ color: '#E9EFF1' }}
          />
          <Legend wrapperStyle={{ color: '#E9EFF1', paddingTop: '20px' }} />
          <DataComponent
            type={type === 'bar' ? 'monotone' : undefined}
            dataKey={dataKey}
            name={label}
            stroke={color}
            fill={type === 'bar' ? color : undefined}
            strokeWidth={3}
            dot={{ fill: color, r: 5, strokeWidth: 2, stroke: 'rgba(18, 18, 20, 0.8)' }}
            activeDot={{ r: 8, stroke: color, strokeWidth: 2, fill: color }}
          />
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
};

