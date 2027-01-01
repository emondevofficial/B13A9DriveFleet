import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { ProtectedRoute } from '@/src/components/ProtectedRoute';
import { AuthProvider } from '@/src/context/AuthContext';
import { ThemeProvider, useTheme } from '@/src/context/ThemeContext';
import { MainLayout } from '@/src/layouts/MainLayout';
import { AddCarPage } from '@/src/pages/AddCarPage';
import { CarDetailsPage } from '@/src/pages/CarDetailsPage';
import { ExploreCarsPage } from '@/src/pages/ExploreCarsPage';
import { HomePage } from '@/src/pages/HomePage';
import { LoginPage } from '@/src/pages/LoginPage';
import { MyBookingsPage } from '@/src/pages/MyBookingsPage';
import { MyCarsPage } from '@/src/pages/MyCarsPage';
import { NotFoundPage } from '@/src/pages/NotFoundPage';
import { RegisterPage } from '@/src/pages/RegisterPage';

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style:
          theme === 'dark'
            ? {
                background: '#0e1525',
                color: '#f8fafc',
                border: '1px solid #1c273d',
                fontSize: '14px',
              }
            : {
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                fontSize: '14px',
              },
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ThemedToaster />
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/cars" element={<ExploreCarsPage />} />
                <Route path="/cars/:id" element={<CarDetailsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  path="/add-car"
                  element={
                    <ProtectedRoute>
                      <AddCarPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-bookings"
                  element={
                    <ProtectedRoute>
                      <MyBookingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-cars"
                  element={
                    <ProtectedRoute>
                      <MyCarsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
