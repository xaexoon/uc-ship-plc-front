// components/GraphPage/GraphPage.js
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './GraphPage.css';

const GraphPage = ({ plcData }) => {
  // 그래프 데이터 포인트 개수 고정 설정 (1초 단위, 10개)
  const GRAPH_DATA_POINTS = 10; // 10개 데이터 포인트 (10초간)
  const UPDATE_INTERVAL = 1000; // 1초마다 업데이트

  // 디버깅을 위한 로그
  console.log('GraphPage - plcData:', plcData);
  console.log('GraphPage - plcData keys:', plcData ? Object.keys(plcData) : 'null');

  // 최신 데이터를 임시 저장할 ref
  const latestDataRef = useRef(null);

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
    
    return unitMap[sensorKey] || '';
  };

  // 그래프용 센서 목록을 plcData의 모든 키로 변경
  const graphableSensors = useMemo(() => {
    if (!plcData || typeof plcData !== 'object') {
      console.log('GraphPage - plcData가 없거나 객체가 아님');
      return [];
    }

    // 토글 타입이 아닌 모든 센서를 추출
    const toggleSensors = ['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'];
    
    const sensors = Object.keys(plcData)
      .filter(key => !toggleSensors.includes(key))
      .map(key => {
        // plcData[key]가 객체인 경우 .value 사용, 아니면 직접 값 사용
        const sensorData = plcData[key];
        const value = (typeof sensorData === 'object' && sensorData?.value !== undefined) 
          ? sensorData.value 
          : sensorData;

        return {
          key: key,
          title: key.replace(/_/g, ' '), // 언더스코어를 공백으로 변경하여 제목 생성
          value: value || "-",
          unit: getUnitForSensor(key)
        };
      });

    console.log('GraphPage - graphableSensors:', sensors.length, '개');
    return sensors;
  }, [plcData]);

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

  // 초기에는 아무 센서도 선택하지 않음
  const [selectedSensors, setSelectedSensors] = useState([]);

  // 그래프 데이터 상태 - 빈 배열로 초기화
  const [graphData, setGraphData] = useState([]);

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
    if (selectedSensors.length === graphableSensors.length && graphableSensors.length > 0) {
      console.log('모든 센서 해제');
      setSelectedSensors([]);
    } else {
      console.log('모든 센서 선택');
      setSelectedSensors(graphableSensors.map(sensor => sensor.key));
    }
  };

  // plcData가 처음 들어왔을 때 초기 그래프 데이터 생성
  useEffect(() => {
    if (plcData && Object.keys(plcData).length > 0 && graphData.length === 0) {
      console.log('GraphPage - 초기 그래프 데이터 생성');
      
      // 초기 데이터 생성
      const initialData = [];
      for (let i = 0; i < GRAPH_DATA_POINTS; i++) {
        const time = new Date(Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000).toLocaleTimeString();
        const dataPoint = {
          time: time,
          timestamp: Date.now() - (GRAPH_DATA_POINTS - 1 - i) * 1000
        };

        // 실제 plcData의 센서들로 초기 데이터 생성
        Object.keys(plcData).forEach(sensorKey => {
          if (!['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'].includes(sensorKey)) {
            const sensorData = plcData[sensorKey];
            const baseValue = (typeof sensorData === 'object' && sensorData?.value !== undefined) 
              ? sensorData.value 
              : sensorData;
            
            // 기본값이 없으면 센서 타입에 따라 적절한 더미 값 생성
            let defaultValue = 0;
            if (sensorKey.includes('Level')) defaultValue = Math.random() * 100 + 500;
            else if (sensorKey.includes('Pressure')) defaultValue = Math.random() * 3 + 5;
            else if (sensorKey.includes('Temp')) defaultValue = Math.random() * 20 + 60;
            else defaultValue = Math.random() * 50 + 50;

            dataPoint[sensorKey] = parseFloat((baseValue || defaultValue).toString());
          }
        });

        initialData.push(dataPoint);
      }
      
      setGraphData(initialData);
      console.log('GraphPage - 초기 데이터 생성 완료:', initialData.length, '개');
    }
  }, [plcData, graphData.length]);

  // plcData 변경 시 최신 데이터 업데이트
  useEffect(() => {
    if (plcData && Object.keys(plcData).length > 0) {
      // 그래프용 데이터 처리 - 토글 센서 제외하고 모든 센서 포함
      const extractedData = {};
      const toggleSensors = ['H.W_Heater_Run', 'F.O_Transfer_Pump_Run', 'F.O_Supply_Pump_Run'];
      
      Object.keys(plcData).forEach(key => {
        if (!toggleSensors.includes(key)) {
          const sensorObj = plcData[key];
          // 값이 객체인 경우 value 속성을 사용, 아니면 직접 값 사용
          const value = (typeof sensorObj === 'object' && sensorObj?.value !== undefined) 
            ? sensorObj.value 
            : sensorObj;
          
          extractedData[key] = parseFloat(value?.toString() || '0');
        }
      });

      // 최신 데이터를 ref에 저장
      latestDataRef.current = {
        time: new Date().toLocaleTimeString(),
        timestamp: Date.now(),
        ...extractedData
      };

      console.log('GraphPage - 최신 데이터 업데이트:', Object.keys(extractedData).length, '개 센서');
    }
  }, [plcData]);

  // 일정한 간격으로 그래프 업데이트
  useEffect(() => {
    const updateTimer = setInterval(() => {
      if (latestDataRef.current && graphData.length > 0) {
        setGraphData(prevData => {
          // 슬라이딩 윈도우로 새 데이터 추가
          const newData = [...prevData.slice(1), latestDataRef.current];
          
          // 정확히 GRAPH_DATA_POINTS 개수 유지
          if (newData.length > GRAPH_DATA_POINTS) {
            return newData.slice(-GRAPH_DATA_POINTS);
          }
          
          return newData;
        });
      }
    }, UPDATE_INTERVAL);

    return () => clearInterval(updateTimer);
  }, [graphData.length]);

  // 데이터가 없는 경우
  if (!plcData || Object.keys(plcData).length === 0) {
    return (
      <div className="graph-container">
        <div className="loading-message">
          PLC 데이터를 기다리는 중...
          <small>상위 컴포넌트에서 plcData를 확인해주세요</small>
        </div>
      </div>
    );
  }

  // 그래프 데이터가 아직 생성되지 않은 경우
  if (!Array.isArray(graphData) || graphData.length === 0) {
    return (
      <div className="graph-container">
        <div className="loading-message">
          그래프 데이터를 생성 중입니다...
          <small>센서 개수: {graphableSensors.length}개</small>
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
            <span className="checkbox-color"></span>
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
              interval={0}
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
              domain={['dataMin - 5', 'dataMax + 5']}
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
                key={`${sensorKey}-${graphData.length}`}
                type="monotone"
                dataKey={sensorKey}
                stroke={sensorColors[sensorKey]}
                strokeWidth={2.5}
                dot={false}
                name={graphableSensors.find(s => s.key === sensorKey)?.title || sensorKey}
                animationDuration={0}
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

export default GraphPage;