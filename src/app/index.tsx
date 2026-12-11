import { CameraScanner } from '@/components/cameraScanner'
import { TelaResultado } from '@/components/TelaResultado';
import { usePokaYoke } from '@/hooks/usePokaYoke';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const {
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
  } = usePokaYoke();

  if (telaAtual === 'scanner') {
    return <CameraScanner onBarcodeScanned={aoBipar} />;
  }

  if (telaAtual === 'sucesso' || telaAtual === 'recusado') {
    return <TelaResultado tipo={telaAtual} onReiniciar={reiniciar} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.titulo}>Inspeção Poka-Yoke</Text>
        <Text style={styles.tagLida}>Tag Bipada: {scannedData || 'Sem código'}</Text>

        {/* ESPAÇO FOTO DE REFERÊNCIA */}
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

          {/* ITEM 1 */}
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

          {/* ITEM 2 */}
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

          {/* ITEM 3 */}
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

          {/* ITEM 4 */}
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  scrollContent: { padding: 16 },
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
});