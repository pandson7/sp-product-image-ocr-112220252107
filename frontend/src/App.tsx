import React, { useState, useEffect } from 'react';
import './App.css';
import ImageUpload from './components/ImageUpload';
import ProductList from './components/ProductList';
import ProductDisplay from './components/ProductDisplay';

const API_BASE_URL = 'https://zinaafgyf7.execute-api.us-east-1.amazonaws.com/prod';

export interface Product {
  productId: string;
  timestamp: number;
  imageUrl?: string;
  processingStatus: 'processing' | 'complete' | 'failed';
  extractedData?: any;
  errorMessage?: string;
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  useEffect(() => {
    fetchProducts();
    const interval = setInterval(fetchProducts, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const handleUploadSuccess = () => {
    fetchProducts();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Product Image OCR System</h1>
      </header>
      
      <main className="App-main">
        <div className="upload-section">
          <ImageUpload 
            apiBaseUrl={API_BASE_URL} 
            onUploadSuccess={handleUploadSuccess}
          />
        </div>

        <div className="content-section">
          <div className="products-list">
            <ProductList 
              products={products}
              onProductSelect={setSelectedProduct}
              selectedProduct={selectedProduct}
            />
          </div>

          <div className="product-details">
            {selectedProduct && (
              <ProductDisplay product={selectedProduct} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
