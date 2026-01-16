/**
 * QFD House of Quality - JavaScript Application
 * 품질기능전개 도구 v1.1
 * - 동적 경쟁사 관리
 * - 실시간 HoQ 업데이트
 */

// Global State
let vocData = [];
let techData = [];
let relationshipMatrix = [];
let roofMatrix = [];
let competitiveData = {};
let absoluteWeights = [];
let hoqGenerated = false;

// Competitor Management
let competitors = [
    { id: 'ours', name: '자사', isOurs: true },
    { id: 'comp_0', name: '경쟁사 A', isOurs: false }
];
let competitorCounter = 1;

// Color palette for competitors
const competitorColors = [
    'ours',      // 자사 (green)
    'comp-a',    // 경쟁사 1 (orange)
    'comp-b',    // 경쟁사 2 (purple)
    'comp-c',    // 경쟁사 3 (blue)
    'comp-d',    // 경쟁사 4 (pink)
    'comp-e'     // 경쟁사 5 (cyan)
];

// Current Modal Context
let currentCell = null;
let currentRoofCell = null;
let currentCompCell = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Set default date
    document.getElementById('project-date').valueAsDate = new Date();

    // Initialize competitive data for default competitors
    initializeCompetitiveData();
});

// ==================== Competitor Management ====================

function addCompetitor() {
    const list = document.getElementById('competitor-list');
    const compId = `comp_${competitorCounter++}`;
    const compNum = list.querySelectorAll('.competitor-item').length + 1;

    // Add to competitors array
    competitors.push({ id: compId, name: `경쟁사 ${String.fromCharCode(64 + compNum)}`, isOurs: false });

    // Create DOM element
    const div = document.createElement('div');
    div.className = 'competitor-item';
    div.dataset.id = compId;
    div.innerHTML = `
        <label>경쟁사 ${compNum}:</label>
        <input type="text" class="competitor-name" data-id="${compId}"
               placeholder="경쟁사명" value="경쟁사 ${String.fromCharCode(64 + compNum)}"
               oninput="onCompetitorNameChange()">
        <button class="btn-remove-comp" onclick="removeCompetitor('${compId}')">✕</button>
    `;
    list.appendChild(div);

    // Initialize competitive data for new competitor
    competitiveData[compId] = new Array(vocData.length).fill(3);

    // Update HoQ if already generated
    if (hoqGenerated) {
        rebuildHoQTable();
    }

    updateCompetitorLabels();
}

function removeCompetitor(compId) {
    const list = document.getElementById('competitor-list');
    const items = list.querySelectorAll('.competitor-item');

    if (items.length <= 1) {
        alert('최소 1개의 경쟁사가 필요합니다.');
        return;
    }

    // Remove from DOM
    const item = list.querySelector(`.competitor-item[data-id="${compId}"]`);
    if (item) {
        item.remove();
    }

    // Remove from competitors array
    competitors = competitors.filter(c => c.id !== compId);

    // Remove from competitive data
    delete competitiveData[compId];

    // Update HoQ if already generated
    if (hoqGenerated) {
        rebuildHoQTable();
    }

    updateCompetitorLabels();
}

function updateCompetitorLabels() {
    const list = document.getElementById('competitor-list');
    const items = list.querySelectorAll('.competitor-item');

    items.forEach((item, index) => {
        const label = item.querySelector('label');
        if (label) {
            label.textContent = `경쟁사 ${index + 1}:`;
        }
    });
}

function onCompetitorNameChange() {
    // Update competitors array with new names
    document.querySelectorAll('.competitor-name').forEach(input => {
        const compId = input.dataset.id;
        const comp = competitors.find(c => c.id === compId);
        if (comp) {
            comp.name = input.value || (comp.isOurs ? '자사' : '경쟁사');
        }
    });

    // Update HoQ if already generated
    if (hoqGenerated) {
        rebuildHoQTable();
    }
}

function getCompetitorName(compId) {
    const input = document.querySelector(`.competitor-name[data-id="${compId}"]`);
    if (input) return input.value || (compId === 'ours' ? '자사' : '경쟁사');
    const comp = competitors.find(c => c.id === compId);
    return comp ? comp.name : '경쟁사';
}

function getCompetitorColor(index) {
    return competitorColors[index % competitorColors.length];
}

function initializeCompetitiveData() {
    competitors.forEach(comp => {
        if (!competitiveData[comp.id]) {
            competitiveData[comp.id] = [];
        }
    });
}

// ==================== VOC Row Management ====================

function addVocRow() {
    const tbody = document.getElementById('voc-tbody');
    const rowCount = tbody.querySelectorAll('tr').length;
    const newIndex = rowCount;

    const tr = document.createElement('tr');
    tr.dataset.index = newIndex;
    tr.innerHTML = `
        <td>${newIndex + 1}</td>
        <td><input type="text" class="voc-input" placeholder="예: 내구성이 좋아야 함"></td>
        <td>
            <select class="importance-select">
                <option value="1">1 - 낮음</option>
                <option value="2">2</option>
                <option value="3" selected>3 - 보통</option>
                <option value="4">4</option>
                <option value="5">5 - 높음</option>
            </select>
        </td>
        <td><button class="btn-remove" onclick="removeVocRow(this)">✕</button></td>
    `;

    tbody.appendChild(tr);
    updateRowNumbers('voc-tbody');
}

function removeVocRow(btn) {
    const tbody = document.getElementById('voc-tbody');
    const rows = tbody.querySelectorAll('tr');

    if (rows.length > 1) {
        btn.closest('tr').remove();
        updateRowNumbers('voc-tbody');
    } else {
        alert('최소 1개의 요구사항이 필요합니다.');
    }
}

// ==================== Tech Row Management ====================

