import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export const AppLayout = () => {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: 'background.default' }}>
      <Sidebar />
      <Box component="main" flexGrow={1} bgcolor="background.default">
        <TopBar />
        <Box component="section" sx={{ p: 4 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};
