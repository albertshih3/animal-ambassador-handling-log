import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Fade,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  FormControlLabel,
  Switch,
  Autocomplete,
  Stepper,
  Step,
  StepLabel,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { collection, addDoc, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebaseconfig';
import { useNavigate } from 'react-router-dom';
import { toZonedTime } from 'date-fns-tz';

interface Animal {
  id: string;
  name: string;
  species: string;
  isActive: boolean;
}

interface User {
  id: string;
  initials: string;
  fullName: string;
}

const StyledContainer = styled(Box)(() => ({
  minHeight: '100vh',
  backgroundColor: '#f5f5f5',
  padding: '0',
  width: '100vw',
  boxSizing: 'border-box',
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  width: '100vw',
  maxWidth: 'none',
  borderRadius: 0,
  boxShadow: 'none',
  background: '#ffffff',
  boxSizing: 'border-box',
  minHeight: '100vh',
}));

const StyledTextField = styled(TextField)(() => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    fontSize: '1.2rem', // Increased font size
    '&:hover fieldset': {
      borderColor: '#764ba2',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#764ba2',
    },
  },
  '& .MuiInputLabel-root': {
    fontSize: '1.2rem', // Increased font size
  },
}));

const StyledFormControl = styled(FormControl)(() => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    fontSize: '1.2rem', // Increased font size
    '&:hover fieldset': {
      borderColor: '#764ba2',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#764ba2',
    },
  },
  '& .MuiInputLabel-root': {
    fontSize: '1.2rem', // Increased font size
  },
}));

const StyledButton = styled(Button)(() => ({
  borderRadius: 12,
  padding: '18px 36px', // Increased padding
  textTransform: 'none',
  fontSize: '1.2rem', // Increased font size
  fontWeight: 600,
  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
  minHeight: '60px', // Increased min height
  '&:hover': {
    background: 'linear-gradient(135deg, #6a4190 0%, #5a6fd8 100%)',
    transform: 'translateY(-2px)', // Increased transform
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)', // Increased box shadow
  },
  '&:disabled': {
    background: '#ccc',
  },
  transition: 'all 0.3s ease-in-out', // Slower transition
}));

const SecondaryButton = styled(Button)(() => ({
  borderRadius: 12,
  padding: '18px 36px', // Increased padding
  textTransform: 'none',
  fontSize: '1.2rem', // Increased font size
  fontWeight: 600,
  border: '2px solid #764ba2',
  color: '#764ba2',
  minHeight: '60px', // Increased min height
  '&:hover': {
    backgroundColor: 'rgba(118, 75, 162, 0.1)',
    borderColor: '#6a4190',
    transform: 'translateY(-2px)', // Increased transform
  },
  transition: 'all 0.3s ease-in-out', // Slower transition
}));

const PROGRAM_TYPES = [
  { initials: 'PE', name: 'Pathway Encounter' },
  { initials: 'SE', name: 'Special Event' },
  { initials: 'ST', name: 'Social Time' },
  { initials: 'TR', name: 'Training' },
  { initials: 'TWG', name: 'Teen Wild Guide' },
  { initials: 'WLA', name: 'Wildlife Assembly' },
  { initials: 'WLT', name: 'Wildlife Theater' },
  { initials: 'ZC', name: 'ZooCamp' },
  { initials: 'ZK', name: 'ZooKids' },
  { initials: 'ZM', name: 'Zoomobile' },
  { initials: 'CF', name: 'Creature Feature' }
];

