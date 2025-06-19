import React, { useState } from 'react';
import {
  Box,
  Paper,
  Button,
  Typography,
  CircularProgress,
  Fade,
  Stack,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const StyledContainer = styled(Box)(() => ({
  position: 'fixed',
  top: 0,
  left: 0,
  height: '100vh',
  width: '100vw',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#f5f5f5',
  padding: '16px',
  boxSizing: 'border-box',
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(6),
  width: '100%',
  maxWidth: '600px',
  borderRadius: 24,
  boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
  background: 'linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%)',
  textAlign: 'center',
  boxSizing: 'border-box',
}));

const StyledButton = styled(Button)(() => ({
  borderRadius: 16,
  padding: '16px 32px',
  textTransform: 'none',
  fontSize: '1.2rem',
  fontWeight: 600,
  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
  minWidth: '200px',
  minHeight: '56px',
  '&:hover': {
    background: 'linear-gradient(135deg, #6a4190 0%, #5a6fd8 100%)',
    transform: 'translateY(-2px)',
    boxShadow: '0 12px 24px rgba(0,0,0,0.2)',
  },
  '&:disabled': {
    background: '#ccc',
  },
  transition: 'all 0.3s ease-in-out',
}));

const Home: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { currentUser, signInAnonymous, logout, isAnonymous } = useAuth();

  const handleGetStarted = async () => {
    setLoading(true);
    try {
      await signInAnonymous();
      navigate('/log-entry');
    } catch (error) {
      console.error('Failed to sign in anonymously:', error);
      // Fallback: still navigate to form even if anonymous auth fails
      navigate('/log-entry');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = () => {
    navigate('/login');
  };

  const handleDashboard = () => {
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <StyledContainer>
      <Fade in timeout={1000}>
        <StyledPaper elevation={0}>
          <Box mb={4}>
            <Typography 
              variant="h2" 
              component="h1" 
              gutterBottom 
              sx={{ 
                fontWeight: 800, 
                color: '#333',
                fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
                lineHeight: 1.2,
                mb: 2
              }}
            >
              Oakland Zoo
            </Typography>
            <Typography 
              variant="h4" 
              component="h2" 
              sx={{ 
                color: '#667eea',
                fontWeight: 600,
                fontSize: { xs: '1.5rem', sm: '1.8rem', md: '2rem' },
                mb: 4
              }}
            >
              Animal Ambassador Handling Log
            </Typography>
          </Box>

          <Box mb={6}>
            <Typography 
              variant="h6" 
              sx={{ 
                color: '#666',
                fontWeight: 400,
                maxWidth: '500px',
                margin: '0 auto',
                lineHeight: 1.6,
                fontSize: { xs: '1rem', md: '1.25rem' }
              }}
            >
              Welcome! Please log your animal handling session information to help us track and maintain our ambassador animals.
            </Typography>
          </Box>

          {currentUser && !isAnonymous ? (
            <Stack spacing={2} direction="row" justifyContent="center">
              <StyledButton
                variant="contained"
                onClick={handleDashboard}
                size="large"
              >
                View Dashboard
              </StyledButton>
              <StyledButton
                variant="outlined"
                onClick={handleLogout}
                size="large"
                sx={{ 
                  borderColor: '#667eea', 
                  color: '#667eea',
                  '&:hover': {
                    borderColor: '#5a6fd8',
                    backgroundColor: 'rgba(102, 126, 234, 0.04)'
                  }
                }}
              >
                Sign Out
              </StyledButton>
            </Stack>
          ) : (
            <Stack spacing={2} direction="column" alignItems="center">
              <StyledButton
                variant="contained"
                onClick={handleSignIn}
                size="large"
              >
                Sign In
              </StyledButton>
              <StyledButton
                variant="outlined"
                onClick={handleGetStarted}
                disabled={loading}
                size="large"
                sx={{ 
                  borderColor: '#667eea', 
                  color: '#667eea',
                  '&:hover': {
                    borderColor: '#5a6fd8',
                    backgroundColor: 'rgba(102, 126, 234, 0.04)'
                  }
                }}
              >
                {loading ? (
                  <CircularProgress size={28} color="inherit" />
                ) : (
                  'Get Started (Guest)'
                )}
              </StyledButton>
            </Stack>
          )}
        </StyledPaper>
      </Fade>
    </StyledContainer>
  );
};

export default Home;