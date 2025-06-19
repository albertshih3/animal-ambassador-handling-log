import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  Tabs,
  Tab,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { 
  Dashboard as DashboardIcon, 
  ExitToApp, 
  People, 
  CalendarToday,
  Assignment as RecordsIcon
} from '@mui/icons-material';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import MonthlyDashboard from './MonthlyDashboard';
import PersonnelManagement from './PersonnelManagement';
import YearlyDashboard from './YearlyDashboard';
import HandlingRecordsManagement from './HandlingRecordsManagement';

const DashboardContainer = styled(Box)(() => ({
  minHeight: '100vh',
  backgroundColor: '#f5f7fa',
  padding: '0',
  width: '100vw',
  maxWidth: '100vw',
  boxSizing: 'border-box',
}));

const HeaderPaper = styled(Paper)(() => ({
  padding: '24px',
  marginBottom: '0px',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  borderRadius: 0,
  width: '100%',
}));

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`dashboard-tabpanel-${index}`}
      aria-labelledby={`dashboard-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 0, width: '100%' }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `dashboard-tab-${index}`,
    'aria-controls': `dashboard-tabpanel-${index}`,
  };
}

const DashboardLayout: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <DashboardContainer>
      <HeaderPaper>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Stack direction="row" alignItems="center" spacing={2}>
              <DashboardIcon sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  Dashboard
                </Typography>
                <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
                  Animal Ambassador Handling Analytics
                </Typography>
              </Box>
            </Stack>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExitToApp />}
            onClick={handleLogout}
            sx={{ 
              borderColor: 'white', 
              color: 'white',
              '&:hover': {
                borderColor: 'rgba(255,255,255,0.8)',
                backgroundColor: 'rgba(255,255,255,0.1)'
              }
            }}
          >
            Sign Out
          </Button>
        </Stack>
      </HeaderPaper>

      <Paper sx={{ borderRadius: 0, overflow: 'hidden', width: '100%', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 120px)' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            aria-label="dashboard tabs"
            sx={{ px: 2 }}
          >
            <Tab 
              icon={<CalendarToday />} 
              label="Monthly View" 
              {...a11yProps(0)} 
              iconPosition="start"
            />
            <Tab 
              icon={<People />} 
              label="Personnel Management" 
              {...a11yProps(1)} 
              iconPosition="start"
            />
            <Tab 
              icon={<RecordsIcon />} 
              label="Handling Records" 
              {...a11yProps(2)} 
              iconPosition="start"
            />
            <Tab 
              icon={<DashboardIcon />} 
              label="Yearly Summary" 
              {...a11yProps(3)} 
              iconPosition="start"
            />
          </Tabs>
        </Box>
        
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ width: '100%', minHeight: 'calc(100vh - 200px)' }}>
            <MonthlyDashboard />
          </Box>
        </TabPanel>
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ width: '100%', minHeight: 'calc(100vh - 200px)' }}>
            <PersonnelManagement />
          </Box>
        </TabPanel>
        <TabPanel value={tabValue} index={2}>
          <Box sx={{ width: '100%', minHeight: 'calc(100vh - 200px)' }}>
            <HandlingRecordsManagement />
          </Box>
        </TabPanel>
        <TabPanel value={tabValue} index={3}>
          <Box sx={{ width: '100%', minHeight: 'calc(100vh - 200px)' }}>
            <YearlyDashboard />
          </Box>
        </TabPanel>
      </Paper>
    </DashboardContainer>
  );
};

export default DashboardLayout;