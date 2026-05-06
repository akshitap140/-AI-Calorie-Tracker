import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getGoals, saveGoals } from '../utils/storage';

export default function GoalsScreen() {
  const [calories, setCalories] = useState('2000');
  const [protein, setProtein] = useState('150');
  const [carbs, setCarbs] = useState('250');
  const [fat, setFat] = useState('65');
  const [saved, setSaved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [])
  );

  async function loadGoals() {
    const g = await getGoals();
    setCalories(String(g.calories));
    setProtein(String(g.protein));
    setCarbs(String(g.carbs));
    setFat(String(g.fat));
  }

  async function handleSave() {
    if (!calories || !protein || !carbs || !fat) {
      Alert.alert('Missing fields', 'Please fill in all goals');
      return;
    }
    await saveGoals({
      calories: parseInt(calories),
      protein: parseInt(protein),
      carbs: parseInt(carbs),
      fat: parseInt(fat),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function setPreset(type) {
    if (type === 'lose') {
      setCalories('1500');
      setProtein('150');
      setCarbs('150');
      setFat('50');
    } else if (type === 'maintain') {
      setCalories('2000');
      setProtein('150');
      setCarbs('250');
      setFat('65');
    } else if (type === 'gain') {
      setCalories('2500');
      setProtein('180');
      setCarbs('300');
      setFat('80');
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      <Text style={styles.title}>Daily Goals</Text>
      <Text style={styles.subtitle}>Set your nutrition targets</Text>

      {/* Preset Buttons */}
      <Text style={styles.sectionLabel}>Quick Presets</Text>
      <View style={styles.presetRow}>
        <TouchableOpacity
          style={[styles.presetBtn, { backgroundColor: '#E3F2FD' }]}
          onPress={() => setPreset('lose')}>
          <Text style={styles.presetIcon}>📉</Text>
          <Text style={[styles.presetText, { color: '#1565C0' }]}>Lose weight</Text>
          <Text style={styles.presetCal}>1500 cal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.presetBtn, { backgroundColor: '#E8F5E9' }]}
          onPress={() => setPreset('maintain')}>
          <Text style={styles.presetIcon}>⚖️</Text>
          <Text style={[styles.presetText, { color: '#2E7D32' }]}>Maintain</Text>
          <Text style={styles.presetCal}>2000 cal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.presetBtn, { backgroundColor: '#FFF3E0' }]}
          onPress={() => setPreset('gain')}>
          <Text style={styles.presetIcon}>💪</Text>
          <Text style={[styles.presetText, { color: '#E65100' }]}>Build muscle</Text>
          <Text style={styles.presetCal}>2500 cal</Text>
        </TouchableOpacity>
      </View>

      {/* Calorie Goal */}
      <Text style={styles.sectionLabel}>Calories</Text>
      <View style={styles.inputCard}>
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>🔥</Text>
          <View style={styles.inputInfo}>
            <Text style={styles.inputLabel}>Daily Calorie Goal</Text>
            <Text style={styles.inputHint}>Recommended: 1500–2500 kcal</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput
              style={styles.input}
              value={calories}
              onChangeText={setCalories}
              keyboardType="numeric"
              maxLength={4}
            />
            <Text style={styles.inputUnit}>kcal</Text>
          </View>
        </View>
      </View>

      {/* Macro Goals */}
      <Text style={styles.sectionLabel}>Macros</Text>

      <View style={styles.inputCard}>
        {/* Protein */}
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>🥩</Text>
          <View style={styles.inputInfo}>
            <Text style={styles.inputLabel}>Protein</Text>
            <Text style={styles.inputHint}>Builds muscle, keeps you full</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput
              style={[styles.input, { color: '#2196F3' }]}
              value={protein}
              onChangeText={setProtein}
              keyboardType="numeric"
              maxLength={3}
            />
            <Text style={styles.inputUnit}>g</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Carbs */}
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>🍚</Text>
          <View style={styles.inputInfo}>
            <Text style={styles.inputLabel}>Carbohydrates</Text>
            <Text style={styles.inputHint}>Main energy source</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput
              style={[styles.input, { color: '#FF9800' }]}
              value={carbs}
              onChangeText={setCarbs}
              keyboardType="numeric"
              maxLength={3}
            />
            <Text style={styles.inputUnit}>g</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Fat */}
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>🥑</Text>
          <View style={styles.inputInfo}>
            <Text style={styles.inputLabel}>Fat</Text>
            <Text style={styles.inputHint}>Healthy fats are important</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput
              style={[styles.input, { color: '#F44336' }]}
              value={fat}
              onChangeText={setFat}
              keyboardType="numeric"
              maxLength={3}
            />
            <Text style={styles.inputUnit}>g</Text>
          </View>
        </View>
      </View>

      {/* Calorie Breakdown Info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Your calorie breakdown</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={[styles.infoNum, { color: '#2196F3' }]}>
              {parseInt(protein || 0) * 4}
            </Text>
            <Text style={styles.infoLabel}>from protein</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={[styles.infoNum, { color: '#FF9800' }]}>
              {parseInt(carbs || 0) * 4}
            </Text>
            <Text style={styles.infoLabel}>from carbs</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={[styles.infoNum, { color: '#F44336' }]}>
              {parseInt(fat || 0) * 9}
            </Text>
            <Text style={styles.infoLabel}>from fat</Text>
          </View>
        </View>
        <Text style={styles.infoTotal}>
          Total: {parseInt(protein || 0) * 4 + parseInt(carbs || 0) * 4 + parseInt(fat || 0) * 9} kcal
          {' '}(goal: {calories} kcal)
        </Text>
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveBtn, saved && { backgroundColor: '#388E3C' }]}
        onPress={handleSave}>
        <Text style={styles.saveBtnText}>
          {saved ? 'Saved!' : 'Save Goals'}
        </Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  presetBtn: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  presetIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  presetText: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  presetCal: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
  inputCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 4,
    marginBottom: 16,
    elevation: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  inputIcon: {
    fontSize: 24,
  },
  inputInfo: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  inputHint: {
    fontSize: 11,
    color: '#aaa',
    marginTop: 1,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  input: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 50,
    textAlign: 'center',
  },
  inputUnit: {
    fontSize: 13,
    color: '#888',
    marginLeft: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 12,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 13,
    color: '#888',
    marginBottom: 10,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  infoItem: {
    alignItems: 'center',
  },
  infoNum: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  infoLabel: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
  infoTotal: {
    fontSize: 13,
    color: '#555',
    textAlign: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
  },
  saveBtn: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 3,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});