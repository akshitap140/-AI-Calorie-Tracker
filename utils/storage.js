import AsyncStorage from '@react-native-async-storage/async-storage';

// 🐛 THE FIX: Bulletproof local date generator (e.g., "2026-05-06")
export const getLocalDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export async function saveEntry(entry) {
  try {
    const today = getLocalDate();
    const key = `diary:${today}`;
    
    const existing = await getEntriesByDate(today);
    const validExisting = Array.isArray(existing) ? existing : [];

    const newEntry = { 
      ...entry, 
      id: Date.now().toString(), 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    };

    const updated = [...validExisting, newEntry];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.error("Storage save error:", error);
    return false;
  }
}

export async function getEntriesByDate(dateStr) {
  try {
    const dateToFetch = dateStr || getLocalDate();
    const key = `diary:${dateToFetch}`;
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
}

export async function deleteEntry(dateStr, entryId) {
  try {
    const dateToFetch = dateStr || getLocalDate();
    const key = `diary:${dateToFetch}`;
    const entries = await getEntriesByDate(dateToFetch);
    const updated = entries.filter(e => e.id !== entryId);
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (error) {
    return false;
  }
}

// Get last 7 days of data for the history chart (Timezone safe!)
export async function getWeekData() {
  try {
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      const entries = await getEntriesByDate(dateStr);
      const validEntries = Array.isArray(entries) ? entries : [];
      const totalCalories = validEntries.reduce((sum, e) => sum + (Number(e.calories) || 0), 0);
      
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }); // e.g., "Mon"
      
      week.push({ 
        id: dateStr,
        date: dateStr, 
        dayName: dayName, 
        calories: totalCalories, 
        entries: validEntries 
      });
    }
    return week;
  } catch (error) {
    console.error("History fetch error:", error);
    return [];
  }
}

export async function getStreak() {
  try {
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const entries = await getEntriesByDate(dateStr);
      if (entries.length > 0) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  } catch (error) {
    return 0;
  }
}

export async function saveGoals(goals) {
  await AsyncStorage.setItem('goals', JSON.stringify(goals));
}

export async function getGoals() {
  try {
    const data = await AsyncStorage.getItem('goals');
    return data ? JSON.parse(data) : { calories: 2000, protein: 150, carbs: 250, fat: 65 };
  } catch (error) {
    return { calories: 2000, protein: 150, carbs: 250, fat: 65 };
  }
}