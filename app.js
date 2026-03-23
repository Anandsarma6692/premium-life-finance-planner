document.addEventListener('DOMContentLoaded', () => {
    // === TAB SWITCHING ===
    const tabBtns = document.querySelectorAll('.tab-btn');
    const views = document.querySelectorAll('.view');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            views.forEach(v => v.classList.remove('active'));

            btn.classList.add('active');
            const targetView = document.getElementById(btn.dataset.tab);
            if (targetView) targetView.classList.add('active');
        });
    });

    // === GENERATE DAILY TRACKING ROWS ===
    const trackingTbody = document.getElementById('daily-tracking-rows');
    if (trackingTbody) {
        for (let i = 0; i < 6; i++) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input type="text" class="input-inline" id="dt_time_${i}"></td>
                <td><input type="text" class="input-inline" id="dt_task_${i}"></td>
                <td><input type="text" class="input-inline" id="dt_chk_${i}"></td>
                <td><input type="text" class="input-inline" id="dt_del_${i}"></td>
            `;
            trackingTbody.appendChild(tr);
        }
    }

    // === ASSIGN IDs TO UNNAMED INPUTS ===
    document.querySelectorAll('input').forEach((input, index) => {
        if (!input.id) {
            input.id = 'auto_input_' + index;
        }
    });

    // === DATA LOAD AND SAVE ===
    const STORAGE_KEY = 'premiumPlannerData';
    let appData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

    const saveState = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    };

    // Load saved data into inputs
    document.querySelectorAll('input').forEach(input => {
        if (appData[input.id] !== undefined) {
            if (input.type === 'checkbox') {
                input.checked = appData[input.id];
            } else {
                input.value = appData[input.id];
            }
        }

        // Attach event listeners to save changes automatically
        input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', (e) => {
            appData[e.target.id] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
            saveState();
            calculateDerived();
        });
    });

    // === HISTORY & EXPORT ===
    const HISTORY_KEY = 'premiumPlannerHistory';
    let appHistory = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

    const btnSaveLog = document.getElementById('btn-save-log');
    if (btnSaveLog) {
        btnSaveLog.addEventListener('click', () => {
            const timestamp = new Date().toISOString();
            const snapshot = { timestamp, ...appData };
            appHistory.push(snapshot);
            localStorage.setItem(HISTORY_KEY, JSON.stringify(appHistory));
            
            // Visual feedback
            const originalText = btnSaveLog.innerText;
            btnSaveLog.innerText = "Saved!";
            setTimeout(() => { btnSaveLog.innerText = originalText; }, 2000);
        });
    }

    const btnExportCsv = document.getElementById('btn-export-csv');
    if (btnExportCsv) {
        btnExportCsv.addEventListener('click', () => {
            if (appHistory.length === 0) {
                alert("No history to export yet. Save a day's snapshot first!");
                return;
            }

            // Extract all unique keys across all history objects to serve as headers (except timestamp which is first)
            const keySet = new Set();
            appHistory.forEach(record => {
                Object.keys(record).forEach(k => {
                    if (k !== 'timestamp') keySet.add(k);
                });
            });
            const headers = ['timestamp', ...Array.from(keySet)];

            const csvRows = [];
            csvRows.push(headers.join(',')); // Header row

            appHistory.forEach(record => {
                const row = headers.map(header => {
                    let val = record[header];
                    if (val === undefined || val === null) val = '';
                    
                    val = String(val);
                    // Escape quotes and wrap in quotes if there's a comma
                    let valStr = val.replace(/"/g, '""');
                    if (valStr.includes(',') || valStr.includes('\n') || valStr.includes('"')) {
                        valStr = `"${valStr}"`;
                    }
                    return valStr;
                });
                csvRows.push(row.join(','));
            });

            const csvString = csvRows.join('\n');
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `planner_history_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    // === CALCULATIONS ===
    const calculateDerived = () => {
        // 1. Habit Score
        const habitChecks = document.querySelectorAll('.habit-check');
        if (habitChecks.length > 0) {
            let checkedCount = 0;
            habitChecks.forEach(chk => { if (chk.checked) checkedCount++; });
            const ht = document.getElementById('habit-total');
            if(ht) ht.innerText = checkedCount;
        }

        // 2. Financial Gap
        const targetInc = parseFloat(document.getElementById('f_target_inc')?.value) || 0;
        const currentInc = parseFloat(document.getElementById('f_current_inc')?.value) || 0;
        const gapField = document.getElementById('f_gap_inc');
        if (gapField) {
            gapField.value = targetInc > 0 ? (targetInc - currentInc).toFixed(2) : '';
        }

        // 3. Weekly System Avg Score
        const w_dw = parseFloat(document.getElementById('w_dw')?.value) || 0;
        const w_wo = parseFloat(document.getElementById('w_wo')?.value) || 0;
        const w_cr = parseFloat(document.getElementById('w_cr')?.value) || 0;
        const w_te = parseFloat(document.getElementById('w_te')?.value) || 0;
        const w_avg = document.getElementById('w_avg');
        if (w_avg) {
            const total = w_dw + w_wo + w_cr + w_te;
            // 40 max points. Score / 8 -> 40 / 5 = 8
            w_avg.value = (total / 5).toFixed(1);
        }
    };

    // Run calculations once on load
    calculateDerived();
});