function addTechRow() {
    const tbody = document.getElementById('tech-tbody');
    const rowCount = tbody.querySelectorAll('tr').length;
    const newIndex = rowCount;

    const tr = document.createElement('tr');
    tr.dataset.index = newIndex;
    tr.innerHTML = `
        <td>${newIndex + 1}</td>
        <td><input type="text" class="tech-input" placeholder="예: 내구 수명"></td>
        <td><input type="text" class="unit-input" placeholder="cycles"></td>
        <td><input type="text" class="target-input" placeholder="> 10000"></td>
        <td>
            <select class="direction-select">
                <option value="↑">↑ 높을수록</option>
                <option value="↓">↓ 낮을수록</option>
                <option value="○" selected>○ 목표값</option>
            </select>
        </td>
        <td><button class="btn-remove" onclick="removeTechRow(this)">✕</button></td>
    `;

    tbody.appendChild(tr);
    updateRowNumbers('tech-tbody');
}

function removeTechRow(btn) {
    const tbody = document.getElementById('tech-tbody');
    const rows = tbody.querySelectorAll('tr');

    if (rows.length > 1) {
        btn.closest('tr').remove();
        updateRowNumbers('tech-tbody');
    } else {
        alert('최소 1개의 기술 특성이 필요합니다.');
    }
}

function updateRowNumbers(tbodyId) {
    const tbody = document.getElementById(tbodyId);
    const rows = tbody.querySelectorAll('tr');
    rows.forEach((row, index) => {
        row.dataset.index = index;
        row.querySelector('td:first-child').textContent = index + 1;
    });
}

// ==================== Data Collection ====================

function collectVocData() {
    const rows = document.querySelectorAll('#voc-tbody tr');
    vocData = [];

    rows.forEach((row, index) => {
        const text = row.querySelector('.voc-input').value.trim();
        const importance = parseInt(row.querySelector('.importance-select').value);

        if (text) {
            vocData.push({
                id: index,
                text: text,
                importance: importance
            });
        }
    });

    return vocData;
}

function collectTechData() {
    const rows = document.querySelectorAll('#tech-tbody tr');
    techData = [];

    rows.forEach((row, index) => {
        const text = row.querySelector('.tech-input').value.trim();
        const unit = row.querySelector('.unit-input').value.trim();
        const target = row.querySelector('.target-input').value.trim();
        const direction = row.querySelector('.direction-select').value;

        if (text) {
            techData.push({
                id: index,
                text: text,
                unit: unit,
                target: target,
                direction: direction
            });
        }
    });

    return techData;
}

// ==================== Generate House of Quality ====================

function generateHoQ() {
    collectVocData();
    collectTechData();

    if (vocData.length === 0) {
        alert('고객 요구사항을 최소 1개 이상 입력해주세요.');
        return;
    }

    if (techData.length === 0) {
        alert('기술 특성을 최소 1개 이상 입력해주세요.');
        return;
    }

    showLoading(true);

    setTimeout(() => {
        // Initialize matrices
        initializeMatrices();

        // Build HoQ HTML
        buildHoQTable();

        // Mark as generated
        hoqGenerated = true;

        // Show sections
        document.getElementById('hoq-section').style.display = 'block';
        document.getElementById('results-section').style.display = 'block';

        // Scroll to HoQ
        document.getElementById('hoq-section').scrollIntoView({ behavior: 'smooth' });

        showLoading(false);
    }, 300);
}

function rebuildHoQTable() {
    if (!hoqGenerated) return;

    collectVocData();
    collectTechData();
    initializeMatrices();
    buildHoQTable();
}

// Store previous data with text keys for preservation across rebuilds
let prevVocData = [];
let prevTechData = [];
let prevRelationshipMap = {}; // key: "vocText|techText" -> value
let prevRoofMap = {}; // key: "tech1Text|tech2Text" -> value
let prevCompetitiveMap = {}; // key: "compId|vocText" -> value

function saveCurrentData() {
    // Save current VOC and Tech data
    prevVocData = vocData.map(v => v.text);
    prevTechData = techData.map(t => t.text);

    // Save relationship matrix with text keys
    prevRelationshipMap = {};
    vocData.forEach((voc, i) => {
        techData.forEach((tech, j) => {
            if (relationshipMatrix[i] && relationshipMatrix[i][j] !== undefined && relationshipMatrix[i][j] !== 0) {
                prevRelationshipMap[`${voc.text}|${tech.text}`] = relationshipMatrix[i][j];
            }
        });
    });

    // Save roof matrix with text keys
    prevRoofMap = {};
    techData.forEach((tech1, i) => {
        techData.forEach((tech2, j) => {
            if (j > i && roofMatrix[i] && roofMatrix[i][j] && roofMatrix[i][j] !== '') {
                prevRoofMap[`${tech1.text}|${tech2.text}`] = roofMatrix[i][j];
            }
        });
    });

    // Save competitive data with text keys
    prevCompetitiveMap = {};
    Object.keys(competitiveData).forEach(compId => {
        vocData.forEach((voc, i) => {
            if (competitiveData[compId] && competitiveData[compId][i] !== undefined) {
                prevCompetitiveMap[`${compId}|${voc.text}`] = competitiveData[compId][i];
            }
        });
    });
}

function initializeMatrices() {
    // Save current data before reinitializing (only if HoQ was already generated)
    if (hoqGenerated) {
        saveCurrentData();
    }

    // Initialize relationship matrix (VOC x Tech) - preserve existing data by text matching
    relationshipMatrix = [];
    for (let i = 0; i < vocData.length; i++) {
        relationshipMatrix[i] = [];
        for (let j = 0; j < techData.length; j++) {
            const key = `${vocData[i].text}|${techData[j].text}`;
            if (prevRelationshipMap[key] !== undefined) {
                relationshipMatrix[i][j] = prevRelationshipMap[key];
            } else {
                relationshipMatrix[i][j] = 0;
            }
        }
    }

    // Initialize roof matrix (Tech x Tech - upper triangular) - preserve existing data
    roofMatrix = [];
    for (let i = 0; i < techData.length; i++) {
        roofMatrix[i] = [];
        for (let j = 0; j < techData.length; j++) {
            if (j > i) {
                const key = `${techData[i].text}|${techData[j].text}`;
                if (prevRoofMap[key] !== undefined) {
                    roofMatrix[i][j] = prevRoofMap[key];
                } else {
                    roofMatrix[i][j] = '';
                }
            } else {
                roofMatrix[i][j] = '';
            }
        }
    }

    // Initialize competitive data for all competitors - preserve existing data
    competitors.forEach(comp => {
        competitiveData[comp.id] = [];
        for (let i = 0; i < vocData.length; i++) {
            const key = `${comp.id}|${vocData[i].text}`;
            if (prevCompetitiveMap[key] !== undefined) {
                competitiveData[comp.id][i] = prevCompetitiveMap[key];
            } else {
                competitiveData[comp.id][i] = 3;
            }
        }
    });

    // Initialize absolute weights
    absoluteWeights = new Array(techData.length).fill(0);
}

