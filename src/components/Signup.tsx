import { useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Link as MuiLink,
  CircularProgress,
  Fade,
  Chip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { CheckCircle, Email } from '@mui/icons-material';

import { Link, useNavigate } from 'react-router-dom';

// --- Firebase Authentication ---
import { signUpWithEmailAndPassword, validateEmailDomain } from '../auth/authUtils';
// --------------------------------------------------------------------


// This container will be a fixed overlay, ensuring it covers the full screen.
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
  zIndex: 1000,
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  width: '100%',
  maxWidth: '480px',
  borderRadius: 16,
  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
  background: '#ffffff',
  boxSizing: 'border-box',
}));

const StyledTextField = styled(TextField)(() => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    '&:hover fieldset': {
      borderColor: '#764ba2',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#764ba2',
    },
  },
}));

const StyledButton = styled(Button)(() => ({
  borderRadius: 12,
  padding: '12px',
  textTransform: 'none',
  fontSize: '1rem',
  fontWeight: 600,
  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
  '&:hover': {
    background: 'linear-gradient(135deg, #6a4190 0%, #5a6fd8 100%)',
    transform: 'translateY(-1px)',
    boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
  },
  '&:disabled': {
    background: '#ccc',
  },
  transition: 'all 0.2s ease-in-out',
}));

const DomainChip = styled(Chip)(() => ({
  backgroundColor: 'rgba(118, 75, 162, 0.1)',
  color: '#764ba2',
  fontWeight: 600,
  border: '1px solid rgba(118, 75, 162, 0.3)',
}));

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Derived state for form validation
  const isValidEmail = email && validateEmailDomain(email);
  const isPasswordLongEnough = password.length >= 6;
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const isFormValid = isValidEmail && isPasswordLongEnough && passwordsMatch;

  const handleSubmit = async (e: { preventDefault: () => void; }) => {
    e.preventDefault();
    setError('');

    if (!isFormValid) {
        setError('Please ensure all fields are correctly filled out.');
        return;
    }

    setLoading(true);

    try {
      await signUpWithEmailAndPassword(email, password);
      // On success, navigate to the dashboard
      navigate('/dashboard'); 
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const getEmailHelperText = () => {
    if (!email) return ' ';
    if (isValidEmail) return ' ';
    return 'Please use your @oaklandzoo.org email address';
  };

  const getPasswordHelperText = () => {
    if (!password) return ' ';
    if (!isPasswordLongEnough) return 'Password must be at least 6 characters';
    return ' ';
  };

  const getConfirmPasswordHelperText = () => {
    if (!confirmPassword || password.length < 6) return ' ';
    if (!passwordsMatch) return 'Passwords do not match';
    return ' ';
  };

  return (
    <StyledContainer>
      <Fade in timeout={800}>
        <StyledPaper elevation={0}>
          <Box textAlign="center" mt={3} mb={2}>
            <Typography mb={0} variant="h4" component="h1" gutterBottom sx={{ fontWeight: 700, color: '#333' }}>
              Create Your Account
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 0 }}>
              Create your Oakland Zoo account
            </Typography>
            <DomainChip 
              icon={<Email />}
              label="@oaklandzoo.org only"
              size="small"
            />
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <StyledTextField
              fullWidth
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              margin="normal"
              disabled={loading}
              error={email !== '' && !isValidEmail}
              helperText={getEmailHelperText()}
              slotProps={{
                input: {
                  endAdornment: isValidEmail && (
                    <CheckCircle sx={{ color: '#4caf50' }} />
                  ),
                },
              }}
            />

            <StyledTextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              margin="normal"
              disabled={loading}
              error={password !== '' && !isPasswordLongEnough}
              helperText={getPasswordHelperText()}
              slotProps={{
                input: {
                  endAdornment: isPasswordLongEnough && (
                    <CheckCircle sx={{ color: '#4caf50' }} />
                  ),
                },
              }}
            />

            <StyledTextField
              fullWidth
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              margin="normal"
              disabled={loading}
              error={confirmPassword !== '' && !passwordsMatch && isPasswordLongEnough}
              helperText={getConfirmPasswordHelperText()}
              sx={{ mb: 3 }}
              slotProps={{
                input: {
                  endAdornment: passwordsMatch && isPasswordLongEnough && (
                    <CheckCircle sx={{ color: '#4caf50' }} />
                  ),
                },
              }}
            />

            <StyledButton
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading || !isFormValid}
              sx={{ mb: 3 }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Create Account'}
            </StyledButton>

            <Box textAlign="center">
              <Typography variant="body2" color="text.secondary">
                Already have an account?{' '}
                <MuiLink component={Link} to="/login" sx={{ color: '#764ba2', textDecoration: 'none', fontWeight: 600 }}>
                  Sign in
                </MuiLink>
              </Typography>
            </Box>
          </Box>
        </StyledPaper>
      </Fade>
    </StyledContainer>
  );
};

export default Signup;
