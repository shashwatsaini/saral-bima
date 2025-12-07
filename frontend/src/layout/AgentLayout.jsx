import React from 'react';
import Sidebar from '../components/Sidebar_agent'; 

const AdminLayout = ({ children }) => {
  return (
    <div className="flex h-screen w-screen bg-gray-50 overflow-hidden">
      <Sidebar />

      <main className="flex-grow h-full overflow-y-auto">
        <div className="h-full w-full p-6">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
