import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Image, ActivityIndicator, ScrollView, Alert
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// CRITICAL: Importing from newAi to bypass the Expo cache!
import { analyzeFoodImage } from '../utils/newAi';
import { saveEntry } from '../utils/storage';

export default function ScanScreen({ navigation }) {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status === 'denied') {
      Alert.alert(
        'Camera Permission Needed',
        'Please go to Settings → Apps → CalTracker → Permissions → Camera → Allow',
        [{ text: 'OK' }]
      );
      return;
    }

    const photo = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.1,
      allowsEditing: true,
      aspect: [4, 3],
      exif: false,
    });

    if (!photo.canceled) {
      setImage(photo.assets[0].uri);
      analyzeImage(photo.assets[0].base64);
    }
  }

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status === 'denied') {
      Alert.alert(
        'Gallery Permission Needed',
        'Please go to Settings → Apps → CalTracker → Permissions → Storage/Photos → Allow',
        [{ text: 'OK' }]
      );
      return;
    }

    const photo = await ImagePicker.launchImageLibraryAsync({
      base64: true,
      quality: 0.1,
      allowsEditing: true,
      aspect: [4, 3],
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      exif: false,
    });

    if (!photo.canceled) {
      setImage(photo.assets[0].uri);
      analyzeImage(photo.assets[0].base64);
    }
  }

  async function analyzeImage(base64) {
    console.log("--- STARTING NEW SCAN ---");
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      console.log("1. Sending image to Gemini API...");
      const response = await analyzeFoodImage(base64);
      console.log("2. Received response from Gemini:", response);

      if (response.success) {
        setResult(response.data);
      } else {
        setError(response.error);
      }
    } catch (err) {
      console.log("🚨 APP CRASHED:", err);
      setError("Something broke inside the app. Check computer screen.");
    } finally {
      console.log("3. Stopping the loading spinner.");
      setLoading(false);
    }
  }

  async function addToDiary() {
    if (!result) return;
    await saveEntry({
      foodName: result.foodName,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fat: result.fat,
    });

    Alert.alert('Added!', `${result.foodName} added to your diary`, [
      {
        text: 'View Diary',
        onPress: () => {
          resetScan();
          navigation.navigate('Diary');
        }
      },
      { text: 'Scan More', onPress: resetScan }
    ]);
  }

  function resetScan() {
    setImage(null);
    setResult(null);
    setError(null);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Scan Your Food</Text>
      <Text style={styles.subtitle}>Take a photo or pick from gallery</Text>

      {!image && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.mainBtn} onPress={takePhoto}>
            <Text style={styles.btnIcon}>📷</Text>
            <Text style={styles.btnText}>Open Camera</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.mainBtn, styles.galleryBtn]} onPress={pickFromGallery}>
            <Text style={styles.btnIcon}>🖼️</Text>
            <Text style={styles.btnText}>Choose from Gallery</Text>
          </TouchableOpacity>
          
          <View style={styles.tipsBox}>
            <Text style={styles.tipsTitle}>💡 Tips for best results:</Text>
            <Text style={styles.tipsText}>• Ensure good lighting</Text>
            <Text style={styles.tipsText}>• Keep food centered</Text>
            <Text style={styles.tipsText}>• Avoid blurry photos</Text>
          </View>
        </View>
      )}

      {image && (
        <Image source={{ uri: image }} style={styles.previewImage} />
      )}

      {loading && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>AI is analyzing your food...</Text>
          <Text style={styles.loadingSubText}>This takes 4–8 seconds</Text>
          <Text style={styles.loadingSubText}>Check your computer terminal for logs!</Text>
        </View>
      )}

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={resetScan}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {result && (
        <View style={styles.resultCard}>
          <Text style={styles.foodName}>{result.foodName}</Text>
          <Text style={styles.confidence}>
            {result.confidence === 'high' ? '✅ High confidence' : '⚠️ Low confidence'}
          </Text>

          <View style={styles.calorieBox}>
            <Text style={styles.calorieNumber}>{result.calories}</Text>
            <Text style={styles.calorieLabel}>calories</Text>
          </View>

          <View style={styles.macroRow}>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: '#2196F3' }]} />
              <Text style={styles.macroNumber}>{result.protein}g</Text>
              <Text style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: '#FF9800' }]} />
              <Text style={styles.macroNumber}>{result.carbs}g</Text>
              <Text style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: '#F44336' }]} />
              <Text style={styles.macroNumber}>{result.fat}g</Text>
              <Text style={styles.macroLabel}>Fat</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={addToDiary}>
            <Text style={styles.addBtnText}>+ Add to Diary</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.scanAgainBtn} onPress={resetScan}>
            <Text style={styles.scanAgainText}>Scan Another Food</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginTop: 10 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30 },
  
  buttonContainer: { width: '100%', gap: 16 },
  mainBtn: { backgroundColor: '#4CAF50', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 },
  galleryBtn: { backgroundColor: '#2196F3' },
  btnIcon: { fontSize: 24, marginRight: 12 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  
  tipsBox: { backgroundColor: '#FFF9C4', padding: 16, borderRadius: 12, marginTop: 20 },
  tipsTitle: { fontWeight: 'bold', color: '#F57F17', marginBottom: 8, fontSize: 16 },
  tipsText: { color: '#F57F17', fontSize: 14, marginBottom: 4 },

  previewImage: { width: 300, height: 300, borderRadius: 16, marginBottom: 20 },
  loadingBox: { alignItems: 'center', marginTop: 20 },
  loadingText: { marginTop: 12, fontSize: 16, color: '#333', fontWeight: 'bold' },
  loadingSubText: { marginTop: 4, fontSize: 14, color: '#666' },
  
  errorBox: { backgroundColor: '#ffebee', padding: 20, borderRadius: 12, alignItems: 'center', width: '100%', borderWidth: 1, borderColor: '#ffcdd2' },
  errorText: { color: '#c62828', fontSize: 15, textAlign: 'center' },
  retryBtn: { marginTop: 16, backgroundColor: '#F44336', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  
  resultCard: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '100%', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 5 },
  foodName: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center' },
  confidence: { fontSize: 14, color: '#666', marginTop: 6, marginBottom: 20, backgroundColor: '#f0f0f0', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  
  calorieBox: { alignItems: 'center', marginBottom: 24 },
  calorieNumber: { fontSize: 64, fontWeight: 'bold', color: '#4CAF50', lineHeight: 70 },
  calorieLabel: { fontSize: 16, color: '#888', fontWeight: '500' },
  
  macroRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 30, backgroundColor: '#f8f9fa', borderRadius: 16, padding: 20 },
  macroItem: { alignItems: 'center' },
  macroDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 8 },
  macroNumber: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  macroLabel: { fontSize: 14, color: '#666', marginTop: 4 },
  
  addBtn: { backgroundColor: '#4CAF50', paddingVertical: 16, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 12, elevation: 2 },
  addBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  scanAgainBtn: { paddingVertical: 12, width: '100%', alignItems: 'center' },
  scanAgainText: { color: '#4CAF50', fontSize: 16, fontWeight: '600' },
});