function buildHoQTable() {
    const container = document.getElementById('hoq-container');

    let html = '';

    // Build Roof (Correlation Matrix)
    html += buildRoofHTML();

    // Build Main HoQ Table
    html += '<table class="hoq-table">';

    // Header Row 1: Direction
    html += '<thead>';
    html += '<tr>';
    html += '<th colspan="2" rowspan="2">고객 요구사항</th>';
    html += '<th rowspan="2">중요도</th>';

    techData.forEach(tech => {
        html += `<th class="tech-header" title="${tech.text}">
            <span class="direction-arrow">${tech.direction}</span>
        </th>`;
    });

    html += `<th colspan="${competitors.length}">경쟁 비교</th>`;
    html += '</tr>';

    // Header Row 2: Tech Names + Competitor Names
    html += '<tr>';
    techData.forEach(tech => {
        html += `<th class="tech-header" title="${tech.text}">${truncateText(tech.text, 15)}</th>`;
    });

    competitors.forEach(comp => {
        html += `<th style="font-size: 0.75rem;">${getCompetitorName(comp.id)}</th>`;
    });
    html += '</tr>';
    html += '</thead>';

    // Body: VOC Rows
    html += '<tbody>';
    vocData.forEach((voc, i) => {
        html += '<tr>';
        html += `<td style="width: 30px;">${i + 1}</td>`;
        html += `<td class="row-header">${voc.text}</td>`;
        html += `<td class="importance-cell">${voc.importance}</td>`;

        // Relationship cells
        techData.forEach((tech, j) => {
            const value = relationshipMatrix[i][j];
            const symbol = getRelationshipSymbol(value);
            const cellClass = getRelationshipClass(value);
            html += `<td class="rel-cell ${cellClass}"
                        data-voc="${i}"
                        data-tech="${j}"
                        onclick="openRelationshipModal(${i}, ${j})">${symbol}</td>`;
        });

        // Competitive cells for each competitor
        competitors.forEach((comp, compIndex) => {
            const score = competitiveData[comp.id] ? competitiveData[comp.id][i] || 3 : 3;
            const colorClass = getCompetitorColor(compIndex);
            html += `<td class="comp-cell" data-voc="${i}" data-company="${comp.id}"
                        onclick="openCompetitiveModal(${i}, '${comp.id}')">
                ${renderCompBar(score, colorClass)}
            </td>`;
        });

        html += '</tr>';
    });

    // Target Row
    html += '<tr class="target-row">';
    html += '<td colspan="3" style="text-align: right; font-weight: 500;">목표값</td>';
    techData.forEach(tech => {
        html += `<td>${tech.target || '-'}</td>`;
    });
    html += `<td colspan="${competitors.length}"></td>`;
    html += '</tr>';

    // Unit Row
    html += '<tr class="target-row">';
    html += '<td colspan="3" style="text-align: right; font-weight: 500;">단위</td>';
    techData.forEach(tech => {
        html += `<td>${tech.unit || '-'}</td>`;
    });
    html += `<td colspan="${competitors.length}"></td>`;
    html += '</tr>';

    // Absolute Weight Row
    html += '<tr class="weight-row">';
    html += '<td colspan="3" style="text-align: right; font-weight: 500;">절대 중요도</td>';
    techData.forEach((tech, j) => {
        html += `<td id="abs-weight-${j}">0</td>`;
    });
    html += `<td colspan="${competitors.length}"></td>`;
    html += '</tr>';

    // Relative Weight Row
    html += '<tr class="weight-row">';
    html += '<td colspan="3" style="text-align: right; font-weight: 500;">상대 중요도 (%)</td>';
    techData.forEach((tech, j) => {
        html += `<td id="rel-weight-${j}">0%</td>`;
    });
    html += `<td colspan="${competitors.length}"></td>`;
    html += '</tr>';

    // Priority Rank Row
    html += '<tr class="weight-row">';
    html += '<td colspan="3" style="text-align: right; font-weight: 500;">우선순위</td>';
    techData.forEach((tech, j) => {
        html += `<td id="priority-${j}">-</td>`;
    });
    html += `<td colspan="${competitors.length}"></td>`;
    html += '</tr>';

    html += '</tbody>';
    html += '</table>';

    container.innerHTML = html;

    // Calculate initial weights
    calculateWeights();
}

function buildRoofHTML() {
    if (techData.length < 2) return '';

    let html = '<div class="roof-wrapper" style="display: flex; justify-content: center; margin-bottom: -1px;">';
    html += '<table class="roof-table">';

    // Build triangular roof
    for (let row = 0; row < techData.length - 1; row++) {
        html += '<tr>';

        // Empty cells before diagonal
        for (let col = 0; col < row; col++) {
            html += '<td style="border: none; background: transparent;"></td>';
        }

        // Correlation cells
        for (let col = row; col < techData.length - 1; col++) {
            const i = row;
            const j = col + 1;
            const value = roofMatrix[i] ? roofMatrix[i][j] || '' : '';
            const cellClass = getRoofClass(value);
            html += `<td class="${cellClass}"
                        data-tech1="${i}"
                        data-tech2="${j}"
                        onclick="openRoofModal(${i}, ${j})"
                        title="${techData[i].text} ↔ ${techData[j].text}">${value}</td>`;
        }

        html += '</tr>';
    }

    html += '</table>';
    html += '</div>';

    return html;
}

