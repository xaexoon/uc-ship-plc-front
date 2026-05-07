import React, { useState, useEffect } from 'react';
import Header from './components/Header/Header';
import Sidebar from './components/Sidebar/Sidebar';
import DiagramPage from './components/DiagramPage/DiagramPage';
import GraphPage from './components/GraphPage/GraphPage';

import MapPage from './components/MapPage/MapPage';
import { useApiPolling } from './hooks/useApiPolling';
import { useGpsData } from './hooks/useGpsData';
import { useGraphData } from './hooks/useGraphData';
import './App.css';

function App() {
  // ===================== 상태 관리 =====================
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedPage, setSelectedPage] = useState('diagram');
  const [isExiting, setIsExiting] = useState(false);

  // 커스텀 훅들 사용
  const {  
    plcData,
    plcAllData, 
    plcInfo,
    isConnected, 
    connectionStatus, 
    isPolling, 
    startPolling, 
    stopPolling 
  } = useApiPolling();

  const { 
    gpsData, 
    isGpsConnected, 
    startGpsPolling, 
    stopGpsPolling 
  } = useGpsData();


  const { 
    graphData, 
    selectedSensors, 
    setSelectedSensors, 
    graphableSensors, 
    sensorColors,
    toggleSensor,
    toggleAllSensors 
  } = useGraphData(plcData);


  // ===================== 이벤트 핸들러 =====================
  
  // 페이지 변경
  const handlePageChange = (pageId) => {
    setSelectedPage(pageId);
  };


  // ===================== useEffect 훅 =====================
  
  // 현재 시간 업데이트
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // API 폴링 초기화
  useEffect(() => {
    startPolling();
    
    const handleBeforeUnload = () => {
      stopPolling();
      stopGpsPolling();
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stopPolling();
      stopGpsPolling();
    };
  }, []);

  // 지도 페이지에서 GPS 폴링 자동 시작/중지
  useEffect(() => {
    if (selectedPage === 'map') {
      // 지도 페이지로 전환 시 GPS 폴링 시작
      setTimeout(() => {
        startGpsPolling();
      }, 1000); // 1초 후 시작 (지도 초기화 대기)
    } else {
      // 다른 페이지로 전환 시 GPS 폴링 중지
      stopGpsPolling();
    }
  }, [selectedPage, startGpsPolling, stopGpsPolling]);

  // ===================== 페이지 렌더링 함수 =====================
  
  const renderCurrentPage = () => {
    switch (selectedPage) {
      case 'diagram':
        return <DiagramPage plcData={plcData} />;
      case 'graph':
        return (
          <GraphPage
            plcData={plcData}  // plcAllData만 전달
          />
        );
      case 'map':
        return (
          <MapPage
            gpsData={gpsData}
            isGpsConnected={isGpsConnected}
            startGpsPolling={startGpsPolling}
            stopGpsPolling={stopGpsPolling}
          />
        );
      default:
        return <DiagramPage plcData={plcData} />;
    }
  };

  // ===================== 메인 렌더링 =====================
  return (
    <div className="app">
      <Header
        currentTime={currentTime}
        selectedPage={selectedPage}
        onPageChange={handlePageChange}
      />

      <div className="main-content">
        <Sidebar
          isConnected={isConnected}
          connectionStatus={connectionStatus}
          plcAllData={plcAllData}          
          plcInfo={plcInfo}
        />

        <div className="right-panel">
          {renderCurrentPage()}
        </div>
      </div>
    </div>
  );
}

export default App;