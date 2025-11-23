import React from 'react';
import { Product } from '../App';
import './ProductDisplay.css';

interface ProductDisplayProps {
  product: Product;
}

const ProductDisplay: React.FC<ProductDisplayProps> = ({ product }) => {
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const renderExtractedData = () => {
    if (!product.extractedData) {
      return <p>No extracted data available</p>;
    }

    if (product.extractedData.error) {
      return (
        <div className="error-data">
          <h4>Processing Error</h4>
          <p>{product.extractedData.error}</p>
          {product.extractedData.rawResponse && (
            <details>
              <summary>Raw Response</summary>
              <pre>{product.extractedData.rawResponse}</pre>
            </details>
          )}
        </div>
      );
    }

    return (
      <div className="extracted-data">
        {product.extractedData.productName && (
          <div className="data-field">
            <label>Product Name:</label>
            <span>{product.extractedData.productName}</span>
          </div>
        )}

        {product.extractedData.brand && (
          <div className="data-field">
            <label>Brand:</label>
            <span>{product.extractedData.brand}</span>
          </div>
        )}

        {product.extractedData.category && (
          <div className="data-field">
            <label>Category:</label>
            <span>{product.extractedData.category}</span>
          </div>
        )}

        {product.extractedData.price && (
          <div className="data-field">
            <label>Price:</label>
            <span>
              {product.extractedData.price.currency} {product.extractedData.price.value}
            </span>
          </div>
        )}

        {product.extractedData.dimensions && (
          <div className="data-field">
            <label>Dimensions:</label>
            <span>
              {product.extractedData.dimensions.length} x {product.extractedData.dimensions.width} x {product.extractedData.dimensions.height} {product.extractedData.dimensions.unit}
            </span>
          </div>
        )}

        {product.extractedData.weight && (
          <div className="data-field">
            <label>Weight:</label>
            <span>
              {product.extractedData.weight.value} {product.extractedData.weight.unit}
            </span>
          </div>
        )}

        {product.extractedData.description && (
          <div className="data-field description">
            <label>Description:</label>
            <p>{product.extractedData.description}</p>
          </div>
        )}

        {product.extractedData.additionalSpecs && Object.keys(product.extractedData.additionalSpecs).length > 0 && (
          <div className="data-field">
            <label>Additional Specifications:</label>
            <div className="additional-specs">
              {Object.entries(product.extractedData.additionalSpecs).map(([key, value]) => (
                <div key={key} className="spec-item">
                  <strong>{key}:</strong> {String(value)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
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

  return (
    <div className="product-display">
      <div className="product-header">
        <h2>Product Details</h2>
        <span 
          className="status-badge"
          style={{ backgroundColor: getStatusColor(product.processingStatus) }}
        >
          {product.processingStatus}
        </span>
      </div>

      <div className="product-info">
        <div className="info-field">
          <label>Product ID:</label>
          <span className="product-id">{product.productId}</span>
        </div>

        <div className="info-field">
          <label>Processed:</label>
          <span>{formatTimestamp(product.timestamp)}</span>
        </div>

        {product.imageUrl && (
          <div className="info-field">
            <label>Image Location:</label>
            <span className="image-url">{product.imageUrl}</span>
          </div>
        )}
      </div>

      <div className="extraction-results">
        <h3>Extracted Information</h3>
        
        {product.processingStatus === 'processing' && (
          <div className="processing-indicator">
            <div className="spinner"></div>
            <p>Processing image... Please wait.</p>
          </div>
        )}

        {product.processingStatus === 'failed' && (
          <div className="error-message">
            <h4>Processing Failed</h4>
            <p>{product.errorMessage || 'Unknown error occurred'}</p>
          </div>
        )}

        {product.processingStatus === 'complete' && renderExtractedData()}
      </div>
    </div>
  );
};

export default ProductDisplay;
