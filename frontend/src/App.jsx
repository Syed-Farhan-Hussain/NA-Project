import { useMemo, useState } from 'react';
import './App.css';
import './ui.css';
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
  const [errorType, setErrorType] = useState('absolute'); // 'absolute' | 'relative' | 'both'
  const [funcStr, setFuncStr] = useState('sin(x)');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Differentiation inputs
  const [x0, setX0] = useState('pi/4');
  // Plain decimal defaults (no scientific notation)
  const [hMin, setHMin] = useState('0.000000000001'); // 1e-12
  const [hMax, setHMax] = useState('0.1'); // 1e-1
  const [diffPoints, setDiffPoints] = useState('50');
  const [decErr, setDecErr] = useState('');

  // Integration inputs
  const [a, setA] = useState('0');
  const [b, setB] = useState('pi');
  const [nMin, setNMin] = useState('6');
  const [nMax, setNMax] = useState('100000');
  const [intPoints, setIntPoints] = useState('30');

  const payload = useMemo(() => {
    if (analysisType === 'differentiation') {
      // Convert decimal strings safely to Number
      const hMinNum = Number(hMin);
      const hMaxNum = Number(hMax);
      return {
        method,
        func: funcStr,
        x0: x0, // backend can parse strings like 'pi/4'
        h_min: hMinNum,
        h_max: hMaxNum,
        num_points: Number(diffPoints),
        error_type: errorType,
      };
    }
    return {
      method,
      func: funcStr,
      interval: [a, b], // allow 'pi'
      N_min: Number(nMin),
      N_max: Number(nMax),
      num_points: Number(intPoints),
      error_type: errorType,
    };
  }, [analysisType, method, x0, hMin, hMax, diffPoints, a, b, nMin, nMax, intPoints, errorType]);

  const run = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    // Validate decimal-only inputs for h_min/h_max (no 'e'/'E')
    if (analysisType === 'differentiation') {
      const decRegex = /^\d*\.?\d+$/; // plain decimal, at least one digit
      const okMin = decRegex.test(hMin);
      const okMax = decRegex.test(hMax);
      if (!okMin || !okMax) {
        setDecErr('Use plain decimal numbers for h_min and h_max (e.g., 0.1, 0.000001). Scientific notation like 1e-6 is not allowed.');
        setLoading(false);
        return;
      } else {
        setDecErr('');
      }
    }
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
    const errAbs = result.errors.map((x) => Math.max(x, 1e-20)); // avoid log(0)
    const errRel = (result.errors_relative || []).map((x) => Math.max(x, 1e-20));
    const optX = result.optimal_h;
    const optY = Math.max(result.optimal_error, 1e-20);

    return (
      <Line
        data={{
          labels: h,
          datasets: [
            ...(errorType === 'relative' || errorType === 'both'
              ? [{
                  label: `Relative Error (${result.method})`,
                  data: errRel,
                  borderColor: '#16a34a',
                  backgroundColor: 'rgba(22, 163, 74, 0.2)',
                  pointRadius: 1.5,
                }]
              : []),
            ...(errorType === 'absolute' || errorType === 'both'
              ? [{
                  label: `Absolute Error (${result.method})`,
                  data: errAbs,
                  borderColor: '#2563eb',
                  backgroundColor: 'rgba(37, 99, 235, 0.2)',
                  pointRadius: 1.5,
                }]
              : []),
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
  }, [result, errorType]);

  const methodOptions = analysisType === 'differentiation' ? DIFF_METHODS : INT_METHODS;

  return (
    <div className="container">
      <h2 className="title">Round-off vs Truncation Error Trade-off</h2>
      <div className="controls-row">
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

        <select value={errorType} onChange={(e) => setErrorType(e.target.value)}>
          <option value="absolute">Absolute error</option>
          <option value="relative">Relative error</option>
          <option value="both">Both</option>
        </select>
      </div>

      <div className="card controls-row">
        <label>
          f(x):
          <input style={{ marginLeft: 6, minWidth: 260 }} value={funcStr} onChange={(e) => setFuncStr(e.target.value)} placeholder="e.g., sin(x) or x**3 + 2*x" />
        </label>
      </div>

      {analysisType === 'differentiation' ? (
        <>
        <div className="card controls-row">
          <label>
            x0:
            <input style={{ marginLeft: 6 }} value={x0} onChange={(e) => setX0(e.target.value)} placeholder="pi/4" />
          </label>
          <label>
            h_min:
            <input
              style={{ marginLeft: 6 }}
              value={hMin}
              onChange={(e) => setHMin(e.target.value.replace(/[eE+\-]/g, ''))}
              placeholder="0.000000000001"
              inputMode="decimal"
            />
          </label>
          <label>
            h_max:
            <input
              style={{ marginLeft: 6 }}
              value={hMax}
              onChange={(e) => setHMax(e.target.value.replace(/[eE+\-]/g, ''))}
              placeholder="0.1"
              inputMode="decimal"
            />
          </label>
          <label>
            num_points:
            <input style={{ marginLeft: 6 }} value={diffPoints} onChange={(e) => setDiffPoints(e.target.value)} />
          </label>
        </div>
        {decErr && (
          <div className="error-banner">{decErr}</div>
        )}
        </>
      ) : (
        <div className="card controls-row">
          <label>
            a:
            <input style={{ marginLeft: 6 }} value={a} onChange={(e) => setA(e.target.value)} placeholder="0" />
          </label>
          <label>
            b:
            <input style={{ marginLeft: 6 }} value={b} onChange={(e) => setB(e.target.value)} placeholder="pi" />
          </label>
          <label>
            N_min:
            <input style={{ marginLeft: 6 }} value={nMin} onChange={(e) => setNMin(e.target.value)} />
          </label>
          <label>
            N_max:
            <input style={{ marginLeft: 6 }} value={nMax} onChange={(e) => setNMax(e.target.value)} />
          </label>
          <label>
            num_points:
            <input style={{ marginLeft: 6 }} value={intPoints} onChange={(e) => setIntPoints(e.target.value)} />
          </label>
          <div style={{ fontSize: 12, color: '#555' }}>
            Simpson 1/3: N multiple of 2 · Simpson 3/8: multiple of 3 · Boole: multiple of 4 · Weddle: multiple of 6
          </div>
        </div>
      )}

      <div className="controls-row">
        <button onClick={run} disabled={loading}>
          {loading ? 'Running...' : 'Run Analysis'}
        </button>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      {result && (
        <div className="card">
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
