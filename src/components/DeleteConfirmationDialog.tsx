import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress
} from '@mui/material';
import { Warning as WarningIcon } from '@mui/icons-material';
import type { HandlingSession } from '../../firestore-schema';

interface DeleteConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  session: HandlingSession | null;
  loading?: boolean;
  error?: string | null;
}

const DeleteConfirmationDialog: React.FC<DeleteConfirmationDialogProps> = ({
  open,
  onClose,
  onConfirm,
  session,
  loading = false,
  error = null
}) => {
  const formatDate = (timestamp: unknown) => {
    if (!timestamp) return 'Unknown date';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleDateString();
    } catch {
      return 'Unknown date';
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={2}>
          <WarningIcon color="warning" />
          <Typography variant="h6">
            Confirm Deletion
          </Typography>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Are you sure you want to delete this handling record? This action cannot be undone.
        </Typography>
        
        {session && (
          <Box
            sx={{
              p: 2,
              bgcolor: 'grey.50',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'grey.200'
            }}
          >
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Record Details:
            </Typography>
            <Typography variant="body2">
              <strong>Date:</strong> {formatDate(session.date)}
            </Typography>
            <Typography variant="body2">
              <strong>Animal:</strong> {session.animalId}
            </Typography>
            <Typography variant="body2">
              <strong>Handler:</strong> {session.handlerInitials}
            </Typography>
            {session.program && (
              <Typography variant="body2">
                <strong>Program:</strong> {session.program}
              </Typography>
            )}
            {session.comments && (
              <Typography variant="body2">
                <strong>Comments:</strong> {session.comments}
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button 
          onClick={handleClose} 
          disabled={loading}
          color="primary"
        >
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          disabled={loading}
          color="error"
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Deleting...' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteConfirmationDialog;