/**
 * FleetFlow Pro - State & Logic
 */

// --- STATE MANAGEMENT ---
const getInitialState = (zero = true) => {
    if (zero) {
        return {
            user: null,
            currentPage: 'dashboard',
            vehicles: [],
            drivers: [],
            trips: [],
            logs: []
        };
    }
    // Deep copies for restoring original mock data if ever needed
    return {
        user: null,
        currentPage: 'dashboard',
        vehicles: [
            { id: 'V-001', name: 'Truck Alpha', model: 'Volvo FH', plate: 'ABC-1234', capacity: 25000, odometer: 45200, status: 'Available', fuelROI: 0 },
            { id: 'V-002', name: 'Van Bravo', model: 'Mers Sprinter', plate: 'XYZ-9876', capacity: 3500, odometer: 12100, status: 'On Trip', fuelROI: 0 },
            { id: 'V-003', name: 'Cargo Bike 01', model: 'RadPower L5', plate: 'BIKE-01', capacity: 150, odometer: 850, status: 'In Shop', fuelROI: 0 }
        ],
        drivers: [
            { id: 'D-001', name: 'Alex Johnson', license: 'A,B,C', expiry: '2026-12-31', status: 'On Trip', safetyScore: 98 },
            { id: 'D-002', name: 'Sarah Smith', license: 'B', expiry: '2025-05-15', status: 'Available', safetyScore: 85 },
            { id: 'D-003', name: 'Mike Ross', license: 'A', expiry: '2023-01-01', status: 'Off Duty', safetyScore: 92 }
        ],
        trips: [
            { id: 'T-1001', vehicleId: 'V-002', driverId: 'D-001', weight: 3000, status: 'Dispatched', ts: Date.now() }
        ],
        logs: [
            { id: 'L-501', vehicleId: 'V-003', type: 'Maintenance', description: 'Oil Change', cost: 150, date: '2026-10-20' },
            { id: 'L-502', vehicleId: 'V-001', type: 'Fuel', description: 'Diesel refill', cost: 240, liters: 120, date: '2026-10-22' }
        ]
    };
};

let AppState = getInitialState(true); // Now defaults to zero/empty

// --- CORE APP ENGINE ---
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    // Auth Listener
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('reset-btn').addEventListener('click', resetSystem);

    // Nav Listeners
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.currentTarget.getAttribute('data-page');
            navigateTo(page);
        });
    });

    // Close Modal
    document.querySelector('.close-modal').addEventListener('click', closeModal);

    updateDate();
}

function handleLogin(e) {
    e.preventDefault();
    AppState.user = { role: 'Admin', name: 'Alex Manager' };
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    navigateTo('dashboard');
}

function handleLogout() {
    AppState.user = null;
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
}

function updateDate() {
    const d = new Date();
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        dateEl.innerText = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    }
}

// --- ROUTING ---
function navigateTo(page) {
    AppState.currentPage = page;

    // Update Sidebar UI
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-page') === page);
    });

    // Update Title
    const titles = {
        dashboard: 'Command Center',
        vehicles: 'Vehicle Registry',
        dispatch: 'Trip Dispatcher',
        maintenance: 'Maintenance Logs',
        expenses: 'Expenses & Fuel',
        drivers: 'Driver Performance',
        analytics: 'Operational Reports'
    };
    document.getElementById('page-title').innerText = titles[page] || 'FleetFlow';

    renderPage(page);
}

function renderPage(page) {
    const content = document.getElementById('page-content');
    content.innerHTML = ''; // Clear content

    switch (page) {
        case 'dashboard': renderDashboard(content); break;
        case 'vehicles': renderVehicles(content); break;
        case 'dispatch': renderDispatch(content); break;
        case 'maintenance': renderMaintenance(content); break;
        case 'expenses': renderExpenses(content); break;
        case 'drivers': renderDrivers(content); break;
        case 'analytics': renderAnalytics(content); break;
    }
}

// --- PAGE RENDERERS ---

