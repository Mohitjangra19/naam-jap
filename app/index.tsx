import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// --- Types ---
interface History {
  [date: string]: number;
}

interface StatBoxProps {
  label: string;
  value: number;
}

// --- Configuration ---
const STORAGE_KEY = '@JapCounter:history';
const MALA_COUNT = 108; // Define the count for one mala

// --- Helper Functions ---
/**
 * Gets the current date as a "YYYY-MM-DD" string.
 */
const getTodayDateString = () => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Calculates malas from a total jap count.
 * @param count - The total number of japs.
 * @returns The total number of completed malas.
 */
const calculateMalas = (count: number): number => {
  return Math.floor(count / MALA_COUNT);
};

export default function App() {
  // --- State ---
  const [isLoading, setIsLoading] = useState(true);
  const [currentCount, setCurrentCount] = useState(0);
  
  // history is an object like: { "2025-11-01": 108, "2025-11-02": 500 }
  const [history, setHistory] = useState<History>({});

  // --- Data Loading Effect ---
  // Runs once on app startup to load data from local storage
  useEffect(() => {
    const loadData = async () => {
      try {
        const jsonHistory = await AsyncStorage.getItem(STORAGE_KEY);
        if (jsonHistory !== null) {
          setHistory(JSON.parse(jsonHistory));
        }
      } catch (e) {
        Alert.alert('Error', 'Failed to load data from storage.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // --- Core Functions ---
  /**
   * Increments the "This Session" counter.
   */
  const handleIncrement = () => {
    setCurrentCount(prevCount => prevCount + 1);
  };

  /**
   * Saves the "This Session" count to history, saves to storage, 
   * and resets the session count.
   */
  const handleSave = async () => {
    if (currentCount === 0) {
      // Don't save if there's nothing to save
      return;
    }

    const today = getTodayDateString();
    
    // Get the current total for today, or 0 if it doesn't exist
    const currentTodayTotal = history[today] || 0;
    
    // Add the new session count to today's total
    const newTodayTotal = currentTodayTotal + currentCount;

    // Create a new history object with the updated total for today
    const newHistory = {
      ...history,
      [today]: newTodayTotal,
    };

    try {
      // Save the updated history object to storage
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
      
      // Update the state
      setHistory(newHistory);
      setCurrentCount(0); // Reset session count
    } catch (e) {
      Alert.alert('Error', 'Failed to save data.');
    }
  };

  // --- Memoized Stats Calculations ---
  // These values are re-calculated only when the `history` state changes.
  
  const todayTotal = useMemo(() => {
    const today = getTodayDateString();
    return history[today] || 0;
  }, [history]);

  const allTimeTotal = useMemo(() => {
    // Sum all values in the history object
    return Object.values(history).reduce((sum: number, count: number) => sum + count, 0);
  }, [history]);

  // This converts the history object into a sorted array for the FlatList
  const historyList = useMemo(() => {
    return Object.keys(history)
      .map(date => ({
        date,
        count: history[date] as number,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) as { date: string; count: number }[]; // Newest first
  }, [history]);


  // --- Render ---

  // Show a loading spinner while data is being fetched
  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* === STATS HEADER === */}
      <View style={styles.statsContainer}>
        <StatBox label="This Session" value={currentCount} />
        <StatBox label="Total Today" value={todayTotal} />
        <StatBox label="All-Time Total" value={allTimeTotal} />
      </View>

      {/* === COUNTER BUTTON === */}
      <View style={styles.counterButtonContainer}>
        <TouchableOpacity
          style={styles.counterButton}
          onPress={handleIncrement}
          activeOpacity={0.7}
        >
          <Text style={styles.counterButtonText}>+1</Text>
          <View style={styles.counterLabelContainer}>
            <Text style={styles.counterLabel}>{currentCount} Japs</Text>
            <Text style={styles.counterMalaLabel}>
              {calculateMalas(currentCount)} Malas
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* === SAVE BUTTON === */}
      <TouchableOpacity
        style={styles.saveButton}
        onPress={handleSave}
      >
        <Text style={styles.saveButtonText}>Save Session</Text>
      </TouchableOpacity>
      
      {/* === HISTORY LIST === */}
      <Text style={styles.historyHeader}>History</Text>
      <FlatList
        data={historyList}
        keyExtractor={item => item.date}
        renderItem={({ item }) => (
          <View style={styles.historyItem}>
            <Text style={styles.historyDate}>{item.date}</Text>
            <View style={styles.historyCountContainer}>
              <Text style={styles.historyCount}>
                {item.count.toLocaleString()} Japs
              </Text>
              <Text style={styles.historyMala}>
                {calculateMalas(item.count).toLocaleString()} Malas
              </Text>
            </View>
          </View>
        )}
        style={styles.historyList}
      />
    </SafeAreaView>
  );
}

// A helper component to display stats with both Japs and Malas
const StatBox: React.FC<StatBoxProps> = ({ label, value }) => {
  const malas = calculateMalas(value);
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value.toLocaleString()}</Text>
      <Text style={styles.statMalaValue}>{malas.toLocaleString()} Malas</Text>
    </View>
  );
};

// --- STYLESHEET ---
// All styling is done using the built-in StyleSheet
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Dark background
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  // --- Stats Header ---
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingVertical: 10,
    backgroundColor: '#1e1e1e',
    borderRadius: 10,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 14,
    color: '#aaa',
  },
  statValue: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  statMalaValue: {
    fontSize: 14,
    color: '#FFA500', // Orange color for malas
  },
  // --- Counter Button ---
  counterButtonContainer: {
    flex: 1, // Make the button container take available space
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  counterButton: {
    width: 250,
    height: 250,
    borderRadius: 125, // Makes it a perfect circle
    backgroundColor: '#333333',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#FFA500', // Orange border
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  counterButtonText: {
    fontSize: 48,
    color: '#FFA500',
    fontWeight: 'bold',
  },
  counterLabelContainer: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  counterLabel: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  counterMalaLabel: {
    fontSize: 16,
    color: '#FFA500',
  },
  // --- Save Button ---
  saveButton: {
    backgroundColor: '#FFA500',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  saveButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // --- History ---
  historyHeader: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  historyList: {
    flex: 1, // Allows the list to scroll
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between', // Pushes date left, counts right
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  historyDate: {
    fontSize: 16,
    color: '#ccc',
  },
  historyCountContainer: {
    alignItems: 'flex-end', // Aligns Japs and Malas to the right
  },
  historyCount: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  historyMala: {
    fontSize: 14,
    color: '#FFA500',
  },
});