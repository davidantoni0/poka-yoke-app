import { useState } from 'react';
import { BarcodeScanningResult } from 'expo-camera';
import { ChecklistState, StatusItem, TelaStatus } from '../types/pokaYoke';
import { registrarInspecao } from '../services/inspecaoService';
import { enviarEventoMQTT } from '../../lib/mqtt';

export const usePokaYoke = () => {
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [telaAtual, setTelaAtual] = useState<TelaStatus>('scanner');
  const [enviando, setEnviando] = useState(false);
  const [timestampLeitura, setTimestampLeitura] = useState<string | null>(null);

  const [checks, setChecks] = useState<ChecklistState>({
    pecaCorreta: null,
    item1: null,
    item2: null,
    item3: null,
    item4: null,
  });

  const aoBipar = ({ data }: BarcodeScanningResult) => {
    const agoraIso = new Date().toISOString();
    setScannedData(data);
    setTimestampLeitura(agoraIso);

    // Evento de leitura para o ESP32
    enviarEventoMQTT({
      evento: 'LEITURA',
      tag: data,
      timestamp_leitura: agoraIso,
    });

    setTelaAtual('checklist');
  };

  const setItemStatus = (chave: keyof ChecklistState, status: StatusItem) => {
    if (chave === 'pecaCorreta' && status === 'errado') {
      setChecks({ pecaCorreta: 'errado', item1: null, item2: null, item3: null, item4: null });
    } else {
      setChecks(prev => ({ ...prev, [chave]: status }));
    }
  };

  const pecaEhIncorreta = checks.pecaCorreta === 'errado';
  const pecaEhCorreta = checks.pecaCorreta === 'certo';
  const itensSecundariosAvaliados = ['item1', 'item2', 'item3', 'item4'].every(
    key => checks[key as keyof ChecklistState] !== null
  );

  const temAlgumErro = pecaEhIncorreta || Object.values(checks).some(val => val === 'errado');
  const prontoParaProcessar = pecaEhIncorreta || (pecaEhCorreta && itensSecundariosAvaliados);

  const processarDecisao = async () => {
    setEnviando(true);
    const statusFinal = await registrarInspecao({ scannedData, checks, timestampLeitura });
    setEnviando(false);

    setTelaAtual(statusFinal === 'REPROVADO' ? 'recusado' : 'sucesso');
  };

  const reiniciar = () => {
    setScannedData(null);
    setTimestampLeitura(null);
    setChecks({ pecaCorreta: null, item1: null, item2: null, item3: null, item4: null });
    setTelaAtual('scanner');
  };

  return {
    scannedData,
    telaAtual,
    enviando,
    checks,
    pecaEhIncorreta,
    prontoParaProcessar,
    temAlgumErro,
    aoBipar,
    setItemStatus,
    processarDecisao,
    reiniciar,
  };
};