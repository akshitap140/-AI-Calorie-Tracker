import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getEntriesByDate, deleteEntry, getGoals, getLocalDate, saveEntry } from '../utils/storage';
import { getMealRecommendations } from '../utils/newAi';

export default function DiaryScreen({ navigation }) {
  const [entries, setEntries] = useState([]);
  const [goals, setGoals] = useState({ calories: 2000, protein: 150, carbs: 250, fat: 65 });
  
  // AI Coach States
  const [isCoaching, setIsCoaching] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  const loadDiary = async () => {
    const today = getLocalDate();
    const data = await getEntriesByDate(today);
    const userGoals = await getGoals();
    setEntries(data || []);
    setGoals(userGoals);
  };

  useFocusEffect(
    useCallback(() => {
      loadDiary();
    }, [])
  );

  const handleDelete = (id) => {
    Alert.alert('Delete Food', 'Remove this from your diary?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteEntry(getLocalDate(), id);
          loadDiary(); 
        }
      }
    ]);
  };

  const eaten = entries.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
  const protein = entries.reduce((sum, item) => sum + (Number(item.protein) || 0), 0);
  const carbs = entries.reduce((sum, item) => sum + (Number(item.carbs) || 0), 0);
  const fat = entries.reduce((sum, item) => sum + (Number(item.fat) || 0), 0);
  
  const remaining = Math.max(goals.calories - eaten, 0);
  const remProtein = Math.max(goals.protein - protein, 0);
  const remCarbs = Math.max(goals.carbs - carbs, 0);
  const remFat = Math.max(goals.fat - fat, 0);
  const progress = Math.min((eaten / goals.calories) * 100, 100);

  // Ask AI Coach Logic
  const handleAskCoach = async () => {
    if (remaining < 50) {
      Alert.alert("Goal Met!", "You don't need any more calories today! Great job.");
      return;
    }
    setIsCoaching(true);
    setRecommendations([]);
    
    const response = await getMealRecommendations(remaining, remProtein, remCarbs, remFat);
    
    if (response.success) {
      setRecommendations(response.data);
    } else {
      Alert.alert("Coach is resting", "Try again in a moment.");
    }
    setIsCoaching(false);
  };

  const logAiMeal = async (meal) => {
    await saveEntry({
      foodName: meal.foodName,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    });
    Alert.alert("Logged! 🍽️", `${meal.foodName} was added to your diary.`);
    setRecommendations([]); // Auto-hides after logging
    loadDiary();
  };

  const renderItem = ({ item }) => (
    <View style={styles.foodCard}>
      <View style={styles.foodInfo}>
        <Text style={styles.foodName}>{item.foodName}</Text>
        <Text style={styles.foodTime}>{item.time}</Text>
        <View style={styles.macroRowSmall}>
          <Text style={styles.macroTextSmall}>P: {item.protein}g</Text>
          <Text style={styles.macroTextSmall}>C: {item.carbs}g</Text>
          <Text style={styles.macroTextSmall}>F: {item.fat}g</Text>
        </View>
      </View>
      <View style={styles.foodRight}>
        <Text style={styles.foodCalories}>{item.calories} kcal</Text>
        <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.summaryCard}>
        <Text style={styles.dateText}>{new Date().toDateString()}</Text>
        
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

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
      </View>

      <View style={styles.aiSection}>
        <TouchableOpacity style={styles.aiButton} onPress={handleAskCoach} disabled={isCoaching}>
          {isCoaching ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.aiButtonText}>🪄 Ask AI Meal Coach</Text>
          )}
        </TouchableOpacity>

        {recommendations.length > 0 && (
          <View style={styles.aiSuggestions}>
            {/* --- THE CLOSE BUTTON HEADER --- */}
            <View style={styles.aiHeaderRow}>
              <Text style={styles.aiSubText}>Try these for your remaining macros:</Text>
              <TouchableOpacity 
                style={styles.closeBtn} 
                onPress={() => setRecommendations([])} // This instantly hides the meals!
              >
                <Text style={styles.closeBtnText}>Close ✖</Text>
              </TouchableOpacity>
            </View>
            
            {recommendations.map((meal, index) => (
              <View key={index} style={styles.aiCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.aiMealName}>{meal.foodName}</Text>
                  <Text style={styles.aiMealDesc}>{meal.description}</Text>
                  <Text style={styles.aiMealStats}>{meal.calories} kcal • {meal.protein}g P</Text>
                </View>
                <TouchableOpacity style={styles.aiLogBtn} onPress={() => logAiMeal(meal)}>
                  <Text style={styles.aiLogBtnText}>Log It</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>Today's Meals</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {entries.length === 0 && !isCoaching && recommendations.length === 0 ? (
        <FlatList
          data={[]}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🍽️</Text>
              <Text style={styles.emptyText}>No food logged yet today.</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      <TouchableOpacity 
        style={styles.fabBtn} 
        onPress={() => navigation.navigate('Scan')}
      >
        <Text style={styles.fabText}>+ Scan Food</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  summaryCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  dateText: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 16, textAlign: 'center' },
  calRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  calItem: { alignItems: 'center' },
  calValue: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  calLabel: { fontSize: 14, color: '#888', marginTop: 4 },
  progressBarBg: { height: 8, backgroundColor: '#eee', borderRadius: 4, width: '100%', overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#4CAF50', borderRadius: 4 },
  
  aiSection: { marginBottom: 20 },
  aiButton: { backgroundColor: '#9C27B0', paddingVertical: 14, borderRadius: 12, alignItems: 'center', shadowColor: '#9C27B0', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  aiButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  aiSuggestions: { marginTop: 12, backgroundColor: '#fdf3fd', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#f3e5f5' },
  
  // Close Button Styles
  aiHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  aiSubText: { fontSize: 13, color: '#666', fontStyle: 'italic', flex: 1 },
  closeBtn: { backgroundColor: '#F3E5F5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  closeBtnText: { fontSize: 13, color: '#9C27B0', fontWeight: 'bold' },
  
  aiCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 8, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  aiMealName: { fontSize: 15, fontWeight: 'bold', color: '#4A148C' },
  aiMealDesc: { fontSize: 12, color: '#6A1B9A', marginTop: 2, marginBottom: 4 },
  aiMealStats: { fontSize: 12, fontWeight: 'bold', color: '#4A148C' },
  aiLogBtn: { backgroundColor: '#4A148C', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginLeft: 10 },
  aiLogBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 12, marginLeft: 4 },
  
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#888' },
  
  foodCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4, elevation: 2 },
  foodInfo: { flex: 1 },
  foodName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  foodTime: { fontSize: 12, color: '#888', marginTop: 4, marginBottom: 8 },
  macroRowSmall: { flexDirection: 'row', gap: 12 },
  macroTextSmall: { fontSize: 12, color: '#666', backgroundColor: '#f0f0f0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  
  foodRight: { alignItems: 'flex-end', justifyContent: 'center' },
  foodCalories: { fontSize: 16, fontWeight: 'bold', color: '#4CAF50', marginBottom: 8 },
  deleteBtn: { padding: 8 },
  deleteIcon: { fontSize: 18 },
  
  fabBtn: { position: 'absolute', bottom: 20, right: 20, left: 20, backgroundColor: '#4CAF50', padding: 16, borderRadius: 30, alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6 },
  fabText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});