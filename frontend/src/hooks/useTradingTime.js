import { useState, useEffect } from 'react';

// 交易状态枚举
export const TRADING_STATUS = {
  TRADING: 'trading', // 交易中
  BREAK: 'break',     // 午间休市
  CLOSED: 'closed',   // 休市
};

const HOLIDAY_API_URL = 'https://api.jiejiariapi.com/v1/holidays/';

export const useTradingTime = () => {
  const [status, setStatus] = useState(TRADING_STATUS.CLOSED);
  const [holidays, setHolidays] = useState({});

  // Fetch holidays on mount
  useEffect(() => {
    const fetchHolidays = async () => {
      const year = new Date().getFullYear();
      const cacheKey = `holidays_${year}`;
      const cached = localStorage.getItem(cacheKey);

      if (cached) {
        try {
          setHolidays(JSON.parse(cached));
          return;
        } catch (e) {
          console.error('Failed to parse cached holidays', e);
        }
      }

      try {
        const response = await fetch(`${HOLIDAY_API_URL}${year}`);
        if (response.ok) {
          const data = await response.json();
          setHolidays(data);
          localStorage.setItem(cacheKey, JSON.stringify(data));
        }
      } catch (error) {
        console.error('Failed to fetch holidays:', error);
      }
    };

    fetchHolidays();
  }, []);

  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const date = String(now.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${date}`;
      
      const day = now.getDay(); // 0 is Sunday, 6 is Saturday
      const hour = now.getHours();
      const minute = now.getMinutes();
      const time = hour * 100 + minute;

      // 1. 检查是否为节假日 (isOffDay: true)
      // API 格式: { "2026-01-01": { isOffDay: true, ... }, ... }
      const holidayInfo = holidays[dateString];
      const isHoliday = holidayInfo && holidayInfo.isOffDay;

      // 2. 休市判断：周末 或 节假日
      // 注意：A股在调休的工作日（通常是周末）也是休市的，所以只要是周末就休市，不用管 isOffDay: false
      if (day === 0 || day === 6 || isHoliday) {
        setStatus(TRADING_STATUS.CLOSED);
        return;
      }

      // 3. 交易时间判断 (工作日)
      // 上午: 09:30 - 11:30
      // 下午: 13:00 - 15:00
      if ((time >= 930 && time < 1130) || (time >= 1300 && time < 1500)) {
        setStatus(TRADING_STATUS.TRADING);
      } 
      // 午间休市: 11:30 - 13:00
      else if (time >= 1130 && time < 1300) {
        setStatus(TRADING_STATUS.BREAK);
      } 
      // 其他时间: 休市
      else {
        setStatus(TRADING_STATUS.CLOSED);
      }
    };

    // 立即检查一次
    checkTime();

    // 每秒检查一次
    const interval = setInterval(checkTime, 1000);
    return () => clearInterval(interval);
  }, [holidays]); // 依赖 holidays 更新状态

  return status;
};
