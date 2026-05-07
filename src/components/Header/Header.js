import React from 'react';
import './Header.css';

// formatDateTime 함수를 로컬에서 정의
const formatDateTime = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

const Header = ({ currentTime, selectedPage, onPageChange }) => {
  return (
    <div className="header">
      <div className="logo-section">
        <div className="logo">
          <img src="/images/uc-logo.png" alt="UC Logo"/>
        </div>
      </div>
      
      <div className="title-section">
        <div className="title">스마트 선박 관제 시스템</div>
        <div className="datetime">{formatDateTime(currentTime)}</div>
      </div>
      
      <div className="top-buttons">
        <button 
          className={`icon-button ${selectedPage === 'diagram' ? 'selected' : ''}`}
          onClick={() => onPageChange && onPageChange('diagram')}
        >
          <img 
            className="icon-image"
            src={selectedPage === 'diagram' ? '/images/diagram-icon-selected.png' : '/images/diagram-icon.png'}
            alt="다이어그램"
          />
          다이어그램
        </button>
        <button 
          className={`icon-button ${selectedPage === 'graph' ? 'selected' : ''}`}
          onClick={() => onPageChange && onPageChange('graph')}
        >
          <img 
            className="icon-image"
            src={selectedPage === 'graph' ? '/images/graph-icon-selected.png' : '/images/graph-icon.png'}
            alt="그래프"
          />
          그래프
        </button>
        <button 
          className={`icon-button ${selectedPage === 'map' ? 'selected' : ''}`}
          onClick={() => onPageChange && onPageChange('map')}
        >
          <img 
            className="icon-image"
            src={selectedPage === 'map' ? '/images/map-icon-selected.png' : '/images/map-icon.png'}
            alt="지도/카메라"
          />
          지도/카메라
        </button>
      </div>
    </div>
  );
};

export default Header;