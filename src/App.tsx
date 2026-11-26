/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MotionConfig } from 'motion/react';
import { AlertsView } from './components/AlertsView';
import { ArduinoView } from './components/ArduinoView';
import { ClientsView } from './components/ClientsView';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { Layout } from './components/Layout';
import { LoginView } from './components/LoginView';
import { OrdersView } from './components/OrdersView';
import { PosView } from './components/PosView';
import { ReportsView } from './components/ReportsView';
import { SecurityView } from './components/SecurityView';
import { ToastContainer } from './components/ToastContainer';
import { StockyProvider, useStocky } from './context/StockyContext';

const StockyRouter: React.FC = () => {
  const { store, currentUser, currentRoute } = useStocky();

  return (
    <MotionConfig reducedMotion={store.accessibility.reduceMotion ? 'always' : 'user'}>
      {!currentUser ? (
        <LoginView />
      ) : (
        <Layout>
          {currentRoute === 'dashboard' && <DashboardView />}
          {currentRoute === 'pos' && <PosView />}
          {currentRoute === 'inventory' && <InventoryView />}
          {currentRoute === 'alerts' && <AlertsView />}
          {currentRoute === 'arduino' && <ArduinoView />}
          {currentRoute === 'orders' && <OrdersView />}
          {currentRoute === 'clients' && <ClientsView />}
          {currentRoute === 'reports' && <ReportsView />}
          {currentRoute === 'security' && <SecurityView />}
        </Layout>
      )}
      <ToastContainer />
    </MotionConfig>
  );
};

export default function App() {
  return (
    <StockyProvider>
      <StockyRouter />
    </StockyProvider>
  );
}
