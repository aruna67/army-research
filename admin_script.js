document.addEventListener('DOMContentLoaded', async () => {
    const dashboardContainer = document.querySelector('.container');
    const loadingMessage = document.createElement('div');
    loadingMessage.innerHTML = '<div class="card active" style="text-align:center;"><i class="fas fa-spinner fa-spin"></i> දත්ත පූරණය වෙමින් පවතිී (Loading Global Data)...</div>';
    dashboardContainer.appendChild(loadingMessage);

    // GOOGLE SHEET WEB APP URL
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyIQ_Hk_5azDFUsXkuS7CmQhVKRYwjEpFL1mmN803Nz6YCP8nDCYM4CdBB25R4C2_Pu/exec';

    try {
        const response = await fetch(WEB_APP_URL);
        const responses = await response.json();
        
        loadingMessage.remove();

        if (!responses || responses.length === 0) {
            dashboardContainer.innerHTML += '<div class="card active" style="text-align:center;">ප්‍රතිචාර කිසිවක් හමු නොවීය.</div>';
            return;
        }

        // Update Stats
        document.getElementById('total-responses').textContent = responses.length;
        const totalYears = responses.reduce((acc, curr) => acc + parseInt(curr.service_years || 0), 0);
        document.getElementById('avg-service').textContent = (totalYears / responses.length).toFixed(1);

        const groupData = (key) => {
            const counts = {};
            responses.forEach(r => {
                const val = r[key] || 'Unanswered';
                counts[val] = (counts[val] || 0) + 1;
            });
            return counts;
        };

        // 1. Duty Time Chart
        const dutyData = groupData('duty_time');
        new Chart(document.getElementById('dutyTimeChart'), {
            type: 'pie',
            data: {
                labels: ['100%', '75%', '50%', '<25%'],
                datasets: [{
                    data: [dutyData['100'] || 0, dutyData['75'] || 0, dutyData['50'] || 0, dutyData['25'] || 0],
                    backgroundColor: ['#2e7d32', '#4b6342', '#6a8b5e', '#a5d6a7']
                }]
            },
            options: { plugins: { legend: { labels: { color: '#e0e0e0' } } } }
        });

        // 2. General Duty Chart
        const genDutyData = groupData('general_duty_time');
        new Chart(document.getElementById('generalDutyChart'), {
            type: 'bar',
            data: {
                labels: ['<1h', '1-3h', '3-5h', '>5h'],
                datasets: [{
                    label: 'පිළිතුරු සංඛ්‍යාව',
                    data: [genDutyData['<1'] || 0, genDutyData['1-3'] || 0, genDutyData['3-5'] || 0, genDutyData['>5'] || 0],
                    backgroundColor: '#d4af37'
                }]
            },
            options: { scales: { y: { beginAtZero: true, ticks: { color: '#a0a0a0' } }, x: { ticks: { color: '#a0a0a0' } } }, plugins: { legend: { display: false } } }
        });

        // 3. Generalized Tasking
        const taskingData = groupData('opinion_generalized');
        new Chart(document.getElementById('generalizedChart'), {
            type: 'doughnut',
            data: {
                labels: ['එකඟයි', 'යම් දුරකට', 'එකඟ නොවේ'],
                datasets: [{
                    data: [taskingData['full'] || 0, taskingData['some'] || 0, taskingData['none'] || 0],
                    backgroundColor: ['#2e7d32', '#d4af37', '#c62828']
                }]
            },
            options: { plugins: { legend: { labels: { color: '#e0e0e0' } } } }
        });

        // 4. Efficiency Boost
        const effData = groupData('efficiency_boost');
        new Chart(document.getElementById('efficiencyChart'), {
            type: 'polarArea',
            data: {
                labels: ['විශාල ලෙස', 'යම් ප්‍රමාණයකට', 'පවතින තත්ත්වය'],
                datasets: [{
                    data: [effData['high'] || 0, effData['some'] || 0, effData['current'] || 0],
                    backgroundColor: ['rgba(46, 125, 50, 0.7)', 'rgba(212, 175, 55, 0.7)', 'rgba(198, 40, 40, 0.7)']
                }]
            },
            options: { plugins: { legend: { labels: { color: '#e0e0e0' } } } }
        });

        // Render Comments
        const commentsContainer = document.getElementById('comments-container');
        responses.forEach(r => {
            if (r.suggestions) {
                const div = document.createElement('div');
                div.className = 'comment-item';
                div.innerHTML = `<strong>${r.rank || 'Anonymous'} (${r.regiment || '-'}):</strong> <p>${r.suggestions}</p>`;
                commentsContainer.appendChild(div);
            }
        });

    } catch (error) {
        console.error('Fetch error:', error);
        loadingMessage.innerHTML = '<div class="card active" style="text-align:center; color:red;">දත්ත ලබා ගැනීමේදී දෝෂයක් ඇති විය. (Error fetching data)</div>';
    }
});

window.exportData = async () => {
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyIQ_Hk_5azDFUsXkuS7CmQhVKRYwjEpFL1mmN803Nz6YCP8nDCYM4CdBB25R4C2_Pu/exec';
    const response = await fetch(WEB_APP_URL);
    const responses = await response.json();
    
    if (responses.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Rank,Service Years,Regiment,Skills,Duty Time,Gen Duty Time,Generalized Opinion,Efficiency Boost,Frustration,Suggestions,Timestamp\n";

    responses.forEach(r => {
        const row = [
            r.rank, r.service_years, r.regiment, r.skills, 
            r.duty_time, r.general_duty_time, r.opinion_generalized, 
            r.efficiency_boost, r.frustration, `"${r.suggestions?.replace(/"/g, '""') || ''}"`, r.timestamp
        ].join(",");
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "military_research_global_results.csv");
    document.body.appendChild(link);
    link.click();
};
