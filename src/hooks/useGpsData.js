// hooks/useGpsData.js
import { useState, useRef, useCallback, useEffect } from 'react';
import { 
  API_BASE_URL, 
  API_ENDPOINTS, 
  POLLING_INTERVALS,
  SYSTEM_CONFIG,
  MESSAGES 
} from '../utils/constants';

export const useGpsData = (selectedPage) => {
  const [gpsData, setGpsData] = useState(null);
  const [isGpsConnected, setIsGpsConnected] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [errorCount, setErrorCount] = useState(0);
  
  const gpsPollingIntervalRef = useRef(null);
  const abortControllerRef = useRef(null);

  // GPS 데이터 fetch 함수
  const fetchGpsData = useCallback(async () => {
    // 이전 요청이 있다면 취소
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // 새로운 AbortController 생성
    abortControllerRef.current = new AbortController();

    try {
      // console.log('GPS 데이터 요청 시작:', `${API_BASE_URL}${API_ENDPOINTS.GPS_DATA}`);
      
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GPS_DATA}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: abortControllerRef.current.signal,
        timeout: SYSTEM_CONFIG.REQUEST_TIMEOUT,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();
      // console.log('GPS API 응답 데이터:', responseData);

      // API 응답 처리
      if (responseData.status === 'success' && responseData.data) {
        const gpsInfo = {
          latitude: responseData.data.lat,
          longitude: responseData.data.lon,
          device_id: responseData.data.device_id || 'Unknown',
          timestamp: responseData.data.timestamp || new Date().toISOString(),
          lastUpdate: new Date().toLocaleTimeString('ko-KR'),
          // 추가 GPS 정보 (있다면)
          altitude: responseData.data.altitude || null,
          speed: responseData.data.speed || null,
          heading: responseData.data.heading || null,
          accuracy: responseData.data.accuracy || null,
        };
        
        setGpsData(gpsInfo);
        setIsGpsConnected(true);
        setLastUpdateTime(new Date());
        setErrorCount(0); // 성공 시 에러 카운트 리셋
        
        // console.log("GPS 데이터 업데이트:", gpsInfo);
        return true;
        
      } else {
        // console.log('GPS 데이터 없음 또는 잘못된 응답 형식');
        
        // 연속 실패 카운트 증가
        setErrorCount(prev => prev + 1);
        
        // 5회 연속 실패 시 연결 끊김으로 처리
        if (errorCount >= 4) {
          setIsGpsConnected(false);
        }
        
        return false;
      }
      
    } catch (error) {
      if (error.name === 'AbortError') {
        // console.log('GPS 요청이 취소되었습니다.');
        return false;
      }
      
      // console.error('GPS 데이터 가져오기 오류:', error);
      
      // 연속 실패 카운트 증가
      setErrorCount(prev => prev + 1);
      
      // 3회 연속 실패 시 연결 끊김으로 처리
      if (errorCount >= 2) {
        setIsGpsConnected(false);
      }
      
      return false;
    }
  }, [errorCount]);

  // GPS 폴링 시작 함수
  const startGpsPolling = useCallback(() => {
    if (gpsPollingIntervalRef.current) {
      // console.log(MESSAGES.GPS_POLLING_ALREADY_RUNNING);
      return;
    }

    // console.log('GPS 폴링 시작');
    
    // 에러 카운트 리셋
    setErrorCount(0);
    
    // 즉시 첫 번째 요청 실행
    fetchGpsData();

    // GPS 폴링 간격 사용 (3초)
    gpsPollingIntervalRef.current = setInterval(() => {
      fetchGpsData();
    }, POLLING_INTERVALS.GPS);
    
  }, [fetchGpsData]);

  // GPS 폴링 중지 함수
  const stopGpsPolling = useCallback(() => {
    if (gpsPollingIntervalRef.current) {
      // console.log('GPS 폴링 중지');
      clearInterval(gpsPollingIntervalRef.current);
      gpsPollingIntervalRef.current = null;
    }
    
    // 진행 중인 요청 취소
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // 연결 상태 초기화 (데이터는 유지)
    setIsGpsConnected(false);
    setErrorCount(0);
  }, []);

  // GPS 데이터 수동 새로고침
  const refreshGpsData = useCallback(() => {
    // console.log('GPS 데이터 수동 새로고침');
    setErrorCount(0);
    return fetchGpsData();
  }, [fetchGpsData]);

  // GPS 데이터 초기화
  const clearGpsData = useCallback(() => {
    // console.log('GPS 데이터 초기화');
    setGpsData(null);
    setIsGpsConnected(false);
    setLastUpdateTime(null);
    setErrorCount(0);
  }, []);

  // 페이지 변경에 따른 GPS 폴링 자동 제어
  useEffect(() => {
    if (selectedPage === 'map') {
      // 지도 페이지로 전환 시 GPS 폴링 시작 (1초 후)
      const timer = setTimeout(() => {
        startGpsPolling();
      }, 1000);
      
      return () => clearTimeout(timer);
    } else {
      // 다른 페이지로 전환 시 GPS 폴링 중지
      stopGpsPolling();
    }
  }, [selectedPage, startGpsPolling, stopGpsPolling]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      stopGpsPolling();
    };
  }, [stopGpsPolling]);

  // GPS 연결 상태 모니터링 (마지막 업데이트로부터 10초 이상 지나면 연결 끊김으로 처리)
  useEffect(() => {
    if (!lastUpdateTime || !isGpsConnected) return;

    const checkConnectionTimer = setInterval(() => {
      const now = new Date();
      const timeDiff = now - lastUpdateTime;
      
      // 10초 이상 업데이트가 없으면 연결 끊김으로 처리
      if (timeDiff > 10000) {
        // console.log('GPS 연결 타임아웃 - 10초 이상 응답 없음');
        setIsGpsConnected(false);
      }
    }, 5000); // 5초마다 체크

    return () => clearInterval(checkConnectionTimer);
  }, [lastUpdateTime, isGpsConnected]);

  // GPS 데이터 유효성 검증 함수
  const isValidGpsData = useCallback((data) => {
    if (!data) return false;
    
    const lat = parseFloat(data.latitude);
    const lng = parseFloat(data.longitude);
    
    // 위도는 -90 ~ 90, 경도는 -180 ~ 180 범위
    return !isNaN(lat) && !isNaN(lng) && 
           lat >= -90 && lat <= 90 && 
           lng >= -180 && lng <= 180;
  }, []);

  // GPS 상태 요약 정보
  const gpsStatus = {
    isConnected: isGpsConnected,
    hasData: gpsData !== null,
    isValid: isValidGpsData(gpsData),
    lastUpdate: lastUpdateTime,
    errorCount: errorCount,
    isPolling: gpsPollingIntervalRef.current !== null,
  };

  return {
    // GPS 데이터
    gpsData,
    isGpsConnected,
    lastUpdateTime,
    errorCount,
    gpsStatus,
    
    // GPS 제어 함수
    startGpsPolling,
    stopGpsPolling,
    refreshGpsData,
    clearGpsData,
    
    // 유틸리티 함수
    isValidGpsData,
  };
};