// ==================== Modal Functions ====================

function openRelationshipModal(vocIndex, techIndex) {
    currentCell = { voc: vocIndex, tech: techIndex };

    const modal = document.getElementById('relationship-modal');
    const desc = document.getElementById('modal-description');

    desc.innerHTML = `<strong>"${vocData[vocIndex].text}"</strong> 와<br>
                      <strong>"${techData[techIndex].text}"</strong> 의 관계를 선택하세요.`;

    modal.classList.add('active');
}

function setRelationship(value) {
    if (currentCell) {
        relationshipMatrix[currentCell.voc][currentCell.tech] = value;

        // Update cell display
        const cell = document.querySelector(
            `.rel-cell[data-voc="${currentCell.voc}"][data-tech="${currentCell.tech}"]`
        );
        if (cell) {
            cell.textContent = getRelationshipSymbol(value);
            cell.className = `rel-cell ${getRelationshipClass(value)}`;
        }

        calculateWeights();
    }

    closeModal();
}

function closeModal() {
    document.getElementById('relationship-modal').classList.remove('active');
    currentCell = null;
}

function openRoofModal(tech1, tech2) {
    currentRoofCell = { tech1: tech1, tech2: tech2 };

    const modal = document.getElementById('roof-modal');
    const desc = document.getElementById('roof-modal-description');

    desc.innerHTML = `<strong>"${techData[tech1].text}"</strong> 와<br>
                      <strong>"${techData[tech2].text}"</strong> 의 상관관계를 선택하세요.`;

    modal.classList.add('active');
}

function setRoofCorrelation(value) {
    if (currentRoofCell) {
        roofMatrix[currentRoofCell.tech1][currentRoofCell.tech2] = value;

        const cell = document.querySelector(
            `.roof-table td[data-tech1="${currentRoofCell.tech1}"][data-tech2="${currentRoofCell.tech2}"]`
        );
        if (cell) {
            cell.textContent = value;
            cell.className = getRoofClass(value);
        }
    }

    closeRoofModal();
}

function closeRoofModal() {
    document.getElementById('roof-modal').classList.remove('active');
    currentRoofCell = null;
}

function openCompetitiveModal(vocIndex, companyId) {
    currentCompCell = { voc: vocIndex, company: companyId };

    const modal = document.getElementById('competitive-modal');
    const desc = document.getElementById('competitive-modal-description');

    const companyName = getCompetitorName(companyId);

    desc.innerHTML = `<strong>${companyName}</strong>의<br>
                      "<strong>${vocData[vocIndex].text}</strong>" 만족도를 평가하세요.`;

    modal.classList.add('active');
}

function setCompetitiveScore(score) {
    if (currentCompCell) {
        if (!competitiveData[currentCompCell.company]) {
            competitiveData[currentCompCell.company] = [];
        }
        competitiveData[currentCompCell.company][currentCompCell.voc] = score;

        // Update cell display
        const cell = document.querySelector(
            `.comp-cell[data-voc="${currentCompCell.voc}"][data-company="${currentCompCell.company}"]`
        );
        if (cell) {
            const compIndex = competitors.findIndex(c => c.id === currentCompCell.company);
            const colorClass = getCompetitorColor(compIndex);
            cell.innerHTML = renderCompBar(score, colorClass);
        }

        updateCompetitionSummary();
    }

    closeCompetitiveModal();
}

function closeCompetitiveModal() {
    document.getElementById('competitive-modal').classList.remove('active');
    currentCompCell = null;
}

// ==================== Helper Functions ====================

function getRelationshipSymbol(value) {
    switch(value) {
        case 9: return '●';
        case 3: return '○';
        case 1: return '△';
        default: return '';
    }
}

function getRelationshipClass(value) {
    switch(value) {
        case 9: return 'strong';
        case 3: return 'medium';
        case 1: return 'weak';
        default: return '';
    }
}

function getRoofClass(value) {
    switch(value) {
        case '++': return 'roof-strong-pos';
        case '+': return 'roof-pos';
        case '-': return 'roof-neg';
        case '--': return 'roof-strong-neg';
        default: return '';
    }
}

function renderCompBar(score, colorClass) {
    let html = '<div class="comp-bar">';
    for (let i = 1; i <= 5; i++) {
        html += `<span class="comp-dot ${i <= score ? 'filled ' + colorClass : ''}"></span>`;
    }
    html += '</div>';
    return html;
}

function truncateText(text, maxLength) {
    if (text.length > maxLength) {
        return text.substring(0, maxLength) + '...';
    }
    return text;
}

// ==================== Calculate Weights ====================

function calculateWeights() {
    absoluteWeights = [];
    let totalWeight = 0;

    // Calculate absolute weights for each tech
    techData.forEach((tech, j) => {
        let weight = 0;
        vocData.forEach((voc, i) => {
            weight += voc.importance * relationshipMatrix[i][j];
        });
        absoluteWeights[j] = weight;
        totalWeight += weight;
    });

    // Create sorted indices for priority
    const sortedIndices = absoluteWeights
        .map((weight, index) => ({ weight, index }))
        .sort((a, b) => b.weight - a.weight);

    // Update display
    techData.forEach((tech, j) => {
        const absCell = document.getElementById(`abs-weight-${j}`);
        const relCell = document.getElementById(`rel-weight-${j}`);
        const priorityCell = document.getElementById(`priority-${j}`);

        if (absCell) absCell.textContent = absoluteWeights[j];

        const relWeight = totalWeight > 0 ?
            ((absoluteWeights[j] / totalWeight) * 100).toFixed(1) : 0;
        if (relCell) relCell.textContent = relWeight + '%';

        const rank = sortedIndices.findIndex(item => item.index === j) + 1;
        if (priorityCell) {
            priorityCell.textContent = absoluteWeights[j] > 0 ? rank : '-';

            if (rank <= 3 && absoluteWeights[j] > 0) {
                priorityCell.classList.add('high-priority');
            } else {
                priorityCell.classList.remove('high-priority');
            }
        }
    });

    // Update results section
    updateResults(totalWeight, sortedIndices);
}

