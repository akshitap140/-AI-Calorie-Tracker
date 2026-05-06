import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Animated, Modal, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, G } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getEntriesByDate, getGoals, getStreak, getLocalDate, saveGoals } from '../utils/storage';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const MacroRing = ({ title, value, goal, color }) => {
  const radius = 35;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const safeGoal = goal > 0 ? goal : 1;
  const percentage = Math.min((value / safeGoal) * 100, 100);
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, { toValue: percentage, duration: 1000, useNativeDriver: false }).start();
  }, [percentage]);

  const strokeDashoffset = animatedValue.interpolate({ inputRange: [0, 100], outputRange: [circumference, 0] });

  return (
    <View style={styles.ringContainer}>
      <View style={styles.svgWrapper}>
        <Svg width={86} height={86}>
          <G rotation="-90" origin="43, 43">
            <Circle cx="43" cy="43" r={radius} stroke="#E0E0E0" strokeWidth={strokeWidth} fill="transparent" />
            <AnimatedCircle cx="43" cy="43" r={radius} stroke={color} strokeWidth={strokeWidth} fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" />
          </G>
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={styles.ringValue}>{Math.round(value)}g</Text>
        </View>
      </View>
      <Text style={styles.ringTitle}>{title}</Text>
      <Text style={styles.ringSubtitle}>{Math.round(goal)}g goal</Text>
    </View>
  );
};

