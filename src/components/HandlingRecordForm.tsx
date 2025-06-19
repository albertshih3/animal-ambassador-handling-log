import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControlLabel,
  Checkbox,
  Autocomplete,
  Box,
  Typography,
  Alert,
  CircularProgress
} from '@mui/material';
import { DatePicker, TimePicker } from '@mui/x-date-pickers';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { handlingRecordsService, type CreateHandlingSessionData } from '../services/handlingRecordsService';
import type { HandlingSession } from '../../firestore-schema';
import { sampleAnimals, sampleUsers } from '../../firestore-schema';

interface HandlingRecordFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingSession?: HandlingSession | null;
}

const HandlingRecordForm: React.FC<HandlingRecordFormProps> = ({
  open,
  onClose,
  onSuccess,
  editingSession
}) => {
  const [formData, setFormData] = useState<Partial<CreateHandlingSessionData>>({
    date: new Date(),
    animalId: '',
    handlerInitials: '',
    program: '',
    timeOut: undefined,
    timeIn: undefined,
    publicContact: false,
    treats: '',
    defecation: false,
    comments: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const animalOptions = sampleAnimals.map(animal => ({
    label: `${animal.name} (${animal.species})`,
    value: animal.id
  }));

  const handlerOptions = sampleUsers.map(user => ({
    label: `${user.initials} - ${user.fullName}`,
    value: user.initials
  }));

  useEffect(() => {
    if (editingSession) {
      setFormData({
        date: editingSession.date?.toDate ? editingSession.date.toDate() : new Date(),
        animalId: editingSession.animalId,
        handlerInitials: editingSession.handlerInitials,
        program: editingSession.program || '',
        timeOut: editingSession.timeOut?.toDate ? editingSession.timeOut.toDate() : undefined,
        timeIn: editingSession.timeIn?.toDate ? editingSession.timeIn.toDate() : undefined,
        publicContact: editingSession.publicContact || false,
        treats: editingSession.treats || '',
        defecation: editingSession.defecation || false,
        comments: editingSession.comments || ''
      });
    } else {
      setFormData({
        date: new Date(),
        animalId: '',
        handlerInitials: '',
        program: '',
        timeOut: undefined,
        timeIn: undefined,
        publicContact: false,
        treats: '',
        defecation: false,
        comments: ''
      });
    }
    setError(null);
  }, [editingSession, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.date || !formData.animalId || !formData.handlerInitials) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (editingSession) {
        await handlingRecordsService.updateSession({
          id: editingSession.id,
          ...formData
        });
      } else {
        await handlingRecordsService.createSession(formData as CreateHandlingSessionData);
      }
      
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save session');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth="md" 
        fullWidth
        PaperProps={{
          component: 'form',
          onSubmit: handleSubmit
        }}
      >
        <DialogTitle>
          {editingSession ? 'Edit Handling Record' : 'Add New Handling Record'}
        </DialogTitle>
        
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          <Box display="flex" flexDirection="column" gap={3} sx={{ mt: 1 }}>
            <Box display="flex" flexWrap="wrap" gap={3}>
              <Box flex="1" minWidth="300px">
                <DatePicker
                  label="Date *"
                  value={formData.date || null}
                  onChange={(newDate) => setFormData(prev => ({ ...prev, date: newDate || undefined }))}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      required: true
                    }
                  }}
                />
              </Box>
              
              <Box flex="1" minWidth="300px">
                <Autocomplete
                  options={animalOptions}
                  value={animalOptions.find(option => option.value === formData.animalId) || null}
                  onChange={(_event, newValue) => {
                    setFormData(prev => ({ ...prev, animalId: newValue?.value || '' }));
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Animal *"
                      required
                      fullWidth
                    />
                  )}
                />
              </Box>
            </Box>
            
            <Box display="flex" flexWrap="wrap" gap={3}>
              <Box flex="1" minWidth="300px">
                <Autocomplete
                  options={handlerOptions}
                  value={handlerOptions.find(option => option.value === formData.handlerInitials) || null}
                  onChange={(_event, newValue) => {
                    setFormData(prev => ({ ...prev, handlerInitials: newValue?.value || '' }));
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Handler *"
                      required
                      fullWidth
                    />
                  )}
                />
              </Box>
              
              <Box flex="1" minWidth="300px">
                <TextField
                  fullWidth
                  label="Program"
                  value={formData.program || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, program: e.target.value }))}
                  placeholder="e.g., School Visit, Summer Camp"
                />
              </Box>
            </Box>
            
            <Box display="flex" flexWrap="wrap" gap={3}>
              <Box flex="1" minWidth="300px">
                <TimePicker
                  label="Time Out"
                  value={formData.timeOut || null}
                  onChange={(newTime) => setFormData(prev => ({ ...prev, timeOut: newTime || undefined }))}
                  slotProps={{
                    textField: {
                      fullWidth: true
                    }
                  }}
                />
              </Box>
              
              <Box flex="1" minWidth="300px">
                <TimePicker
                  label="Time In"
                  value={formData.timeIn || null}
                  onChange={(newTime) => setFormData(prev => ({ ...prev, timeIn: newTime || undefined }))}
                  slotProps={{
                    textField: {
                      fullWidth: true
                    }
                  }}
                />
              </Box>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Treats"
                value={formData.treats || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, treats: e.target.value }))}
                placeholder="e.g., Crickets, Vegetables"
              />
            </Box>
            
            <Box>
              <Box display="flex" gap={3}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.publicContact || false}
                      onChange={(e) => setFormData(prev => ({ ...prev, publicContact: e.target.checked }))}
                    />
                  }
                  label="Public Contact"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.defecation || false}
                      onChange={(e) => setFormData(prev => ({ ...prev, defecation: e.target.checked }))}
                    />
                  }
                  label="Defecation"
                />
              </Box>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Comments"
                multiline
                rows={3}
                value={formData.comments || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Additional notes about the handling session..."
              />
            </Box>
          </Box>
          
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            * Required fields
          </Typography>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Saving...' : (editingSession ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default HandlingRecordForm;