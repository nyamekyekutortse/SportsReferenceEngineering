/**
 * Head-to-Head Matrix Processor
 * Transforms JSON matchup data into multi-layered matrices with net differentials.
 */

// DOM Elements
const fileUpload = document.getElementById('file-upload');
const sampleSelect = document.getElementById('sample-select');
const showWins = document.getElementById('show-wins');
const showLosses = document.getElementById('show-losses');
const processBtn = document.getElementById('process-btn');
const metricsSection = document.getElementById('metrics-section');
const outputSection = document.getElementById('output-section');
const tableContainer = document.getElementById('table-container');

const metricTeams = document.getElementById('metric-teams');
const metricMatchups = document.getElementById('metric-matchups');
const metricTime = document.getElementById('metric-time');
const metricTables = document.getElementById('metric-tables');

const prevTableBtn = document.getElementById('prev-table');
const nextTableBtn = document.getElementById('next-table');
const currentTableName = document.getElementById('current-table-name');
const currentTableNum = document.getElementById('current-table-num');
const totalTablesSpan = document.getElementById('total-tables');

// State
let currentData = null;
let generatedTables = [];
let currentTableIndex = 0;

// Load sample datasets from manifest on page load
async function loadSampleManifest() {
    try {
        const response = await fetch('data/manifest.json');
        const samples = await response.json();
        
        samples.forEach(sample => {
            const option = document.createElement('option');
            option.value = sample.file;
            option.textContent = sample.label;
            sampleSelect.appendChild(option);
        });
    } catch (e) {
        console.warn('Could not load sample manifest');
    }
}

loadSampleManifest();

/**
 * Step 0: Preparation - Extract teams, sort alphabetically, initialize output based on user prefs
 * Steps 1-2: Single-pass calculation of Win, Loss, and Augmented (net) layers
 */
function processMatchupData(data, includeWinTable, includeLossTable) {
    const startTime = performance.now();
    
    const teams = Object.keys(data).sort();
    const teamCount = teams.length;
    const matchupCount = teamCount * (teamCount - 1);
    
    const outputMatrix = {
        augmented: [],
        wins: includeWinTable ? [] : null,
        losses: includeLossTable ? [] : null
    };
    
    for (let i = 0; i < teams.length; i++) {
        const rowTeam = teams[i];
        const augmentedRow = { team: rowTeam, matchups: [] };
        const winsRow = includeWinTable ? { team: rowTeam, matchups: [] } : null;
        const lossesRow = includeLossTable ? { team: rowTeam, matchups: [] } : null;
        
        for (let j = 0; j < teams.length; j++) {
            const colTeam = teams[j];
            
            // Self-matchup check
            if (rowTeam === colTeam) {
                augmentedRow.matchups.push({ opponent: colTeam, value: 'X', isSelf: true });
                if (winsRow) winsRow.matchups.push({ opponent: colTeam, value: 'X', isSelf: true });
                if (lossesRow) lossesRow.matchups.push({ opponent: colTeam, value: 'X', isSelf: true });
                continue;
            }
            
            const matchup = data[rowTeam] && data[rowTeam][colTeam];
            const wins = matchup ? matchup.W : 0;
            const losses = matchup ? matchup.L : 0;
            
            if (winsRow) {
                winsRow.matchups.push({ opponent: colTeam, value: wins, isSelf: false });
            }
            
            if (lossesRow) {
                lossesRow.matchups.push({ opponent: colTeam, value: losses, isSelf: false });
            }
            
            const net = wins - losses;
            augmentedRow.matchups.push({ 
                opponent: colTeam, 
                value: net,
                wins: wins,
                losses: losses,
                display: `${wins}-${losses}`,
                isSelf: false 
            });
        }
        
        outputMatrix.augmented.push(augmentedRow);
        if (winsRow) outputMatrix.wins.push(winsRow);
        if (lossesRow) outputMatrix.losses.push(lossesRow);
    }
    
    const endTime = performance.now();
    
    return {
        teams: teams,
        matrices: outputMatrix,
        metrics: {
            teamCount: teamCount,
            matchupCount: matchupCount,
            processingTime: (endTime - startTime).toFixed(2)
        }
    };
}

// Step 3: Render table HTML from processed matrix
function renderTable(matrix, teams, tableType) {
    const table = document.createElement('table');
    
    // Header row - team abbreviations across top
    const headerRow = document.createElement('tr');
    const cornerCell = document.createElement('th');
    cornerCell.textContent = 'Tm';
    headerRow.appendChild(cornerCell);
    
    teams.forEach(team => {
        const th = document.createElement('th');
        th.textContent = team;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);
    
    matrix.forEach(row => {
        const tr = document.createElement('tr');
        
        const rowHeader = document.createElement('th');
        rowHeader.textContent = row.team;
        tr.appendChild(rowHeader);
        
        row.matchups.forEach(matchup => {
            const td = document.createElement('td');
            
            if (matchup.isSelf) {
                td.textContent = '--';
                td.classList.add('self-matchup');
            } else if (tableType === 'augmented') {
                // Net differential with sign
                const netSign = matchup.value > 0 ? '+' : '';
                td.textContent = `${netSign}${matchup.value}`;
                if (matchup.value > 0) td.classList.add('positive');
                else if (matchup.value < 0) td.classList.add('negative');
            } else {
                // Wins or Losses table - just the number
                td.textContent = matchup.value;
            }
            
            tr.appendChild(td);
        });
        
        table.appendChild(tr);
    });
    
    // Footer row - repeat headers like Sports Reference
    const footerRow = document.createElement('tr');
    const footerCorner = document.createElement('th');
    footerCorner.textContent = 'Tm';
    footerRow.appendChild(footerCorner);
    
    teams.forEach(team => {
        const th = document.createElement('th');
        th.textContent = team;
        footerRow.appendChild(th);
    });
    table.appendChild(footerRow);
    
    return table;
}

function displayResults(result, includeWins, includeLosses) {
    metricTeams.textContent = result.metrics.teamCount;
    metricMatchups.textContent = result.metrics.matchupCount;
    metricTime.textContent = result.metrics.processingTime + 'ms';
    
    generatedTables = [];
    
    generatedTables.push({
        name: 'Augmented Table (Net Differential)',
        type: 'augmented',
        data: result.matrices.augmented
    });
    
    if (includeWins && result.matrices.wins) {
        generatedTables.push({
            name: 'Wins Table',
            type: 'wins',
            data: result.matrices.wins
        });
    }
    
    if (includeLosses && result.matrices.losses) {
        generatedTables.push({
            name: 'Losses Table',
            type: 'losses',
            data: result.matrices.losses
        });
    }
    
    metricTables.textContent = generatedTables.length;
    totalTablesSpan.textContent = generatedTables.length;
    
    currentTableIndex = 0;
    showTable(currentTableIndex, result.teams);
    updateNavigation();
    
    metricsSection.style.display = 'block';
    outputSection.style.display = 'flex';
}

function showTable(index, teams) {
    const tableData = generatedTables[index];
    tableContainer.innerHTML = '';
    
    const table = renderTable(tableData.data, teams, tableData.type);
    tableContainer.appendChild(table);
    
    currentTableName.textContent = tableData.name;
    currentTableNum.textContent = index + 1;
}

function updateNavigation() {
    prevTableBtn.disabled = currentTableIndex === 0;
    nextTableBtn.disabled = currentTableIndex === generatedTables.length - 1;
}

// Event Listeners
processBtn.addEventListener('click', async () => {
    let data = null;
    
    if (fileUpload.files.length > 0) {
        const file = fileUpload.files[0];
        const text = await file.text();
        try {
            data = JSON.parse(text);
        } catch (e) {
            alert('Invalid JSON file');
            return;
        }
    } else if (sampleSelect.value) {
        try {
            const response = await fetch(`data/${sampleSelect.value}`);
            data = await response.json();
        } catch (e) {
            alert('Failed to load sample data');
            return;
        }
    } else {
        alert('Please upload a JSON file or select a sample dataset');
        return;
    }
    
    currentData = data;
    
    const includeWins = showWins.checked;
    const includeLosses = showLosses.checked;
    
    const result = processMatchupData(data, includeWins, includeLosses);
    displayResults(result, includeWins, includeLosses);
});

prevTableBtn.addEventListener('click', () => {
    if (currentTableIndex > 0) {
        currentTableIndex--;
        const teams = Object.keys(currentData).sort();
        showTable(currentTableIndex, teams);
        updateNavigation();
    }
});

nextTableBtn.addEventListener('click', () => {
    if (currentTableIndex < generatedTables.length - 1) {
        currentTableIndex++;
        const teams = Object.keys(currentData).sort();
        showTable(currentTableIndex, teams);
        updateNavigation();
    }
});

fileUpload.addEventListener('change', () => {
    if (fileUpload.files.length > 0) {
        sampleSelect.value = '';
    }
});

sampleSelect.addEventListener('change', () => {
    if (sampleSelect.value) {
        fileUpload.value = '';
    }
});
