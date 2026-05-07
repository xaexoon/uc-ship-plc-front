// components/MapPage/MapContainer.js
import React, { useRef, useEffect, useState, useMemo } from 'react';
import './MapContainer.css';

const MapContainer = () => {
  const mapRef = useRef(null);
  const kakaoMapRef = useRef(null);
  const markerRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [gpsData, setGpsData] = useState(null);

  // 기본 지도 위치를 useMemo로 메모이제이션
  const DEFAULT_LOCATION = useMemo(() => ({
    lat: 37.5665,
    lng: 126.9780
  }), []);

  // GPS 데이터 가져오기
  const fetchGpsData = async () => {
    try {
      console.log('📡 GPS 데이터 요청 중...');
      
      // 백엔드 서버 URL - 실제 백엔드 포트에 맞게 수정하세요
      const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
      const response = await fetch(`${API_BASE_URL}/api/get/gps`);
      
      console.log('📡 응답 상태:', response.status, response.statusText);
      console.log('📡 Content-Type:', response.headers.get('content-type'));
      
      if (!response.ok) {
        // HTML 응답인 경우 (404 등)
        const text = await response.text();
        console.error('❌ 서버 응답 오류:', response.status, text.slice(0, 200));
        throw new Error(`HTTP ${response.status}: API 엔드포인트를 찾을 수 없습니다`);
      }
      
      // Content-Type 확인
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('❌ JSON이 아닌 응답:', text.slice(0, 200));
        throw new Error('서버가 JSON 대신 HTML을 반환했습니다. 백엔드 서버가 실행 중인지 확인하세요.');
      }
      
      const result = await response.json();
      console.log('📡 GPS 응답:', result);
      
      if (result.status === 'success') {
        if (result.data && result.data !== null) {
          // GPS 데이터가 있는 경우
          const { latitude, longitude } = result.data;
          if (latitude && longitude) {
            setGpsData({
              lat: parseFloat(latitude),
              lng: parseFloat(longitude),
              timestamp: result.timestamp,
              lastUpdate: new Date().toLocaleTimeString()
            });
            console.log(`✅ GPS 데이터 수신: ${latitude}, ${longitude}`);
          }
        } else {
          // GPS 데이터가 없는 경우 (data: null)
          console.log('⚠️ GPS 데이터 없음:', result.message || 'GPS 신호 대기 중');
          // 기존 GPS 데이터는 유지하고 상태만 업데이트
          if (gpsData) {
            setGpsData(prev => ({
              ...prev,
              lastUpdate: new Date().toLocaleTimeString(),
              status: 'waiting'
            }));
          }
        }
      } else {
        console.log('⚠️ API 응답 오류:', result);
      }
    } catch (error) {
      console.error('❌ GPS 데이터 요청 오류:', error.message);
      
      // 구체적인 에러 메시지 설정
      let errorStatus = 'error';
      let errorMessage = error.message;
      
      if (error.message.includes('JSON') || error.message.includes('HTML')) {
        errorStatus = 'backend_not_running';
        errorMessage = '백엔드 서버 미실행';
      } else if (error.message.includes('HTTP')) {
        errorStatus = 'http_error';
        errorMessage = 'HTTP 오류';
      } else if (error.message.includes('fetch') || error.name === 'TypeError') {
        errorStatus = 'network_error';
        errorMessage = '백엔드 연결 실패';
      }
      
      // 네트워크 오류 시에도 기존 데이터 유지
      if (gpsData) {
        setGpsData(prev => ({
          ...prev,
          lastUpdate: new Date().toLocaleTimeString(),
          status: errorStatus,
          errorMessage: errorMessage
        }));
      } else {
        // 첫 요청에서 실패한 경우 에러 상태만 설정
        setGpsData({
          status: errorStatus,
          errorMessage: errorMessage,
          lastUpdate: new Date().toLocaleTimeString()
        });
      }
    }
  };

  // 지도 초기화 (최초 1번만 실행)
  useEffect(() => {
    const initMap = () => {
      if (!mapRef.current || kakaoMapRef.current) return;

      try {
        console.log('🗺️ 카카오맵 최초 생성 중...');
        
        // 초기 위치는 기본 위치로 설정
        const mapOptions = {
          center: new window.kakao.maps.LatLng(DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng),
          level: 3,
          draggable: true,
          scrollwheel: true,
          disableDoubleClick: false,
          disableDoubleClickZoom: false
        };

        // 지도 생성
        kakaoMapRef.current = new window.kakao.maps.Map(mapRef.current, mapOptions);
        
        // 초기 마커 생성 (기본 위치)
        const markerPosition = new window.kakao.maps.LatLng(DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng);
        markerRef.current = new window.kakao.maps.Marker({
          position: markerPosition
        });
        
        markerRef.current.setMap(kakaoMapRef.current);

        setMapLoaded(true);
        console.log('✅ 카카오맵 최초 생성 완료');

      } catch (error) {
        console.error('❌ 카카오맵 초기화 오류:', error);
      }
    };

    if (window.kakao && window.kakao.maps) {
      window.kakao.maps.load(initMap);
    } else {
      const checkKakaoMaps = setInterval(() => {
        if (window.kakao && window.kakao.maps) {
          clearInterval(checkKakaoMaps);
          window.kakao.maps.load(initMap);
        }
      }, 100);

      return () => clearInterval(checkKakaoMaps);
    }
  }, [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng]);

  // GPS 데이터 주기적으로 가져오기
  useEffect(() => {
    if (!mapLoaded) return;

    // 즉시 한 번 실행
    fetchGpsData();
    
    // 3초마다 GPS 데이터 가져오기
    const interval = setInterval(fetchGpsData, 3000);
    
    return () => clearInterval(interval);
  }, [mapLoaded]);

  // GPS 데이터 변경 시 마커 위치 업데이트
  useEffect(() => {
    if (!kakaoMapRef.current || !markerRef.current || !gpsData) return;

    console.log(`📍 GPS 좌표로 마커 이동: ${gpsData.lat}, ${gpsData.lng}`);

    try {
      // 새로운 GPS 위치로 마커 이동
      const newPosition = new window.kakao.maps.LatLng(gpsData.lat, gpsData.lng);
      
      // 지도 중심을 GPS 위치로 이동
      kakaoMapRef.current.panTo(newPosition);
      
      // 마커 위치 업데이트
      markerRef.current.setPosition(newPosition);
      
      console.log(`✅ 마커 위치 업데이트 완료`);
      
    } catch (error) {
      console.error('❌ 마커 위치 업데이트 오류:', error);
    }
  }, [gpsData]);

  return (
    <div className="map-wrapper">
      <div ref={mapRef} className="kakao-map" />
      
      {/* 로딩 상태 표시 */}
      {!mapLoaded && (
        <div className="loading-message">
          카카오맵 로딩 중...
        </div>
      )}
      
      {/* API 에러 메시지 */}
      {!window.kakao && (
        <div className="api-error-message">
          ❌ 카카오맵 API가 로드되지 않았습니다
        </div>
      )}
           
    </div>
  );
};

export default MapContainer;