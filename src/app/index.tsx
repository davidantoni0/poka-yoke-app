import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { enviarEventoMQTT } from '../../lib/mqtt';
import { supabase } from '../../lib/supabase';

type StatusItem = 'certo' | 'errado' | null;

interface ChecklistState {
  pecaCorreta: StatusItem;
  item1: StatusItem;
  item2: StatusItem;
  item3: StatusItem;
  item4: StatusItem;
}

const NOMES_ITENS: Record<keyof Omit<ChecklistState, 'pecaCorreta'>, string> = {
  item1: 'Colarinho e Barbatana',
  item2: 'Vista e Caseados',
  item3: 'Punhos e Carcelas',
  item4: 'Etiqueta Física de Tamanho',
};

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [telaAtual, setTelaAtual] = useState<'scanner' | 'checklist' | 'sucesso' | 'recusado'>('scanner');
  const [enviando, setEnviando] = useState(false);

  // Guarda o timestamp do momento exato em que a tag foi lida
  const [timestampLeitura, setTimestampLeitura] = useState<string | null>(null);

  const [checks, setChecks] = useState<ChecklistState>({
    pecaCorreta: null,
    item1: null,
    item2: null,
    item3: null,
    item4: null,
  });

  if (!permission) {
    return <View style={styles.center}><Text>Carregando permissões...</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.textoInfo}>Permissão da câmera necessária para o Poka-Yoke.</Text>
        <TouchableOpacity style={styles.botaoPrincipal} onPress={requestPermission}>
          <Text style={styles.textoBotao}>Permitir Câmera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // -------------------------------------------------------------
  // MOMENTO 1: LER O CÓDIGO (BIPAR A TAG)
  // -------------------------------------------------------------
  const aoBipar = ({ data }: BarcodeScanningResult) => {
    const agoraIso = new Date().toISOString();
    setScannedData(data);
    setTimestampLeitura(agoraIso);

    // Envia evento imediato de LEITURA para o ESP32 via MQTT
    enviarEventoMQTT({
      evento: 'LEITURA',
      tag: data,
      timestamp_leitura: agoraIso,
    });

    setTelaAtual('checklist');
  };

  const setItemStatus = (chave: keyof ChecklistState, status: StatusItem) => {
    if (chave === 'pecaCorreta' && status === 'errado') {
      setChecks({
        pecaCorreta: 'errado',
        item1: null,
        item2: null,
        item3: null,
        item4: null,
      });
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

  // -------------------------------------------------------------
  // MOMENTO 2: DECISÃO FINAL (APROVAR OU RECUSAR)
  // -------------------------------------------------------------
  const processarDecisao = async () => {
    setEnviando(true);
    const agoraDecisaoIso = new Date().toISOString();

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

    // 1. Grava no Supabase com OS DOIS TIMESTAMPS
    try {
      const { error } = await supabase
        .from('inspecoes')
        .insert([
          {
            tag_codigo: scannedData || 'SEM_TAG',
            status: statusFinal,
            motivos_reprovacao: motivosReprovacao,
            timestamp_leitura: timestampLeitura,
            timestamp_decisao: agoraDecisaoIso,
          },
        ]);

      if (error) {
        console.error('Erro ao gravar no Supabase:', error.message);
      } else {
        console.log('Inspeção registrada no Supabase com os dois timestamps!');
      }
    } catch (err) {
      console.error('Erro de conexão Supabase:', err);
    }

    // 2. Dispara evento de DECISAO para o ESP32 via HiveMQ
    enviarEventoMQTT({
      evento: 'DECISAO',
      tag: scannedData || 'SEM_TAG',
      status: statusFinal,
      motivos_reprovacao: motivosReprovacao,
      timestamp_leitura: timestampLeitura,
      timestamp_decisao: agoraDecisaoIso,
    });

    setEnviando(false);
    if (temAlgumErro) {
      setTelaAtual('recusado');
    } else {
      setTelaAtual('sucesso');
    }
  };

  const reiniciar = () => {
    setScannedData(null);
    setTimestampLeitura(null);
    setChecks({
      pecaCorreta: null,
      item1: null,
      item2: null,
      item3: null,
      item4: null,
    });
    setTelaAtual('scanner');
  };

  // 1. TELA DO SCANNER DE CÂMERA
  if (telaAtual === 'scanner') {
    return (
      <View style={{ flex: 1 }}>
        <CameraView
          style={StyleSheet.absoluteFill}
          onBarcodeScanned={aoBipar}
        />
        <View style={styles.overlayScanner}>
          <Text style={styles.textoInstrucao}>Aponte a câmera para a tag da peça</Text>
        </View>
      </View>
    );
  }

  // 2. TELA DO CHECKLIST POKA-YOKE
  if (telaAtual === 'checklist') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.titulo}>Inspeção Poka-Yoke</Text>
          <Text style={styles.tagLida}>Tag Bipada: {scannedData || 'Sem código'}</Text>

          <View style={styles.boxImagemReferencia}>
            <Text style={styles.textoPlaceholderFoto}>📷 Foto de Referência da Ficha Técnica</Text>
            <Text style={styles.subtextoPlaceholder}>(Modelo: Camisa Masculina)</Text>
          </View>

          {/* TRAVA 1: MODELO */}
          <View style={[styles.boxChecklist, { borderColor: '#3182ce', borderWidth: 1.5 }]}>
            <Text style={styles.subtituloDestaque}>1. Trava Poka-Yoke (Modelo)</Text>
            <Text style={styles.itemPergunta}>A peça física corresponde à ficha bipada?</Text>
            <View style={styles.botoesRow}>
              <TouchableOpacity
                style={[styles.btnEscolha, styles.btnCerto, checks.pecaCorreta === 'certo' && styles.btnCertoAtivo]}
                onPress={() => setItemStatus('pecaCorreta', 'certo')}
              >
                <Text style={styles.textoBtnEscolha}>✓ Peça Correta</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnEscolha, styles.btnErrado, checks.pecaCorreta === 'errado' && styles.btnErradoAtivo]}
                onPress={() => setItemStatus('pecaCorreta', 'errado')}
              >
                <Text style={styles.textoBtnEscolha}>✗ Peça Incorreta</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* TRAVA 2: INSPEÇÃO VISUAL */}
          <View 
            style={[styles.boxChecklist, pecaEhIncorreta && styles.boxDesabilitado]}
            pointerEvents={pecaEhIncorreta ? 'none' : 'auto'}
          >
            <Text style={styles.subtitulo}>
              2. Inspeção Visual de Qualidade {pecaEhIncorreta ? '(Bloqueado)' : ''}
            </Text>

            {pecaEhIncorreta && (
              <Text style={styles.avisoBloqueio}>
                ⚠️ Peça incorreta informada. Inspeção visual ignorada para evitar desperdício de tempo.
              </Text>
            )}

            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Colarinho e Barbatana</Text>
              <View style={styles.botoesRowSmall}>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item1 === 'certo' && styles.btnCertoAtivo]}
                  onPress={() => setItemStatus('item1', 'certo')}
                >
                  <Text style={styles.textoBtnSmall}>✓</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item1 === 'errado' && styles.btnErradoAtivo]}
                  onPress={() => setItemStatus('item1', 'errado')}
                >
                  <Text style={styles.textoBtnSmall}>✗</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Vista e Caseados</Text>
              <View style={styles.botoesRowSmall}>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item2 === 'certo' && styles.btnCertoAtivo]}
                  onPress={() => setItemStatus('item2', 'certo')}
                >
                  <Text style={styles.textoBtnSmall}>✓</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item2 === 'errado' && styles.btnErradoAtivo]}
                  onPress={() => setItemStatus('item2', 'errado')}
                >
                  <Text style={styles.textoBtnSmall}>✗</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Punhos e Carcelas</Text>
              <View style={styles.botoesRowSmall}>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item3 === 'certo' && styles.btnCertoAtivo]}
                  onPress={() => setItemStatus('item3', 'certo')}
                >
                  <Text style={styles.textoBtnSmall}>✓</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item3 === 'errado' && styles.btnErradoAtivo]}
                  onPress={() => setItemStatus('item3', 'errado')}
                >
                  <Text style={styles.textoBtnSmall}>✗</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Etiqueta Física de Tamanho</Text>
              <View style={styles.botoesRowSmall}>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item4 === 'certo' && styles.btnCertoAtivo]}
                  onPress={() => setItemStatus('item4', 'certo')}
                >
                  <Text style={styles.textoBtnSmall}>✓</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnOpcaoSmall, checks.item4 === 'errado' && styles.btnErradoAtivo]}
                  onPress={() => setItemStatus('item4', 'errado')}
                >
                  <Text style={styles.textoBtnSmall}>✗</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* BOTÃO DE AÇÃO */}
          {enviando ? (
            <ActivityIndicator size="large" color="#3182ce" style={{ marginVertical: 20 }} />
          ) : !prontoParaProcessar ? (
            <View style={[styles.botaoPrincipal, styles.botaoDesabilitado]}>
              <Text style={styles.textoBotao}>
                {checks.pecaCorreta === null ? 'Informe se a peça é correta' : 'Avalie os itens visuais'}
              </Text>
            </View>
          ) : temAlgumErro ? (
            <TouchableOpacity style={[styles.botaoPrincipal, styles.botaoRecusar]} onPress={processarDecisao}>
              <Text style={styles.textoBotao}>⚠ Recusar Peça (Barrar no Poka-Yoke)</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.botaoPrincipal, styles.botaoAprovar]} onPress={processarDecisao}>
              <Text style={styles.textoBotao}>✓ Aprovar Peça</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 3. TELA DE SUCESSO
  if (telaAtual === 'sucesso') {
    return (
      <View style={styles.containerSucesso}>
        <Text style={styles.iconeGrande}>✓</Text>
        <Text style={styles.tituloResultado}>PEÇA APROVADA!</Text>
        <Text style={styles.subResultado}>Registrado no Supabase e enviado ao HiveMQ.</Text>
        
        <TouchableOpacity style={styles.botaoReiniciar} onPress={reiniciar}>
          <Text style={styles.textoBotaoReiniciar}>Bipar Próxima Peça</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 4. TELA DE RECUSA
  return (
    <View style={styles.containerRecusado}>
      <Text style={styles.iconeGrande}>⛔</Text>
      <Text style={styles.tituloResultado}>PEÇA RECUSADA!</Text>
      <Text style={styles.subResultado}>Registrado no Supabase. Peça para retrabalho.</Text>
      
      <TouchableOpacity style={[styles.botaoReiniciar, { backgroundColor: '#fff' }]} onPress={reiniciar}>
        <Text style={[styles.textoBotaoReiniciar, { color: '#c53030' }]}>Bipar Próxima Peça</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  scrollContent: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  overlayScanner: { position: 'absolute', bottom: 50, left: 20, right: 20, backgroundColor: 'rgba(0,0,0,0.75)', padding: 15, borderRadius: 10, alignItems: 'center' },
  textoInstrucao: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#1a202c', marginBottom: 2 },
  tagLida: { fontSize: 14, color: '#4a5568', marginBottom: 15 },
  boxImagemReferencia: { height: 110, backgroundColor: '#edf2f7', borderRadius: 10, borderWidth: 2, borderColor: '#cbd5e0', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  textoPlaceholderFoto: { fontSize: 14, fontWeight: 'bold', color: '#4a5568' },
  subtextoPlaceholder: { fontSize: 12, color: '#718096', marginTop: 4 },
  boxChecklist: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  boxDesabilitado: { opacity: 0.45, backgroundColor: '#f7fafc' },
  avisoBloqueio: { fontSize: 13, color: '#c53030', fontWeight: 'bold', marginBottom: 12, backgroundColor: '#fff5f5', padding: 8, borderRadius: 6 },
  subtitulo: { fontSize: 16, fontWeight: 'bold', color: '#2b6cb0', marginBottom: 12 },
  subtituloDestaque: { fontSize: 16, fontWeight: 'bold', color: '#2b6cb0', marginBottom: 4 },
  itemPergunta: { fontSize: 14, color: '#4a5568', marginBottom: 10 },
  botoesRow: { flexDirection: 'row', gap: 10 },
  btnEscolha: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e0', alignItems: 'center', backgroundColor: '#f7fafc' },
  btnCerto: { borderColor: '#c6f6d5' },
  btnErrado: { borderColor: '#fed7d7' },
  btnCertoAtivo: { backgroundColor: '#38a169', borderColor: '#2f855a' },
  btnErradoAtivo: { backgroundColor: '#e53e3e', borderColor: '#c53030' },
  textoBtnEscolha: { fontSize: 14, fontWeight: 'bold', color: '#2d3748' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#edf2f7' },
  itemLabel: { fontSize: 15, color: '#2d3748', flex: 1 },
  botoesRowSmall: { flexDirection: 'row', gap: 8 },
  btnOpcaoSmall: { width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e0', justifyContent: 'center', alignItems: 'center', backgroundColor: '#edf2f7' },
  textoBtnSmall: { fontSize: 18, fontWeight: 'bold', color: '#2d3748' },
  botaoPrincipal: { padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 10, marginBottom: 30 },
  botaoAprovar: { backgroundColor: '#38a169' },
  botaoRecusar: { backgroundColor: '#e53e3e' },
  botaoDesabilitado: { backgroundColor: '#a0aec0' },
  textoBotao: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  textoInfo: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  containerSucesso: { flex: 1, backgroundColor: '#276749', justifyContent: 'center', alignItems: 'center', padding: 20 },
  containerRecusado: { flex: 1, backgroundColor: '#9b2c2c', justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconeGrande: { fontSize: 80, color: '#fff', fontWeight: 'bold' },
  tituloResultado: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginTop: 10 },
  subResultado: { fontSize: 16, color: '#fff', marginTop: 8, marginBottom: 40, textAlign: 'center', opacity: 0.9 },
  botaoReiniciar: { backgroundColor: '#fff', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 10 },
  textoBotaoReiniciar: { color: '#276749', fontSize: 18, fontWeight: 'bold' },
});