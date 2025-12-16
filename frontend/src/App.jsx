import { useMemo, useState } from 'react';
import './App.css';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Title,
  LinearScale,
  LogarithmicScale,
  CategoryScale,
} from 'chart.js';
import { runAnalysis } from './api';

ChartJS.register(LineElement, PointElement, Tooltip, Legend, Title, LinearScale, LogarithmicScale, CategoryScale);

const DIFF_METHODS = [
  { value: 'forward', label: 'Forward Difference' },
  { value: 'backward', label: 'Backward Difference' },
  { value: 'central', label: 'Central Difference' },
];

const INT_METHODS = [
  { value: 'trapezoid', label: 'Trapezoidal Rule' },
  { value: 'simpson13', label: "Simpson's 1/3 Rule" },
  { value: 'simpson38', label: "Simpson's 3/8 Rule" },
  { value: 'boole', label: "Boole's Rule" },
  { value: 'weddle', label: "Weddle's Rule" },
];

function App() {
  const [analysisType, setAnalysisType] = useState('differentiation');
  const [method, setMethod] = useState('central');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const payload = useMemo(() => {
    if (analysisType === 'differentiation') {
      return { method, x0: 'pi/4', h_min: 1e-12, h_max: 1e-1, num_points: 50 };
    }
    return { method, interval: [0, 'pi'], N_min: 6, N_max: 100000, num_points: 30 };
  }, [analysisType, method]);

  const run = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await runAnalysis(analysisType, payload);
      setResult(data);
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || e.message || 'Request failed';
      setError(String(msg));
    } finally {
      setLoading(false);
    }
  };

  const chart = useMemo(() => {
    if (!result) return null;
    const h = result.h_values;
    const err = result.errors.map((x) => Math.max(x, 1e-20)); // avoid log(0)
    const optX = result.optimal_h;
    const optY = Math.max(result.optimal_error, 1e-20);

    return (
      <Line
        data={{
          labels: h,
          datasets: [
            {
              label: `Error (${result.method})`,
              data: err,
              borderColor: '#2563eb',
              backgroundColor: 'rgba(37, 99, 235, 0.2)',
              pointRadius: 1.5,
            },
            {
              label: 'Optimal h',
              data: h.map((hv) => (hv === optX ? optY : null)),
              borderColor: '#ef4444',
              backgroundColor: '#ef4444',
              pointRadius: 5,
              showLine: false,
            },
          ],
        }}
        options={{
          responsive: true,
          plugins: {
            legend: { position: 'top' },
            title: { display: true, text: 'Error vs h (log-log)' },
            tooltip: { callbacks: { label: (ctx) => `h=${ctx.label}, error=${ctx.parsed.y}` } },
          },
          scales: {
            x: {
              type: 'logarithmic',
              title: { display: true, text: 'h (log scale)' },
            },
            y: {
              type: 'logarithmic',
              title: { display: true, text: 'Error (log scale)' },
              min: 1e-20,
            },
          },
        }}
      />
    );
  }, [result]);

  const methodOptions = analysisType === 'differentiation' ? DIFF_METHODS : INT_METHODS;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 16 }}>
      <h2>Round-off vs Truncation Error Trade-off</h2>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <select value={analysisType} onChange={(e) => {
          const t = e.target.value;
          setAnalysisType(t);
          setMethod(t === 'differentiation' ? 'central' : 'simpson13');
        }}>
          <option value="differentiation">Differentiation</option>
          <option value="integration">Integration</option>
        </select>

        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          {methodOptions.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>

        <button onClick={run} disabled={loading}>
          {loading ? 'Running...' : 'Run Analysis'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'white', background: '#ef4444', padding: 8, borderRadius: 4, marginBottom: 12 }}>
          {error}
        </div>
      )}

      {result && (
        <div>
          <p>
            Optimal h: <b>{result.optimal_h}</b> | Optimal error: <b>{result.optimal_error}</b>
          </p>
          {chart}
          <p style={{ fontSize: 12, marginTop: 8 }}>
            Note: Right side (small h) is round-off dominated; left side (large h) is truncation dominated.
          </p>
        </div>
      )}
    </div>
  );
}

export default App;