function renderDashboard(container) {
    const active = AppState.vehicles.filter(v => v.status === 'On Trip').length;
    const inShop = AppState.vehicles.filter(v => v.status === 'In Shop').length;
    const idle = AppState.vehicles.filter(v => v.status === 'Available').length;
    const totalVehicles = AppState.vehicles.length;
    const utilization = totalVehicles > 0 ? ((active / totalVehicles) * 100).toFixed(1) : '0.0';

    // Current Activity Highlight
    const currentTrips = AppState.trips.filter(t => t.status === 'Dispatched');
    let activityHTML = '';

    if (currentTrips.length > 0) {
        const latest = currentTrips[currentTrips.length - 1];
        const v = AppState.vehicles.find(veh => veh.id === latest.vehicleId);
        const d = AppState.drivers.find(drv => drv.id === latest.driverId);

        activityHTML = `
            <div class="card" style="margin-bottom: 2rem; border-left: 5px solid var(--primary); animation: fadeInScale 0.5s ease-out;">
                <div class="card-header" style="background: var(--primary-glow)">
                    <h3 style="color:var(--primary)">⚡ Current Activity: ${latest.id}</h3>
                    <div>
                        <button class="btn btn-primary" onclick="openCompleteTripModal('${latest.id}')">Complete Trip</button>
                        <button class="btn btn-outline" style="border-color:var(--danger); color:var(--danger); margin-left:1rem;" onclick="cancelTrip('${latest.id}')">Cancel Trip</button>
                    </div>
                </div>
                <div class="modal-content" style="display:flex; gap:1.5rem; padding: 1.5rem 2rem;">
                    <div>
                        <p class="label">Vehicle</p>
                        <p><strong>${v.name}</strong> (${v.plate})</p>
                    </div>
                    <div>
                        <p class="label">Driver</p>
                        <p><strong>${d.name}</strong></p>
                    </div>
                    <div>
                        <p class="label">Cargo Load</p>
                        <p><strong>${latest.weight} kg</strong></p>
                    </div>
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        ${activityHTML}
        <div class="stats-grid">
            <div class="stat-card">
                <p class="label">Active Fleet</p>
                <p class="value">${active}</p>
                <span class="pill pill-info">On Trip</span>
            </div>
            <div class="stat-card">
                <p class="label">In Maintenance</p>
                <p class="value">${inShop}</p>
                <span class="pill pill-danger">In Shop</span>
            </div>
            <div class="stat-card">
                <p class="label">Utilization Rate</p>
                <p class="value">${utilization}%</p>
            </div>
            <div class="stat-card">
                <p class="label">Idle Vehicles</p>
                <p class="value">${idle}</p>
            </div>
        </div>

        <div class="card">
            <div class="card-header">
                <h3>Live Trip Monitor</h3>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Trip ID</th>
                        <th>Vehicle</th>
                        <th>Driver</th>
                        <th>Load</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.trips.length > 0 ? AppState.trips.map(t => `
                        <tr>
                            <td>${t.id}</td>
                            <td>${t.vehicleId}</td>
                            <td>${AppState.drivers.find(d => d.id === t.driverId)?.name || 'N/A'}</td>
                            <td>${t.weight} kg</td>
                            <td><span class="pill pill-${t.status === 'Completed' ? 'success' : t.status === 'Cancelled' ? 'danger' : 'info'}">${t.status}</span></td>
                            <td>
                                ${t.status === 'Dispatched' ? `
                                    <button class="btn btn-outline" onclick="openCompleteTripModal('${t.id}')">Complete</button>
                                    <button class="btn btn-outline" style="border-color:var(--danger); color:var(--danger); margin-left:0.5rem;" onclick="cancelTrip('${t.id}')">Cancel</button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('') : '<tr><td colspan="6" style="text-align:center; padding:3rem; color:var(--gray-400)">No trips recorded.</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderVehicles(container) {
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3>Asset Inventory</h3>
                <button class="btn btn-primary" onclick="openVehicleModal()">+ Add Vehicle</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Vehicle ID</th>
                        <th>Name/Model</th>
                        <th>License Plate</th>
                        <th>Capacity</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.vehicles.length > 0 ? AppState.vehicles.map(v => `
                        <tr>
                            <td>${v.id}</td>
                            <td><strong>${v.name}</strong><br><small>${v.model}</small></td>
                            <td>${v.plate}</td>
                            <td>${v.capacity} kg</td>
                            <td><span class="pill pill-${getStatusColor(v.status)}">${v.status}</span></td>
                            <td>
                                ${v.status === 'In Shop' ? `
                                    <button class="btn btn-primary" onclick="completeMaintenance('${v.id}')">Ready for Service</button>
                                ` : `
                                    <button class="btn btn-outline" onclick="toggleVehicleService('${v.id}')">
                                        ${v.status === 'Retired' ? 'Re-activate' : 'Retire'}
                                    </button>
                                `}
                                <button class="btn btn-outline" style="border-color:var(--danger); color:var(--danger); margin-left:0.5rem;" onclick="deleteVehicle('${v.id}')">
                                    Delete
                                </button>
                            </td>
                        </tr>
                    `).join('') : '<tr><td colspan="6" style="text-align:center; padding:3rem; color:var(--gray-400)">Registry is empty. Please add a vehicle.</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderDispatch(container) {
    const availVehicles = AppState.vehicles.filter(v => v.status === 'Available');
    const availDrivers = AppState.drivers.filter(d => d.status === 'Available');

    container.innerHTML = `
        <div class="card" style="max-width: 600px; margin: 0 auto;">
            <div class="card-header">
                <h3>New Trip Dispatch</h3>
            </div>
            <div class="modal-content">
                <form id="dispatch-form">
                    <div class="form-group">
                        <label>Select Vehicle (Available Only)</label>
                        <select id="dispatch-vehicle" required>
                            <option value="">-- Choose Vehicle --</option>
                            ${availVehicles.map(v => `<option value="${v.id}">${v.name} (${v.capacity}kg max)</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Select Driver</label>
                        <select id="dispatch-driver" required>
                            <option value="">-- Choose Driver --</option>
                            ${availDrivers.map(d => `<option value="${d.id}">${d.name} (${isExpired(d.expiry) ? 'EXPIRED LICENSE' : 'Valid'})</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Cargo Weight (kg)</label>
                        <input type="number" id="dispatch-weight" placeholder="Enter load weight" required>
                    </div>
                    <button type="submit" class="btn btn-primary w-full">Dispatch Trip</button>
                </form>
                <div id="dispatch-error" style="color:red; margin-top:1rem; font-size:0.85rem;"></div>
            </div>
        </div>
    `;

    document.getElementById('dispatch-form').addEventListener('submit', handleDispatch);
}

function renderMaintenance(container) {
    const inShop = AppState.vehicles.filter(v => v.status === 'In Shop');

    container.innerHTML = `
        ${inShop.length > 0 ? `
            <div class="card" style="margin-bottom: 2rem; border-left: 5px solid var(--danger);">
                <div class="card-header">
                    <h3 style="color:var(--danger)">🛠️ Assets Currently In Shop</h3>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Vehicle</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${inShop.map(v => `
                            <tr>
                                <td><strong>${v.name}</strong> (${v.id})</td>
                                <td><span class="pill pill-danger">In Repair</span></td>
                                <td>
                                    <button class="btn btn-primary" onclick="completeMaintenance('${v.id}')">Return to Service</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        ` : ''}

        <div class="card">
            <div class="card-header">
                <h3>Service History</h3>
                <button class="btn btn-primary" onclick="openMaintModal()">Log New Service</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Vehicle</th>
                        <th>Description</th>
                        <th>Cost</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.logs.filter(l => l.type === 'Maintenance').map(l => `
                        <tr>
                            <td>${l.date}</td>
                            <td>${l.vehicleId}</td>
                            <td>${l.description}</td>
                            <td>$${l.cost}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderExpenses(container) {
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3>Expense Tracking</h3>
                <button class="btn btn-primary" onclick="openFuelModal()">+ Log Fuel</button>
            </div>
             <table class="data-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Asset</th>
                        <th>Type</th>
                        <th>Refill (L)</th>
                        <th>Cost</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.logs.length > 0 ? AppState.logs.map(l => `
                        <tr>
                            <td>${l.date}</td>
                            <td>${l.vehicleId}</td>
                            <td><span class="pill pill-${l.type === 'Fuel' ? 'info' : 'warning'}">${l.type}</span></td>
                            <td>${l.liters || '-'}</td>
                            <td>$${l.cost}</td>
                        </tr>
                    `).join('') : '<tr><td colspan="5" style="text-align:center; padding:3rem; color:var(--gray-400)">No logs recorded.</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderDrivers(container) {
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3>Compliance & Performance</h3>
                <button class="btn btn-primary" onclick="openDriverModal()">+ Add Driver</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Driver</th>
                        <th>License Classes</th>
                        <th>Expiry Date</th>
                        <th>Safety Score</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.drivers.length > 0 ? AppState.drivers.map(d => `
                        <tr>
                            <td><strong>${d.name}</strong></td>
                            <td>${d.license}</td>
                            <td class="${isExpired(d.expiry) ? 'text-danger' : ''}">${d.expiry}</td>
                            <td>${d.safetyScore}/100</td>
                            <td><span class="pill pill-${getStatusColor(d.status)}">${d.status}</span></td>
                            <td>
                                <button class="btn btn-outline" onclick="toggleDriverStatus('${d.id}')">Toggle Duty</button>
                            </td>
                        </tr>
                    `).join('') : '<tr><td colspan="6" style="text-align:center; padding:3rem; color:var(--gray-400)">No drivers registered.</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderAnalytics(container) {
    const totalMaint = AppState.logs.filter(l => l.type === 'Maintenance').reduce((sum, l) => sum + l.cost, 0);
    const totalFuel = AppState.logs.filter(l => l.type === 'Fuel').reduce((sum, l) => sum + l.cost, 0);
    const totalLiters = AppState.logs.filter(l => l.type === 'Fuel').reduce((sum, l) => sum + l.liters, 0);
    const totalKms = AppState.vehicles.reduce((sum, v) => sum + v.odometer, 0);

    const fuelEfficiency = totalLiters > 0 ? (totalKms / totalLiters).toFixed(2) : '0.00';

    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <p class="label">Total Operational Cost</p>
                <p class="value" style="color:var(--danger)">$${(totalMaint + totalFuel).toLocaleString()}</p>
                <span class="pill pill-danger">Maint + Fuel</span>
            </div>
            <div class="stat-card">
                <p class="label">Fuel Efficiency</p>
                <p class="value">${fuelEfficiency}</p>
                <span class="pill pill-info">km / L</span>
            </div>
            <div class="stat-card">
                <p class="label">Total Fleet Distance</p>
                <p class="value">${totalKms.toLocaleString()}</p>
                <span class="pill pill-success">km</span>
            </div>
        </div>

        <div class="stats-grid">
            <div class="card" style="padding: 2rem;">
                <h3 style="margin-bottom: 1.5rem;">Expense Distribution</h3>
                <canvas id="expenseChart" height="250"></canvas>
            </div>
            <div class="card" style="padding: 2rem;">
                <h3 style="margin-bottom: 1.5rem;">Fleet Status Overview</h3>
                <canvas id="statusChart" height="250"></canvas>
            </div>
        </div>

        <div class="card" style="margin-bottom: 2rem;">
            <div class="card-header"><h3>Vehicle ROI Breakdown</h3></div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Vehicle</th>
                        <th>Expenses</th>
                        <th>Revenue (Est)</th>
                        <th>ROI %</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.vehicles.length > 0 ? AppState.vehicles.map(v => {
        const vExpenses = AppState.logs.filter(l => l.vehicleId === v.id).reduce((sum, l) => sum + l.cost, 0);
        const vRevenue = AppState.trips.filter(t => t.vehicleId === v.id && t.status === 'Completed').length * 500;
        const roi = vExpenses > 0 ? (((vRevenue - vExpenses) / 20000) * 100).toFixed(1) : '0.0';
        return `
                            <tr>
                                <td>${v.name}</td>
                                <td>$${vExpenses}</td>
                                <td>$${vRevenue}</td>
                                <td style="color:${roi > 0 ? 'var(--success)' : 'var(--danger)'}"><strong>${roi}%</strong></td>
                            </tr>
                        `;
    }).join('') : '<tr><td colspan="4" style="text-align:center; padding:3rem; color:var(--gray-400)">No data available.</td></tr>'}
                </tbody>
            </table>
        </div>

        <div style="text-align:right">
            <button class="btn btn-outline" onclick="alert('Exporting operational data...')">Export CSV</button>
            <button class="btn btn-primary" onclick="alert('Generating Financial Audit...')">Export PDF Report</button>
        </div>
    `;

    // Initialize Charts after DOM injection
    setTimeout(() => {
        initCharts(totalMaint, totalFuel);
    }, 100);
}

function initCharts(maint, fuel) {
    const ctxExpense = document.getElementById('expenseChart');
    if (ctxExpense) {
        new Chart(ctxExpense, {
            type: 'doughnut',
            data: {
                labels: ['Maintenance', 'Fuel'],
                datasets: [{
                    data: [maint, fuel],
                    backgroundColor: ['#6366f1', '#ec4899'],
                    borderWidth: 0
                }]
            },
            options: { cutout: '70%', plugins: { legend: { position: 'bottom' } } }
        });
    }

    const ctxStatus = document.getElementById('statusChart');
    if (ctxStatus) {
        const counts = {
            'Available': AppState.vehicles.filter(v => v.status === 'Available').length,
            'On Trip': AppState.vehicles.filter(v => v.status === 'On Trip').length,
            'In Shop': AppState.vehicles.filter(v => v.status === 'In Shop').length,
        };
        new Chart(ctxStatus, {
            type: 'bar',
            data: {
                labels: ['Available', 'On Trip', 'In Shop'],
                datasets: [{
                    label: 'Count',
                    data: [counts['Available'], counts['On Trip'], counts['In Shop']],
                    backgroundColor: ['#10b981', '#3b82f6', '#ef4444'],
                    borderRadius: 8
                }]
            },
            options: { scales: { y: { beginAtZero: true } }, plugins: { legend: { display: false } } }
        });
    }
}

// --- LOGIC FUNCTIONS ---

function handleDispatch(e) {
    e.preventDefault();
    const vId = document.getElementById('dispatch-vehicle').value;
    const dId = document.getElementById('dispatch-driver').value;
    const weight = parseInt(document.getElementById('dispatch-weight').value);
    const errorEl = document.getElementById('dispatch-error');

    const vehicle = AppState.vehicles.find(v => v.id === vId);
    const driver = AppState.drivers.find(d => d.id === dId);

    if (weight > vehicle.capacity) {
        errorEl.innerText = `❌ Error: Cargo (${weight}kg) exceeds vehicle capacity (${vehicle.capacity}kg).`;
        return;
    }

    if (isExpired(driver.expiry)) {
        errorEl.innerText = `❌ Error: Driver license is expired. Cannot assign.`;
        return;
    }

    AppState.trips.push({
        id: 'T-' + (1000 + AppState.trips.length + 1),
        vehicleId: vId,
        driverId: dId,
        weight: weight,
        status: 'Dispatched',
        ts: Date.now()
    });

    vehicle.status = 'On Trip';
    driver.status = 'On Trip';

    alert('✅ Trip Dispatched Successfully!');
    navigateTo('dashboard');
}

function toggleVehicleService(id) {
    const v = AppState.vehicles.find(v => v.id === id);
    v.status = v.status === 'Retired' ? 'Available' : 'Retired';
    renderPage('vehicles');
}

function completeMaintenance(id) {
    const v = AppState.vehicles.find(v => v.id === id);
    if (v) {
        v.status = 'Available';
        renderPage(AppState.currentPage);
        alert(`✅ ${v.name} is now Ready for Service!`);
    }
}

function deleteVehicle(id) {
    const v = AppState.vehicles.find(v => v.id === id);
    if (v.status === 'On Trip') {
        alert('❌ Cannot delete a vehicle while it is "On Trip".');
        return;
    }
    if (confirm(`Delete ${v.name} (${v.id})?`)) {
        AppState.vehicles = AppState.vehicles.filter(v => v.id !== id);
        renderPage('vehicles');
    }
}

function cancelTrip(tripId) {
    if (confirm(`Cancel Trip ${tripId}?`)) {
        const trip = AppState.trips.find(t => t.id === tripId);
        trip.status = 'Cancelled';
        const v = AppState.vehicles.find(v => v.id === trip.vehicleId);
        if (v) v.status = 'Available';
        const d = AppState.drivers.find(d => d.id === trip.driverId);
        if (d) d.status = 'Available';
        renderPage(AppState.currentPage);
        alert('❌ Trip Cancelled.');
    }
}

function openVehicleModal() {
    const head = "Register New Asset";
    const body = `
        <form id="vehicle-form">
            <div class="form-group"><label>Name</label><input type="text" id="v-name" required></div>
            <div class="form-group"><label>Model</label><input type="text" id="v-model" required></div>
            <div class="form-group"><label>Plate</label><input type="text" id="v-plate" required></div>
            <div class="form-group"><label>Capacity (kg)</label><input type="number" id="v-capacity" required></div>
            <button type="submit" class="btn btn-primary w-full">Register</button>
        </form>
    `;
    showModal(head, body);
    document.getElementById('vehicle-form').addEventListener('submit', (e) => {
        e.preventDefault();
        AppState.vehicles.push({
            id: 'V-00' + (AppState.vehicles.length + 1),
            name: document.getElementById('v-name').value,
            model: document.getElementById('v-model').value,
            plate: document.getElementById('v-plate').value,
            capacity: parseInt(document.getElementById('v-capacity').value),
            odometer: 0,
            status: 'Available'
        });
        closeModal();
        renderPage('vehicles');
    });
}

function openMaintModal() {
    const head = "Log Maintenance Service";
    const body = `
        <form id="maint-form">
            <div class="form-group">
                <label>Vehicle</label>
                <select id="maint-vehicle" required>
                    ${AppState.vehicles.map(v => `<option value="${v.id}">${v.name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group"><label>Cost</label><input type="number" id="maint-cost" required></div>
            <div class="form-group"><label>Description</label><input type="text" id="maint-desc" required></div>
            <button type="submit" class="btn btn-primary w-full">Save Log & Shop Vehicle</button>
        </form>
    `;
    showModal(head, body);
    document.getElementById('maint-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const vId = document.getElementById('maint-vehicle').value;
        AppState.logs.push({
            id: 'L-' + (AppState.logs.length + 1),
            vehicleId: vId,
            type: 'Maintenance',
            description: document.getElementById('maint-desc').value,
            cost: parseInt(document.getElementById('maint-cost').value),
            date: new Date().toISOString().split('T')[0]
        });
        AppState.vehicles.find(v => v.id === vId).status = 'In Shop';
        closeModal();
        navigateTo('maintenance');
    });
}

function openCompleteTripModal(tripId) {
    const trip = AppState.trips.find(t => t.id === tripId);
    const vehicle = AppState.vehicles.find(v => v.id === trip.vehicleId);
    const head = "Complete Trip: " + tripId;
    const body = `
        <form id="complete-trip-form">
            <div class="form-group"><label>New Odometer (Current: ${vehicle.odometer})</label><input type="number" id="new-odometer" value="${vehicle.odometer + 100}" required></div>
            <button type="submit" class="btn btn-primary w-full">Finalize</button>
        </form>
    `;
    showModal(head, body);
    document.getElementById('complete-trip-form').addEventListener('submit', (e) => {
        e.preventDefault();
        trip.status = 'Completed';
        vehicle.status = 'Available';
        vehicle.odometer = parseInt(document.getElementById('new-odometer').value);
        AppState.drivers.find(d => d.id === trip.driverId).status = 'Available';
        closeModal();
        renderPage(AppState.currentPage);
    });
}

function openFuelModal() {
    const head = "Log Fuel Purchase";
    const body = `
        <form id="fuel-form">
            <div class="form-group">
                <label>Vehicle</label>
                <select id="fuel-vehicle" required>
                    ${AppState.vehicles.map(v => `<option value="${v.id}">${v.name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group"><label>Liters</label><input type="number" id="fuel-amount" step="0.01" required></div>
            <div class="form-group"><label>Cost</label><input type="number" id="fuel-cost" step="0.01" required></div>
            <button type="submit" class="btn btn-primary w-full">Save Fuel Log</button>
        </form>
    `;
    showModal(head, body);
    document.getElementById('fuel-form').addEventListener('submit', (e) => {
        e.preventDefault();
        AppState.logs.push({
            id: 'L-' + (AppState.logs.length + 1),
            vehicleId: document.getElementById('fuel-vehicle').value,
            type: 'Fuel',
            cost: parseFloat(document.getElementById('fuel-cost').value),
            liters: parseFloat(document.getElementById('fuel-amount').value),
            date: new Date().toISOString().split('T')[0]
        });
        closeModal();
        renderPage('expenses');
    });
}

function openDriverModal() {
    const head = "Register New Driver";
    const body = `
        <form id="driver-form">
            <div class="form-group"><label>Name</label><input type="text" id="d-name" required></div>
            <div class="form-group"><label>License</label><input type="text" id="d-license" required></div>
            <div class="form-group"><label>Expiry</label><input type="date" id="d-expiry" required></div>
            <button type="submit" class="btn btn-primary w-full">Register</button>
        </form>
    `;
    showModal(head, body);
    document.getElementById('driver-form').addEventListener('submit', (e) => {
        e.preventDefault();
        AppState.drivers.push({
            id: 'D-00' + (AppState.drivers.length + 1),
            name: document.getElementById('d-name').value,
            license: document.getElementById('d-license').value,
            expiry: document.getElementById('d-expiry').value,
            status: 'Available',
            safetyScore: 100
        });
        closeModal();
        renderPage('drivers');
    });
}

function toggleDriverStatus(id) {
    const d = AppState.drivers.find(d => d.id === id);
    if (d.status !== 'On Trip') {
        d.status = d.status === 'Available' ? 'Off Duty' : 'Available';
        renderPage('drivers');
    }
}

// --- UTILS ---
function isExpired(dateStr) { return new Date(dateStr) < new Date(); }
function getStatusColor(status) {
    const colors = { 'Available': 'success', 'On Trip': 'info', 'In Shop': 'danger', 'Retired': 'warning', 'Off Duty': 'warning' };
    return colors[status] || 'info';
}
function showModal(title, body) {
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-body').innerHTML = body;
    document.getElementById('modal-container').classList.remove('hidden');
}
function closeModal() { document.getElementById('modal-container').classList.add('hidden'); }

function resetSystem() {
    if (confirm("🚨 WARNING: This will ERASE everything! All trips, vehicles, drivers, and logs will be permanently deleted. Proceed?")) {
        AppState = getInitialState(true); // Hard Reset (Zero Data)
        AppState.user = { role: 'Admin', name: 'Alex Manager' };
        navigateTo('dashboard');
        alert("🔄 System Reset. All data has been wiped to zero.");
    }
}
