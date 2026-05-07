// utils/constants.js

// ===================== API 설정 =====================
export const API_BASE_URL = 'http://127.0.0.1:8000';
export const API_ENDPOINTS = {
  PLC_DATA: '/api/plc/data',
  GPS_DATA: '/api/get/gps',
  EXIT: '/api/exit'
};

// ===================== 폴링 설정 =====================
export const POLLING_INTERVALS = {
  PLC: 1000,      // PLC 데이터 폴링 간격 (1초)
  GPS: 3000,      // GPS 데이터 폴링 간격 (3초)
  GRAPH_UPDATE: 1000  // 그래프 업데이트 간격 (1초)
};

// ===================== 그래프 설정 =====================
export const GRAPH_CONFIG = {
  DATA_POINTS: 10,        // 그래프에 표시할 데이터 포인트 수
  UPDATE_INTERVAL: 1000,  // 그래프 업데이트 간격
  DEFAULT_SENSORS: [] // 기본 선택 센서
};

// ===================== 센서 단위 매핑 =====================
export const SENSOR_UNITS = {
  // Level 센서들
  'F.O_Storage_Tank_Level': 'L',
  'F.O_Transfer_Tank_Level': 'L', 
  'F.O_Service_Tank_Level': 'L',
  'Fuel_Tank_Level': 'L',
  'Lube_Oil_Level': 'L',
  
  // Pressure 센서들
  'F.O_Transfer_Pump_Discharge_Pressure': 'bar',
  'F.O_Supply_Pump_Discharge_Pressure': 'bar',
  'F.W_Hydrophore_Tank_Pressure': 'bar',
  'H.W_Line_Pressure': 'bar',
  'C.W_Inlet_Line_Pressure': 'bar',
  'Engine_Oil_Pressure': 'bar',
  'Turbo_Pressure': 'bar',
  'Air_Filter_Diff_Pressure': 'bar',
  'Hydraulic_Oil_Pressure': 'bar',
  
  // Temperature 센서들
  'F.W_Heater_Tank_Temperature': '°C',
  'H.W_Outlet_Line_Temp': '°C',
  'Engine_Water_Temp': '°C',
  'Exhaust_Gas_Temp': '°C',
  
  // Flow 센서들
  'Fuel_Flow_Rate': 'L/min',
  'Cooling_Water_Flow': 'L/min',
  
  // Electric 센서들
  'Generator_Voltage': 'V',
  'Generator_Current': 'A',
  'Generator_Frequency': 'Hz',
  'Battery_Voltage': 'V'
};

// ===================== 토글 센서 목록 =====================
export const TOGGLE_SENSORS = [
  'H.W_Heater_Run',
  'F.O_Transfer_Pump_Run',
  'F.O_Supply_Pump_Run'
];

// ===================== 알람 센서 목록 =====================
export const ALARM_SENSORS = [
  {
    key: 'Transfer_Section_Alarm',
    title: 'Transfer Section'
  },
  {
    key: 'Supply_Section_Alarm',
    title: 'Supply Section'
  },
  {
    key: 'Pressure_Section_Alarm',
    title: 'Press Section'
  },
  {
    key: 'Heater_Section_Alarm',
    title: 'Heater Section'
  },
  {
    key: 'Heater_Exchange_Section_Alarm',
    title: 'Heat Exchange Section'
  },
  {
    key: 'Electric_Section_Alarm',
    title: 'Electric Section'
  }
];

// ===================== 다이어그램 센서 구성 =====================
export const DIAGRAM_SENSORS = [
  { key: "F.O_Storage_Tank_Level", title: "F.O Storage Tank Level" },
  { key: "F.O_Transfer_Pump_Discharge_Pressure", title: "F.O Transfer Pump Discharge Pressure" },
  { key: "F.O_Service_Tank_Level", title: "F.O Service Tank Level" },
  { key: "F.O_Supply_Pump_Discharge_Pressure", title: "F.O Supply Pump Discharge Pressure" },
  { key: "F.W_Hydrophore_Tank_Pressure", title: "F.W Hydrophore Tank Pressure" },
  { key: "F.W_Heater_Tank_Temperature", title: "F.W Heater Tank Temperature" },
  { key: "H.W_Line_Pressure", title: "H.W Line Pressure" },
  { key: "C.W_Inlet_Line_Pressure", title: "C.W Inlet Line Pressure" },
  { key: "H.W_Outlet_Line_Temp", title: "H.W Outlet Line Temp" }
];

