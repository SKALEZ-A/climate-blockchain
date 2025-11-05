import React, { useState, useEffect, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';

interface CarbonMetrics {
  totalReduction: number;
  daily: number;
  weekly: number;
  monthly: number;
  yearly: number;
  trend: 'up' | 'down' | 'stable';
  percentChange: number;
}

interface ComparisonData {
  userAverage: number;
  regionalAverage: number;
  globalAverage: number;
  percentile: number;
}

interface Equivalent {
  type: string;
  value: number;
  icon: string;
  description: string;
}

interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  deadline: Date;
  category: string;
}

interface HistoricalData {
  date: string;
  carbon: number;
  actions: number;
  rewards: number;
}

export const ImpactDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<CarbonMetrics>({
    totalReduction: 0,
    daily: 0,
    weekly: 0,
    monthly: 0,
    yearly: 0,
    trend: 'stable',
    percentChange: 0
  });

  const [comparison, setComparison] = useState<ComparisonData>({
    userAverage: 0,
    regionalAverage: 0,
    globalAverage: 0,
    percentile: 0
  });

  const [equivalents, setEquivalents] = useState<Equivalent[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch metrics
      const metricsResponse = await fetch('/api/dashboard/metrics');
      const metricsData = await metricsResponse.json();
      setMetrics(metricsData);

      // Fetch comparison data
      const comparisonResponse = await fetch('/api/dashboard/comparison');
      const comparisonData = await comparisonResponse.json();
      setComparison(comparisonData);

      // Fetch equivalents
      const equivalentsResponse = await fetch('/api/dashboard/equivalents');
      const equivalentsData = await equivalentsResponse.json();
      setEquivalents(equivalentsData);

      // Fetch goals
      const goalsResponse = await fetch('/api/dashboard/goals');
      const goalsData = await goalsResponse.json();
      setGoals(goalsData);

      // Fetch historical data
      const historicalResponse = await fetch(`/api/dashboard/historical?range=${timeRange}`);
      const historicalData = await historicalResponse.json();
      setHistoricalData(historicalData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const actionBreakdown = useMemo(() => {
    return [
      { name: 'Public Transit', value: 245, color: '#10b981' },
      { name: 'Cycling', value: 189, color: '#3b82f6' },
      { name: 'Renewable Energy', value: 312, color: '#f59e0b' },
      { name: 'Recycling', value: 156, color: '#8b5cf6' },
      { name: 'Plant-Based Meals', value: 203, color: '#ec4899' },
      { name: 'Energy Conservation', value: 278, color: '#14b8a6' },
      { name: 'Water Conservation', value: 134, color: '#06b6d4' },
      { name: 'Tree Planting', value: 98, color: '#22c55e' }
    ];
  }, []);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return '↗';
      case 'down':
        return '↘';
      default:
        return '→';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Impact Dashboard</h1>
          <p className="text-gray-600">Track your carbon reduction journey</p>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total Carbon Reduced"
            value={`${metrics.totalReduction.toFixed(2)} kg`}
            trend={metrics.trend}
            change={metrics.percentChange}
            icon="🌍"
          />
          <MetricCard
            title="Daily Average"
            value={`${metrics.daily.toFixed(2)} kg`}
            subtitle="Last 30 days"
            icon="📅"
          />
          <MetricCard
            title="This Month"
            value={`${metrics.monthly.toFixed(2)} kg`}
            subtitle={`${((metrics.monthly / metrics.yearly) * 100).toFixed(1)}% of yearly goal`}
            icon="📊"
          />
          <MetricCard
            title="Percentile Rank"
            value={`Top ${comparison.percentile}%`}
            subtitle="Among all users"
            icon="🏆"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Historical Trend Chart */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Carbon Reduction Trend</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setTimeRange('week')}
                  className={`px-3 py-1 rounded ${
                    timeRange === 'week' ? 'bg-green-500 text-white' : 'bg-gray-200'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setTimeRange('month')}
                  className={`px-3 py-1 rounded ${
                    timeRange === 'month' ? 'bg-green-500 text-white' : 'bg-gray-200'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setTimeRange('year')}
                  className={`px-3 py-1 rounded ${
                    timeRange === 'year' ? 'bg-green-500 text-white' : 'bg-gray-200'
                  }`}
                >
                  Year
                </button>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={historicalData}>
                <defs>
                  <linearGradient id="colorCarbon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="carbon"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorCarbon)"
                  name="Carbon Reduced (kg)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Action Breakdown Chart */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Action Breakdown</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={actionBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {actionBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Comparison Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">How You Compare</h2>
          <div className="space-y-4">
            <ComparisonBar
              label="Your Average"
              value={comparison.userAverage}
              max={comparison.globalAverage * 2}
              color="bg-green-500"
            />
            <ComparisonBar
              label="Regional Average"
              value={comparison.regionalAverage}
              max={comparison.globalAverage * 2}
              color="bg-blue-500"
            />
            <ComparisonBar
              label="Global Average"
              value={comparison.globalAverage}
              max={comparison.globalAverage * 2}
              color="bg-gray-500"
            />
          </div>
        </div>

        {/* Equivalents Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Impact Equals</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {equivalents.map((equiv, index) => (
              <div key={index} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-4xl mb-2">{equiv.icon}</div>
                <div className="text-2xl font-bold text-gray-900">{equiv.value.toFixed(1)}</div>
                <div className="text-sm text-gray-600">{equiv.description}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Goals Section */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Goals</h2>
          <div className="space-y-4">
            {goals.map((goal) => (
              <GoalProgress key={goal.id} goal={goal} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Sub-components
interface MetricCardProps {
  title: string;
  value: string;
  trend?: string;
  change?: number;
  subtitle?: string;
  icon: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  trend,
  change,
  subtitle,
  icon
}) => {
  const getTrendColor = (trend?: string) => {
    if (!trend) return '';
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-gray-600">{title}</h3>
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="flex items-baseline">
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        {trend && change !== undefined && (
          <span className={`ml-2 text-sm font-medium ${getTrendColor(trend)}`}>
            {change > 0 ? '+' : ''}{change.toFixed(1)}%
          </span>
        )}
      </div>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
};

interface ComparisonBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
}

const ComparisonBar: React.FC<ComparisonBarProps> = ({ label, value, max, color }) => {
  const percentage = (value / max) * 100;

  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm font-medium text-gray-900">{value.toFixed(2)} kg/day</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div
          className={`${color} h-2.5 rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};

interface GoalProgressProps {
  goal: Goal;
}

const GoalProgress: React.FC<GoalProgressProps> = ({ goal }) => {
  const percentage = (goal.current / goal.target) * 100;
  const daysLeft = Math.ceil(
    (goal.deadline.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-semibold text-gray-900">{goal.title}</h3>
          <p className="text-sm text-gray-600">{goal.category}</p>
        </div>
        <span className="text-sm text-gray-500">{daysLeft} days left</span>
      </div>
      <div className="mb-2">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600">Progress</span>
          <span className="font-medium text-gray-900">
            {goal.current.toFixed(1)} / {goal.target} kg
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-green-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, percentage)}%` }}
          ></div>
        </div>
      </div>
      <p className="text-sm text-gray-600">{percentage.toFixed(1)}% complete</p>
    </div>
  );
};

export default ImpactDashboard;
