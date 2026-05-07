import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './App.css';

function App() {
  // ===================== 상태 관리 =====================
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isConnected, setIsConnected] = useState(false);
  const [selectedPage, setSelectedPage] = useState('diagram');
  const [connectionStatus, setConnectionStatus] = useState('연결 안됨');
  
  // PLC 데이터 상태
  const [plcAllData, setPlcAllData] = useState({});
  
  // API 폴링 관련 상태
  const [isPolling, setIsPolling] = useState(false);
  
  // GPS 데이터 상태 추가
  const [gpsData, setGpsData] = useState(null);
  const [isGpsConnected, setIsGpsConnected] = useState(false);
  const [gpsPollingInterval, setGpsPollingInterval] = useState(null);
    
  // 폴링 설정
  const POLLING_INTERVAL = 1000; // 1초마다 API 호출
  const API_BASE_URL = 'http://127.0.0.1:8000'; // 백엔드 API URL
  const API_ENDPOINT = '/api/plc/data';

  // 센서별 단위를 반환하는 함수
  const getUnitForSensor = (sensorKey) => {
    const unitMap = {
      // Level 센서들
      'F.O_Storage_Tank_Level': 'L',
      'F.O_Transfer_Tank_Level': 'L', 
      'F.O_Service_Tank_Level': 'L',
      
      // Pressure 센서들
      'F.O_Transfer_Pump_Discharge_Pressure': 'bar',
      'F.O_Supply_Pump_Discharge_Pressure': 'bar',
      'F.W_Hydrophore_Tank_Pressure': 'bar',
      'H.W_Line_Pressure': 'bar',
      'C.W_Inlet_Line_Pressure': 'bar',
      
      // Temperature 센서들
      'F.W_Heater_Tank_Temperature': '°C',
      'H.W_Outlet_Line_Temp': '°C',
      
      // 추가 센서들의 단위
      'Engine_Oil_Pressure': 'bar',
      'Engine_Water_Temp': '°C',
      'Fuel_Flow_Rate': 'L/min',
      'Generator_Voltage': 'V',
      'Generator_Current': 'A',
      'Generator_Frequency': 'Hz',
      'Battery_Voltage': 'V',
      'Exhaust_Gas_Temp': '°C',
      'Turbo_Pressure': 'bar',
      'Air_Filter_Diff_Pressure': 'bar',
      'Cooling_Water_Flow': 'L/min',
      'Fuel_Tank_Level': 'L',
      'Lube_Oil_Level': 'L',
      'Hydraulic_Oil_Pressure': 'bar'
    };
    
    return unitMap[sensorKey] || ''; // 매핑되지 않은 센서는 단위 없음
  };

  // 그래프용 센서 목록을 plcAllData의 모든 키로 변경
  const graphableSensors = useMemo(() => {
    // plcAllData에서 토글 타입이 아닌 모든 센서를 추출
    const toggleSensors = ['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'];
    
    return Object.keys(plcAllData)
      .filter(key => !toggleSensors.includes(key))
      .map(key => ({
        key: key,
        title: key.replace(/_/g, ' '), // 언더스코어를 공백으로 변경하여 제목 생성
        value: plcAllData[key]?.value || "-",
        unit: getUnitForSensor(key)
      }));
  }, [plcAllData]);

  // 센서별 색상을 동적으로 생성하는 함수
  const generateSensorColors = (sensors) => {
    const colors = [
      '#8884d8', '#ff7300', '#82ca9d', '#8dd1e1', '#ffb347', '#ff6b6b',
      '#ffc658', '#d084d0', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
      '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43', '#f0932b',
      '#eb4d4b', '#6ab04c', '#7bed9f', '#70a1ff', '#5352ed', '#ff6348'
    ];
    
    const colorMap = {};
    sensors.forEach((sensor, index) => {
      colorMap[sensor.key] = colors[index % colors.length];
    });
    
    return colorMap;
  };

  // 수정된 센서 색상 (동적 생성)
  const sensorColors = useMemo(() => 
    generateSensorColors(graphableSensors), 
    [graphableSensors]
  );

  // 초기 선택된 센서를 처음 몇 개로 제한
  const [selectedSensors, setSelectedSensors] = useState(['F.O_Transfer_Tank_Level', 'F.O_Service_Tank_Level']);
  const [isExiting, setIsExiting] = useState(false);
  
  // 그래프 데이터 포인트 개수 고정 설정 (1초 단위, 10개)
  const GRAPH_DATA_POINTS = 10; // 10개 데이터 포인트 (10초간)
  const UPDATE_INTERVAL = 1000; // 1초마다 업데이트

  // 최신 데이터를 임시 저장할 ref
  const latestDataRef = useRef(null);
  
  // API 폴링 관련 ref
  const pollingIntervalRef = useRef(null);
  const abortControllerRef = useRef(null);

  // 그래프 데이터 초기화 - 고정된 개수로 초기화
  const [graphData, setGraphData] = useState(() => {
    const initialData = [];
    for (let i = 0; i < GRAPH_DATA_POINTS; i++) {
      const time = new Date(Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000).toLocaleTimeString();
      const dataPoint = {
        time: time,
        timestamp: Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000,
        // 기본 센서들
        'F.O_Transfer_Tank_Level': parseFloat((Math.random() * 100 + 500).toFixed(2)),
        'F.O_Transfer_Pump_Discharge_Pressure': parseFloat((Math.random() * 3 + 8).toFixed(2)),
        'F.O_Service_Tank_Level': parseFloat((Math.random() * 50 + 200).toFixed(2)),
        'F.O_Supply_Pump_Discharge_Pressure': parseFloat((Math.random() * 4 + 12).toFixed(2)),
        'F.W_Hydrophore_Tank_Pressure': parseFloat((Math.random() * 3 + 5).toFixed(2)),
        'F.W_Heater_Tank_Temperature': parseFloat((Math.random() * 20 + 60).toFixed(2)),
        'H.W_Line_Pressure': parseFloat((Math.random() * 5 + 10).toFixed(2)),
        'C.W_Inlet_Line_Pressure': parseFloat((Math.random() * 2 + 6).toFixed(2)),
        'H.W_Outlet_Line_Temp': parseFloat((Math.random() * 15 + 70).toFixed(2))
      };
      initialData.push(dataPoint);
    }
    return initialData;
  });

  // ===================== GPS API 관련 함수 =====================

  // GPS API 호출 함수
  const fetchGpsData = async () => {
    try {
      console.log('GPS 데이터 요청 시작:', `${API_BASE_URL}/api/get/gps`);
      
      const response = await fetch(`${API_BASE_URL}/api/get/gps`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();
      console.log('GPS API 응답 데이터:', responseData);

      if (responseData.status === 'success' && responseData.data) {
        const gpsInfo = {
          latitude: responseData.data.lat,
          longitude: responseData.data.lon,                    
        };
        
        setGpsData(gpsInfo);
        setIsGpsConnected(true);
        console.log("GPS 데이터 업데이트:", gpsInfo);
        
        return true;
      } else {
        console.log('GPS 데이터 없음');
        setIsGpsConnected(false);
        return false;
      }
      
    } catch (error) {
      console.error('GPS 데이터 가져오기 오류:', error);
      setIsGpsConnected(false);
      return false;
    }
  };

  // GPS 폴링 시작 함수
  const startGpsPolling = () => {
    if (gpsPollingInterval) {
      console.log('GPS 폴링이 이미 실행 중입니다.');
      return;
    }

    console.log('GPS 폴링 시작');
    
    // 즉시 첫 번째 요청 실행
    fetchGpsData();

    // 3초마다 GPS 데이터 폴링
    const interval = setInterval(() => {
      fetchGpsData();
    }, 3000);
    
    setGpsPollingInterval(interval);
  };

  // GPS 폴링 중지 함수
  const stopGpsPolling = () => {
    if (gpsPollingInterval) {
      console.log('GPS 폴링 중지');
      clearInterval(gpsPollingInterval);
      setGpsPollingInterval(null);
    }
  };

  // ===================== PLC API 관련 함수 =====================

  // PLC 데이터를 API로부터 가져오는 함수
  const fetchPlcData = async () => {
    // 이전 요청이 있다면 취소
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // 새로운 AbortController 생성
    abortControllerRef.current = new AbortController();

    try {
      console.log('API 데이터 요청 시작:', `${API_BASE_URL}${API_ENDPOINT}`);
      
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINT}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: abortControllerRef.current.signal,
        timeout: 5000, // 5초 타임아웃
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();
      console.log('API 응답 데이터:', responseData);

      // API 응답 형식에 따른 데이터 처리
      let plcData = {};
      
      if (responseData.status === 'success' && responseData.data) {
        // 성공 응답의 경우
        plcData = responseData.data;
      } else if (responseData.data) {
        // 직접 데이터가 있는 경우
        plcData = responseData.data;
      } else {
        // 전체 응답이 데이터인 경우
        plcData = responseData;
      }

      // PLC 데이터 업데이트
      setPlcAllData(plcData);
      console.log("PLC 데이터 업데이트:", Object.keys(plcData).length, "개 센서");
      
      // 연결 상태 업데이트
      setIsConnected(true);
      setConnectionStatus('연결됨');
      

      // 그래프용 데이터 처리 - 토글 센서 제외하고 모든 센서 포함
      const extractedData = {};
      const toggleSensors = ['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'];
      
      Object.keys(plcData).forEach(key => {
        if (!toggleSensors.includes(key)) {
          const sensorObj = plcData[key];
          // 값이 객체인 경우 value 속성을 사용, 아니면 직접 값 사용
          extractedData[key] = (typeof sensorObj === 'object' && sensorObj.value !== undefined) 
            ? sensorObj.value 
            : sensorObj;
        }
      });

      // 최신 데이터를 ref에 저장 (즉시 그래프 업데이트하지 않음)
      latestDataRef.current = {
        time: new Date().toLocaleTimeString(),
        timestamp: Date.now(),
        ...extractedData
      };

      return true; // 성공
      
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('API 요청이 취소되었습니다.');
        return false;
      }
      
      console.error('API 데이터 가져오기 오류:', error);            
      
      return false; // 실패
    }
  };

  // API 폴링 시작
  const startPolling = () => {
    if (isPolling) {
      console.log('이미 폴링이 시작되었습니다.');
      return;
    }

    console.log('API 폴링 시작');
    setIsPolling(true);
    setConnectionStatus('연결됨');

    // 즉시 첫 번째 요청 실행
    fetchPlcData();

    // 주기적으로 API 호출
    pollingIntervalRef.current = setInterval(() => {
      fetchPlcData();
    }, POLLING_INTERVAL);
  };

  // API 폴링 중지
  const stopPolling = () => {
    console.log('API 폴링 중지');
    setIsPolling(false);
    
    // 인터벌 정리
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    // 진행 중인 요청 취소
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    setIsConnected(false);
    setConnectionStatus('연결 해제됨');    
  };

  // ===================== 데이터 정의 =====================
  
  // Diagram 페이지용 센서 데이터 (기존 9개 + 토글 3개)
  const diagramData = useMemo(() => [
    { key: "F.O_Storage_Tank_Level", title: "F.O Storage Tank Level", value: plcAllData['F.O_Storage_Tank_Level']?.value || "-", unit: "L" },
    { key: "F.O_Transfer_Pump_Discharge_Pressure", title: "F.O Transfer Pump Discharge Pressure", value: plcAllData['F.O_Transfer_Pump_Discharge_Pressure']?.value || "-", unit: "bar" },
    { key: "F.O_Service_Tank_Level", title: "F.O Service Tank Level", value: plcAllData['F.O_Service_Tank_Level']?.value || "-", unit: "L" },
    { key: "F.O_Supply_Pump_Discharge_Pressure", title: "F.O Supply Pump Discharge Pressure", value: plcAllData['F.O_Supply_Pump_Discharge_Pressure']?.value || "-", unit: "bar" },
    { key: "F.W_Hydrophore_Tank_Pressure", title: "F.W Hydrophore Tank Pressure", value: plcAllData['F.W_Hydrophore_Tank_Pressure']?.value || "-", unit: "bar" },
    { key: "F.W_Heater_Tank_Temperature", title: "F.W Heater Tank Temperature", value: plcAllData['F.W_Heater_Tank_Temperature']?.value || "-", unit: "°C" },
    { key: "H.W_Line_Pressure", title: "H.W Line Pressure", value: plcAllData['H.W_Line_Pressure']?.value || "-", unit: "bar" },
    { key: "C.W_Inlet_Line_Pressure", title: "C.W Inlet Line Pressure", value: plcAllData['C.W_Inlet_Line_Pressure']?.value || "-", unit: "bar" },
    { key: "H.W_Outlet_Line_Temp", title: "H.W Outlet Line Temp", value: plcAllData['H.W_Outlet_Line_Temp']?.value || "-", unit: "°C" },
    // 토글 항목들 (읽기 전용)
    { key: "H.W_Heater_Run", title: "H.W Heater Run", value: plcAllData['H.W_Heater_Run']?.value ? "ON" : "OFF", isToggle: true },
    { key: "F.O_Transfer_Pump_Run", title: "F.O Transfer Pump Run", value: plcAllData['F.O_Transfer_Pump_Run']?.value ? "ON" : "OFF", isToggle: true },
    { key: "F.O_Supply_Pump_Run", title: "F.O Supply Pump Run", value: plcAllData['F.O_Supply_Pump_Run']?.value ? "ON" : "OFF", isToggle: true },
  ], [plcAllData]);

  // 알람 리스트
  const alarmList = [
    {key :'Transfer_Section_Alarm', title:'Section Section', status: plcAllData['Transfer_Section_Alarm']?.value ? 'active' : 'normal'},
    {key :'Supply_Section_Alarm', title:'Supply Section', status: plcAllData['Supply_Section_Alarm']?.value ? 'active' : 'normal' },
    {key :'Pressure_Section_Alarm', title:'Press Section', status: plcAllData['Pressure_Section_Alarm']?.value ? 'active' : 'normal' },
    {key :'Heater_Section_Alarm', title:'Heater Section', status: plcAllData['Heater_Section_Alarm']?.value ? 'active' : 'normal' },
    {key :'Heater_Exchange_Section_Alarm', title:'Heat Exchang Section', status: plcAllData['Heater_Exchange_Section_Alarm']?.value ? 'active' : 'normal' },
    {key :'Electric_Section_Alarm', title:'Electric Section', status: plcAllData['Electric_Section_Alarm']?.value ? 'active' : 'normal' }
  ];

  // ===================== 지도 관련 컴포넌트 =====================

  // 구글맵 컴포넌트
  const GoogleMapContainer = ({ gpsData, isGpsConnected }) => {
    const mapRef = useRef(null);
    const googleMapRef = useRef(null);
    const markerRef = useRef(null);
    const infoWindowRef = useRef(null);

    useEffect(() => {
      // 구글맵 초기화
      const initMap = () => {
        if (!googleMapRef.current && window.google && window.google.maps) {
          // 기본 위치 (울산)
          const defaultPosition = { lat: 35.5384, lng: 129.3114 };
          
          // 지도 생성
          googleMapRef.current = new window.google.maps.Map(mapRef.current, {
            center: defaultPosition,
            zoom: 13,
            mapTypeId: 'roadmap',
            styles: [
              {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
              }
            ]
          });

          // 기본 마커 생성
          markerRef.current = new window.google.maps.Marker({
            position: defaultPosition,
            map: googleMapRef.current,
            title: 'GPS 위치',
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="20" cy="20" r="18" fill="#4285F4" stroke="#ffffff" stroke-width="3"/>
                  <circle cx="20" cy="20" r="8" fill="#ffffff"/>
                </svg>
              `),
              scaledSize: new window.google.maps.Size(40, 40),
              anchor: new window.google.maps.Point(20, 20)
            }
          });

          // 정보창 생성
          infoWindowRef.current = new window.google.maps.InfoWindow({
            content: 'GPS 신호 대기 중...'
          });

          // 마커 클릭 시 정보창 표시
          markerRef.current.addListener('click', () => {
            infoWindowRef.current.open(googleMapRef.current, markerRef.current);
          });

          // 초기 정보창 표시
          infoWindowRef.current.open(googleMapRef.current, markerRef.current);
        }
      };

      // 구글맵 API 로드 확인 후 초기화
      if (window.google && window.google.maps) {
        initMap();
      } else {
        // API 로드 대기
        const checkGoogleMaps = setInterval(() => {
          if (window.google && window.google.maps) {
            clearInterval(checkGoogleMaps);
            initMap();
          }
        }, 100);

        return () => clearInterval(checkGoogleMaps);
      }
    }, []);

    useEffect(() => {
      // GPS 데이터가 업데이트될 때 마커 위치 변경
      if (gpsData && gpsData.latitude && gpsData.longitude && googleMapRef.current && markerRef.current) {
        const newLat = parseFloat(gpsData.latitude);
        const newLng = parseFloat(gpsData.longitude);
        const newPosition = { lat: newLat, lng: newLng };
        
        // 마커 위치 업데이트
        markerRef.current.setPosition(newPosition);
        
        // 지도 중심 이동
        googleMapRef.current.setCenter(newPosition);
        googleMapRef.current.setZoom(15);
        
        // 정보창 내용 업데이트
        const infoContent = `
          <div style="text-align: center; font-family: Arial, sans-serif; padding: 10px;">
            <div style="font-size: 16px; font-weight: bold; color: #1976D2; margin-bottom: 8px;">
              🛰️ GPS 위치
            </div>
            <div style="margin-bottom: 4px;"><strong>디바이스:</strong> ${gpsData.device_id}</div>
            <div style="margin-bottom: 4px;"><strong>위도:</strong> ${newLat.toFixed(6)}</div>
            <div style="margin-bottom: 4px;"><strong>경도:</strong> ${newLng.toFixed(6)}</div>
            <div style="color: #666; font-size: 12px;"><strong>업데이트:</strong> ${gpsData.lastUpdate}</div>
          </div>
        `;
        
        infoWindowRef.current.setContent(infoContent);
        
        console.log(`구글맵 마커 위치 업데이트: ${newLat}, ${newLng}`);
      }
    }, [gpsData]);

    return (
      <div className="map-container">
        {/* 구글맵 컨테이너 */}
        <div ref={mapRef} className="google-map"></div>
        
        {/* GPS 상태 오버레이 */}
        <div className="gps-status-overlay">
          <div className="gps-status-header">
            <div className={`gps-status-indicator ${isGpsConnected ? 'connected' : 'disconnected'}`}></div>
            <strong>{isGpsConnected ? '🟢 GPS 연결됨' : '🔴 GPS 연결 끊김'}</strong>
          </div>
          
          {gpsData && (
            <div className="gps-status-details">
              <div>위도: {parseFloat(gpsData.latitude).toFixed(6)}</div>
              <div>경도: {parseFloat(gpsData.longitude).toFixed(6)}</div>
              <div>업데이트: {gpsData.lastUpdate}</div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // 카메라 컴포넌트 (기존 유지)
  const CameraContainer = () => {
    return (
      <div className="camera-container">
        <div className="camera-placeholder">
          <div className="camera-icon">🚧</div>
          <div className="camera-title">카메라 스트림</div>
          <div className="camera-subtitle">추후 ESP32 카메라 연결 예정</div>
        </div>
      </div>
    );
  };

  // ===================== 이벤트 핸들러 =====================
  
  // 센서 선택 토글
  const toggleSensor = (sensorKey) => {
    setSelectedSensors(prev => {
      if (prev.includes(sensorKey)) {
        return prev.filter(key => key !== sensorKey);
      } else {
        return [...prev, sensorKey];
      }
    });
  };

  // 모든 센서 선택/해제
  const toggleAllSensors = () => {
    console.log('toggleAllSensors - selectedSensors.length:', selectedSensors.length);
    console.log('toggleAllSensors - graphableSensors.length:', graphableSensors.length);
    
    if (selectedSensors.length === graphableSensors.length && graphableSensors.length > 0) {
      console.log('모든 센서 해제');
      setSelectedSensors([]);
    } else {
      console.log('모든 센서 선택');
      setSelectedSensors(graphableSensors.map(sensor => sensor.key));
    }
  };

  // 페이지 변경
  const handleTopButton = (buttonName, pageId) => {
    setSelectedPage(pageId);
  };

  // 프로그램 종료
  const handleExit = async () => {
    if (isExiting) return; // 중복 클릭 방지
    
    const confirmExit = window.confirm('프로그램을 종료하시겠습니까?');
    
    if (confirmExit) {
      setIsExiting(true);
      
      // API 폴링 중지
      stopPolling();
      stopGpsPolling();
      
      // 백엔드 API 호출과 웹뷰 종료를 동시에 시도
      try {
        // 백엔드 EXIT API 호출 (백그라운드에서)
        fetch('http://127.0.0.1:8000/api/exit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'exit_program',
            timestamp: new Date().toISOString(),
            source: 'frontend_exit_button'
          })
        }).then(response => {
          console.log('EXIT API 호출 완료:', response.ok);
        }).catch(error => {
          console.log('EXIT API 호출 실패:', error);
        });
        
      } catch (error) {
        console.log('EXIT API 호출 중 오류:', error);
      }
      
      // API 호출과 관계없이 즉시 웹뷰 종료 시도
      closeWebView();
    }
  };

  const closeWebView = () => {
    try {
      console.log('웹뷰 종료 시도');
      
      // PyWebView API (ui.exe가 PyWebView로 만들어진 경우)
      if (window.pywebview && window.pywebview.api && window.pywebview.api.close_app) {
        console.log('PyWebView API로 종료');
        window.pywebview.api.close_app();
        return;
      }
      
      // Electron API (ui.exe가 Electron으로 만들어진 경우)
      if (window.electronAPI && window.electronAPI.closeApp) {
        console.log('Electron API로 종료');
        window.electronAPI.closeApp();
        return;
      }
      
      // 커스텀 API (ui.exe에서 직접 정의한 경우)
      if (window.uiAPI && window.uiAPI.exit) {
        console.log('커스텀 API로 종료');
        window.uiAPI.exit();
        return;
      }
      
      // CEF (Chromium Embedded Framework) API
      if (window.cefQuery) {
        console.log('CEF API로 종료');
        window.cefQuery({
          request: 'exit_application',
          onSuccess: function(response) {
            console.log('CEF 종료 요청 성공');
          },
          onFailure: function(error_code, error_message) {
            console.log('CEF 종료 요청 실패');
          }
        });
        return;
      }
      
      // 일반 브라우저 창 닫기 (브라우저에서 테스트 시)
      if (window.close) {
        console.log('일반 창 닫기로 종료');
        window.close();
        return;
      }
      
      // 최후의 수단 - 페이지 리다이렉트
      console.log('빈 페이지로 이동');
      window.location.href = 'about:blank';
      
    } catch (error) {
      console.error('웹뷰 종료 실패:', error);
      // 최후의 수단으로 페이지 이동
      window.location.href = 'about:blank';
    }
  };

  // 시간 포맷팅
  const formatDateTime = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  // ===================== useEffect 훅 =====================
  
  // 일정한 간격으로 그래프 업데이트
  useEffect(() => {
    const updateTimer = setInterval(() => {
      if (latestDataRef.current) {
        setGraphData(prevData => {
          if (!Array.isArray(prevData)) {
            // 초기 데이터가 배열이 아닌 경우, 고정된 크기로 초기화
            const initialData = [];
            for (let i = 0; i < GRAPH_DATA_POINTS; i++) {
              const extractedData = {};
              Object.keys(latestDataRef.current).forEach(key => {
                if (key !== 'time' && key !== 'timestamp') {
                  extractedData[key] = latestDataRef.current[key];
                }
              });
              
              initialData.push({
                time: new Date(Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000).toLocaleTimeString(),
                timestamp: Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000,
                ...extractedData
              });
            }
            return initialData;
          }
          
          // 기존 데이터를 유지하면서 새 데이터만 추가 (슬라이딩 윈도우)
          const newData = [...prevData.slice(1), latestDataRef.current];
          
          // 정확히 GRAPH_DATA_POINTS 개수 유지
          if (newData.length > GRAPH_DATA_POINTS) {
            return newData.slice(-GRAPH_DATA_POINTS);
          }
          
          return newData;
        });
        
        // 데이터 사용 후 null로 설정하지 않음 (마지막 데이터 유지)
      }
    }, UPDATE_INTERVAL);

    return () => clearInterval(updateTimer);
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

  // 현재 시간 업데이트
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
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
  }, [selectedPage]);

  useEffect(() => {
    console.log('PLC ALL DATA : ', plcAllData);
  }, [plcAllData])

  // ===================== 렌더링 함수 =====================
  
  // 다이어그램 페이지
  const renderDiagramPage = () => (
    <div className="diagram-container">
      <div className="data-grid">
        <div className="data-section">
          {diagramData.map((item, index) => (
            <div key={index} className="data-item">
              <img 
                className="data-icon-image"
                src={`/images/${item.key}.png`}
                alt={item.title}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="data-icon-fallback" style={{display: 'none'}}>⚙️</div>
              <div className="data-title">{item.title}</div>
              {item.isToggle ? (
                <div className={`toggle-switch ${item.value === "ON" ? 'on' : 'off'}`}>
                  <div className="toggle-slider"></div>
                </div>
              ) : (
                <div className="data-value-container">
                  <span className="data-value">{item.value}</span>
                  {item.unit && <span className="data-unit">{item.unit}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // 그래프 페이지
  const renderGraphPage = () => {
    if (!Array.isArray(graphData)) {
      return (
        <div className="graph-container">
          <div style={{ padding: '20px', color: 'white', textAlign: 'center' }}>
            그래프 데이터를 로딩 중입니다...
          </div>
        </div>
      );
    }

    return (
      <div className="graph-container">
        <div className="graph-controls">
          <h3>센서 선택 (총 {graphableSensors.length}개)</h3>
          <div className="controls-row">
            <label className="sensor-checkbox select-all-checkbox">
              <input
                type="checkbox"
                checked={selectedSensors.length === graphableSensors.length}
                onChange={toggleAllSensors}
                ref={(input) => {
                  if (input) {
                    input.indeterminate = selectedSensors.length > 0 && selectedSensors.length < graphableSensors.length;
                  }
                }}
              />
              <span className="checkbox-color" style={{ backgroundColor: '#6c757d' }}></span>
              모든 센서
            </label>
          </div>
          <div className="sensor-checkboxes-scroll">
            {graphableSensors.map((sensor) => (
              <label key={sensor.key} className="sensor-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSensors.includes(sensor.key)}
                  onChange={() => toggleSensor(sensor.key)}
                />
                <span 
                  className="checkbox-color" 
                  style={{ backgroundColor: sensorColors[sensor.key] }}
                ></span>
                {sensor.title} {sensor.unit && `(${sensor.unit})`}
              </label>
            ))}
          </div>
        </div>
        
        <div className="graph-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart 
              data={graphData} 
              margin={{ top: 20, right: 30, left: 60, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" strokeOpacity={0.7} />
              <XAxis 
                dataKey="time" 
                tick={{ fontSize: 11, fill: '#ffffff' }}
                interval={0} // 모든 X축 레이블 표시 (10개 모두)
                angle={-45}
                textAnchor="end"
                height={60}
                axisLine={{ stroke: '#ffffff', strokeWidth: 1 }}
                tickLine={{ stroke: '#ffffff', strokeWidth: 1 }}
                domain={['dataMin', 'dataMax']}
               />
              <YAxis 
                tick={{ fontSize: 12, fill: '#ffffff' }} 
                width={60}
                axisLine={{ stroke: '#ffffff', strokeWidth: 1 }}
                tickLine={{ stroke: '#ffffff', strokeWidth: 1 }}
                domain={['dataMin - 5', 'dataMax + 5']} // Y축 범위를 약간 여유있게
              />
              <Tooltip 
                labelFormatter={(value) => `시간: ${value}`}
                formatter={(value, name) => [
                  `${parseFloat(value).toFixed(3)}${graphableSensors.find(s => s.key === name)?.unit || ''}`,
                  graphableSensors.find(s => s.key === name)?.title || name
                ]}
                contentStyle={{
                  backgroundColor: '#f8f9fa',
                  border: '1px solid #dee2e6',
                  borderRadius: '4px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
                animationDuration={0}
                isAnimationActive={false}
              />
              {selectedSensors.map((sensorKey) => (
                <Line
                  key={`${sensorKey}-${graphData.length}`} // 키를 안정화하여 리렌더링 최소화
                  type="monotone"
                  dataKey={sensorKey}
                  stroke={sensorColors[sensorKey]}
                  strokeWidth={2.5}
                  dot={false}
                  name={graphableSensors.find(s => s.key === sensorKey)?.title || sensorKey}
                  animationDuration={0} // 애니메이션 완전 비활성화
                  isAnimationActive={false}
                  connectNulls={true}
                  activeDot={{ 
                    r: 4, 
                    stroke: sensorColors[sensorKey], 
                    strokeWidth: 2, 
                    fill: '#fff'
                  }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  // 지도/카메라 페이지
  const renderMapPage = () => {
    return (
      <div className="map-page-container">
        {/* 왼쪽: 지도/GPS 영역 */}
        <div className="map-section">
          <div className="map-header">
            <h3>🗺️ GPS 추적 지도</h3>
            <div className="gps-controls">
              <button
                onClick={startGpsPolling}
                disabled={!!gpsPollingInterval}
                className={`gps-btn ${gpsPollingInterval ? 'disabled' : 'start'}`}
              >
                {gpsPollingInterval ? '📡 GPS 수신 중' : '▶️ GPS 시작'}
              </button>
              <button
                onClick={stopGpsPolling}
                disabled={!gpsPollingInterval}
                className={`gps-btn ${!gpsPollingInterval ? 'disabled' : 'stop'}`}
              >
                ⏹️ GPS 중지
              </button>
            </div>
          </div>
          <GoogleMapContainer gpsData={gpsData} isGpsConnected={isGpsConnected} />
        </div>

        {/* 오른쪽: 카메라 영역 */}
        <div className="camera-section">
          <h3>📹 실시간 카메라</h3>
          <CameraContainer />
        </div>
      </div>
    );
  };

  // ===================== 메인 렌더링 =====================
  return (
    <div className="app">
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
            onClick={() => handleTopButton('다이어그램', 'diagram')}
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
            onClick={() => handleTopButton('그래프', 'graph')}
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
            onClick={() => handleTopButton('지도/카메라', 'map')}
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

      <div className="main-content">
        <div className="left-panel">
          <div className="system-info">
            <h3>시스템 제어</h3>
            <div className="info-row">
              <span className="info-label">IP 주소</span>
              <span className="info-value">127.0.0.1</span>
            </div>
            <div className="info-row">
              <span className="info-label">포트 번호</span>
              <span className="info-value">8000</span>
            </div>            
            <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
              <div className="connection-indicator"></div>
              {connectionStatus}
            </div>            
          </div>

          <div className="alarm-section">
            <h3>알람 리스트</h3>
            {alarmList.map((alarm, index) => (
              <div key={alarm.key} className="alarm-item">
                <span>{alarm.title}</span>
                <div className={`status-indicator status-${alarm.status}`}></div>
              </div>
            ))}
          </div>

          <div className="exit-section">
            <button className="exit-btn" onClick={handleExit}>
              PROGRAM EXIT
            </button>
          </div>
        </div>

        <div className="right-panel">
          {selectedPage === 'diagram' ? renderDiagramPage() : 
          selectedPage === 'graph' ? renderGraphPage() : 
          selectedPage === 'map' ? renderMapPage() : renderDiagramPage()}
        </div>
      </div>
    </div>
  );
}

export default App;