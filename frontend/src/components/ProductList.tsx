import React from 'react';
import { Product } from '../App';
import './ProductList.css';

interface ProductListProps {
  products: Product[];
  onProductSelect: (product: Product) => void;
  selectedProduct: Product | null;
}

const ProductList: React.FC<ProductListProps> = ({ products, onProductSelect, selectedProduct }) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processing':
        return '⏳';
      case 'complete':
        return '✅';
      case 'failed':
        return '❌';
      default:
        return '❓';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing':
        return '#ffc107';
      case 'complete':
        return '#28a745';
      case 'failed':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const getProductName = (product: Product) => {
    if (product.extractedData && product.extractedData.productName) {
      return product.extractedData.productName;
    }
    return `Product ${product.productId.substring(0, 8)}...`;
  };

  return (
    <div className="product-list">
      <h2>Processed Images ({products.length})</h2>
      
      {products.length === 0 ? (
        <div className="empty-state">
          <p>No images processed yet. Upload an image to get started!</p>
        </div>
      ) : (
        <div className="products">
          {products
            .sort((a, b) => b.timestamp - a.timestamp)
            .map((product) => (
              <div
                key={`${product.productId}-${product.timestamp}`}
                className={`product-item ${selectedProduct?.productId === product.productId ? 'selected' : ''}`}
                onClick={() => onProductSelect(product)}
              >
                <div className="product-header">
                  <span className="product-name">
                    {getProductName(product)}
                  </span>
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(product.processingStatus) }}
                  >
                    {getStatusIcon(product.processingStatus)} {product.processingStatus}
                  </span>
                </div>
                
                <div className="product-meta">
                  <small>{formatTimestamp(product.timestamp)}</small>
                </div>

                {product.extractedData && product.extractedData.brand && (
                  <div className="product-brand">
                    Brand: {product.extractedData.brand}
                  </div>
                )}

                {product.extractedData && product.extractedData.category && (
                  <div className="product-category">
                    Category: {product.extractedData.category}
                  </div>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default ProductList;
