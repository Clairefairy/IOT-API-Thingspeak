document.addEventListener('DOMContentLoaded', () => {
    const chartsContainer = document.getElementById('charts-container');
    const lastUpdateInfo = document.getElementById('last-update-info');
    const viewControl = document.getElementById('viewControl');

    let chartObjects = {}; // Armazena as instâncias dos gráficos para atualização
    let allFeeds = []; // Armazena todos os dados recebidos para filtragem

    /**
     * Função principal para buscar os dados e atualizar a visualização.
     */
    async function fetchDataAndUpdateView() {
        try {
            // Sempre busca o máximo de resultados para ter um histórico completo para filtrar
            const response = await fetch('/get_data?results=8000');
            if (!response.ok) {
                throw new Error(`Erro na rede: ${response.statusText}`);
            }
            const data = await response.json();
            
            if (data.feeds && data.feeds.length > 0) {
                allFeeds = data.feeds;
                handleViewChange(); // Aplica o filtro selecionado atualmente
                updateInfo();
            } else {
                chartsContainer.innerHTML = '<p>Nenhum dado recebido do ThingSpeak. Verifique o ID do canal e a chave da API.</p>';
            }
        } catch (error) {
            console.error('Falha ao buscar dados:', error);
            chartsContainer.innerHTML = `<p>Erro ao carregar os dados: ${error.message}</p>`;
        }
    }

    /**
     * Processa e exibe os dados nos gráficos.
     * @param {Array} feeds - Os dados filtrados a serem exibidos.
     */
    function displayData(feeds) {
        if (!feeds || feeds.length === 0) {
            chartsContainer.innerHTML = '<p>Nenhum dado para exibir neste período.</p>';
            Object.values(chartObjects).forEach(chart => chart.destroy()); // Limpa gráficos antigos
            return;
        }

        const dataByField = {};
        feeds.forEach(feed => {
            Object.keys(feed).forEach(key => {
                if (key.startsWith('field')) {
                    if (!dataByField[key]) {
                        dataByField[key] = { label: `Campo ${key.slice(5)}`, labels: [], data: [] };
                    }
                    dataByField[key].labels.push(new Date(feed.created_at));
                    dataByField[key].data.push(parseFloat(feed[key]) || null); // Usa null para dados inválidos
                }
            });
        });
        
        chartsContainer.innerHTML = ''; 

        for (const field in dataByField) {
            const { label, labels, data } = dataByField[field];
            
            const chartCard = document.createElement('div');
            chartCard.className = 'chart-card';
            const title = document.createElement('h2');
            title.textContent = label;
            const canvas = document.createElement('canvas');
            
            chartCard.appendChild(title);
            chartCard.appendChild(canvas);
            chartsContainer.appendChild(chartCard);

            if (chartObjects[field]) {
                chartObjects[field].destroy();
            }

            chartObjects[field] = new Chart(canvas.getContext('2d'), {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: label,
                        data: data,
                        borderColor: 'rgba(0, 123, 255, 1)',
                        backgroundColor: 'rgba(0, 123, 255, 0.1)',
                        borderWidth: 2,
                        tension: 0.1,
                        pointRadius: 2,
                        spanGaps: true // Conecta pontos com dados nulos
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        x: { type: 'time', time: { unit: 'day', tooltipFormat: 'dd/MM/yyyy HH:mm:ss' }, title: { display: true, text: 'Data e Hora' } },
                        y: { beginAtZero: false, title: { display: true, text: 'Valor' } }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }
    }

    /**
     * Filtra os dados com base na seleção do usuário e chama a função de exibição.
     */
    function handleViewChange() {
        const selectedValue = viewControl.value;
        let filteredFeeds = [];

        if (!allFeeds || allFeeds.length === 0) return;

        switch (selectedValue) {
            
            case '10':   // Adicionado implicitamente
            case '50':
            case '100':
            case '500':
            case '1000':
                // Pega as últimas 'N' leituras. slice(-N) é uma forma eficiente de fazer isso.
                filteredFeeds = allFeeds.slice(-parseInt(selectedValue));
                break;
            
            case 'last_hour':
                const oneHourAgo = new Date().getTime() - 60 * 60 * 1000;
                filteredFeeds = allFeeds.filter(feed => new Date(feed.created_at).getTime() >= oneHourAgo);
                break;

            case 'last_24_hours':
                const oneDayAgo = new Date().getTime() - 24 * 60 * 60 * 1000;
                filteredFeeds = allFeeds.filter(feed => new Date(feed.created_at).getTime() >= oneDayAgo);
                break;

            case 'all':
            default:
                filteredFeeds = allFeeds;
                break;
        }
        
        displayData(filteredFeeds);
    }
    
    /**
     * Atualiza a informação de última atualização.
     */
    function updateInfo() {
        const now = new Date();
        lastUpdateInfo.textContent = `Dados atualizados em: ${now.toLocaleDateString()} às ${now.toLocaleTimeString()}`;
    }

    // --- Event Listeners ---
    viewControl.addEventListener('change', handleViewChange);

    // --- Inicialização ---
    fetchDataAndUpdateView(); // Busca os dados e exibe a view padrão na primeira vez
    
    // Configura a atualização automática a cada 25 segundos
    setInterval(fetchDataAndUpdateView, 25000); 
});