function updateResults(totalWeight, sortedIndices) {
    // Update priority chart
    const chartContainer = document.getElementById('priority-chart');
    const maxWeight = Math.max(...absoluteWeights);

    let chartHtml = '';
    sortedIndices.forEach((item) => {
        if (item.weight > 0) {
            const height = (item.weight / maxWeight) * 150;
            chartHtml += `
                <div class="chart-bar" style="height: ${height}px;" title="${techData[item.index].text}: ${item.weight}">
                    <span class="chart-bar-value">${item.weight}</span>
                    <span class="chart-bar-label">${truncateText(techData[item.index].text, 8)}</span>
                </div>
            `;
        }
    });
    chartContainer.innerHTML = chartHtml;

    // Update priority table
    const tbody = document.getElementById('priority-tbody');
    let tableHtml = '';
    sortedIndices.forEach((item, rank) => {
        if (item.weight > 0) {
            const relWeight = ((item.weight / totalWeight) * 100).toFixed(1);
            tableHtml += `
                <tr>
                    <td>${rank + 1}</td>
                    <td>${techData[item.index].text}</td>
                    <td>${item.weight}</td>
                    <td>${relWeight}%</td>
                </tr>
            `;
        }
    });
    tbody.innerHTML = tableHtml || '<tr><td colspan="4">관계 매트릭스를 입력해주세요.</td></tr>';

    // Update competition summary
    updateCompetitionSummary();
}

function updateCompetitionSummary() {
    const container = document.getElementById('competition-summary');

    let html = '';

    competitors.forEach((comp, index) => {
        let total = 0;
        let weightTotal = 0;

        vocData.forEach((voc, i) => {
            const score = competitiveData[comp.id] ? competitiveData[comp.id][i] || 3 : 3;
            total += voc.importance * score;
            weightTotal += voc.importance;
        });

        const avg = weightTotal > 0 ? (total / weightTotal).toFixed(2) : 0;
        const colorClass = getCompetitorColor(index);

        html += `
            <div class="comp-summary-item">
                <span class="comp-name">${getCompetitorName(comp.id)}</span>
                <span class="comp-score ${colorClass}">${avg}</span>
            </div>
        `;
    });

    html += `
        <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.1); font-size: 0.85rem; color: #888;">
            * 가중 평균 점수 (중요도 반영)
        </div>
    `;

    container.innerHTML = html;
}

// ==================== Export Functions ====================

