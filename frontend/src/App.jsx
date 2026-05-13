import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ReviewWorkflow from './pages/ReviewWorkflow';
import Portfolio from './pages/Portfolio';
import Analysis from './pages/Analysis';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'review':
        return <ReviewWorkflow />;
      case 'portfolio':
        return <Portfolio />;
      case 'analysis':
        return <Analysis />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout activeTab={currentPage} onTabChange={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
}

export default App;
