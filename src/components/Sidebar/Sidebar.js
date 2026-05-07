// components/Sidebar/Sidebar.js
import React from 'react';
import './Sidebar.css';

const Sidebar = ({ isConnected, connectionStatus, plcAllData, plcInfo }) => {                 
  
  console.log('plcAllData:', plcAllData);
  console.log('plcAllData.data:', plcAllData?.data);

  // plcAllData.data로 접근하도록 수정
  const data = plcAllData?.data || {};
  
  const alarmList = [
    { key: 'Transfer_Section_Alarm', title: 'Transfer Section', status: Number(data['Transfer_Section_Alarm']?.value) === 1 ? 'active' : 'normal' },
    { key: 'Supply_Section_Alarm', title: 'Supply Section', status: Number(data['Supply_Section_Alarm']?.value) === 1 ? 'active' : 'normal' },
    { key: 'Pressure_Section_Alarm', title: 'Press Section', status: Number(data['Pressure_Section_Alarm']?.value) === 1 ? 'active' : 'normal' },
    { key: 'Heater_Section_Alarm', title: 'Heater Section', status: Number(data['Heater_Section_Alarm']?.value) === 1 ? 'active' : 'normal' },
    { key: 'Heater_Exchange_Section_Alarm', title: 'Heat Exchange Section', status: Number(data['Heater_Exchange_Section_Alarm']?.value) === 1 ? 'active' : 'normal' },
    { key: 'Electric_Section_Alarm', title: 'Electric Section', status: Number(data['Electric_Section_Alarm']?.value) === 1 ? 'active' : 'normal' }
  ];

  console.log('alarmList:', alarmList);

  // 각 알람 상태 개별 확인
  alarmList.forEach(alarm => {
    console.log(`${alarm.title}: status=${alarm.status}, value=${data[alarm.key]?.value}`);
  });

  return (
    <div className="left-panel">
      <div className="system-info">
        <h3>시스템 제어</h3>
        <div className="info-row">
          <span className="info-label">PLC IP</span>
          <span className="info-value">{plcInfo?.ip || '-'}</span>
        </div>
        <div className="info-row">
          <span className="info-label">PLC Port</span>
          <span className="info-value">{plcInfo?.port || '-'}</span>
        </div>            
        <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          <div className="connection-indicator"></div>
          {connectionStatus}
        </div>            
      </div>

      <div className="alarm-section">
        <h3>알람 리스트</h3>
        {alarmList.map((alarm, index) => (
          <div key={alarm.key} className="alarm-item">
            <span>{alarm.title}</span>
            <span style={{marginLeft: '10px', fontSize: '12px', color: alarm.status === 'active' ? 'red' : 'green'}}>              
            </span>
            <div 
              className={`status-indicator status-${alarm.status}`}
              key={`${alarm.key}-${alarm.status}`}
            ></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;