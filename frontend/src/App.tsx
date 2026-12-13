import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { BookingPage } from './pages/BookingPage';
import { DoctorDashboardPage } from './pages/DoctorDashboardPage';
import { DoctorLoginPage } from './pages/DoctorLoginPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<BookingPage />} />
          <Route path="/doctor/login" element={<DoctorLoginPage />} />
          <Route path="/doctor" element={<DoctorDashboardPage />} />
          <Route path="/doctor/change-password" element={<DoctorDashboardPage initialTab="password" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
