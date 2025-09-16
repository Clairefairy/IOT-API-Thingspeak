import json
from flask import Flask, render_template, jsonify, request
import requests

# Inicializa a aplicação Flask
app = Flask(__name__)

# --- INFORMAÇÕES DO THINGSPEAK ---
# Substitua 'tokenaquicolocar' pelo seu Token de Leitura (Read API Key)
THINGSPEAK_CHANNEL_ID = '2943258'
THINGSPEAK_API_KEY = 'G3BDQS6I5PRGFEWR' 
THINGSPEAK_API_URL = f'https://api.thingspeak.com/channels/{THINGSPEAK_CHANNEL_ID}/feeds.json'

# Rota principal que renderiza o dashboard
@app.route('/')
def index():
    """Renderiza a página HTML principal do dashboard."""
    return render_template('index.html')

# Rota para buscar e fornecer os dados do ThingSpeak
@app.route('/get_data')
def get_data():
    """Busca os dados do ThingSpeak e os retorna como JSON."""
    try:
        # Pega o número de resultados desejado (padrão: 100, máximo: 8000)
        results = request.args.get('results', 100)
        
        params = {
            'api_key': THINGSPEAK_API_KEY,
            'results': results
        }
        
        # Faz a requisição para a API do ThingSpeak
        response = requests.get(THINGSPEAK_API_URL, params=params)
        response.raise_for_status()  # Lança um erro para respostas com status de falha (4xx ou 5xx)
        
        data = response.json()
        
        # Armazena os dados em um arquivo JSON local (opcional, mas bom para backup/análise)
        with open('thingspeak_data.json', 'w') as f:
            json.dump(data, f, indent=4)
            
        return jsonify(data)

    except requests.exceptions.RequestException as e:
        # Retorna uma mensagem de erro se a API do ThingSpeak falhar
        return jsonify({'error': str(e)}), 500
    except Exception as e:
        return jsonify({'error': f'Ocorreu um erro inesperado: {str(e)}'}), 500

# Executa a aplicação
if __name__ == '__main__':
    # Use host='0.0.0.0' para tornar o servidor acessível na sua rede local
    app.run(debug=True, host='0.0.0.0', port=5000)