import axios from 'axios';

const BASE_URL = 'http://127.0.0.1:8000';

export async function runAnalysis(type, payload) {
  const url = type === 'differentiation' ? `${BASE_URL}/differentiation-error` : `${BASE_URL}/integration-error`;
  const res = await axios.post(url, payload);
  return res.data;
}
