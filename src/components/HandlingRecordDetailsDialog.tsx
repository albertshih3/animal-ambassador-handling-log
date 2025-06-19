import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider
} from '@mui/material';
import {
  Visibility as ViewIcon,
  Schedule as TimeIcon,
  Person as PersonIcon,
  Pets as PetsIcon
} from '@mui/icons-material';
import type { HandlingSession } from '../../firestore-schema';
import { sampleAnimals } from '../../firestore-schema';

interface HandlingRecordDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  session: HandlingSession | null;
}

const HandlingRecordDetailsDialog: React.FC<HandlingRecordDetailsDialogProps> = ({
  open,
  onClose,
  session
}) => {
  const formatDate = (timestamp: unknown) => {
    if (!timestamp) return 'Not specified';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleDateString();
    } catch {
      return 'Invalid date';
    }
  };

  const formatTime = (timestamp: unknown) => {
    if (!timestamp) return 'Not specified';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Invalid time';
    }
  };

  const formatDateTime = (timestamp: unknown) => {
    if (!timestamp) return 'Not specified';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleString();
    } catch {
      return 'Invalid date/time';
    }
  };

  const getAnimalInfo = (animalId: string) => {
    const animal = sampleAnimals.find(a => a.id === animalId);
    return animal ? `${animal.name} (${animal.species})` : animalId;
  };

  if (!session) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={2}>
          <ViewIcon color="primary" />
          <Typography variant="h6">
            Handling Record Details
          </Typography>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={3}>
          <Box display="flex" flexWrap="wrap" gap={3}>
            <Box flex="1" minWidth="300px">
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <PetsIcon color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="primary">
                  Animal Information
                </Typography>
              </Box>
              <Typography variant="body1" fontWeight="medium">
                {getAnimalInfo(session.animalId)}
              </Typography>
            </Box>
            
            <Box flex="1" minWidth="300px">
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <PersonIcon color="primary" fontSize="small" />
                <Typography variant="subtitle2" color="primary">
                  Handler
                </Typography>
              </Box>
              <Chip 
                label={session.handlerInitials} 
                variant="outlined" 
                color="primary" 
              />
            </Box>
          </Box>
          
          <Box display="flex" flexWrap="wrap" gap={3}>
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Date
              </Typography>
              <Typography variant="body1">
                {formatDate(session.date)}
              </Typography>
            </Box>
            
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Program
              </Typography>
              <Typography variant="body1">
                {session.program || 'Not specified'}
              </Typography>
            </Box>
          </Box>
          
          <Box>
            <Divider sx={{ my: 1 }} />
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <TimeIcon color="primary" fontSize="small" />
              <Typography variant="subtitle2" color="primary">
                Timing Information
              </Typography>
            </Box>
          </Box>
          
          <Box display="flex" flexWrap="wrap" gap={3}>
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Time Out
              </Typography>
              <Typography variant="body1">
                {formatTime(session.timeOut)}
              </Typography>
            </Box>
            
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Time In
              </Typography>
              <Typography variant="body1">
                {formatTime(session.timeIn)}
              </Typography>
            </Box>
          </Box>
          
          <Box>
            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle2" color="primary" gutterBottom>
              Additional Information
            </Typography>
          </Box>
          
          <Box display="flex" flexWrap="wrap" gap={3}>
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Public Contact
              </Typography>
              <Chip 
                label={session.publicContact ? "Yes" : "No"} 
                color={session.publicContact ? "success" : "default"}
                variant={session.publicContact ? "filled" : "outlined"}
                size="small"
              />
            </Box>
            
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Defecation
              </Typography>
              <Chip 
                label={session.defecation ? "Yes" : "No"} 
                color={session.defecation ? "warning" : "default"}
                variant={session.defecation ? "filled" : "outlined"}
                size="small"
              />
            </Box>
            
            <Box flex="1" minWidth="200px">
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Treats
              </Typography>
              <Typography variant="body1">
                {session.treats || 'None specified'}
              </Typography>
            </Box>
          </Box>
          
          {session.comments && (
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Comments
              </Typography>
              <Box
                sx={{
                  p: 2,
                  bgcolor: 'grey.50',
                  borderRadius: 1,
                  border: '1px solid',
                  borderColor: 'grey.200'
                }}
              >
                <Typography variant="body1">
                  {session.comments}
                </Typography>
              </Box>
            </Box>
          )}
          
          <Box>
            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Record Metadata
            </Typography>
            <Box display="flex" flexWrap="wrap" gap={3}>
              <Typography variant="caption" color="text.secondary">
                Created: {formatDateTime(session.createdAt)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Last Updated: {formatDateTime(session.updatedAt)}
              </Typography>
            </Box>
          </Box>
        </Box>
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default HandlingRecordDetailsDialog;