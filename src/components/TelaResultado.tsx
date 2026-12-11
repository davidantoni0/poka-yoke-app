import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';

interface Props {
  tipo: 'sucesso' | 'recusado';
  onReiniciar: () => void;
}

export const TelaResultado: React.FC<Props> = ({ tipo, onReiniciar }) => {
  const ehSucesso = tipo === 'sucesso';

  return (
    <View style={ehSucesso ? styles.containerSucesso : styles.containerRecusado}>
      <Text style={styles.iconeGrande}>{ehSucesso ? '✓' : '⛔'}</Text>
      <Text style={styles.tituloResultado}>
        {ehSucesso ? 'PEÇA APROVADA!' : 'PEÇA RECUSADA!'}
      </Text>
      <Text style={styles.subResultado}>
        {ehSucesso
          ? 'Registrado no Supabase e enviado ao HiveMQ.'
          : 'Registrado no Supabase. Peça encaminhada para retrabalho.'}
      </Text>

      <TouchableOpacity
        style={[styles.botaoReiniciar, !ehSucesso && { backgroundColor: '#fff' }]}
        onPress={onReiniciar}
      >
        <Text style={[styles.textoBotaoReiniciar, !ehSucesso && { color: '#c53030' }]}>
          Bipar Próxima Peça
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  containerSucesso: { flex: 1, backgroundColor: '#276749', justifyContent: 'center', alignItems: 'center', padding: 20 },
  containerRecusado: { flex: 1, backgroundColor: '#9b2c2c', justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconeGrande: { fontSize: 80, color: '#fff', fontWeight: 'bold' },
  tituloResultado: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginTop: 10 },
  subResultado: { fontSize: 16, color: '#fff', marginTop: 8, marginBottom: 40, textAlign: 'center', opacity: 0.9 },
  botaoReiniciar: { backgroundColor: '#fff', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 10 },
  textoBotaoReiniciar: { color: '#276749', fontSize: 18, fontWeight: 'bold' },
});