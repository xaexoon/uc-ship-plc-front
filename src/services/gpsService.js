// services/gpsService.js

import { API_BASE_URL } from '../utils/constants';

class GpsService {
  constructor() {
    this.pollingInterval = null;
    this.isPolling = false;
  }

  /**
   * GPS 데이터를 API로부터 가져오는 함수
   * @returns {Promise<Object|null>} GPS 데이터 또는 null
   */
  async fetchGpsData() {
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
          device_id: responseData.data.device_id || 'Unknown Device',
          lastUpdate: new Date().toLocaleTimeString()
        };
        
        console.log("GPS 데이터 업데이트:", gpsInfo);
        return gpsInfo;
      } else {
        console.log('GPS 데이터 없음');
        return null;
      }
      
    } catch (error) {
      console.error('GPS 데이터 가져오기 오류:', error);
      return null;
    }
  }

  /**
   * GPS 폴링을 시작하는 함수
   * @param {Function} onDataUpdate - 데이터 업데이트 콜백 함수
   * @param {Function} onConnectionChange - 연결 상태 변경 콜백 함수
   * @param {number} interval - 폴링 간격 (기본값: 3000ms)
   */
  startPolling(onDataUpdate, onConnectionChange, interval = 3000) {
    if (this.isPolling) {
      console.log('GPS 폴링이 이미 실행 중입니다.');
      return;
    }

    console.log('GPS 폴링 시작');
    this.isPolling = true;
    
    // 즉시 첫 번째 요청 실행
    this.fetchGpsData().then(data => {
      if (data) {
        onDataUpdate(data);
        onConnectionChange(true);
      } else {
        onConnectionChange(false);
      }
    });

    // 주기적으로 GPS 데이터 폴링
    this.pollingInterval = setInterval(async () => {
      const data = await this.fetchGpsData();
      if (data) {
        onDataUpdate(data);
        onConnectionChange(true);
      } else {
        onConnectionChange(false);
      }
    }, interval);
  }

  /**
   * GPS 폴링을 중지하는 함수
   */
  stopPolling() {
    if (this.pollingInterval) {
      console.log('GPS 폴링 중지');
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      this.isPolling = false;
    }
  }

  /**
   * 현재 폴링 상태를 반환하는 함수
   * @returns {boolean} 폴링 중 여부
   */
  getPollingStatus() {
    return this.isPolling;
  }

  /**
   * GPS 좌표가 유효한지 검증하는 함수
   * @param {number} latitude - 위도
   * @param {number} longitude - 경도
   * @returns {boolean} 유효성 여부
   */
  static validateCoordinates(latitude, longitude) {
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    
    return (
      !isNaN(lat) && 
      !isNaN(lng) && 
      lat >= -90 && 
      lat <= 90 && 
      lng >= -180 && 
      lng <= 180
    );
  }

  /**
   * 두 GPS 좌표 간의 거리를 계산하는 함수 (단위: km)
   * @param {number} lat1 - 첫 번째 위도
   * @param {number} lng1 - 첫 번째 경도
   * @param {number} lat2 - 두 번째 위도
   * @param {number} lng2 - 두 번째 경도
   * @returns {number} 거리 (km)
   */
  static calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // 지구의 반지름 (km)
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLng = (lng2 - lng1) * (Math.PI / 180);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance;
  }

  /**
   * GPS 데이터를 로컬 스토리지에 저장하는 함수
   * @param {Object} gpsData - GPS 데이터
   */
  static saveToLocalStorage(gpsData) {
    try {
      const gpsHistory = JSON.parse(localStorage.getItem('gpsHistory') || '[]');
      
      // 최대 100개의 이력만 유지
      if (gpsHistory.length >= 100) {
        gpsHistory.shift();
      }
      
      gpsHistory.push({
        ...gpsData,
        timestamp: Date.now()
      });
      
      localStorage.setItem('gpsHistory', JSON.stringify(gpsHistory));
      localStorage.setItem('lastGpsData', JSON.stringify(gpsData));
    } catch (error) {
      console.error('GPS 데이터 저장 오류:', error);
    }
  }

  /**
   * 로컬 스토리지에서 마지막 GPS 데이터를 불러오는 함수
   * @returns {Object|null} 마지막 GPS 데이터 또는 null
   */
  static loadFromLocalStorage() {
    try {
      const lastGpsData = localStorage.getItem('lastGpsData');
      return lastGpsData ? JSON.parse(lastGpsData) : null;
    } catch (error) {
      console.error('GPS 데이터 불러오기 오류:', error);
      return null;
    }
  }

  /**
   * GPS 이력을 로컬 스토리지에서 불러오는 함수
   * @returns {Array} GPS 이력 배열
   */
  static loadHistoryFromLocalStorage() {
    try {
      const gpsHistory = localStorage.getItem('gpsHistory');
      return gpsHistory ? JSON.parse(gpsHistory) : [];
    } catch (error) {
      console.error('GPS 이력 불러오기 오류:', error);
      return [];
    }
  }

  /**
   * 서비스 정리 함수 (컴포넌트 언마운트 시 호출)
   */
  cleanup() {
    this.stopPolling();
  }
}

// 싱글톤 인스턴스 생성
const gpsService = new GpsService();

export default gpsService;