const LogEntry: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const navigate = useNavigate();

  // Stepper state
  const [activeStep, setActiveStep] = useState(0);
  const steps = ['Handler & Program', 'Animal & Times', 'Contact & Notes'];

  // Form state
  const [handlerName, setHandlerName] = useState('');
  const [programType, setProgramType] = useState('');
  const [timeOut, setTimeOut] = useState<Date | null>(new Date());
  const [timeIn, setTimeIn] = useState<Date | null>(new Date());
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
  const [publicContact, setPublicContact] = useState(false);
  const [comments, setComments] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load animals
        const animalsSnapshot = await getDocs(collection(db, 'animals'));
        const animalsData = animalsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Animal[];
        setAnimals(animalsData.filter(animal => animal.isActive));

        // Load users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData = usersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as User[];
        setUsers(usersData);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    loadData();
  }, []);

  // Step validation
  const isStepValid = (step: number): boolean => {
    switch (step) {
      case 0:
        return handlerName !== '' && programType !== '';
      case 1:
        return selectedAnimal !== null && timeOut !== null;
      case 2:
        return true; // Step 3 has no required fields
      default:
        return false;
    }
  };

  // Navigation functions
  const handleNext = () => {
    if (isStepValid(activeStep)) {
      setError('');
      setActiveStep((prevActiveStep) => prevActiveStep + 1);
    } else {
      setError('Please fill in all required fields for this step');
    }
  };

  const handleBack = () => {
    setError('');
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!handlerName || !programType || !selectedAnimal || !timeOut) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    try {
      const timeZone = 'America/Los_Angeles';
      const timeOutPST = toZonedTime(timeOut, timeZone);
      const timeInPST = timeIn ? toZonedTime(timeIn, timeZone) : null;

      const sessionData = {
        date: Timestamp.fromDate(timeOutPST),
        animalId: selectedAnimal.id,
        handlerInitials: handlerName,
        program: programType,
        timeOut: Timestamp.fromDate(timeOutPST),
        timeIn: timeInPST ? Timestamp.fromDate(timeInPST) : null,
        publicContact,
        comments: comments || null,
        month: timeOutPST.getMonth() + 1,
        year: timeOutPST.getFullYear(),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      await addDoc(collection(db, 'handling-sessions'), sessionData);
      setSuccess(true);
      
      // Reset form
      setActiveStep(0);
      setHandlerName('');
      setProgramType('');
      setTimeOut(new Date());
      setTimeIn(new Date());
      setSelectedAnimal(null);
      setPublicContact(false);
      setComments('');

      // Show success message for 3 seconds then reset
      setTimeout(() => {
        setSuccess(false);
      }, 3000);

    } catch (error) {
      console.error('Error submitting form:', error);
      setError('Failed to submit form. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleNewEntry = () => {
    setSuccess(false);
    setError('');
    setActiveStep(0);
  };

  const handleBackHome = () => {
    navigate('/');
  };

  // Step content renderers
  const renderStep = (step: number) => {
    switch (step) {
      case 0:
        return renderStep1();
      case 1:
        return renderStep2();
      case 2:
        return renderStep3();
      default:
        return null;
    }
  };

  const renderStep1 = () => (
    <Box>
      <Typography variant="h4" component="h2" gutterBottom sx={{ fontWeight: 600, color: '#333', mb: 2 }}>
        Handler Information & Program
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, fontSize: '1.1rem' }}>
        Let's start by identifying who handled the animal and what type of program this was for.
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Box>
          <Autocomplete
            options={users}
            getOptionLabel={(option) => `${option.fullName} (${option.initials})`}
            value={users.find(user => user.initials === handlerName) || null}
            onChange={(_, newValue) => setHandlerName(newValue?.initials || '')}
            renderInput={(params) => (
              <StyledTextField
                {...params}
                label="Handler Name *"
                required
                disabled={loading}
                fullWidth
                helperText="Select your name from the list. This identifies who handled the animal."
              />
            )}
            disabled={loading}
          />
        </Box>

        <Box>
          <StyledFormControl fullWidth required>
            <InputLabel>Program Type *</InputLabel>
            <Select
              value={programType}
              onChange={(e) => setProgramType(e.target.value)}
              label="Program Type *"
              disabled={loading}
            >
              {PROGRAM_TYPES.map((program) => (
                <MenuItem key={program.initials} value={program.initials}>
                  {program.initials} - {program.name}
                </MenuItem>
              ))}
            </Select>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Choose the type of program or event where the animal was handled.
            </Typography>
          </StyledFormControl>
        </Box>
      </Box>
    </Box>
  );

  const renderStep2 = () => (
    <Box>
      <Typography variant="h4" component="h2" gutterBottom sx={{ fontWeight: 600, color: '#333', mb: 2 }}>
        Animal Selection & Timing
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, fontSize: '1.1rem' }}>
        Now let's record which animal was handled and the timing of the session.
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Box>
          <Autocomplete
            options={animals}
            getOptionLabel={(option) => `${option.name} - ${option.species}`}
            value={selectedAnimal}
            onChange={(_, newValue) => setSelectedAnimal(newValue)}
            renderOption={(props, option) => (
              <Box component="li" {...props}>
                <Box>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {option.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {option.species}
                  </Typography>
                </Box>
              </Box>
            )}
            renderInput={(params) => (
              <StyledTextField
                {...params}
                label="Animal *"
                required
                disabled={loading}
                fullWidth
                helperText="Select the specific animal that was handled during this session. Each animal has a unique name."
              />
            )}
            disabled={loading}
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ flex: '1 1 300px', minWidth: '300px' }}>
            <DateTimePicker
              label="Time Out (Pacific Time) *"
              value={timeOut}
              onChange={setTimeOut}
              disabled={loading}
              slotProps={{
                textField: {
                  fullWidth: true,
                  required: true,
                  sx: {
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      fontSize: '1.2rem',
                    }
                  },
                  helperText: "When the animal came out of its enclosure to start the session."
                }
              }}
            />
          </Box>

          <Box sx={{ flex: '1 1 300px', minWidth: '300px' }}>
            <DateTimePicker
              label="Time In (Pacific Time)"
              value={timeIn}
              onChange={setTimeIn}
              disabled={loading}
              slotProps={{
                textField: {
                  fullWidth: true,
                  sx: {
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      fontSize: '1.2rem',
                    }
                  },
                  helperText: "When the animal went back into its enclosure (optional if session is ongoing)."
                }
              }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );

  const renderStep3 = () => (
    <Box>
      <Typography variant="h4" component="h2" gutterBottom sx={{ fontWeight: 600, color: '#333', mb: 2 }}>
        Contact & Session Notes
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, fontSize: '1.1rem' }}>
        Finally, let's record any public contact and notes about the session.
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Box>
          <Box sx={{ p: 3, backgroundColor: '#f8f9fa', borderRadius: 2, mb: 3 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={publicContact}
                  onChange={(e) => setPublicContact(e.target.checked)}
                  disabled={loading}
                  color="primary"
                  sx={{ transform: 'scale(1.3)' }}
                />
              }
              label={
                <Box sx={{ ml: 2 }}>
                  <Typography sx={{ fontSize: '1.3rem', fontWeight: 500 }}>
                    Public Contact During Session
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '1rem' }}>
                    Toggle this on if there was any interaction with the public during this handling session.
                  </Typography>
                </Box>
              }
            />
          </Box>
        </Box>

        <Box>
          <StyledTextField
            fullWidth
            label="Session Notes & Comments"
            multiline
            rows={6}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            disabled={loading}
            placeholder="Please provide any relevant notes about the session including:&#10;• Treats given to the animal&#10;• Any defecation during the session&#10;• Animal behavior observations&#10;• Any incidents or special circumstances&#10;• General comments about the session"
            helperText="Use this space to record all important details about the handling session."
          />
        </Box>
      </Box>
    </Box>
  );

  if (success) {
    return (
      <StyledContainer>
        <Fade in timeout={800}>
          <StyledPaper elevation={0}>
            <Box textAlign="center" py={4}>
              <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700, color: '#4caf50', mb: 3 }}>
                Entry Submitted Successfully!
              </Typography>
              <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
                Thank you for logging your animal handling session.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                <StyledButton onClick={handleNewEntry} variant="contained">
                  Log Another Entry
                </StyledButton>
                <SecondaryButton onClick={handleBackHome} variant="outlined">
                  Back to Home
                </SecondaryButton>
              </Box>
            </Box>
          </StyledPaper>
        </Fade>
      </StyledContainer>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <StyledContainer>
        <Fade in timeout={800}>
          <StyledPaper elevation={0}>
            <Box textAlign="center" mb={4}>
              <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700, color: '#333' }}>
                Animal Handling Log Entry
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Complete the form step by step to log your animal handling session
              </Typography>
            </Box>

            {/* Stepper */}
            <Box sx={{ mb: 6 }}>
              <Stepper activeStep={activeStep} alternativeLabel>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel sx={{
                      '& .MuiStepLabel-label': {
                        fontSize: '1.1rem',
                        fontWeight: 500
                      }
                    }}>
                      {label}
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 3, borderRadius: 2, fontSize: '1.1rem' }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              {/* Step Content */}
              <Box sx={{ mb: 6 }}>
                {renderStep(activeStep)}
              </Box>

              {/* Navigation Buttons */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4 }}>
                <Box>
                  {activeStep === 0 && (
                    <SecondaryButton onClick={handleBackHome} disabled={loading}>
                      Back to Home
                    </SecondaryButton>
                  )}
                  {activeStep > 0 && (
                    <SecondaryButton onClick={handleBack} disabled={loading}>
                      Back
                    </SecondaryButton>
                  )}
                </Box>

                <Box>
                  {activeStep < steps.length - 1 ? (
                    <StyledButton
                      onClick={handleNext}
                      disabled={loading}
                      sx={{ minWidth: '120px' }}
                    >
                      Next
                    </StyledButton>
                  ) : (
                    <StyledButton
                      type="submit"
                      variant="contained"
                      disabled={loading}
                      sx={{ minWidth: '180px' }}
                    >
                      {loading ? <CircularProgress size={24} color="inherit" /> : 'Submit Entry'}
                    </StyledButton>
                  )}
                </Box>
              </Box>
            </Box>
          </StyledPaper>
        </Fade>
      </StyledContainer>
    </LocalizationProvider>
  );
};

export default LogEntry;