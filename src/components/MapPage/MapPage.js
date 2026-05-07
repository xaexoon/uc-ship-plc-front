// components/MapPage/MapPage.js
import React from 'react';
import MapContainer from './MapContainer';
import CameraContainer from './CameraContainer';
import './MapPage.css';

const MapPage = () => {
  return (
    <div className="map-page-container">
      {/* 왼쪽: 지도 영역 */}
      <div className="map-section">
        <h3>지도</h3>      
        <div className="map-content">
          <MapContainer />
        </div>
      </div>

      {/* 오른쪽: 카메라 영역 */}
      <div className="camera-section">
        <h3>카메라</h3>
        
        <div className="camera-content">
          <CameraContainer 
            enableStream={true}
            streamUrl="http://192.168.1.214/stream"
          />
        </div>
      </div>
    </div>
  );
};

export default MapPage;