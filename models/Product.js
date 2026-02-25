const fs = require('fs');
const path = require('path');

const PRODUCTS_FILE = path.join(__dirname, '..', 'views', 'products.json');

// Helper functions to read/write products from JSON file
function readProducts() {
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : (data.canteen_inventory || []);
  } catch (e) {
    return [];
  }
}

function writeProducts(products) {
  const data = { canteen_inventory: products };
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// Product model class with static methods
class Product {
  constructor(data) {
    this.id = data.id || Date.now();
    this.product_name = data.product_name;
    this.price = data.price;
    this.description = data.description;
    this.category = data.category || 'Snacks';
    this.image_url = data.image_url;
    this.isAvailable = data.isAvailable !== false;
    this.isVeg = data.isVeg !== undefined ? data.isVeg : true;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  save() {
    const products = readProducts();
    const existingIndex = products.findIndex(p => p.id === this.id);
    
    if (existingIndex >= 0) {
      products[existingIndex] = { ...products[existingIndex], ...this };
    } else {
      products.push(this);
    }
    
    writeProducts(products);
    return this;
  }

  static find(query = {}) {
    let products = readProducts();
    
    if (query.category) {
      products = products.filter(p => p.category === query.category);
    }
    
    if (query.isVeg !== undefined) {
      products = products.filter(p => p.isVeg === query.isVeg);
    }
    
    if (query.isAvailable !== undefined) {
      products = products.filter(p => p.isAvailable === query.isAvailable);
    }
    
    return products;
  }

  static findOne(query) {
    const products = readProducts();
    if (query.id) {
      return products.find(p => p.id === parseInt(query.id)) || null;
    }
    return null;
  }

  static findById(id) {
    const products = readProducts();
    return products.find(p => p.id === parseInt(id)) || null;
  }

  static updateOne(query, update) {
    const products = readProducts();
    const index = products.findIndex(p => p.id === parseInt(query.id));
    if (index >= 0) {
      products[index] = { ...products[index], ...update };
      writeProducts(products);
      return products[index];
    }
    return null;
  }

  static create(data) {
    const product = new Product(data);
    return product.save();
  }

  static deleteOne(query) {
    let products = readProducts();
    const index = products.findIndex(p => p.id === parseInt(query.id));
    if (index >= 0) {
      products.splice(index, 1);
      writeProducts(products);
      return true;
    }
    return false;
  }
}

module.exports = Product;
