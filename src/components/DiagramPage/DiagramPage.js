// components/DiagramPage/DiagramPage.js
import React, { useMemo } from 'react';
import './DiagramPage.css';

const DiagramPage = ({ plcData}) => {
  // Diagram 페이지용 센서 데이터
  const diagramData = useMemo(() => [
    { 
      key: "F.O_Storage_Tank_Level", 
      title: "F.O Storage Tank Level", 
      value: plcData['F.O_Storage_Tank_Level']?.value || "-", 
      unit: "L" 
    },
    { 
      key: "F.O_Transfer_Pump_Discharge_Pressure", 
      title: "F.O Transfer Pump Discharge Pressure", 
      value: plcData['F.O_Transfer_Pump_Discharge_Pressure']?.value || "-", 
      unit: "bar" 
    },
    { 
      key: "F.O_Service_Tank_Level", 
      title: "F.O Service Tank Level", 
      value: plcData['F.O_Service_Tank_Level']?.value || "-", 
      unit: "L" 
    },
    { 
      key: "F.O_Supply_Pump_Discharge_Pressure", 
      title: "F.O Supply Pump Discharge Pressure", 
      value: plcData['F.O_Supply_Pump_Discharge_Pressure']?.value || "-", 
      unit: "bar" 
    },
    { 
      key: "F.W_Hydrophore_Tank_Pressure", 
      title: "F.W Hydrophore Tank Pressure", 
      value: plcData['F.W_Hydrophore_Tank_Pressure']?.value || "-", 
      unit: "bar" 
    },
    { 
      key: "F.W_Heater_Tank_Temperature", 
      title: "F.W Heater Tank Temperature", 
      value: plcData['F.W_Heater_Tank_Temperature']?.value || "-", 
      unit: "°C" 
    },
    { 
      key: "H.W_Line_Pressure", 
      title: "H.W Line Pressure", 
      value: plcData['H.W_Line_Pressure']?.value || "-", 
      unit: "bar" 
    },
    { 
      key: "C.W_Inlet_Line_Pressure", 
      title: "C.W Inlet Line Pressure", 
      value: plcData['C.W_Inlet_Line_Pressure']?.value || "-", 
      unit: "bar" 
    },
    { 
      key: "H.W_Outlet_Line_Temp", 
      title: "H.W Outlet Line Temp", 
      value: plcData['H.W_Outlet_Line_Temp']?.value || "-", 
      unit: "°C" 
    },
    // 토글 항목들 (읽기 전용)
    { 
      key: "H.W_Heater_Run", 
      title: "H.W Heater Run", 
      value: plcData['H.W_Heater_Run']?.value ? "ON" : "OFF", 
      isToggle: true 
    },
    { 
      key: "F.O_Transfer_Pump_Run", 
      title: "F.O Transfer Pump Run", 
      value: plcData['F.O_Transfer_Pump_Run']?.value ? "ON" : "OFF", 
      isToggle: true 
    },
    { 
      key: "F.O_Supply_Pump_Run", 
      title: "F.O Supply Pump Run", 
      value: plcData['F.O_Supply_Pump_Run']?.value ? "ON" : "OFF", 
      isToggle: true 
    },
  ], [plcData]);

  return (
    <div className="diagram-container">
      <div className="data-grid">
        <div className="data-section">
          {diagramData.map((item, index) => (
            <div key={index} className="data-item">
              <img 
                className="data-icon-image"
                src={`/images/${item.key}.png`}
                alt={item.title}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="data-icon-fallback" style={{display: 'none'}}>⚙️</div>
              <div className="data-title">{item.title}</div>
              {item.isToggle ? (
                <div className={`toggle-switch ${item.value === "ON" ? 'on' : 'off'}`}>
                  <div className="toggle-slider"></div>
                </div>
              ) : (
                <div className="data-value-container">
                  <span className="data-value">{item.value}</span>
                  {item.unit && <span className="data-unit">{item.unit}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DiagramPage;