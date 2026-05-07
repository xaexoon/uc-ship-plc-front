// components/MapPage/CameraContainer.js
import React, { useState, useEffect, useRef } from 'react';
import './CameraContainer.css';

const CameraContainer = ({ 
  streamUrl = 'http://192.168.1.214/stream', // ESP32 카메라 스트림 URL
  enableStream = true // 스트림 활성화 여부
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const imgRef = useRef(null);
  const retryIntervalRef = useRef(null);
  const retryCount = useRef(0);

  // 자동 재시도 함수
  const startRetrying = () => {
    if (retryIntervalRef.current) {
      clearInterval(retryIntervalRef.current);
    }

    retryIntervalRef.current = setInterval(() => {
      if (enableStream && !isConnected) {
        retryCount.current += 1;
        console.log(`🔄 카메라 재연결 시도 ${retryCount.current}회...`);
        
        // 이미지 소스를 다시 설정하여 재시도
        if (imgRef.current) {
          const timestamp = Date.now();
          imgRef.current.src = `${streamUrl}?t=${timestamp}`;
          setIsLoading(true);
          setHasError(false);
          setErrorMessage('');
        }
      } else if (isConnected) {
        // 연결되면 재시도 중단
        clearInterval(retryIntervalRef.current);
        retryIntervalRef.current = null;
        retryCount.current = 0;
      }
    }, 3000); // 3초마다 재시도
  };

  // 초기 연결 시도
  useEffect(() => {
    if (enableStream) {
      setIsLoading(true);
      setHasError(false);
      setErrorMessage('');
      setIsConnected(false);
      retryCount.current = 0;
      
      // 즉시 첫 연결 시도
      if (imgRef.current) {
        const timestamp = Date.now();
        imgRef.current.src = `${streamUrl}?t=${timestamp}`;
      }
      
      // 재시도 시작 (에러 발생 시에만)
      const retryTimer = setTimeout(() => {
        // 이 시점에서 연결 상태를 다시 확인
        if (imgRef.current && !imgRef.current.complete) {
          console.log('🔄 재시도 타이머 시작 - 이미지 로드 미완료');
          startRetrying();
        }
      }, 8000); // 8초 후 재시도 시작 (더 여유있게)
      
      // 클린업에 타이머도 추가
      return () => {
        clearTimeout(retryTimer);
        if (retryIntervalRef.current) {
          clearInterval(retryIntervalRef.current);
        }
      };
    } else {
      // 스트림 비활성화 시 정리
      if (imgRef.current) {
        imgRef.current.src = '';
      }
      if (retryIntervalRef.current) {
        clearInterval(retryIntervalRef.current);
        retryIntervalRef.current = null;
      }
      setIsLoading(false);
      setHasError(false);
      setIsConnected(false);
    }
  }, [enableStream, streamUrl]); // isConnected, hasError 제거

  // 연결 상태가 변경될 때 재시도 로직 조정
  useEffect(() => {
    if (isConnected && retryIntervalRef.current) {
      console.log('✅ 카메라 연결 성공 - 재시도 중단');
      clearInterval(retryIntervalRef.current);
      retryIntervalRef.current = null;
      retryCount.current = 0;
    }
  }, [isConnected]);

  const handleImageLoad = () => {
    console.log('✅ 카메라 스트림 로드 성공');
    setIsLoading(false);
    setHasError(false);
    setIsConnected(true);
    
    // 재시도 중단 및 정리
    if (retryIntervalRef.current) {
      clearInterval(retryIntervalRef.current);
      retryIntervalRef.current = null;
    }
    retryCount.current = 0;
  };

  const handleImageError = () => {
    console.log('❌ 카메라 스트림 로드 실패');
    setIsLoading(false);
    setHasError(true);
    setIsConnected(false);
    setErrorMessage(`카메라 연결 실패 (재시도 ${retryCount.current}회)`);
    
    // 재시도가 아직 시작되지 않았다면 시작
    if (!retryIntervalRef.current && enableStream) {
      startRetrying();
    }
  };

  // 수동 재연결 함수
  const handleManualRetry = () => {
    console.log('🔄 수동 재연결 시도');
    retryCount.current = 0;
    setIsLoading(true);
    setHasError(false);
    setErrorMessage('');
    setIsConnected(false);
    
    if (imgRef.current) {
      const timestamp = Date.now();
      imgRef.current.src = `${streamUrl}?t=${timestamp}`;
    }
  };

  // ESP32 스트림이 활성화된 경우
  if (enableStream) {
    return (
      <div className="camera-container">
        <div className="camera-stream-container">
          {/* 재연결 상태 표시 */}
          {/* {!isConnected && !isLoading && (
            <div className="camera-retry-indicator">
              🔄 재연결 중... ({retryCount.current}회)
            </div>
          )} */}
          
          {isLoading && (
            <div className="camera-loading">
              <div className="camera-loading-spinner"></div>
              <div className="camera-loading-text">
                카메라 연결 중...
                {retryCount.current > 0 && ` (${retryCount.current}회 재시도)`}
              </div>
            </div>
          )}
          
          {hasError && (
            <div className="camera-error">
              <div className="camera-error-icon">⚠️</div>
              <div className="camera-error-title">연결 오류</div>
              <div className="camera-error-message">
                {errorMessage}
                <br/>
                <small>자동으로 재연결을 시도합니다...</small>
              </div>
              <button 
                onClick={handleManualRetry}
                className="camera-retry-button"
              >
                수동 재연결
              </button>
            </div>
          )}
          
          <img
            ref={imgRef}
            alt="ESP32 Camera Stream"
            className="camera-stream"
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        </div>
      </div>
    );
  }

  // 기본 플레이스홀더 (스트림 비활성화 시)
  return (
    <div className="camera-container">
      <div className="camera-placeholder">        
        <div className="camera-subtitle">
          실시간 스트림 대기 중<br/>
          카메라를 연결하여 라이브 영상을 확인하세요
        </div>
      </div>
    </div>
  );
};

export default CameraContainer;