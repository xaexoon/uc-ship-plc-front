import {
  API_BASE_URL,
  API_ENDPOINTS,
  SYSTEM_CONFIG,
  TOGGLE_SENSORS
} from '../utils/constants.js';

// ===================== PLC API 관련 함수 =====================

// PLC 데이터를 API로부터 가져오는 함수
export const fetchPlcData = async (abortController) => {
  try {
    console.log('API 데이터 요청 시작:', `${API_BASE_URL}${API_ENDPOINTS.PLC_DATA}`);
    
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PLC_DATA}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: abortController?.signal,
      timeout: SYSTEM_CONFIG.REQUEST_TIMEOUT,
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

    console.log("PLC 데이터 업데이트:", Object.keys(plcData).length, "개 센서");
    
    return {
      success: true,
      data: plcData
    };
    
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log('API 요청이 취소되었습니다.');
      return { success: false, error: 'aborted' };
    }
    
    console.error('API 데이터 가져오기 오류:', error);
    return { success: false, error: error.message };
  }
};

// ===================== GPS API 관련 함수 =====================

// GPS API 호출 함수
export const fetchGpsData = async () => {
  try {
    console.log('GPS 데이터 요청 시작:', `${API_BASE_URL}${API_ENDPOINTS.GPS_DATA}`);
    
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GPS_DATA}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: SYSTEM_CONFIG.REQUEST_TIMEOUT,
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
        device_id: responseData.data.device_id || 'Unknown',
        lastUpdate: new Date().toLocaleTimeString()
      };
      
      console.log("GPS 데이터 업데이트:", gpsInfo);
      
      return {
        success: true,
        data: gpsInfo
      };
    } else {
      console.log('GPS 데이터 없음');
      return {
        success: false,
        error: 'no_data'
      };
    }
    
  } catch (error) {
    console.error('GPS 데이터 가져오기 오류:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ===================== 프로그램 종료 API =====================

// 프로그램 종료 API 호출
export const callExitAPI = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.EXIT}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'exit_program',
        timestamp: new Date().toISOString(),
        source: 'frontend_exit_button'
      })
    });
    
    console.log('EXIT API 호출 완료:', response.ok);
    return { success: response.ok };
    
  } catch (error) {
    console.log('EXIT API 호출 실패:', error);
    return { success: false, error: error.message };
  }
};

// ===================== 데이터 처리 유틸리티 =====================

// 그래프용 데이터 추출 함수
export const extractGraphData = (plcData) => {
  const extractedData = {};
  
  Object.keys(plcData).forEach(key => {
    if (!TOGGLE_SENSORS.includes(key)) {
      const sensorObj = plcData[key];
      // 값이 객체인 경우 value 속성을 사용, 아니면 직접 값 사용
      extractedData[key] = (typeof sensorObj === 'object' && sensorObj.value !== undefined) 
        ? sensorObj.value 
        : sensorObj;
    }
  });

  return {
    time: new Date().toLocaleTimeString(),
    timestamp: Date.now(),
    ...extractedData
  };
};

// ===================== API 재시도 로직 =====================

// API 호출 재시도 함수
export const retryApiCall = async (apiFunction, maxRetries = SYSTEM_CONFIG.MAX_RETRY_COUNT) => {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await apiFunction();
      if (result.success) {
        return result;
      }
      lastError = result.error;
    } catch (error) {
      lastError = error.message;
    }
    
    if (attempt < maxRetries) {
      const delay = Math.pow(2, attempt) * 1000; // 지수 백오프
      console.log(`API 호출 재시도 ${attempt}/${maxRetries}, ${delay}ms 후 재시도...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  return { success: false, error: lastError };
};

// ===================== 헬스체크 API =====================

// 서버 상태 확인
export const checkServerHealth = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      timeout: 3000 // 헬스체크는 짧은 타임아웃
    });
    
    return {
      success: response.ok,
      status: response.status
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};