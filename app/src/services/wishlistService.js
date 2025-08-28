import AsyncStorage from '@react-native-async-storage/async-storage';

class WishlistService {
  constructor() {
    this.STORAGE_KEY = 'wishlist_items';
  }

  async addItem(item) {
    try {
      console.log('WishlistService: Adding item:', item);
      
      const newItem = {
        ...item,
        id: this.generateId(),
        addedAt: new Date().toISOString(),
        // Set default currency to INR if not specified
        currency: item.currency || 'INR',
      };

      console.log('WishlistService: Created new item:', newItem);

      const existingItems = await this.getItems();
      console.log('WishlistService: Existing items:', existingItems);
      
      const updatedItems = [...existingItems, newItem];
      console.log('WishlistService: Updated items array:', updatedItems);
      
      const jsonString = JSON.stringify(updatedItems);
      console.log('WishlistService: JSON string to store:', jsonString);
      
      await AsyncStorage.setItem(this.STORAGE_KEY, jsonString);
      console.log('WishlistService: Successfully stored in AsyncStorage');
      
      return newItem;
    } catch (error) {
      console.error('WishlistService: Error adding item:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error('Failed to add item to wishlist: ' + errorMessage);
    }
  }

  async getItems() {
    try {
      console.log('WishlistService: Getting items from storage key:', this.STORAGE_KEY);
      const itemsJson = await AsyncStorage.getItem(this.STORAGE_KEY);
      console.log('WishlistService: Raw items from storage:', itemsJson);
      
      if (!itemsJson) {
        console.log('WishlistService: No items found, returning empty array');
        return [];
      }
      
      const items = JSON.parse(itemsJson);
      console.log('WishlistService: Parsed items:', items);
      return items;
    } catch (error) {
      console.error('WishlistService: Error getting items:', error);
      return [];
    }
  }

  async removeItem(id) {
    try {
      console.log('WishlistService: Removing item with id:', id);
      const existingItems = await this.getItems();
      console.log('WishlistService: Existing items before removal:', existingItems);
      
      const updatedItems = existingItems.filter(item => item.id !== id);
      console.log('WishlistService: Items after removal:', updatedItems);
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedItems));
      console.log('WishlistService: Successfully updated storage after removal');
    } catch (error) {
      console.error('WishlistService: Error removing item:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error('Failed to remove item from wishlist: ' + errorMessage);
    }
  }

  async clearWishlist() {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('WishlistService: Error clearing wishlist:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error('Failed to clear wishlist: ' + errorMessage);
    }
  }

  async getItemCount() {
    try {
      const items = await this.getItems();
      return items.length;
    } catch (error) {
      console.error('WishlistService: Error getting wishlist count:', error);
      return 0;
    }
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}

export const wishlistService = new WishlistService();
