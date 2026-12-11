import { supabase } from '../../lib/supabase';
import { enviarEventoMQTT } from '../../lib/mqtt';
import { ChecklistState, NOMES_ITENS } from '../types/pokaYoke';

interface ProcessarInspecaoParams {
  scannedData: string | null;
  checks: ChecklistState;
  timestampLeitura: string | null;
}

export const registrarInspecao = async ({
  scannedData,
  checks,
  timestampLeitura,
}: ProcessarInspecaoParams) => {
  const agoraDecisaoIso = new Date().toISOString();
  const pecaEhIncorreta = checks.pecaCorreta === 'errado';
  const temAlgumErro = pecaEhIncorreta || Object.values(checks).some(val => val === 'errado');

  // Identifica dinamicamente os motivos de reprovação
  const motivosReprovacao: string[] = [];
  if (pecaEhIncorreta) {
    motivosReprovacao.push('Modelo Incompatível com a Ficha Bipada');
  } else {
    (Object.keys(NOMES_ITENS) as Array<keyof typeof NOMES_ITENS>).forEach(chave => {
      if (checks[chave] === 'errado') {
        motivosReprovacao.push(NOMES_ITENS[chave]);
      }
    });
  }

  const statusFinal = temAlgumErro ? 'REPROVADO' : 'APROVADO';
  const payload = {
    tag_codigo: scannedData || 'SEM_TAG',
    status: statusFinal,
    motivos_reprovacao: motivosReprovacao,
    timestamp_leitura: timestampLeitura,
    timestamp_decisao: agoraDecisaoIso,
  };

  // 1. Envio para Supabase
  try {
    const { error } = await supabase.from('inspecoes').insert([payload]);
    if (error) console.error('Erro Supabase:', error.message);
  } catch (err) {
    console.error('Falha de rede Supabase:', err);
  }

  // 2. Disparo para HiveMQ MQTT
  enviarEventoMQTT({
    evento: 'DECISAO',
    ...payload,
  });

  return statusFinal;
};