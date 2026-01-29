let lineChart = null;
let barChart = null;

const fieldSelect = document.getElementById('fieldSelect');
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const updateBtn = document.getElementById('updateBtn');
const errorToast = document.getElementById('errorMessage');

Chart.defaults.color = '#64748b';
Chart.defaults.font.family = "'Inter', sans-serif";

const today = new Date();
const past30 = new Date();
past30.setDate(today.getDate() - 30);

startDateInput.value = past30.toISOString().split('T')[0];
endDateInput.value = today.toISOString().split('T')[0];

async function fetchData() {
    const field = fieldSelect.value;
    const start = startDateInput.value;
    const end = endDateInput.value;

    try {
        updateBtn.disabled = true;
        updateBtn.textContent = 'Updating...';

        const [dataRes, metricsRes] = await Promise.all([
            fetch(`/api/measurements?field=${field}&start_date=${start}&end_date=${end}`),
            fetch(`/api/measurements/metrics?field=${field}`)
        ]);

        const data = await dataRes.json();
        const metrics = await metricsRes.json();

        if (!dataRes.ok) throw new Error(data.error || 'No data found');
        if (!metricsRes.ok) throw new Error(metrics.error || 'Failed metrics');

        updateCharts(data, field);
        updateMetrics(metrics.metrics);
        hideError();
    } catch (err) {
        showError(err.message);
        updateMetrics({ average: '—', min: '—', max: '—', stdDev: '—' });
    } finally {
        updateBtn.disabled = false;
        updateBtn.textContent = 'Analyze Data';
    }
}

function updateCharts(data, field) {
    const labels = data.map(d => new Date(d.timestamp).toLocaleDateString());
    const values = data.map(d => d[field]);
    const fieldLabel = fieldSelect.options[fieldSelect.selectedIndex].text;

    if (lineChart) lineChart.destroy();
    const lineCtx = document.getElementById('lineChart').getContext('2d');
    lineChart = new Chart(lineCtx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: fieldLabel,
                data: values,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.05)',
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointBackgroundColor: '#2563eb',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: '#f1f5f9' }, border: { display: false } },
                x: { grid: { display: false }, border: { display: false } }
            }
        }
    });

    if (barChart) barChart.destroy();
    const barCtx = document.getElementById('barChart').getContext('2d');
    barChart = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: fieldLabel,
                data: values,
                backgroundColor: '#7c3aed',
                borderRadius: 4,
                barPercentage: 0.6
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: '#f1f5f9' }, border: { display: false } },
                x: { grid: { display: false }, border: { display: false } }
            }
        }
    });
}

function updateMetrics(metrics) {
    document.getElementById('avgValue').textContent = metrics.average;
    document.getElementById('minValue').textContent = metrics.min;
    document.getElementById('maxValue').textContent = metrics.max;
    document.getElementById('stdDevValue').textContent = metrics.stdDev;
}

function showError(msg) {
    errorToast.textContent = msg;
    errorToast.style.display = 'block';
    setTimeout(hideError, 5000);
}

function hideError() {
    errorToast.style.display = 'none';
}

updateBtn.addEventListener('click', fetchData);

const weatherBtn = document.getElementById('weatherBtn');
const cityInput = document.getElementById('cityInput');
const weatherStatus = document.getElementById('weatherStatus');

weatherBtn.addEventListener('click', async () => {
    const city = cityInput.value;
    if (!city) return showError('Please enter a city');

    weatherBtn.disabled = true;
    weatherStatus.textContent = 'Recording point...';
    try {
        const res = await fetch('/api/measurements/weather', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ city })
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error);

        weatherStatus.textContent = `Success: Recorded data for ${result.data.city}`;
        fetchData();
    } catch (err) {
        weatherStatus.textContent = '';
        showError(err.message);
    } finally {
        weatherBtn.disabled = false;
    }
});

fetchData();
