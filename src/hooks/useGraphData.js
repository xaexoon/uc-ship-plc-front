// hooks/useGraphData.js
import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { 
  GRAPH_CONFIG, 
  TOGGLE_SENSORS, 
  SENSOR_UNITS,
  GRAPH_COLORS 
} from '../utils/constants';

export const useGraphData = (plcAllData) => {
  // 그래프 데이터 상태 - 빈 배열로 시작
  const [graphData, setGraphData] = useState([]);
  const [selectedSensors, setSelectedSensors] = useState([]); // 빈 배열로 시작
  
  // 최신 데이터를 임시 저장할 ref
  const latestDataRef = useRef(null);

  // 그래프 가능한 센서 목록 생성
  const graphableSensors = useMemo(() => {
    if (!plcAllData || Object.keys(plcAllData).length === 0) {
      return [];
    }
    
    return Object.keys(plcAllData)
      .filter(key => !TOGGLE_SENSORS.includes(key))
      .map(key => ({
        key: key,
        title: key.replace(/_/g, ' '), // 언더스코어를 공백으로 변경
        value: plcAllData[key]?.value || "-",
        unit: SENSOR_UNITS[key] || ''
      }));
  }, [plcAllData]);

  // 센서별 색상 생성
  const sensorColors = useMemo(() => {
    const colorMap = {};
    graphableSensors.forEach((sensor, index) => {
      colorMap[sensor.key] = GRAPH_COLORS[index % GRAPH_COLORS.length];
    });
    return colorMap;
  }, [graphableSensors]);

  // PLC 데이터를 그래프용으로 변환
  const processPlcDataForGraph = useCallback((plcData) => {
    const extractedData = {};
    
    Object.keys(plcData).forEach(key => {
      if (!TOGGLE_SENSORS.includes(key)) {
        const sensorObj = plcData[key];
        // 값이 객체인 경우 value 속성을 사용, 아니면 직접 값 사용
        extractedData[key] = (typeof sensorObj === 'object' && sensorObj.value !== undefined) 
          ? parseFloat(sensorObj.value) || 0
          : parseFloat(sensorObj) || 0;
      }
    });

    return {
      time: new Date().toLocaleTimeString(),
      timestamp: Date.now(),
      ...extractedData
    };
  }, []);

  // 그래프 데이터 업데이트
  const updateGraphData = useCallback((newDataPoint) => {
    setGraphData(prevData => {
      // 첫 번째 데이터 포인트인 경우
      if (!Array.isArray(prevData) || prevData.length === 0) {
        // 10개 데이터 포인트로 초기화 (과거 9개 + 현재 1개)
        const initialData = [];
        for (let i = 0; i < GRAPH_CONFIG.DATA_POINTS - 1; i++) {
          const timeOffset = (GRAPH_CONFIG.DATA_POINTS - 1 - i) * 1000;
          const pastTime = new Date(Date.now() - timeOffset).toLocaleTimeString();
          
          // 과거 데이터는 현재 데이터와 동일하게 설정 (더미 데이터 제거)
          initialData.push({
            time: pastTime,
            timestamp: Date.now() - timeOffset,
            ...Object.fromEntries(
              Object.keys(newDataPoint)
                .filter(key => key !== 'time' && key !== 'timestamp')
                .map(key => [key, newDataPoint[key]])
            )
          });
        }
        
        // 현재 데이터 추가
        return [...initialData, newDataPoint];
      }
      
      // 슬라이딩 윈도우 방식으로 데이터 추가
      const newData = [...prevData.slice(1), newDataPoint];
      
      // 정확히 DATA_POINTS 개수 유지
      if (newData.length > GRAPH_CONFIG.DATA_POINTS) {
        return newData.slice(-GRAPH_CONFIG.DATA_POINTS);
      }
      
      return newData;
    });
  }, []);

  // 센서 선택/해제 토글
  const toggleSensor = useCallback((sensorKey) => {
    setSelectedSensors(prev => {
      if (prev.includes(sensorKey)) {
        return prev.filter(key => key !== sensorKey);
      } else {
        return [...prev, sensorKey];
      }
    });
  }, []);

  // 모든 센서 선택/해제
  const toggleAllSensors = useCallback(() => {
    setSelectedSensors(prev => {
      if (prev.length === graphableSensors.length && graphableSensors.length > 0) {
        return []; // 모든 센서 해제
      } else {
        return graphableSensors.map(sensor => sensor.key); // 모든 센서 선택
      }
    });
  }, [graphableSensors]);

  // 그래프 데이터 초기화
  const clearGraphData = useCallback(() => {
    setGraphData([]);
    latestDataRef.current = null;
  }, []);

  // 특정 시간 범위의 데이터 필터링
  const getDataInTimeRange = useCallback((minutes = 1) => {
    const cutoffTime = Date.now() - (minutes * 60 * 1000);
    return graphData.filter(item => item.timestamp > cutoffTime);
  }, [graphData]);

  // 센서별 통계 정보 계산
  const getSensorStatistics = useCallback((sensorKey) => {
    const values = graphData
      .map(item => item[sensorKey])
      .filter(value => typeof value === 'number' && !isNaN(value));
    
    if (values.length === 0) return null;
    
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
    const latest = values[values.length - 1];
    
    return {
      min: parseFloat(min.toFixed(3)),
      max: parseFloat(max.toFixed(3)),
      avg: parseFloat(avg.toFixed(3)),
      latest: parseFloat(latest.toFixed(3)),
      count: values.length,
      unit: SENSOR_UNITS[sensorKey] || ''
    };
  }, [graphData]);

  // PLC 데이터 변경 시 최신 데이터 업데이트
  useEffect(() => {
    if (Object.keys(plcAllData).length > 0) {
      const processedData = processPlcDataForGraph(plcAllData);
      latestDataRef.current = processedData;
    }
  }, [plcAllData, processPlcDataForGraph]);

  // 일정한 간격으로 그래프 업데이트 (실제 데이터가 있을 때만)
  useEffect(() => {
    const updateTimer = setInterval(() => {
      if (latestDataRef.current && Object.keys(plcAllData).length > 0) {
        updateGraphData(latestDataRef.current);
      }
    }, GRAPH_CONFIG.UPDATE_INTERVAL);

    return () => clearInterval(updateTimer);
  }, [updateGraphData, plcAllData]);

  // 그래프 데이터 유효성 검사
  const isGraphDataValid = useMemo(() => {
    return Array.isArray(graphData) && 
           graphData.length > 0 && 
           graphData.every(item => item.time && item.timestamp);
  }, [graphData]);

  // 선택된 센서들의 통계 정보
  const selectedSensorsStats = useMemo(() => {
    const stats = {};
    selectedSensors.forEach(sensorKey => {
      stats[sensorKey] = getSensorStatistics(sensorKey);
    });
    return stats;
  }, [selectedSensors, getSensorStatistics]);

  return {
    // 그래프 데이터
    graphData,
    graphableSensors,
    selectedSensors,
    setSelectedSensors,
    sensorColors,
    isGraphDataValid,
    
    // 센서 제어
    toggleSensor,
    toggleAllSensors,
    
    // 데이터 제어
    updateGraphData,
    clearGraphData,
    
    // 유틸리티 함수
    getDataInTimeRange,
    getSensorStatistics,
    selectedSensorsStats,
    
    // 상태 정보
    dataPointsCount: graphData.length,
    selectedSensorsCount: selectedSensors.length,
    totalSensorsCount: graphableSensors.length,
  };
};