import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, RefreshControl } from 'react-native';
import { fetchPreview } from './src/api.js';
import { wishlistService } from './src/services/wishlistService.js';


const Stack = createNativeStackNavigator();

function HomeScreen({ navigation }) {
  const [wishlistItems, setWishlistItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    loadWishlistItems();
  }, []);

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadWishlistItems();
    });

    return unsubscribe;
  }, [navigation]);

  const loadWishlistItems = async () => {
    try {
      console.log('Loading wishlist items...');
      const items = await wishlistService.getItems();
      console.log('Loaded items:', items);
      setWishlistItems(items);
    } catch (error) {
      console.error('Error loading wishlist items:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (id) => {
    try {
      await wishlistService.removeItem(id);
      await loadWishlistItems(); // Reload the list
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const calculateTotalSavings = () => {
    return wishlistItems.reduce((total, item) => total + (item.price || 0), 0);
  };

  const totalSavings = calculateTotalSavings();
  const goalAmount = 149999; // Goal in INR (₹49,999)
  const progressPercentage = Math.min((totalSavings / goalAmount) * 100, 100);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView 
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadWishlistItems} />
        }
      >
        <Text style={styles.heading}>MY DASHBOARD</Text>

        <View style={styles.card}>
          <Text style={styles.progressLabel}>Your progress</Text>
          <Text style={styles.savingsText}>You have saved ₹{totalSavings.toFixed(2)}</Text>
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
              <View style={[styles.progressMarker, styles.progressMarker1, progressPercentage >= 25 && styles.progressMarkerActive]} />
              <View style={[styles.progressMarker, styles.progressMarker2, progressPercentage >= 50 && styles.progressMarkerActive]} />
              <View style={[styles.progressMarker, styles.progressMarker3, progressPercentage >= 75 && styles.progressMarkerActive]} />
            </View>
            <Text style={styles.goalText}>Goal ₹{goalAmount.toFixed(2)}</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>₹{(goalAmount - totalSavings).toFixed(2)} to go</Text>
          </View>
        </View>

        <Text style={styles.subheading}>MY WISHLIST ({wishlistItems.length})</Text>

        {loading ? (
          <View style={styles.card}>
            <Text style={styles.loadingText}>Loading wishlist...</Text>
          </View>
        ) : wishlistItems.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Your wishlist is empty. Add some items to get started!</Text>
          </View>
        ) : (
          wishlistItems.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.itemImg} />
              ) : (
                <View style={[styles.itemImg, styles.placeholderImg]}>
                  <Text style={styles.placeholderText}>📦</Text>
                </View>
              )}
              <View style={styles.itemContent}>
                <Text style={styles.itemBrand}>{item.siteName}</Text>
                <Text style={styles.itemDesc}>{item.title}</Text>
                {item.description && (
                  <Text style={styles.itemDescription} numberOfLines={2}>
                    {item.description}
                  </Text>
                )}
              </View>
              <View style={styles.itemActions}>
                {item.price && (
                  <Text style={styles.itemPrice}>
                    {item.currency === 'USD' ? '$' : '₹'}{item.price.toFixed(2)} {item.currency || 'INR'}
                  </Text>
                )}
                <TouchableOpacity 
                  style={styles.removeButton}
                  onPress={() => removeItem(item.id)}
                >
                  <Text style={styles.removeButtonText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity style={styles.addRow} onPress={() => navigation.navigate('Add')}>
          <View style={styles.addCircle}><Text style={styles.addIcon}>+</Text></View>
          <Text style={styles.addText}>Add items to your Centscape Wishlist</Text>
        </TouchableOpacity>

        <Text style={styles.footerText}>
          Keep going! According to your spending habits you will reach your goal of ₹{goalAmount.toFixed(2)} in
        </Text>
        <Text style={styles.daysText}>58 DAYS!</Text>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>🏠</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>💰</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>🛒</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>⏰</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function AddScreen({ navigation }) {
  const [url, setUrl] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [error, setError] = React.useState(null);
  const [addingToWishlist, setAddingToWishlist] = React.useState(false);

  const onPreview = async () => {
    if (!url.trim()) return;
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await fetchPreview(url.trim());
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const addToWishlist = async () => {
    if (!result) return;
    
    console.log('Adding to wishlist:', result);
    setAddingToWishlist(true);
    try {
      const newItem = await wishlistService.addItem({
        title: result.title,
        image: result.image,
        price: result.price,
        currency: result.currency,
        siteName: result.siteName,
        sourceUrl: result.sourceUrl,
        description: result.description,
      });
      
      console.log('Successfully added item:', newItem);
      
      // Show success message and navigate back
      alert('Item added to wishlist successfully!');
      navigation.goBack();
    } catch (e) {
      console.error('Error adding to wishlist:', e);
      setError('Failed to add item to wishlist: ' + e.message);
    } finally {
      setAddingToWishlist(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
      
        <View style={styles.card}>
          <Text style={styles.inputLabel}>Paste product URL</Text>
          <TextInput
            style={styles.textInput}
            placeholder="https://example.com/product"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholderTextColor="#999"
          />
          <TouchableOpacity 
            style={[styles.pill, { alignSelf: 'flex-start', marginTop: 16 }]} 
            onPress={onPreview} 
            disabled={loading || !url.trim()}
          >
            <Text style={styles.pillText}>{loading ? 'Loading...' : 'Preview'}</Text>
          </TouchableOpacity>
          
          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          ) : null}
          
          {result ? (
            <View style={styles.previewContainer}>
              <Text style={styles.previewTitle}>Preview Result</Text>
              <View style={styles.previewCard}>
                <Text style={styles.itemBrand}>{result.siteName}</Text>
                <Text style={styles.itemDesc}>{result.title}</Text>
                {result.description && (
                  <Text style={styles.previewDescription}>{result.description}</Text>
                )}
                {result.price && (
                  <Text style={styles.itemPrice}>
                    {result.currency === 'USD' ? '$' : '₹'}{result.price.toFixed(2)} {result.currency || 'INR'}
                  </Text>
                )}
                <TouchableOpacity 
                  style={[styles.pill, { marginTop: 16, alignSelf: 'center' }]}
                  onPress={addToWishlist}
                  disabled={addingToWishlist}
                >
                  <Text style={styles.pillText}>
                    {addingToWishlist ? 'Adding...' : 'Add to Wishlist'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Add" component={AddScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e6f8e9' },
  scroll: { padding: 20, paddingBottom: 40 },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    backgroundColor: '#0a0',
    color: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
    borderRadius: 16,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    marginBottom: 24,
  },
  progressLabel: { color: '#666', marginBottom: 8 },
  savingsText: { color: '#28a745', fontSize: 20, fontWeight: '700', marginBottom: 12 },
  progressContainer: {
    marginBottom: 12,
  },
  progressTrack: {
    height: 10,
    backgroundColor: '#e5e5e5',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#28a745',
    borderRadius: 8,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  progressMarker: {
    width: 10,
    height: 10,
    borderRadius: 5,
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#e5e5e5',
    borderWidth: 2,
    borderColor: '#e5e5e5',
  },
  progressMarker1: {
    left: '25%',
    transform: [{ translateX: -5 }],
  },
  progressMarker2: {
    left: '50%',
    transform: [{ translateX: -5 }],
  },
  progressMarker3: {
    left: '75%',
    transform: [{ translateX: -5 }],
  },
  progressMarkerActive: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#28a745',
  },
  goalText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    marginTop: 8,
  },
  pill: {
    alignSelf: 'flex-end',
    backgroundColor: '#0a0',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginTop: 10,
  },
  pillText: { color: '#fff', fontWeight: '700' },
  subheading: {
    fontSize: 22,
    fontWeight: '800',
    backgroundColor: '#0a0',
    color: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    borderRadius: 16,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f9f4',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  itemImg: { width: 44, height: 44, marginRight: 12, borderRadius: 8, backgroundColor: '#ddd' },
  itemContent: {
    flex: 1,
    marginRight: 10,
  },
  itemBrand: { fontSize: 18, fontWeight: '800', color: '#111' },
  itemDesc: { color: '#444', marginTop: 2 },
  itemPrice: { fontWeight: '700', fontSize: 16, color: '#111' },
  addRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 20 },
  addCircle: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#0a0', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  addIcon: { color: '#fff', fontSize: 22 },
  addText: { fontSize: 16, color: '#111' },
  footerText: { color: '#333', marginTop: 16 },
  daysText: { textAlign: 'center', fontSize: 20, fontWeight: '800', marginTop: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backText: {
    fontSize: 16,
    color: '#0a0',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginLeft: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  errorContainer: {
    backgroundColor: '#f8d7da',
    borderColor: '#f5c6cb',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  errorText: {
    color: '#721c24',
    fontSize: 14,
  },
  previewContainer: {
    marginTop: 20,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
  },
  previewCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  previewDescription: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  loadingText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
  },
  removeButton: {
    padding: 5,
  },
  removeButtonText: {
    fontSize: 18,
    color: '#dc3545',
  },
  itemDescription: {
    color: '#666',
    fontSize: 14,
    marginTop: 2,
  },
  placeholderImg: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ddd',
  },
  placeholderText: {
    fontSize: 24,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navButton: {
    padding: 10,
  },
  navIcon: {
    fontSize: 24,
  },
});
