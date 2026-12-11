import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  onBarcodeScanned: (result: BarcodeScanningResult) => void;
}

export const CameraScanner: React.FC<Props> = ({ onBarcodeScanned }) => {
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) return <View style={styles.center}><Text>Carregando câmera...</Text></View>;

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

  return (
    <View style={{ flex: 1 }}>
      <CameraView style={StyleSheet.absoluteFill} onBarcodeScanned={onBarcodeScanned} />
      <View style={styles.overlayScanner}>
        <Text style={styles.textoInstrucao}>Aponte a câmera para a tag da peça</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  textoInfo: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  botaoPrincipal: { backgroundColor: '#3182ce', padding: 15, borderRadius: 8 },
  textoBotao: { color: '#fff', fontWeight: 'bold' },
  overlayScanner: { position: 'absolute', bottom: 50, left: 20, right: 20, backgroundColor: 'rgba(0,0,0,0.75)', padding: 15, borderRadius: 10, alignItems: 'center' },
  textoInstrucao: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});