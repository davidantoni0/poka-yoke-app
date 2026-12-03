import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [telaAtual, setTelaAtual] = useState<'scanner' | 'checklist' | 'sucesso'>('scanner');
  
  // Estado do Checklist Poka-Yoke
  const [checks, setChecks] = useState({
    item1: false,
    item2: false,
    item3: false,
    item4: false,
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

  // Função disparada ao ler qualquer código de barras ou QR Code
  const aoBipar = ({ data }: BarcodeScanningResult) => {
    setScannedData(data);
    setTelaAtual('checklist');
  };

  const toggleCheck = (chave: keyof typeof checks) => {
    setChecks(prev => ({ ...prev, [chave]: !prev[chave] }));
  };

  const todosChecados = Object.values(checks).every(Boolean);

  const concluirInspecao = () => {
    setTelaAtual('sucesso');
  };

  const reiniciar = () => {
    setScannedData(null);
    setChecks({ item1: false, item2: false, item3: false, item4: false });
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

  // 2. TELA DO CHECKLIST (LAYOUT ERGONÔMICO COM BOTÕES GRANDES)
  if (telaAtual === 'checklist') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.titulo}>Inspeção Poka-Yoke</Text>
          <Text style={styles.tagLida}>Tag Bipada: {scannedData}</Text>

          <View style={styles.boxChecklist}>
            <Text style={styles.subtitulo}>Verificação de Qualidade (Camisa)</Text>

            <TouchableOpacity 
              style={[styles.itemCheck, checks.item1 && styles.itemCheckAtivo]} 
              onPress={() => toggleCheck('item1')}
            >
              <Text style={styles.checkIcon}>{checks.item1 ? '☑' : '☐'}</Text>
              <Text style={styles.checkLabel}>1. Colarinho e Barbatana alinhados</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.itemCheck, checks.item2 && styles.itemCheckAtivo]} 
              onPress={() => toggleCheck('item2')}
            >
              <Text style={styles.checkIcon}>{checks.item2 ? '☑' : '☐'}</Text>
              <Text style={styles.checkLabel}>2. Vista e Caseados sem fiapos</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.itemCheck, checks.item3 && styles.itemCheckAtivo]} 
              onPress={() => toggleCheck('item3')}
            >
              <Text style={styles.checkIcon}>{checks.item3 ? '☑' : '☐'}</Text>
              <Text style={styles.checkLabel}>3. Punhos e Carcelas simétricos</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.itemCheck, checks.item4 && styles.itemCheckAtivo]} 
              onPress={() => toggleCheck('item4')}
            >
              <Text style={styles.checkIcon}>{checks.item4 ? '☑' : '☐'}</Text>
              <Text style={styles.checkLabel}>4. Trava Anti-Erro: Etiqueta ok</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={[styles.botaoPrincipal, !todosChecados && styles.botaoDesabilitado]} 
            disabled={!todosChecados}
            onPress={concluirInspecao}
          >
            <Text style={styles.textoBotao}>Aprovar Peça</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 3. TELA DE FEEDBACK DE SUCESSO (VERDE)
  return (
    <View style={styles.containerSucesso}>
      <Text style={styles.iconeSucesso}>✓</Text>
      <Text style={styles.tituloSucesso}>PEÇA APROVADA!</Text>
      <Text style={styles.subSucesso}>Entrada registrada no estoque do Posto 3.</Text>
      
      <TouchableOpacity style={styles.botaoSucesso} onPress={reiniciar}>
        <Text style={styles.textoBotaoSucesso}>Bipar Próxima Peça</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  scrollContent: { padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  overlayScanner: { position: 'absolute', bottom: 50, left: 20, right: 20, backgroundColor: 'rgba(0,0,0,0.75)', padding: 15, borderRadius: 10, alignItems: 'center' },
  textoInstrucao: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#1a202c', marginBottom: 5 },
  tagLida: { fontSize: 14, color: '#4a5568', marginBottom: 20 },
  boxChecklist: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 20, elevation: 2 },
  subtitulo: { fontSize: 16, fontWeight: 'bold', color: '#2b6cb0', marginBottom: 15 },
  itemCheck: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 10, backgroundColor: '#fff' },
  itemCheckAtivo: { backgroundColor: '#ebf8ff', borderColor: '#3182ce' },
  checkIcon: { fontSize: 22, marginRight: 12, color: '#3182ce' },
  checkLabel: { fontSize: 16, color: '#2d3748', flex: 1 },
  botaoPrincipal: { backgroundColor: '#3182ce', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  botaoDesabilitado: { backgroundColor: '#a0aec0' },
  textoBotao: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  textoInfo: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  containerSucesso: { flex: 1, backgroundColor: '#276749', justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconeSucesso: { fontSize: 80, color: '#fff', fontWeight: 'bold' },
  tituloSucesso: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginTop: 10 },
  subSucesso: { fontSize: 16, color: '#c6f6d5', marginTop: 8, marginBottom: 40, textAlign: 'center' },
  botaoSucesso: { backgroundColor: '#fff', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 10 },
  textoBotaoSucesso: { color: '#276749', fontSize: 18, fontWeight: 'bold' },
});