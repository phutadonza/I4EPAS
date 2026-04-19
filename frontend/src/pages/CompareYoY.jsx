import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { GitCompareArrows, TrendingUp, TrendingDown, BarChart3, ArrowUpRight, ArrowDownRight, Minus, ClipboardList } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';

const YEAR_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function CompareYoY() {
  const [selectedIds, setSelectedIds] = useState([]);
  const [scoreType, setScoreType] = useState('as_is'); // 'as_is' | 'to_be'

  // 1. Fetch all assessments
  const { data: allAssessments = [], isLoading: loadingAssessments } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => api.get('/assessments').then((r) => r.data),
  });

  const completedAssessments = useMemo(
    () => allAssessments.filter((a) => a.status === 'completed').sort((a, b) => a.assessment_year - b.assessment_year),
    [allAssessments]
  );

  // Auto-select 2 most recent on first load
  useState(() => {
    if (completedAssessments.length >= 2 && selectedIds.length === 0) {
      const last2 = completedAssessments.slice(-2).map((a) => a.assessment_id);
      setSelectedIds(last2);
    }
  });

  // Update selectedIds when completedAssessments changes
  useMemo(() => {
    if (completedAssessments.length >= 2 && selectedIds.length === 0) {
      setSelectedIds(completedAssessments.slice(-2).map((a) => a.assessment_id));
    }
  }, [completedAssessments]);

  // 2. Fetch comparison data
  const { data: compareData, isLoading: loadingCompare } = useQuery({
    queryKey: ['compare', selectedIds.sort().join(',')],
    queryFn: () => api.get(`/assessments/compare?ids=${selectedIds.join(',')}`).then((r) => r.data),
    enabled: selectedIds.length >= 2,
  });

  // Toggle year selection
  const toggleYear = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // 3. Transform data for charts
  const { radarData, barData, tableData, yearStats, selectedYears } = useMemo(() => {
    if (!compareData) return { radarData: [], barData: [], tableData: [], yearStats: [], selectedYears: [] };

    const { assessments, scores } = compareData;
    const selectedYears = assessments.sort((a, b) => a.assessment_year - b.assessment_year);

    // Group scores by category and year
    const catYearMap = {}; // { catName: { year: [scores] } }
    const indicatorYearMap = {}; // { indicatorCode: { year: score, name, catName } }

    scores.forEach((s) => {
      const catName = s.indicator?.category?.name_th || 'ไม่ระบุ';
      const year = s.assessment?.assessment_year;
      const code = s.indicator?.indicator_code;
      if (!year) return;

      // Category level
      if (!catYearMap[catName]) catYearMap[catName] = {};
      if (!catYearMap[catName][year]) catYearMap[catName][year] = [];
      catYearMap[catName][year].push(s);

      // Indicator level
      if (!indicatorYearMap[code]) {
        indicatorYearMap[code] = {
          code,
          name: s.indicator?.name_th,
          catName,
          years: {},
        };
      }
      indicatorYearMap[code].years[year] = {
        as_is: s.as_is_score,
        to_be: s.to_be_score,
      };
    });

    // Radar data: category averages per year
    const categories = Object.keys(catYearMap);
    const radarData = categories.map((cat) => {
      const row = { category: cat };
      selectedYears.forEach((a) => {
        const yearScores = catYearMap[cat]?.[a.assessment_year] || [];
        const key = scoreType === 'as_is' ? 'as_is_score' : 'to_be_score';
        const vals = yearScores.filter((s) => s[key] != null).map((s) => s[key]);
        row[String(a.assessment_year)] = vals.length ? +(vals.reduce((x, y) => x + y, 0) / vals.length).toFixed(2) : 0;
      });
      return row;
    });

    // Bar data: same structure
    const barData = radarData;

    // Table data: indicator-level comparison
    const tableData = Object.values(indicatorYearMap).sort((a, b) => a.code.localeCompare(b.code));

    // Year stats: overall average per year
    const yearStats = selectedYears.map((a) => {
      const yearScores = scores.filter((s) => s.assessment?.assessment_year === a.assessment_year);
      const asIsVals = yearScores.filter((s) => s.as_is_score != null).map((s) => s.as_is_score);
      const avg = asIsVals.length ? +(asIsVals.reduce((x, y) => x + y, 0) / asIsVals.length).toFixed(2) : 0;
      return { ...a, avg };
    });

    return { radarData, barData, tableData, yearStats, selectedYears };
  }, [compareData, scoreType]);

  // Calculate improvement stats
  const improvementStats = useMemo(() => {
    if (yearStats.length < 2) return null;
    const latest = yearStats[yearStats.length - 1];
    const prev = yearStats[yearStats.length - 2];
    const delta = +(latest.avg - prev.avg).toFixed(2);

    // Count categories improved
    let improved = 0;
    let declined = 0;
    if (radarData.length > 0 && selectedYears.length >= 2) {
      const latestYear = String(selectedYears[selectedYears.length - 1].assessment_year);
      const prevYear = String(selectedYears[selectedYears.length - 2].assessment_year);
      radarData.forEach((r) => {
        if (r[latestYear] > r[prevYear]) improved++;
        else if (r[latestYear] < r[prevYear]) declined++;
      });
    }

    return { latest, prev, delta, improved, declined };
  }, [yearStats, radarData, selectedYears]);

  // Loading
  if (loadingAssessments) {
    return (
      <div className="p-6 lg:p-8 max-w-6xl">
        <PageHeader title="เปรียบเทียบผลประเมินรายปี" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"><CardSkeleton count={3} /></div>
      </div>
    );
  }

  // Not enough data
  if (completedAssessments.length < 2) {
    return (
      <div className="p-6 lg:p-8 max-w-6xl">
        <PageHeader title="เปรียบเทียบผลประเมินรายปี" />
        <EmptyState
          icon={GitCompareArrows}
          title="ยังไม่สามารถเปรียบเทียบได้"
          description={
            completedAssessments.length === 0
              ? 'ยังไม่มีผลการประเมินที่ยืนยันแล้ว กรุณาทำแบบประเมินและกด "ยืนยันการประเมิน" ก่อน'
              : 'ต้องมีผลการประเมินที่ยืนยันแล้วอย่างน้อย 2 ปี เพื่อเปรียบเทียบ'
          }
          action={
            <Link to="/" className="btn-primary inline-flex items-center gap-2">
              <ClipboardList size={16} />
              ไปหน้าการประเมิน
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl animate-fade-in">
      <PageHeader title="เปรียบเทียบผลประเมินรายปี" subtitle="เปรียบเทียบพัฒนาการของสถานประกอบการข้ามปี" />

      {/* Year Selector */}
      <div className="card mb-6">
        <h3 className="text-sm font-medium text-gray-600 mb-3">เลือกปีที่ต้องการเปรียบเทียบ</h3>
        <div className="flex flex-wrap gap-2">
          {completedAssessments.map((a, idx) => {
            const isSelected = selectedIds.includes(a.assessment_id);
            const color = isSelected ? YEAR_COLORS[completedAssessments.filter((ca) => selectedIds.includes(ca.assessment_id)).sort((x, y) => x.assessment_year - y.assessment_year).findIndex((ca) => ca.assessment_id === a.assessment_id) % YEAR_COLORS.length] : null;
            return (
              <button
                key={a.assessment_id}
                onClick={() => toggleYear(a.assessment_id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  isSelected
                    ? 'text-white shadow-md scale-105'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
                style={isSelected ? { backgroundColor: color } : {}}
              >
                ปี {a.assessment_year}
              </button>
            );
          })}
        </div>
        {selectedIds.length < 2 && (
          <p className="text-xs text-orange-500 mt-2">กรุณาเลือกอย่างน้อย 2 ปี</p>
        )}
      </div>

      {/* Content - show only when 2+ selected */}
      {selectedIds.length >= 2 && (
        <>
          {loadingCompare ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"><CardSkeleton count={3} /></div>
          ) : (
            <>
              {/* Stat Cards */}
              {improvementStats && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <StatCard
                    icon={BarChart3}
                    value={improvementStats.latest.avg}
                    label={`คะแนนเฉลี่ย ปี ${improvementStats.latest.assessment_year}`}
                    color="text-blue-600 bg-blue-50"
                  />
                  <StatCard
                    icon={improvementStats.delta >= 0 ? TrendingUp : TrendingDown}
                    value={`${improvementStats.delta >= 0 ? '+' : ''}${improvementStats.delta}`}
                    label={`เปลี่ยนแปลงจากปี ${improvementStats.prev.assessment_year}`}
                    color={improvementStats.delta >= 0 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}
                  />
                  <StatCard
                    icon={TrendingUp}
                    value={`${improvementStats.improved}/${radarData.length}`}
                    label={`หมวดที่ดีขึ้น (${improvementStats.declined} แย่ลง)`}
                    color="text-purple-600 bg-purple-50"
                  />
                </div>
              )}

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Radar Chart */}
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-gray-700">Spider Chart — เปรียบเทียบรายหมวด</h2>
                    <div className="flex bg-gray-100 rounded-lg p-0.5">
                      <button
                        onClick={() => setScoreType('as_is')}
                        className={`px-3 py-1 text-xs rounded-md transition-all ${scoreType === 'as_is' ? 'bg-white shadow text-blue-700 font-medium' : 'text-gray-500'}`}
                      >
                        As Is
                      </button>
                      <button
                        onClick={() => setScoreType('to_be')}
                        className={`px-3 py-1 text-xs rounded-md transition-all ${scoreType === 'to_be' ? 'bg-white shadow text-green-700 font-medium' : 'text-gray-500'}`}
                      >
                        To Be
                      </button>
                    </div>
                  </div>
                  {radarData.length > 0 && (
                    <ResponsiveContainer width="100%" height={320}>
                      <RadarChart data={radarData}>
                        <PolarGrid strokeDasharray="3 3" />
                        <PolarAngleAxis dataKey="category" tick={{ fontSize: 10 }} />
                        <PolarRadiusAxis angle={90} domain={[0, 4]} tickCount={5} tick={{ fontSize: 9 }} />
                        {selectedYears.map((a, i) => (
                          <Radar
                            key={a.assessment_year}
                            name={`ปี ${a.assessment_year}`}
                            dataKey={String(a.assessment_year)}
                            stroke={YEAR_COLORS[i % YEAR_COLORS.length]}
                            fill={YEAR_COLORS[i % YEAR_COLORS.length]}
                            fillOpacity={0.1}
                            strokeWidth={2}
                          />
                        ))}
                        <Tooltip />
                        <Legend />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Bar Chart */}
                <div className="card">
                  <h2 className="font-semibold text-gray-700 mb-4">Bar Chart — คะแนนเฉลี่ยรายหมวด</h2>
                  {barData.length > 0 && (
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="category" tick={{ fontSize: 9 }} interval={0} angle={-20} textAnchor="end" height={60} />
                        <YAxis domain={[0, 4]} tickCount={5} tick={{ fontSize: 10 }} />
                        {selectedYears.map((a, i) => (
                          <Bar
                            key={a.assessment_year}
                            name={`ปี ${a.assessment_year}`}
                            dataKey={String(a.assessment_year)}
                            fill={YEAR_COLORS[i % YEAR_COLORS.length]}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={40}
                          />
                        ))}
                        <Tooltip />
                        <Legend />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Comparison Table */}
              <div className="card">
                <h2 className="font-semibold text-gray-700 mb-4">เปรียบเทียบรายตัวชี้วัด (As Is)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left">
                        <th className="px-3 py-2.5 font-medium text-gray-600 rounded-tl-lg">รหัส</th>
                        <th className="px-3 py-2.5 font-medium text-gray-600">ตัวชี้วัด</th>
                        {selectedYears.map((a, i) => (
                          <th key={a.assessment_year} className="px-3 py-2.5 font-medium text-center" style={{ color: YEAR_COLORS[i % YEAR_COLORS.length] }}>
                            ปี {a.assessment_year}
                          </th>
                        ))}
                        <th className="px-3 py-2.5 font-medium text-gray-600 text-center rounded-tr-lg">เปลี่ยนแปลง</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        let currentCat = '';
                        const rows = [];
                        const years = selectedYears.map((a) => a.assessment_year);
                        const lastYear = years[years.length - 1];
                        const prevYear = years[years.length - 2];
                        const colCount = selectedYears.length + 3;

                        tableData.forEach((row, idx) => {
                          // Category sub-header
                          if (row.catName !== currentCat) {
                            currentCat = row.catName;
                            rows.push(
                              <tr key={`cat-${row.catName}`}>
                                <td colSpan={colCount} className="px-3 py-2 bg-blue-50 font-semibold text-blue-800 text-xs">
                                  {row.catName}
                                </td>
                              </tr>
                            );
                          }

                          const lastVal = row.years[lastYear]?.as_is;
                          const prevVal = row.years[prevYear]?.as_is;
                          const delta = lastVal != null && prevVal != null ? lastVal - prevVal : null;

                          rows.push(
                            <tr key={row.code} className={`border-t border-gray-100 hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                              <td className="px-3 py-2 font-mono text-xs text-blue-700 font-semibold">{row.code}</td>
                              <td className="px-3 py-2 text-gray-700 text-xs">{row.name}</td>
                              {selectedYears.map((a, i) => {
                                const val = row.years[a.assessment_year]?.as_is;
                                return (
                                  <td key={a.assessment_year} className="px-3 py-2 text-center">
                                    {val != null ? (
                                      <span className="inline-block w-7 h-7 leading-7 text-center rounded-full text-xs font-bold" style={{ backgroundColor: `${YEAR_COLORS[i % YEAR_COLORS.length]}15`, color: YEAR_COLORS[i % YEAR_COLORS.length] }}>
                                        {val}
                                      </span>
                                    ) : <span className="text-gray-300">-</span>}
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-center">
                                {delta !== null ? (
                                  <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                                    {delta > 0 ? <ArrowUpRight size={12} /> : delta < 0 ? <ArrowDownRight size={12} /> : <Minus size={12} />}
                                    {delta > 0 ? `+${delta}` : delta}
                                  </span>
                                ) : <span className="text-gray-300">-</span>}
                              </td>
                            </tr>
                          );
                        });

                        return rows;
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
