import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getWeekData, getGoals, deleteEntry, getLocalDate } from '../utils/storage';

export default function HistoryScreen() {
  const [weekData, setWeekData] = useState([]);
  const [goals, setGoals] = useState({ calories: 2000 });
  const [selectedDay, setSelectedDay] = useState(null);

  const loadHistory = async () => {
    const data = await getWeekData();
    const userGoals = await getGoals();
    setWeekData(data);
    setGoals(userGoals);
    
    // Auto-select today if nothing is selected yet
    setSelectedDay(current => {
      if (!current && data.length > 0) return data[data.length - 1];
      if (current) return data.find(d => d.date === current.date) || current;
      return current;
    });
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const handleDelete = (entryId, foodName) => {
    Alert.alert('Delete Food', `Remove ${foodName} from this day?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (selectedDay) {
            await deleteEntry(selectedDay.date, entryId);
            loadHistory(); // Refresh instantly after delete
          }
        }
      }
    ]);
  };

  const todayStr = getLocalDate();

  const loggedDaysCount = weekData.filter(day => day.entries.length > 0).length;
  const isPerfectWeek = loggedDaysCount === 7;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Weekly History</Text>
      
      {/* 🏆 Weekly Streak Banner */}
      <View style={[styles.streakBanner, isPerfectWeek ? styles.streakBannerPerfect : styles.streakBannerNormal]}>
        {/* CHANGED THIS EMOJI RIGHT HERE! From 📅 to 🔥 */}
        <Text style={styles.streakIcon}>{isPerfectWeek ? '🏆' : '🔥'}</Text>
        <View>
          <Text style={[styles.streakTitle, isPerfectWeek && { color: '#2E7D32' }]}>
            {isPerfectWeek ? 'Perfect Week!' : `${loggedDaysCount} / 7 Days Logged`}
          </Text>
          <Text style={styles.streakSub}>
            {isPerfectWeek ? 'You maintained your streak all week! ✨' : 'Keep logging daily to hit a perfect week.'}
          </Text>
        </View>
      </View>

      {/* 📊 The Bar Chart */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>7-Day Calorie Trend</Text>
        <View style={styles.chartContainer}>
          {weekData.map((day) => {
            const isSelected = selectedDay?.date === day.date;
            const isToday = day.date === todayStr;
            const fillPercentage = Math.min((day.calories / goals.calories) * 100, 100) || 2; 
            const isOverGoal = day.calories >= goals.calories;

            return (
              <TouchableOpacity 
                key={day.id} 
                style={styles.barColumn}
                onPress={() => setSelectedDay(day)} 
              >
                <Text style={styles.barLabel}>{day.calories}</Text>
                <View style={styles.barBackground}>
                  <View style={[
                    styles.barFill, 
                    { height: `${fillPercentage}%` },
                    isOverGoal ? { backgroundColor: '#4CAF50' } : { backgroundColor: '#F44336' },
                    isSelected ? { opacity: 1 } : { opacity: 0.4 }
                  ]} />
                </View>
                <Text style={[
                  styles.dayLabel, 
                  isToday && { color: '#000', fontWeight: '900' },
                  (!isToday && isSelected) && styles.dayLabelSelected
                ]}>
                  {day.dayName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#4CAF50' }]} />
            <Text style={styles.legendText}>Over Goal</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#F44336' }]} />
            <Text style={styles.legendText}>Under Goal</Text>
          </View>
          <View style={styles.legendItem}>
            <Text style={styles.legendTextBold}>Day</Text>
            <Text style={styles.legendText}>Today</Text>
          </View>
        </View>
      </View>

      {/* 🍽️ Daily Breakdown List */}
      {selectedDay && (
        <View style={styles.breakdownCard}>
          <View style={styles.breakdownHeader}>
            <Text style={styles.breakdownTitle}>{selectedDay.dayName}, {selectedDay.date}</Text>
            <Text style={styles.breakdownTotal}>{selectedDay.calories} / {goals.calories} kcal</Text>
          </View>

          {selectedDay.entries.length === 0 ? (
            <Text style={styles.emptyText}>No food logged on this day.</Text>
          ) : (
            selectedDay.entries.map((item, index) => (
              <View key={index} style={styles.foodRow}>
                <View style={styles.foodInfo}>
                  <Text style={styles.foodName}>{item.foodName}</Text>
                  <Text style={styles.foodTime}>{item.time}</Text>
                </View>
                <View style={styles.foodRight}>
                  <Text style={styles.foodCals}>{item.calories} kcal</Text>
                  <TouchableOpacity onPress={() => handleDelete(item.id, item.foodName)} style={styles.deleteBtn}>
                    <Text style={styles.deleteIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 16, marginTop: 10 },
  
  streakBanner: { flexDirection: 'row', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  streakBannerNormal: { backgroundColor: '#FFF3E0' },
  streakBannerPerfect: { backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#C8E6C9' },
  streakIcon: { fontSize: 32, marginRight: 16 },
  streakTitle: { fontSize: 16, fontWeight: 'bold', color: '#E65100' },
  streakSub: { fontSize: 13, color: '#666', marginTop: 2 },

  chartCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  chartTitle: { fontSize: 16, fontWeight: 'bold', color: '#666', marginBottom: 20 },
  chartContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 200, marginBottom: 16 },
  
  barColumn: { alignItems: 'center', width: '12%' },
  barLabel: { fontSize: 10, color: '#888', marginBottom: 8 },
  barBackground: { height: 120, width: '100%', backgroundColor: '#f0f0f0', borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 6 },
  dayLabel: { fontSize: 12, color: '#888', marginTop: 8, fontWeight: '500' },
  dayLabelSelected: { color: '#4CAF50', fontWeight: 'bold' },

  legendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 10, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 12, height: 12, borderRadius: 4 },
  legendText: { fontSize: 12, color: '#666' },
  legendTextBold: { fontSize: 12, color: '#000', fontWeight: '900' },

  breakdownCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  breakdownHeader: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 12, marginBottom: 12 },
  breakdownTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  breakdownTotal: { fontSize: 16, fontWeight: 'bold', color: '#4CAF50' },
  
  emptyText: { color: '#888', fontStyle: 'italic', textAlign: 'center', marginTop: 10 },
  
  foodRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  foodInfo: { flex: 1 },
  foodName: { fontSize: 16, fontWeight: '600', color: '#333' },
  foodTime: { fontSize: 12, color: '#888', marginTop: 2 },
  
  foodRight: { flexDirection: 'row', alignItems: 'center' },
  foodCals: { fontSize: 16, fontWeight: 'bold', color: '#666', marginRight: 12 },
  deleteBtn: { padding: 6, backgroundColor: '#ffebee', borderRadius: 8 },
  deleteIcon: { fontSize: 16 },
});