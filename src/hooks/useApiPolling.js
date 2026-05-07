// hooks/useApiPolling.js
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  API_BASE_URL,
  API_ENDPOINTS,
  POLLING_INTERVALS,
  SYSTEM_CONFIG,
  CONNECTION_STATUS
} from '../utils/constants';

export const useApiPolling = () => {
  const [plcAllData, setPlcAllData] = useState({});
  const [plcData, setPlcData] = useState({}); // PLC 데이터만 별도 상태
  const [plcInfo, setPlcInfo] = useState({ // PLC 연결 정보
    ip: null,
    port: null
  });
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.DISCONNECTED);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);

  const pollingIntervalRef = useRef(null);
  const abortControllerRef = useRef(null);
  const retryCountRef = useRef(0);
  const maxRetries = 3;

  // PLC 데이터 fetch 함수 - 의존성 최소화
  const fetchPlcData = useCallback(async () => {
    // 이전 요청이 있다면 취소
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      const apiUrl = `${API_BASE_URL}${API_ENDPOINTS.PLC_DATA}`;
      console.log('🔄 API 데이터 요청 시작:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        signal: abortControllerRef.current.signal,
        // fetch API는 timeout 옵션이 없으므로 AbortController로 타임아웃 구현
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const responseData = await response.json();
      console.log('API 응답 성공:', responseData);

      // 백엔드 응답 구조에 따른 데이터 처리
      let extractedPlcData = {};
      let plcIp = null;
      let plcPort = null;

      if (responseData.status === 'success') {
        // 백엔드에서 보내는 구조에 맞춰 처리
        extractedPlcData = responseData.data || {};
        plcIp = responseData.plc_ip;
        plcPort = responseData.plc_port;
        
        console.log('📡 PLC 연결 정보:', {
          ip: plcIp,
          port: plcPort,
          dataKeys: Object.keys(extractedPlcData)
        });
      } else if (responseData.data) {
        // 기존 호환성 유지
        extractedPlcData = responseData.data;
      } else {
        extractedPlcData = responseData.data;
      }

      // 상태 업데이트
      setPlcAllData(responseData); // 전체 응답 데이터 (기존 호환성)
      setPlcData(extractedPlcData); // PLC 데이터만 (새로 추가)
      setPlcInfo({ // PLC 연결 정보 (새로 추가)
        ip: plcIp,
        port: plcPort
      });
      setIsConnected(true);
      setConnectionStatus(CONNECTION_STATUS.CONNECTED);
      setError(null);
      setLastUpdateTime(new Date());
      retryCountRef.current = 0; // 성공 시 재시도 카운트 리셋

      console.log("📊 PLC 데이터 업데이트:", Object.keys(extractedPlcData).length, "개 센서");
      return true;

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('⚠️ API 요청이 취소되었습니다.');
        return false;
      }

      retryCountRef.current += 1;
      const errorMessage = `API 오류 (${retryCountRef.current}/${maxRetries}): ${error.message}`;
      
      console.error('❌', errorMessage);
      
      setError(errorMessage);
      setIsConnected(false);
      setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);

      // 최대 재시도 횟수 초과 시 폴링 중지
      if (retryCountRef.current >= maxRetries) {
        console.error('최대 재시도 횟수 초과. 폴링을 중지합니다.');
        stopPollingInternal();
      }

      return false;
    }
  }, []); // 의존성 배열 비움으로 무한 재생성 방지

  // 내부 폴링 중지 함수 (무한 루프 방지)
  const stopPollingInternal = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    setIsPolling(false);
  }, []);

  // 폴링 시작 - 의존성 최소화
  const startPolling = useCallback(() => {
    if (isPolling) {
      console.log('이미 폴링이 시작되었습니다.');
      return;
    }

    console.log('API 폴링 시작');
    setIsPolling(true);
    setConnectionStatus(CONNECTION_STATUS.CONNECTING);
    setError(null);
    retryCountRef.current = 0;

    // 즉시 첫 번째 요청 실행
    fetchPlcData();

    // 주기적으로 API 호출
    pollingIntervalRef.current = setInterval(() => {
      fetchPlcData();
    }, POLLING_INTERVALS.PLC);

  }, [isPolling, fetchPlcData]);

  // 폴링 중지 - 외부 노출용
  const stopPolling = useCallback(() => {
    console.log('API 폴링 중지');
    stopPollingInternal();
    setConnectionStatus(CONNECTION_STATUS.DISCONNECTING);
    setError(null);
  }, [stopPollingInternal]);

  // 수동 재연결
  const reconnect = useCallback(() => {
    console.log('수동 재연결 시도');
    stopPollingInternal();
    retryCountRef.current = 0;
    
    // 잠시 후 다시 시작
    setTimeout(() => {
      startPolling();
    }, 1000);
  }, [startPolling, stopPollingInternal]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      console.log('🧹 useApiPolling cleanup');
      stopPollingInternal();
    };
  }, [stopPollingInternal]);

  // 폴링 상태 정보
  const pollingInfo = {
    isActive: isPolling,
    lastUpdate: lastUpdateTime,
    dataCount: Object.keys(plcData).length, // plcData 기준으로 변경
    retryCount: retryCountRef.current,
    maxRetries
  };

  return {
    // 데이터
    plcAllData, // 전체 응답 (기존 호환성)
    plcData,    // PLC 데이터만 (새로 추가)
    plcInfo,    // PLC 연결 정보 (새로 추가)
    isConnected,
    connectionStatus,
    isPolling,
    error,
    pollingInfo,
    
    // 함수
    startPolling,
    stopPolling,
    reconnect,
    fetchPlcData
  };
};