import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthScreen } from './screens/AuthScreen';
import { ConnectDeviceScreen } from './screens/ConnectDeviceScreen';
import { MyDevicesScreen } from './screens/MyDevicesScreen';
import { PatientProfileScreen } from './screens/PatientProfileScreen';
import { SelectTherapyFocusScreen } from './screens/SelectTherapyFocusScreen';
import { TherapyControlScreen } from './screens/TherapyControlScreen';
import { TherapyHistoryScreen } from './screens/TherapyHistoryScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

const RouterView: React.FC = () => {
  const { route, currentUser, authReady } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FF] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-[#E5EEFF] border-t-[#005A71] animate-spin" />
      </div>
    );
  }

  // Protected route guard: unauthenticated users cannot access controller/profile/device screens
  if (!currentUser && route !== 'welcome' && route !== 'auth') {
    return <AuthScreen />;
  }

  switch (route) {
    case 'welcome':
      return <WelcomeScreen />;
    case 'auth':
      return <AuthScreen />;
    case 'connect-device':
      return <ConnectDeviceScreen />;
    case 'select-therapy':
      return <SelectTherapyFocusScreen />;
    case 'therapy-control':
      return <TherapyControlScreen />;
    case 'therapy-history':
      return <TherapyHistoryScreen />;
    case 'my-devices':
      return <MyDevicesScreen />;
    case 'patient-profile':
      return <PatientProfileScreen />;
    default:
      return <WelcomeScreen />;
  }
};

export function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}

export default App;
