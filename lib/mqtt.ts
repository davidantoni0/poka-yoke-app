import mqtt from 'mqtt';

const HIVEMQ_HOST = process.env.EXPO_PUBLIC_HIVEMQ_HOST || 'broker.hivemq.com';
const HIVEMQ_PORT = process.env.EXPO_PUBLIC_HIVEMQ_PORT || '8884';

// Conexão via WebSocket Seguro (wss://)
const BROKER_URL = `wss://${HIVEMQ_HOST}:${HIVEMQ_PORT}/mqtt`;
export const TOPICO_MQTT = process.env.EXPO_PUBLIC_HIVEMQ_TOPIC || 'bruna-malhas/andon/inspecao';

const client = mqtt.connect(BROKER_URL, {
  clientId: `expo_app_${Math.random().toString(16).substring(2, 8)}`,
  keepalive: 60,
  reconnectPeriod: 2000,
});

client.on('connect', () => {
  console.log('⚡ Conectado com sucesso ao Broker Público do HiveMQ!');
});

client.on('error', (err) => {
  console.error('Erro na conexão HiveMQ:', err);
});

export const enviarEventoMQTT = (payload: object) => {
  const mensagem = JSON.stringify(payload);

  if (client.connected) {
    client.publish(TOPICO_MQTT, mensagem, { qos: 0 }, (err) => {
      if (err) {
        console.error('Erro ao publicar mensagem no HiveMQ:', err);
      } else {
        console.log('📡 Mensagem enviada ao HiveMQ:', mensagem);
      }
    });
  } else {
    console.warn('HiveMQ desconectado. Tentando reconectar...');
  }
};