function exportToImage() {
    if (vocData.length === 0 || techData.length === 0) {
        alert('먼저 House of Quality를 생성해주세요.');
        return;
    }

    const projectName = document.getElementById('project-name').value || 'QFD 분석';
    const hoqContainer = document.getElementById('hoq-container');

    showLoading(true);

    // html2canvas options for better quality
    html2canvas(hoqContainer, {
        backgroundColor: '#1a1a2e',
        scale: 2,
        useCORS: true,
        logging: false
    }).then(canvas => {
        // Create download link
        const link = document.createElement('a');
        link.download = `HoQ_${projectName.replace(/[^a-zA-Z0-9가-힣]/g, '_')}_${formatDateForFilename()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();

        showLoading(false);
    }).catch(err => {
        console.error('이미지 생성 오류:', err);
        alert('이미지 생성 중 오류가 발생했습니다.');
        showLoading(false);
    });
}

function exportToExcel() {
    if (vocData.length === 0 || techData.length === 0) {
        alert('먼저 House of Quality를 생성해주세요.');
        return;
    }

    const projectName = document.getElementById('project-name').value || 'QFD 분석';
    const projectDate = document.getElementById('project-date').value || new Date().toISOString().split('T')[0];
    const projectAuthor = document.getElementById('project-author').value || '';
    const projectVersion = document.getElementById('project-version').value || 'v1.0';

    const wb = XLSX.utils.book_new();

    // Sheet 1: Project Info
    const infoData = [
        ['QFD House of Quality 분석 보고서'],
        [''],
        ['프로젝트명', projectName],
        ['작성일', projectDate],
        ['작성자', projectAuthor],
        ['버전', projectVersion],
        [''],
        ['생성일시', new Date().toLocaleString('ko-KR')]
    ];
    const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
    XLSX.utils.book_append_sheet(wb, infoSheet, '프로젝트 정보');

    // Sheet 2: VOC
    const vocSheetData = [['No.', '고객 요구사항', '중요도']];
    vocData.forEach((voc, i) => {
        vocSheetData.push([i + 1, voc.text, voc.importance]);
    });
    const vocSheet = XLSX.utils.aoa_to_sheet(vocSheetData);
    XLSX.utils.book_append_sheet(wb, vocSheet, '고객 요구사항');

    // Sheet 3: Technical Requirements
    const techSheetData = [['No.', '기술 특성', '단위', '목표값', '개선방향']];
    techData.forEach((tech, i) => {
        techSheetData.push([i + 1, tech.text, tech.unit, tech.target, tech.direction]);
    });
    const techSheet = XLSX.utils.aoa_to_sheet(techSheetData);
    XLSX.utils.book_append_sheet(wb, techSheet, '기술 특성');

    // Sheet 4: Relationship Matrix
    const matrixData = [];
    const headerRow = ['No.', '고객 요구사항', '중요도'];
    techData.forEach(tech => headerRow.push(tech.text));
    matrixData.push(headerRow);

    vocData.forEach((voc, i) => {
        const row = [i + 1, voc.text, voc.importance];
        techData.forEach((tech, j) => {
            row.push(relationshipMatrix[i][j]);
        });
        matrixData.push(row);
    });

    matrixData.push([]);
    const absRow = ['', '절대 중요도', ''];
    techData.forEach((tech, j) => absRow.push(absoluteWeights[j]));
    matrixData.push(absRow);

    const totalWeight = absoluteWeights.reduce((a, b) => a + b, 0);
    const relRow = ['', '상대 중요도 (%)', ''];
    techData.forEach((tech, j) => {
        const relWeight = totalWeight > 0 ? ((absoluteWeights[j] / totalWeight) * 100).toFixed(1) : 0;
        relRow.push(relWeight + '%');
    });
    matrixData.push(relRow);

    const matrixSheet = XLSX.utils.aoa_to_sheet(matrixData);
    XLSX.utils.book_append_sheet(wb, matrixSheet, 'House of Quality');

    // Sheet 5: Roof Matrix
    const roofData = [['상관관계 매트릭스 (지붕)'], ['']];
    const roofHeader = [''];
    techData.forEach(tech => roofHeader.push(tech.text));
    roofData.push(roofHeader);

    techData.forEach((tech1, i) => {
        const row = [tech1.text];
        techData.forEach((tech2, j) => {
            if (j > i) {
                row.push(roofMatrix[i] ? roofMatrix[i][j] || '' : '');
            } else {
                row.push('');
            }
        });
        roofData.push(row);
    });

    const roofSheet = XLSX.utils.aoa_to_sheet(roofData);
    XLSX.utils.book_append_sheet(wb, roofSheet, '상관관계 매트릭스');

    // Sheet 6: Competitive Analysis (Dynamic)
    const compHeader = ['No.', '고객 요구사항', '중요도'];
    competitors.forEach(comp => compHeader.push(getCompetitorName(comp.id)));

    const compData = [['경쟁 분석'], [''], compHeader];

    vocData.forEach((voc, i) => {
        const row = [i + 1, voc.text, voc.importance];
        competitors.forEach(comp => {
            row.push(competitiveData[comp.id] ? competitiveData[comp.id][i] || 3 : 3);
        });
        compData.push(row);
    });

    const compSheet = XLSX.utils.aoa_to_sheet(compData);
    XLSX.utils.book_append_sheet(wb, compSheet, '경쟁 분석');

    // Sheet 7: Priority Summary
    const sortedIndices = absoluteWeights
        .map((weight, index) => ({ weight, index }))
        .sort((a, b) => b.weight - a.weight);

    const priorityData = [
        ['기술 특성 우선순위'],
        [''],
        ['순위', '기술 특성', '절대 중요도', '상대 중요도 (%)']
    ];

    sortedIndices.forEach((item, rank) => {
        if (item.weight > 0) {
            const relWeight = ((item.weight / totalWeight) * 100).toFixed(1);
            priorityData.push([rank + 1, techData[item.index].text, item.weight, relWeight + '%']);
        }
    });

    const prioritySheet = XLSX.utils.aoa_to_sheet(priorityData);
    XLSX.utils.book_append_sheet(wb, prioritySheet, '우선순위');

    // Save file
    const filename = `QFD_${projectName.replace(/[^a-zA-Z0-9가-힣]/g, '_')}_${formatDateForFilename()}.xlsx`;
    XLSX.writeFile(wb, filename);
}

function exportToHTML() {
    if (vocData.length === 0 || techData.length === 0) {
        alert('먼저 House of Quality를 생성해주세요.');
        return;
    }

    const projectName = document.getElementById('project-name').value || 'QFD 분석';
    const projectDate = document.getElementById('project-date').value || new Date().toISOString().split('T')[0];
    const projectAuthor = document.getElementById('project-author').value || '';
    const projectVersion = document.getElementById('project-version').value || 'v1.0';

    const totalWeight = absoluteWeights.reduce((a, b) => a + b, 0);
    const sortedIndices = absoluteWeights
        .map((weight, index) => ({ weight, index }))
        .sort((a, b) => b.weight - a.weight);

    // Build competitor headers for tables
    const compHeaders = competitors.map(comp => `<th>${getCompetitorName(comp.id)}</th>`).join('');

    let html = `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>QFD House of Quality 분석 보고서 - ${projectName}</title>
    <style>
        body { font-family: 'Noto Sans KR', sans-serif; max-width: 1200px; margin: 0 auto; padding: 40px; color: #333; background: #f5f5f5; }
        .report { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #2c3e50; border-bottom: 3px solid #3498db; padding-bottom: 15px; }
        h2 { color: #34495e; margin-top: 35px; border-left: 4px solid #3498db; padding-left: 15px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 0.9rem; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
        th { background: #3498db; color: white; }
        .row-header { background: #ecf0f1; text-align: left; font-weight: 500; }
        .importance { background: #fff3cd; font-weight: 600; }
        .strong { color: #27ae60; font-weight: bold; }
        .medium { color: #f39c12; }
        .weak { color: #e67e22; }
        .weight-row { background: #f8f9fa; font-weight: 600; }
        .project-info { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 20px 0; }
        .project-info-item { padding: 10px; background: #f8f9fa; border-radius: 5px; }
        .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 20px 0; }
        .summary-card { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; }
        .summary-card h3 { font-size: 2rem; color: #3498db; margin: 0; }
        .summary-card p { color: #666; margin: 5px 0 0 0; }
        .priority-list { list-style: none; padding: 0; }
        .priority-list li { padding: 12px 15px; margin: 8px 0; background: #f8f9fa; border-radius: 5px; display: flex; justify-content: space-between; }
        .priority-list li:nth-child(1) { background: #d4edda; }
        .priority-list li:nth-child(2) { background: #cce5ff; }
        .priority-list li:nth-child(3) { background: #fff3cd; }
        .footer { text-align: center; color: #7f8c8d; margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; }
    </style>
</head>
<body>
    <div class="report">
        <h1>QFD House of Quality 분석 보고서</h1>

        <div class="project-info">
            <div class="project-info-item"><strong>프로젝트명:</strong> ${projectName}</div>
            <div class="project-info-item"><strong>작성일:</strong> ${projectDate}</div>
            <div class="project-info-item"><strong>작성자:</strong> ${projectAuthor}</div>
            <div class="project-info-item"><strong>버전:</strong> ${projectVersion}</div>
        </div>

        <h2>1. 분석 요약</h2>
        <div class="summary-grid">
            <div class="summary-card">
                <h3>${vocData.length}</h3>
                <p>고객 요구사항</p>
            </div>
            <div class="summary-card">
                <h3>${techData.length}</h3>
                <p>기술 특성</p>
            </div>
            <div class="summary-card">
                <h3>${totalWeight}</h3>
                <p>총 가중치</p>
            </div>
        </div>

        <h2>2. 고객 요구사항 (VOC)</h2>
        <table>
            <thead><tr><th>No.</th><th>고객 요구사항</th><th>중요도 (1-5)</th></tr></thead>
            <tbody>
                ${vocData.map((voc, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td class="row-header">${voc.text}</td>
                    <td class="importance">${voc.importance}</td>
                </tr>`).join('')}
            </tbody>
        </table>

        <h2>3. 기술 특성</h2>
        <table>
            <thead><tr><th>No.</th><th>기술 특성</th><th>단위</th><th>목표값</th><th>개선방향</th></tr></thead>
            <tbody>
                ${techData.map((tech, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td class="row-header">${tech.text}</td>
                    <td>${tech.unit || '-'}</td>
                    <td>${tech.target || '-'}</td>
                    <td>${tech.direction}</td>
                </tr>`).join('')}
            </tbody>
        </table>

        <h2>4. 관계 매트릭스</h2>
        <table>
            <thead>
                <tr>
                    <th>고객 요구사항</th>
                    <th>중요도</th>
                    ${techData.map(tech => `<th title="${tech.text}">${tech.text.substring(0, 10)}${tech.text.length > 10 ? '...' : ''}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                ${vocData.map((voc, i) => `
                <tr>
                    <td class="row-header">${voc.text}</td>
                    <td class="importance">${voc.importance}</td>
                    ${techData.map((tech, j) => {
                        const val = relationshipMatrix[i][j];
                        const symbol = val === 9 ? '●' : val === 3 ? '○' : val === 1 ? '△' : '';
                        const cls = val === 9 ? 'strong' : val === 3 ? 'medium' : val === 1 ? 'weak' : '';
                        return `<td class="${cls}">${symbol}</td>`;
                    }).join('')}
                </tr>`).join('')}
                <tr class="weight-row">
                    <td colspan="2" style="text-align: right;">절대 중요도</td>
                    ${techData.map((tech, j) => `<td>${absoluteWeights[j]}</td>`).join('')}
                </tr>
                <tr class="weight-row">
                    <td colspan="2" style="text-align: right;">상대 중요도 (%)</td>
                    ${techData.map((tech, j) => {
                        const rel = totalWeight > 0 ? ((absoluteWeights[j] / totalWeight) * 100).toFixed(1) : 0;
                        return `<td>${rel}%</td>`;
                    }).join('')}
                </tr>
            </tbody>
        </table>

        <h2>5. 기술 특성 우선순위</h2>
        <ol class="priority-list">
            ${sortedIndices.filter(item => item.weight > 0).map((item, rank) => {
                const relWeight = ((item.weight / totalWeight) * 100).toFixed(1);
                return `<li>
                    <span><strong>${rank + 1}.</strong> ${techData[item.index].text}</span>
                    <span>절대: ${item.weight} / 상대: ${relWeight}%</span>
                </li>`;
            }).join('')}
        </ol>

        <h2>6. 경쟁 분석</h2>
        <table>
            <thead>
                <tr>
                    <th>고객 요구사항</th>
                    <th>중요도</th>
                    ${compHeaders}
                </tr>
            </thead>
            <tbody>
                ${vocData.map((voc, i) => `
                <tr>
                    <td class="row-header">${voc.text}</td>
                    <td class="importance">${voc.importance}</td>
                    ${competitors.map(comp => `<td>${competitiveData[comp.id] ? competitiveData[comp.id][i] || 3 : 3}</td>`).join('')}
                </tr>`).join('')}
            </tbody>
        </table>

        <h2>7. 결론 및 권고사항</h2>
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <p><strong>핵심 개선 영역:</strong></p>
            <ul>
                ${sortedIndices.slice(0, 3).filter(item => item.weight > 0).map((item, rank) => {
                    const tech = techData[item.index];
                    return `<li><strong>${tech.text}</strong> (우선순위 ${rank + 1}위) - 목표: ${tech.target || '설정 필요'}</li>`;
                }).join('')}
            </ul>
            <p style="margin-top: 15px;"><strong>권고사항:</strong></p>
            <ul>
                <li>상위 3개 기술 특성에 집중하여 개발 자원 배분</li>
                <li>상관관계 매트릭스를 참고하여 시너지 효과가 높은 기술 특성 우선 개발</li>
                <li>경쟁 분석 결과를 바탕으로 차별화 전략 수립</li>
            </ul>
        </div>

        <div class="footer">
            <p><strong>생성일시:</strong> ${new Date().toLocaleString('ko-KR')}</p>
            <p>QFD House of Quality Tool v1.1</p>
        </div>
    </div>
</body>
</html>`;

    downloadFile(html, `QFD_보고서_${projectName.replace(/[^a-zA-Z0-9가-힣]/g, '_')}_${formatDateForFilename()}.html`, 'text/html');
}

// ==================== Sample Data & Reset ====================

function loadSampleData() {
    // Clear existing
    document.getElementById('voc-tbody').innerHTML = '';
    document.getElementById('tech-tbody').innerHTML = '';

    // Sample VOC data
    const sampleVoc = [
        { text: '가볍고 휴대하기 편해야 함', importance: 5 },
        { text: '배터리가 오래 가야 함', importance: 5 },
        { text: '내구성이 좋아야 함', importance: 4 },
        { text: '작동 소음이 적어야 함', importance: 3 },
        { text: '가격이 합리적이어야 함', importance: 4 },
        { text: '디자인이 세련되어야 함', importance: 3 }
    ];

    // Sample Tech data
    const sampleTech = [
        { text: '제품 무게', unit: 'kg', target: '< 1.5', direction: '↓' },
        { text: '배터리 용량', unit: 'mAh', target: '> 5000', direction: '↑' },
        { text: '내구 테스트 횟수', unit: 'cycles', target: '> 10000', direction: '↑' },
        { text: '작동 소음', unit: 'dB', target: '< 50', direction: '↓' },
        { text: '제조 원가', unit: '원', target: '< 50000', direction: '↓' },
        { text: '외관 등급', unit: 'Grade', target: 'A', direction: '↑' }
    ];

    // Add VOC rows
    sampleVoc.forEach((voc, index) => {
        const tbody = document.getElementById('voc-tbody');
        const tr = document.createElement('tr');
        tr.dataset.index = index;
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><input type="text" class="voc-input" value="${voc.text}"></td>
            <td>
                <select class="importance-select">
                    <option value="1" ${voc.importance === 1 ? 'selected' : ''}>1 - 낮음</option>
                    <option value="2" ${voc.importance === 2 ? 'selected' : ''}>2</option>
                    <option value="3" ${voc.importance === 3 ? 'selected' : ''}>3 - 보통</option>
                    <option value="4" ${voc.importance === 4 ? 'selected' : ''}>4</option>
                    <option value="5" ${voc.importance === 5 ? 'selected' : ''}>5 - 높음</option>
                </select>
            </td>
            <td><button class="btn-remove" onclick="removeVocRow(this)">✕</button></td>
        `;
        tbody.appendChild(tr);
    });

    // Add Tech rows
    sampleTech.forEach((tech, index) => {
        const tbody = document.getElementById('tech-tbody');
        const tr = document.createElement('tr');
        tr.dataset.index = index;
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><input type="text" class="tech-input" value="${tech.text}"></td>
            <td><input type="text" class="unit-input" value="${tech.unit}"></td>
            <td><input type="text" class="target-input" value="${tech.target}"></td>
            <td>
                <select class="direction-select">
                    <option value="↑" ${tech.direction === '↑' ? 'selected' : ''}>↑ 높을수록</option>
                    <option value="↓" ${tech.direction === '↓' ? 'selected' : ''}>↓ 낮을수록</option>
                    <option value="○" ${tech.direction === '○' ? 'selected' : ''}>○ 목표값</option>
                </select>
            </td>
            <td><button class="btn-remove" onclick="removeTechRow(this)">✕</button></td>
        `;
        tbody.appendChild(tr);
    });

    // Set project info
    document.getElementById('project-name').value = '전동 드릴 신제품 개발';
    document.getElementById('project-author').value = 'DX팀';
    document.getElementById('project-version').value = 'v1.0';

    // Add sample competitor
    if (competitors.length === 2) {
        addCompetitor(); // Add 경쟁사 B
    }

    alert('샘플 데이터가 로드되었습니다. "House of Quality 생성" 버튼을 클릭하세요.');
}

function clearAll() {
    if (!confirm('모든 데이터를 초기화하시겠습니까?')) return;

    // Reset VOC
    document.getElementById('voc-tbody').innerHTML = `
        <tr data-index="0">
            <td>1</td>
            <td><input type="text" class="voc-input" placeholder="예: 가볍고 휴대하기 편해야 함"></td>
            <td>
                <select class="importance-select">
                    <option value="1">1 - 낮음</option>
                    <option value="2">2</option>
                    <option value="3" selected>3 - 보통</option>
                    <option value="4">4</option>
                    <option value="5">5 - 높음</option>
                </select>
            </td>
            <td><button class="btn-remove" onclick="removeVocRow(this)">✕</button></td>
        </tr>
    `;

    // Reset Tech
    document.getElementById('tech-tbody').innerHTML = `
        <tr data-index="0">
            <td>1</td>
            <td><input type="text" class="tech-input" placeholder="예: 제품 무게"></td>
            <td><input type="text" class="unit-input" placeholder="kg"></td>
            <td><input type="text" class="target-input" placeholder="< 2.0"></td>
            <td>
                <select class="direction-select">
                    <option value="↑">↑ 높을수록</option>
                    <option value="↓" selected>↓ 낮을수록</option>
                    <option value="○">○ 목표값</option>
                </select>
            </td>
            <td><button class="btn-remove" onclick="removeTechRow(this)">✕</button></td>
        </tr>
    `;

    // Reset competitors
    document.getElementById('competitor-list').innerHTML = `
        <div class="competitor-item" data-id="comp_0">
            <label>경쟁사 1:</label>
            <input type="text" class="competitor-name" data-id="comp_0" placeholder="경쟁사명" value="경쟁사 A" oninput="onCompetitorNameChange()">
            <button class="btn-remove-comp" onclick="removeCompetitor('comp_0')">✕</button>
        </div>
    `;
    document.querySelector('.competitor-name[data-id="ours"]').value = '자사';

    competitors = [
        { id: 'ours', name: '자사', isOurs: true },
        { id: 'comp_0', name: '경쟁사 A', isOurs: false }
    ];
    competitorCounter = 1;

    // Reset project info
    document.getElementById('project-name').value = '';
    document.getElementById('project-date').valueAsDate = new Date();
    document.getElementById('project-author').value = '';
    document.getElementById('project-version').value = '';

    // Hide sections
    document.getElementById('hoq-section').style.display = 'none';
    document.getElementById('results-section').style.display = 'none';

    // Reset global state
    vocData = [];
    techData = [];
    relationshipMatrix = [];
    roofMatrix = [];
    competitiveData = {};
    absoluteWeights = [];
    hoqGenerated = false;

    // Reset preservation maps
    prevVocData = [];
    prevTechData = [];
    prevRelationshipMap = {};
    prevRoofMap = {};
    prevCompetitiveMap = {};

    initializeCompetitiveData();
}

// ==================== Utility Functions ====================

function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (show) {
        overlay.classList.add('active');
    } else {
        overlay.classList.remove('active');
    }
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function formatDateForFilename() {
    const now = new Date();
    return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
}
