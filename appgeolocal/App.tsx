import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/equipamentos';
const BASE_URL = API_URL.replace('/api/equipamentos', '');

interface Equipamento {
  _id?: string;
  titulo: string;
  descricao: string;
  local?: string;
  latitude: number;
  longitude: number;
  laboratorio: string;
  foto?: string;
  dataHora: Date;
}

export default function App() {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [local, setLocal] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [laboratorio, setLaboratorio] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [dataHora, setDataHora] = useState(new Date());
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    requestPermissions();
    carregarEquipamentos();
  }, []);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();

    if (cameraStatus !== 'granted' || mediaStatus !== 'granted' || locationStatus !== 'granted') {
      Alert.alert('Permissões', 'Permissões de câmera, galeria e localização são necessárias!');
    }
  };

  const selecionarFoto = async () => {
    Alert.alert(
      'Selecionar Foto',
      'Escolha uma opção',
      [
        {
          text: 'Câmera',
          onPress: async () => {
            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.7,
            });

            if (!result.canceled && result.assets[0]) {
              setFoto(result.assets[0].uri);
            }
          },
        },
        {
          text: 'Galeria',
          onPress: async () => {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.7,
            });

            if (!result.canceled && result.assets[0]) {
              setFoto(result.assets[0].uri);
            }
          },
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const obterLocalizacao = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      setLatitude(location.coords.latitude);
      setLongitude(location.coords.longitude);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível obter a localização');
    }
  };

  const carregarEquipamentos = async () => {
    try {
      const response = await axios.get(API_URL);
      setEquipamentos(response.data);
    } catch (error) {
      console.error('Erro ao carregar equipamentos:', error);
    }
  };

  const salvarEquipamento = async () => {
    if (!titulo || !descricao || !laboratorio || latitude === null || longitude === null) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios e obtenha a localização!');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('titulo', titulo);
      formData.append('descricao', descricao);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('laboratorio', laboratorio);
      formData.append('dataHora', dataHora.toISOString());

      if (foto) {
        const uriParts = foto.split('.');
        const fileType = uriParts[uriParts.length - 1];

        formData.append('foto', {
          uri: foto,
          name: `photo.${fileType}`,
          type: `image/${fileType}`,
        } as any);
      }

      await axios.post(API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert('Sucesso', 'Equipamento registrado com sucesso!');
      limparFormulario();
      carregarEquipamentos();
    } catch (error) {
      Alert.alert('Erro', 'Erro ao salvar equipamento');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const limparFormulario = () => {
    setTitulo('');
    setDescricao('');
    setLocal('');
    setLatitude(null);
    setLongitude(null);
    setLaboratorio('');
    setFoto(null);
    setDataHora(new Date());
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>Registro de Equipamentos Defeituosos</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Título *</Text>
          <TextInput
            style={styles.input}
            value={titulo}
            onChangeText={setTitulo}
          />

          <Text style={styles.label}>Descrição *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={descricao}
            onChangeText={setDescricao}
            multiline
            numberOfLines={4}
          />

          <Text style={styles.label}>Laboratório *</Text>
          <TextInput
            style={styles.input}
            value={laboratorio}
            onChangeText={setLaboratorio}
          />

          <Text style={styles.label}>Local *</Text>
          <TouchableOpacity style={styles.locationButtonFull} onPress={obterLocalizacao}>
            <Text style={styles.locationButtonTextFull}>📍 Obter Localização Atual</Text>
          </TouchableOpacity>

          {latitude !== null && longitude !== null && (
            <View style={styles.coordsContainer}>
              <Text style={styles.coordsLabel}>Coordenadas:</Text>
              <Text style={styles.coordsText}>Latitude: {latitude.toFixed(6)}</Text>
              <Text style={styles.coordsText}>Longitude: {longitude.toFixed(6)}</Text>
            </View>
          )}

          <Text style={styles.label}>Data e Hora</Text>
          <View style={styles.dateDisplay}>
            <Text style={styles.dateText}>{dataHora.toLocaleString('pt-BR')}</Text>
          </View>

          <Text style={styles.label}>Foto</Text>
          <TouchableOpacity style={styles.photoButton} onPress={selecionarFoto}>
            <Text style={styles.photoButtonText}>
              {foto ? '✓ Foto Selecionada' : '📷 Selecionar Foto'}
            </Text>
          </TouchableOpacity>

          {foto && <Image source={{ uri: foto }} style={styles.preview} />}

          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={salvarEquipamento}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Salvando...' : 'Salvar Registro'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listContainer}>
          <Text style={styles.listTitle}>Equipamentos Registrados ({equipamentos.length})</Text>
          {equipamentos.map((item) => (
            <View key={item._id} style={styles.card}>
              {item.foto && (
                <Image 
                  source={{ uri: `${BASE_URL}${item.foto}` }} 
                  style={styles.cardImage}
                  resizeMode="cover"
                />
              )}
              <Text style={styles.cardTitle}>{item.titulo}</Text>
              <Text style={styles.cardText}>Laboratório: {item.laboratorio}</Text>
              {item.latitude !== undefined && item.longitude !== undefined && (
                <Text style={styles.cardText}>
                  📍 Lat: {item.latitude.toFixed(6)}, Long: {item.longitude.toFixed(6)}
                </Text>
              )}
              <Text style={styles.cardText}>
                Data: {new Date(item.dataHora).toLocaleString('pt-BR')}
              </Text>
              <Text style={styles.cardText}>{item.descricao}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 40,
  },
  scrollView: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#333',
  },
  form: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 5,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  locationButtonFull: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  locationButtonTextFull: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  localText: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  dateDisplay: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f5f5f5',
  },
  dateText: {
    fontSize: 16,
    color: '#666',
  },
  photoButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 10,
  },
  photoButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 10,
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  coordsContainer: {
    backgroundColor: '#e8f5e9',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  coordsLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 5,
  },
  coordsText: {
    fontSize: 13,
    color: '#1b5e20',
    marginTop: 2,
  },
  listContainer: {
    margin: 15,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  cardText: {
    fontSize: 14,
    color: '#666',
    marginTop: 3,
  },
  cardImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 10,
  },
});