export default function HomeScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  const [goals, setGoals] = useState({ calories: 2000, protein: 150, carbs: 250, fat: 65 });
  const [streak, setStreak] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [water, setWater] = useState(0);

  // --- NEW: Onboarding States ---
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [obStep, setObStep] = useState(1);
  const [obGoal, setObGoal] = useState('Maintain'); // Lose, Maintain, Build
  const [obWeight, setObWeight] = useState(''); // in kg
  const [obActivity, setObActivity] = useState('Light'); // Sedentary, Light, Active

  const loadData = async () => {
    const today = getLocalDate();
    const hasOnboarded = await AsyncStorage.getItem('hasOnboarded');
    
    // Check if user needs the quiz!
    if (hasOnboarded !== 'true') {
      setShowOnboarding(true);
    }

    const loadedEntries = await getEntriesByDate(today);
    const loadedGoals = await getGoals();
    const loadedStreak = await getStreak();
    const loadedWater = await AsyncStorage.getItem(`water:${today}`);

    setEntries(loadedEntries || []);
    setGoals(loadedGoals);
    setStreak(loadedStreak);
    setWater(loadedWater ? parseInt(loadedWater) : 0);
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Water functions
  const addWater = async () => { if (water < 8) { const w = water + 1; setWater(w); await AsyncStorage.setItem(`water:${getLocalDate()}`, w.toString()); }};
  const removeWater = async () => { if (water > 0) { const w = water - 1; setWater(w); await AsyncStorage.setItem(`water:${getLocalDate()}`, w.toString()); }};

  // --- NEW: Onboarding Calculation Logic ---
  const completeOnboarding = async () => {
    if (!obWeight || isNaN(obWeight)) {
      Alert.alert('Hold on!', 'Please enter a valid weight.');
      return;
    }

    const weightKg = parseFloat(obWeight);
    const weightLbs = weightKg * 2.20462;
    
    // Base calories (rough estimate: bodyweight in lbs * 15 for maintenance)
    let baseCals = weightLbs * 15;

    // Apply Goal Multiplier
    if (obGoal === 'Lose') baseCals *= 0.80; // 20% deficit
    if (obGoal === 'Build') baseCals *= 1.15; // 15% surplus

    // Apply Activity Multiplier
    if (obActivity === 'Sedentary') baseCals *= 0.9;
    if (obActivity === 'Active') baseCals *= 1.15;

    // Calculate Macros
    const calculatedProtein = weightLbs * 1.0; // 1g per lb of bodyweight
    const calculatedFat = weightLbs * 0.4; // 0.4g per lb
    const remainingCals = baseCals - (calculatedProtein * 4) - (calculatedFat * 9);
    const calculatedCarbs = Math.max(remainingCals / 4, 50); // Minimum 50g carbs

    const newGoals = {
      calories: Math.round(baseCals),
      protein: Math.round(calculatedProtein),
      carbs: Math.round(calculatedCarbs),
      fat: Math.round(calculatedFat),
    };

    await saveGoals(newGoals);
    await AsyncStorage.setItem('hasOnboarded', 'true');
    setGoals(newGoals);
    setShowOnboarding(false);
  };

  // Secret reset function for your demo
  const resetQuiz = async () => {
    await AsyncStorage.removeItem('hasOnboarded');
    setObStep(1);
    setShowOnboarding(true);
  };

  const eaten = entries.reduce((sum, e) => sum + (Number(e.calories) || 0), 0);
  const protein = entries.reduce((sum, e) => sum + (Number(e.protein) || 0), 0);
  const carbs = entries.reduce((sum, e) => sum + (Number(e.carbs) || 0), 0);
  const fat = entries.reduce((sum, e) => sum + (Number(e.fat) || 0), 0);
  const remaining = Math.max(goals.calories - eaten, 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning 🌅' : hour < 18 ? 'Good Afternoon ☀️' : 'Good Evening 🌙';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        
        {/* Header with Secret Reset Button */}
        <View style={styles.headerRow}>
          <View style={styles.header}>
            <Text style={styles.greeting}>{greeting}</Text>
            <Text style={styles.subGreeting}>Let's crush your goals today!</Text>
          </View>
          <TouchableOpacity onPress={resetQuiz} style={styles.resetBtn}>
            <Text style={styles.resetBtnText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.calCard}>
          <Text style={styles.calTitle}>Calories</Text>
          <View style={styles.calRow}>
            <View style={styles.calItem}>
              <Text style={styles.calValue}>{goals.calories}</Text>
              <Text style={styles.calLabel}>Goal</Text>
            </View>
            <View style={styles.calItem}>
              <Text style={[styles.calValue, { color: '#4CAF50' }]}>{eaten}</Text>
              <Text style={styles.calLabel}>Eaten</Text>
            </View>
            <View style={styles.calItem}>
              <Text style={[styles.calValue, { color: '#F44336' }]}>{remaining}</Text>
              <Text style={styles.calLabel}>Left</Text>
            </View>
          </View>
        </View>

        <View style={styles.macroCard}>
          <Text style={styles.macroCardTitle}>Daily Macros</Text>
          <View style={styles.ringsRow}>
            <MacroRing title="Protein" value={protein} goal={goals.protein} color="#2196F3" />
            <MacroRing title="Carbs" value={carbs} goal={goals.carbs} color="#FF9800" />
            <MacroRing title="Fat" value={fat} goal={goals.fat} color="#F44336" />
          </View>
        </View>

        <View style={styles.waterCard}>
          <View style={styles.waterTextContainer}>
            <Text style={styles.waterTitle}>💧 Daily Water Goal</Text>
            <Text style={styles.waterDesc}>{water} / 8 Glasses (Hold to undo)</Text>
            <View style={styles.waterDropsRow}>
              {[...Array(8)].map((_, i) => (
                <Text key={i} style={[styles.waterDrop, { opacity: i < water ? 1 : 0.2 }]}>💧</Text>
              ))}
            </View>
          </View>
          <TouchableOpacity style={[styles.waterBtn, water >= 8 && styles.waterBtnDone]} onPress={addWater} onLongPress={removeWater} disabled={water >= 8}>
            <Text style={styles.waterBtnText}>{water >= 8 ? 'Goal Met! ✅' : '+1 Glass'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.streakCard}>
          <Text style={styles.streakIcon}>🔥</Text>
          <View>
            <Text style={styles.streakTitle}>{streak} Day Streak!</Text>
            <Text style={styles.streakSub}>Log food daily to keep the flame alive.</Text>
          </View>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* --- NEW: Full Screen Onboarding Modal --- */}
      <Modal visible={showOnboarding} animationType="slide" transparent={false}>
        <View style={styles.modalContainer}>
          <View style={styles.obProgress}>
            <View style={[styles.obDot, obStep >= 1 && styles.obDotActive]} />
            <View style={[styles.obDot, obStep >= 2 && styles.obDotActive]} />
            <View style={[styles.obDot, obStep >= 3 && styles.obDotActive]} />
          </View>

          {obStep === 1 && (
            <View style={styles.obContent}>
              <Text style={styles.obTitle}>What is your primary goal?</Text>
              <Text style={styles.obSub}>We'll calculate your custom macros based on this.</Text>
              
              <TouchableOpacity style={[styles.obSelectBtn, obGoal === 'Lose' && styles.obSelectBtnActive]} onPress={() => setObGoal('Lose')}>
                <Text style={styles.obSelectEmoji}>🔥</Text>
                <Text style={[styles.obSelectText, obGoal === 'Lose' && styles.obSelectTextActive]}>Lose Weight</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.obSelectBtn, obGoal === 'Maintain' && styles.obSelectBtnActive]} onPress={() => setObGoal('Maintain')}>
                <Text style={styles.obSelectEmoji}>⚖️</Text>
                <Text style={[styles.obSelectText, obGoal === 'Maintain' && styles.obSelectTextActive]}>Maintain Weight</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.obSelectBtn, obGoal === 'Build' && styles.obSelectBtnActive]} onPress={() => setObGoal('Build')}>
                <Text style={styles.obSelectEmoji}>💪</Text>
                <Text style={[styles.obSelectText, obGoal === 'Build' && styles.obSelectTextActive]}>Build Muscle</Text>
              </TouchableOpacity>
            </View>
          )}

          {obStep === 2 && (
            <View style={styles.obContent}>
              <Text style={styles.obTitle}>What is your current weight?</Text>
              <Text style={styles.obSub}>Enter your weight in kilograms (kg).</Text>
              <TextInput
                style={styles.obInput}
                keyboardType="numeric"
                placeholder="e.g. 70"
                value={obWeight}
                onChangeText={setObWeight}
                autoFocus={true}
              />
            </View>
          )}

          {obStep === 3 && (
            <View style={styles.obContent}>
              <Text style={styles.obTitle}>How active are you?</Text>
              <Text style={styles.obSub}>Be honest! This helps calculate your daily burn.</Text>
              
              <TouchableOpacity style={[styles.obSelectBtn, obActivity === 'Sedentary' && styles.obSelectBtnActive]} onPress={() => setObActivity('Sedentary')}>
                <Text style={styles.obSelectEmoji}>💻</Text>
                <Text style={[styles.obSelectText, obActivity === 'Sedentary' && styles.obSelectTextActive]}>Sedentary (Desk Job)</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.obSelectBtn, obActivity === 'Light' && styles.obSelectBtnActive]} onPress={() => setObActivity('Light')}>
                <Text style={styles.obSelectEmoji}>🚶</Text>
                <Text style={[styles.obSelectText, obActivity === 'Light' && styles.obSelectTextActive]}>Lightly Active (10k steps)</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.obSelectBtn, obActivity === 'Active' && styles.obSelectBtnActive]} onPress={() => setObActivity('Active')}>
                <Text style={styles.obSelectEmoji}>🏃</Text>
                <Text style={[styles.obSelectText, obActivity === 'Active' && styles.obSelectTextActive]}>Highly Active (Gym 4x/week)</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.obFooter}>
            {obStep > 1 && (
              <TouchableOpacity style={styles.obBackBtn} onPress={() => setObStep(obStep - 1)}>
                <Text style={styles.obBackText}>Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={[styles.obNextBtn, obStep === 1 ? {flex: 1} : {}]} 
              onPress={() => {
                if (obStep === 2 && !obWeight) return Alert.alert("Wait", "Please enter your weight!");
                if (obStep < 3) setObStep(obStep + 1);
                else completeOnboarding();
              }}
            >
              <Text style={styles.obNextText}>{obStep === 3 ? "Calculate My Plan ✨" : "Continue"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  header: { flex: 1 },
  greeting: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  subGreeting: { fontSize: 16, color: '#666', marginTop: 4 },
  resetBtn: { padding: 10, backgroundColor: '#e0e0e0', borderRadius: 20 },
  resetBtnText: { fontSize: 16 },
  
  calCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  calTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 20, textAlign: 'center' },
  calRow: { flexDirection: 'row', justifyContent: 'space-between' },
  calItem: { alignItems: 'center' },
  calValue: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  calLabel: { fontSize: 14, color: '#888', marginTop: 4, fontWeight: '500' },

  macroCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  macroCardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 16 },
  ringsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  ringContainer: { alignItems: 'center', width: '30%' },
  svgWrapper: { justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  ringCenter: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  ringValue: { fontSize: 14, fontWeight: 'bold', color: '#333' },
  ringTitle: { fontSize: 14, fontWeight: '600', color: '#333' },
  ringSubtitle: { fontSize: 11, color: '#888', marginTop: 2 },

  waterCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  waterTextContainer: { flex: 1 },
  waterTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  waterDesc: { fontSize: 13, color: '#666', marginTop: 4 },
  waterDropsRow: { flexDirection: 'row', marginTop: 8, gap: 4 },
  waterDrop: { fontSize: 16 },
  waterBtn: { backgroundColor: '#2196F3', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8 },
  waterBtnDone: { backgroundColor: '#4CAF50' },
  waterBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  streakCard: { flexDirection: 'row', backgroundColor: '#FFF3E0', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  streakIcon: { fontSize: 32, marginRight: 16 },
  streakTitle: { fontSize: 18, fontWeight: 'bold', color: '#E65100' },
  streakSub: { fontSize: 13, color: '#F57C00', marginTop: 2 },

  // --- NEW: Onboarding Styles ---
  modalContainer: { flex: 1, backgroundColor: '#fff', paddingTop: 60, paddingHorizontal: 24 },
  obProgress: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 40 },
  obDot: { width: 30, height: 6, borderRadius: 3, backgroundColor: '#E0E0E0' },
  obDotActive: { backgroundColor: '#4CAF50' },
  
  obContent: { flex: 1 },
  obTitle: { fontSize: 28, fontWeight: '900', color: '#333', marginBottom: 10 },
  obSub: { fontSize: 16, color: '#666', marginBottom: 40, lineHeight: 24 },
  
  obSelectBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', padding: 20, borderRadius: 16, marginBottom: 16, borderWidth: 2, borderColor: 'transparent' },
  obSelectBtnActive: { backgroundColor: '#E8F5E9', borderColor: '#4CAF50' },
  obSelectEmoji: { fontSize: 28, marginRight: 16 },
  obSelectText: { fontSize: 18, fontWeight: '600', color: '#333' },
  obSelectTextActive: { color: '#2E7D32' },
  
  obInput: { fontSize: 40, fontWeight: 'bold', color: '#333', textAlign: 'center', borderBottomWidth: 2, borderBottomColor: '#4CAF50', paddingBottom: 10, width: '60%', alignSelf: 'center', marginTop: 20 },

  obFooter: { flexDirection: 'row', paddingBottom: 40, gap: 16 },
  obBackBtn: { paddingVertical: 18, paddingHorizontal: 24, borderRadius: 16, backgroundColor: '#F5F5F5', justifyContent: 'center' },
  obBackText: { fontSize: 18, fontWeight: 'bold', color: '#666' },
  obNextBtn: { flex: 1, paddingVertical: 18, borderRadius: 16, backgroundColor: '#4CAF50', alignItems: 'center', justifyContent: 'center', shadowColor: '#4CAF50', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  obNextText: { fontSize: 18, fontWeight: 'bold', color: '#fff' }
});