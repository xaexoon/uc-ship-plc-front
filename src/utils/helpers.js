/**
 * 공통 유틸리티 함수들
 */

/**
 * 센서별 단위를 반환하는 함수
 * @param {string} sensorKey - 센서 키
 * @returns {string} - 단위 문자열
 */
export const getUnitForSensor = (sensorKey) => {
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

/**
 * 센서별 색상을 동적으로 생성하는 함수
 * @param {Array} sensors - 센서 배열
 * @returns {Object} - 센서 키와 색상의 매핑 객체
 */
export const generateSensorColors = (sensors) => {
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

/**
 * 날짜를 포맷팅하는 함수
 * @param {Date} date - 포맷팅할 날짜 객체
 * @returns {string} - 포맷팅된 날짜 문자열 (YYYY-MM-DD HH:mm:ss)
 */
export const formatDateTime = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

/**
 * 토글 센서인지 확인하는 함수
 * @param {string} sensorKey - 센서 키
 * @returns {boolean} - 토글 센서 여부
 */
export const isToggleSensor = (sensorKey) => {
  const toggleSensors = ['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'];
  return toggleSensors.includes(sensorKey);
};

/**
 * 그래프용 센서 목록을 생성하는 함수
 * @param {Object} plcAllData - 전체 PLC 데이터
 * @returns {Array} - 그래프 가능한 센서 목록
 */
export const generateGraphableSensors = (plcAllData) => {
  return Object.keys(plcAllData)
    .filter(key => !isToggleSensor(key))
    .map(key => ({
      key: key,
      title: key.replace(/_/g, ' '), // 언더스코어를 공백으로 변경하여 제목 생성
      value: plcAllData[key]?.value || "-",
      unit: getUnitForSensor(key)
    }));
};

/**
 * PLC 데이터에서 그래프용 데이터를 추출하는 함수
 * @param {Object} plcData - PLC 데이터 객체
 * @returns {Object} - 그래프용으로 추출된 데이터
 */
export const extractGraphData = (plcData) => {
  const extractedData = {};
  
  Object.keys(plcData).forEach(key => {
    if (!isToggleSensor(key)) {
      const sensorObj = plcData[key];
      // 값이 객체인 경우 value 속성을 사용, 아니면 직접 값 사용
      extractedData[key] = (typeof sensorObj === 'object' && sensorObj.value !== undefined) 
        ? sensorObj.value 
        : sensorObj;
    }
  });

  return extractedData;
};

/**
 * 초기 그래프 데이터를 생성하는 함수
 * @param {number} dataPoints - 데이터 포인트 개수
 * @returns {Array} - 초기 그래프 데이터 배열
 */
export const generateInitialGraphData = (dataPoints) => {
  const initialData = [];
  
  for (let i = 0; i < dataPoints; i++) {
    const time = new Date(Date.now() - (dataPoints - 1 - i) * 1000).toLocaleTimeString();
    const dataPoint = {
      time: time,
      timestamp: Date.now() - (dataPoints - 1 - i) * 1000,
      // 기본 센서들 (샘플 데이터)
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
};

/**
 * 다이어그램 페이지용 센서 데이터를 생성하는 함수
 * @param {Object} plcAllData - 전체 PLC 데이터
 * @returns {Array} - 다이어그램용 센서 데이터 배열
 */
export const generateDiagramData = (plcAllData) => [
  { 
    key: "F.O_Storage_Tank_Level", 
    title: "F.O Storage Tank Level", 
    value: plcAllData['F.O_Storage_Tank_Level']?.value || "-", 
    unit: "L" 
  },
  { 
    key: "F.O_Transfer_Pump_Discharge_Pressure", 
    title: "F.O Transfer Pump Discharge Pressure", 
    value: plcAllData['F.O_Transfer_Pump_Discharge_Pressure']?.value || "-", 
    unit: "bar" 
  },
  { 
    key: "F.O_Service_Tank_Level", 
    title: "F.O Service Tank Level", 
    value: plcAllData['F.O_Service_Tank_Level']?.value || "-", 
    unit: "L" 
  },
  { 
    key: "F.O_Supply_Pump_Discharge_Pressure", 
    title: "F.O Supply Pump Discharge Pressure", 
    value: plcAllData['F.O_Supply_Pump_Discharge_Pressure']?.value || "-", 
    unit: "bar" 
  },
  { 
    key: "F.W_Hydrophore_Tank_Pressure", 
    title: "F.W Hydrophore Tank Pressure", 
    value: plcAllData['F.W_Hydrophore_Tank_Pressure']?.value || "-", 
    unit: "bar" 
  },
  { 
    key: "F.W_Heater_Tank_Temperature", 
    title: "F.W Heater Tank Temperature", 
    value: plcAllData['F.W_Heater_Tank_Temperature']?.value || "-", 
    unit: "°C" 
  },
  { 
    key: "H.W_Line_Pressure", 
    title: "H.W Line Pressure", 
    value: plcAllData['H.W_Line_Pressure']?.value || "-", 
    unit: "bar" 
  },
  { 
    key: "C.W_Inlet_Line_Pressure", 
    title: "C.W Inlet Line Pressure", 
    value: plcAllData['C.W_Inlet_Line_Pressure']?.value || "-", 
    unit: "bar" 
  },
  { 
    key: "H.W_Outlet_Line_Temp", 
    title: "H.W Outlet Line Temp", 
    value: plcAllData['H.W_Outlet_Line_Temp']?.value || "-", 
    unit: "°C" 
  },
  // 토글 항목들 (읽기 전용)
  { 
    key: "H.W_Heater_Run", 
    title: "H.W Heater Run", 
    value: plcAllData['H.W_Heater_Run']?.value ? "ON" : "OFF", 
    isToggle: true 
  },
  { 
    key: "F.O_Transfer_Pump_Run", 
    title: "F.O Transfer Pump Run", 
    value: plcAllData['F.O_Transfer_Pump_Run']?.value ? "ON" : "OFF", 
    isToggle: true 
  },
  { 
    key: "F.O_Supply_Pump_Run", 
    title: "F.O Supply Pump Run", 
    value: plcAllData['F.O_Supply_Pump_Run']?.value ? "ON" : "OFF", 
    isToggle: true 
  },
];

/**
 * 알람 리스트를 생성하는 함수
 * @param {Object} plcAllData - 전체 PLC 데이터
 * @returns {Array} - 알람 리스트 배열
 */
export const generateAlarmList = (plcAllData) => [
  {
    key: 'Transfer_Section_Alarm', 
    title: 'Transfer Section', 
    status: plcAllData['Transfer_Section_Alarm']?.value ? 'active' : 'normal'
  },
  {
    key: 'Supply_Section_Alarm', 
    title: 'Supply Section', 
    status: plcAllData['Supply_Section_Alarm']?.value ? 'active' : 'normal' 
  },
  {
    key: 'Pressure_Section_Alarm', 
    title: 'Press Section', 
    status: plcAllData['Pressure_Section_Alarm']?.value ? 'active' : 'normal' 
  },
  {
    key: 'Heater_Section_Alarm', 
    title: 'Heater Section', 
    status: plcAllData['Heater_Section_Alarm']?.value ? 'active' : 'normal' 
  },
  {
    key: 'Heater_Exchange_Section_Alarm', 
    title: 'Heat Exchange Section', 
    status: plcAllData['Heater_Exchange_Section_Alarm']?.value ? 'active' : 'normal' 
  },
  {
    key: 'Electric_Section_Alarm', 
    title: 'Electric Section', 
    status: plcAllData['Electric_Section_Alarm']?.value ? 'active' : 'normal' 
  }
];

/**
 * 웹뷰를 닫는 함수 (다양한 플랫폼 지원)
 */
export const closeWebView = () => {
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

/**
 * 슬라이딩 윈도우 방식으로 그래프 데이터 업데이트
 * @param {Array} prevData - 이전 그래프 데이터
 * @param {Object} newDataPoint - 새로운 데이터 포인트
 * @param {number} maxDataPoints - 최대 데이터 포인트 개수
 * @returns {Array} - 업데이트된 그래프 데이터
 */
export const updateGraphDataSlidingWindow = (prevData, newDataPoint, maxDataPoints) => {
  if (!Array.isArray(prevData)) {
    // 초기 데이터가 배열이 아닌 경우, 고정된 크기로 초기화
    const initialData = [];
    for (let i = 0; i < maxDataPoints; i++) {
      const extractedData = {};
      Object.keys(newDataPoint).forEach(key => {
        if (key !== 'time' && key !== 'timestamp') {
          extractedData[key] = newDataPoint[key];
        }
      });
      
      initialData.push({
        time: new Date(Date.now() - (maxDataPoints - 1 - i) * 1000).toLocaleTimeString(),
        timestamp: Date.now() - (maxDataPoints - 1 - i) * 1000,
        ...extractedData
      });
    }
    return initialData;
  }
  
  // 기존 데이터를 유지하면서 새 데이터만 추가 (슬라이딩 윈도우)
  const newData = [...prevData.slice(1), newDataPoint];
  
  // 정확히 maxDataPoints 개수 유지
  if (newData.length > maxDataPoints) {
    return newData.slice(-maxDataPoints);
  }
  
  return newData;
};

/**
 * API 응답 형식에 따른 데이터 처리 함수
 * @param {Object} responseData - API 응답 데이터
 * @returns {Object} - 처리된 PLC 데이터
 */
export const processApiResponse = (responseData) => {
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
  
  return plcData;
};

/**
 * 구글맵 정보창 내용을 생성하는 함수
 * @param {Object} gpsData - GPS 데이터
 * @returns {string} - HTML 형식의 정보창 내용
 */
export const generateMapInfoWindowContent = (gpsData) => {
  return `
    <div style="text-align: center; font-family: Arial, sans-serif; padding: 10px;">
      <div style="font-size: 16px; font-weight: bold; color: #1976D2; margin-bottom: 8px;">
        🛰️ GPS 위치
      </div>
      <div style="margin-bottom: 4px;"><strong>디바이스:</strong> ${gpsData.device_id || 'Unknown'}</div>
      <div style="margin-bottom: 4px;"><strong>위도:</strong> ${parseFloat(gpsData.latitude).toFixed(6)}</div>
      <div style="margin-bottom: 4px;"><strong>경도:</strong> ${parseFloat(gpsData.longitude).toFixed(6)}</div>
      <div style="color: #666; font-size: 12px;"><strong>업데이트:</strong> ${gpsData.lastUpdate || 'Unknown'}</div>
    </div>
  `;
};