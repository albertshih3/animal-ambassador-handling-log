import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Divider,
  Link as MuiLink,
  CircularProgress,
  Fade,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { Link, useNavigate } from 'react-router-dom';

// Firebase Authentication
import { auth } from '../firebaseconfig';
import { 
  signInWithEmailAndPasswordAuth, 
  sendMagicLink, 
  signInWithMagicLink 
} from '../auth/authUtils';
import { isSignInWithEmailLink } from 'firebase/auth';


// This container will now be a fixed overlay, ensuring it covers the full screen.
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
  zIndex: 1000, // Make sure it appears on top of other content
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  width: '100%',
  maxWidth: '480px', // Added a max-width for better readability on larger screens
  borderRadius: 16,
  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
  background: '#ffffff',
  boxSizing: 'border-box',
}));

const StyledTextField = styled(TextField)(() => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    '&:hover fieldset': {
      borderColor: '#667eea',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#667eea',
    },
  },
}));

const StyledButton = styled(Button)(() => ({
  borderRadius: 12,
  padding: '12px',
  textTransform: 'none',
  fontSize: '1rem',
  fontWeight: 600,
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  '&:hover': {
    background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
    transform: 'translateY(-1px)',
    boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
  },
  transition: 'all 0.2s ease-in-out',
}));

const MagicLinkButton = styled(Button)(() => ({
  borderRadius: 12,
  padding: '12px',
  textTransform: 'none',
  fontSize: '0.9rem',
  fontWeight: 500,
  color: '#667eea',
  borderColor: '#667eea',
  '&:hover': {
    borderColor: '#5a6fd8',
    backgroundColor: 'rgba(102, 126, 234, 0.04)',
    transform: 'translateY(-1px)',
  },
  transition: 'all 0.2s ease-in-out',
}));

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleMagicLinkSignIn = async () => {
      // In a real app, window.location.href would be used here.
      if (isSignInWithEmailLink(auth, window.location.href)) {
        setLoading(true);
        try {
          await signInWithMagicLink();
          navigate('/dashboard');
        } catch (error) {
          setError(error instanceof Error ? error.message : 'Failed to sign in with magic link');
        } finally {
          setLoading(false);
        }
      }
    };

    handleMagicLinkSignIn();
  }, [navigate]);

  const handleSubmit = async (e: { preventDefault: () => void; }) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setMagicLinkSent(false);

    try {
      await signInWithEmailAndPasswordAuth(email, password);
      navigate('/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email) {
      setError('Please enter your email address first');
      return;
    }

    setError('');
    setMagicLinkSent(false);
    setMagicLinkLoading(true);

    try {
      await sendMagicLink(email);
      setMagicLinkSent(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to send magic link');
    } finally {
      setMagicLinkLoading(false);
    }
  };

  return (
    <StyledContainer>
      <Fade in timeout={800}>
        <StyledPaper elevation={0}>
          <Box textAlign="center" mb={3}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 700, color: '#333' }}>
              Welcome Back
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to your Oakland Zoo account
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {magicLinkSent && (
            <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
              Magic link sent! Check your email and click the link to sign in.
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
              disabled={loading || magicLinkLoading}
            />
            <StyledTextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              margin="normal"
              disabled={loading || magicLinkLoading}
              sx={{ mb: 3 }}
            />

            <StyledButton
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{ mb: 2 }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
            </StyledButton>

            <Divider sx={{ my: 2 }}>
              <Typography variant="body2" color="text.secondary">
                or
              </Typography>
            </Divider>

            <MagicLinkButton
              fullWidth
              variant="outlined"
              onClick={handleMagicLink}
              disabled={magicLinkLoading || !email}
              sx={{ mb: 3 }}
            >
              {magicLinkLoading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                'Send Magic Link'
              )}
            </MagicLinkButton>

            <Box textAlign="center">
              <Typography variant="body2" color="text.secondary">
                Don't have an account?{' '}
                <MuiLink component={Link} to="/signup" sx={{ color: '#667eea', textDecoration: 'none', fontWeight: 600 }}>
                  Sign up
                </MuiLink>
              </Typography>
            </Box>
          </Box>
        </StyledPaper>
      </Fade>
    </StyledContainer>
  );
};

export default Login;