// ===================== 그래프 색상 팔레트 =====================
export const GRAPH_COLORS = [
  '#8884d8', '#ff7300', '#82ca9d', '#8dd1e1', '#ffb347', '#ff6b6b',
  '#ffc658', '#d084d0', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
  '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43', '#f0932b',
  '#eb4d4b', '#6ab04c', '#7bed9f', '#70a1ff', '#5352ed', '#ff6348'
];

// ===================== GPS 설정 =====================
export const GPS_CONFIG = {
  DEFAULT_POSITION: { lat: 35.5384, lng: 129.3114 }, // 울산 기본 위치
  DEFAULT_ZOOM: 13,
  TRACKING_ZOOM: 15,
  MARKER_SIZE: 40,
  MAX_HISTORY: 100  // 최대 GPS 이력 저장 개수
};


export const MAP_CONFIG = {
  API_KEY : "47c969760d86f0c6e1f5e7e9ed8e57bc"
}

// ===================== 지도 스타일 설정 =====================
export const MAP_STYLES = [
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }]
  }
];

// ===================== 시스템 설정 =====================
export const SYSTEM_CONFIG = {
  IP_ADDRESS: '127.0.0.1',
  PORT: 8000,
  REQUEST_TIMEOUT: 5000,  // API 요청 타임아웃 (ms)
  MAX_RETRY_COUNT: 3      // 최대 재시도 횟수
};

// ===================== 페이지 설정 =====================
export const PAGES = {
  DIAGRAM: 'diagram',
  GRAPH: 'graph',
  MAP: 'map'
};

// ===================== 연결 상태 =====================
export const CONNECTION_STATUS = {
  CONNECTED: '연결됨',
  DISCONNECTED: '연결 안됨',
  CONNECTING: '연결 중...',
  DISCONNECTING: '연결 해제됨'
};

// ===================== 메시지 상수 =====================
export const MESSAGES = {
  EXIT_CONFIRM: '프로그램을 종료하시겠습니까?',
  GPS_POLLING_ALREADY_RUNNING: 'GPS 폴링이 이미 실행 중입니다.',
  PLC_POLLING_ALREADY_RUNNING: '이미 폴링이 시작되었습니다.',
  GRAPH_DATA_LOADING: '그래프 데이터를 로딩 중입니다...',
  CAMERA_PLACEHOLDER: '추후 ESP32 카메라 연결 예정'
};

// ===================== 이미지 경로 =====================
export const IMAGE_PATHS = {
  LOGO: '/images/uc-logo.png',
  ICONS: {
    DIAGRAM: '/images/diagram-icon.png',
    DIAGRAM_SELECTED: '/images/diagram-icon-selected.png',
    GRAPH: '/images/graph-icon.png',
    GRAPH_SELECTED: '/images/graph-icon-selected.png',
    MAP: '/images/map-icon.png',
    MAP_SELECTED: '/images/map-icon-selected.png'
  }
};

// ===================== 차트 설정 =====================
export const CHART_CONFIG = {
  MARGIN: { top: 20, right: 30, left: 60, bottom: 20 },
  X_AXIS: {
    ANGLE: -45,
    HEIGHT: 60,
    FONT_SIZE: 11
  },
  Y_AXIS: {
    WIDTH: 60,
    FONT_SIZE: 12,
    DOMAIN_OFFSET: 5
  },
  LINE: {
    STROKE_WIDTH: 2.5,
    ACTIVE_DOT_RADIUS: 4,
    ACTIVE_DOT_STROKE_WIDTH: 2
  }
};

// ===================== 로컬 스토리지 키 =====================
export const STORAGE_KEYS = {
  GPS_HISTORY: 'gpsHistory',
  LAST_GPS_DATA: 'lastGpsData',
  USER_PREFERENCES: 'userPreferences',
  SELECTED_SENSORS: 'selectedSensors'
};

// ===================== 개발/디버그 설정 =====================
export const DEBUG_CONFIG = {
  ENABLE_CONSOLE_LOG: true,
  ENABLE_API_MOCK: false,
  MOCK_DATA_INTERVAL: 1000
};